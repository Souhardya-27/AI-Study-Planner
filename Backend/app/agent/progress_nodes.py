from datetime import date

from app.agent.db_tools import (
    get_progress,
    get_tasks,
    get_remaining_tasks,
)

from app.agent.state import PlannerState

from app.database.database import SessionLocal
from app.database.models import StudyPlan


# ============================================================
# NODE 1: ANALYZE STUDENT PROGRESS
# ============================================================

def analyze_progress(state: PlannerState):
    """
    Analyze the student's real progress.

    The analysis considers:

    1. Completed tasks
    2. Remaining tasks
    3. Missed tasks
    4. Actual completion percentage
    5. Expected completion percentage
    6. Progress gap
    7. Days remaining
    8. Remaining study time
    9. Required daily study time
    10. Available daily study time
    """

    print(
        "Agent: Analyzing student progress..."
    )

    # ========================================================
    # GET PLAN ID
    # ========================================================

    plan_id = state.get(
        "plan_id"
    )

    if plan_id is None:

        raise ValueError(
            "plan_id is missing from agent state."
        )

    # ========================================================
    # DATABASE SESSION
    # ========================================================

    db = SessionLocal()

    try:

        # ====================================================
        # GET ACTUAL STUDY PLAN
        # ====================================================

        db_plan = (
            db.query(StudyPlan)
            .filter(
                StudyPlan.id == plan_id
            )
            .first()
        )

        if db_plan is None:
            raise ValueError(
                f"Study plan {plan_id} was not found."
            )

        # Database is the source of truth
        exam_date = db_plan.exam_date
        daily_hours = float(
            db_plan.daily_hours
        )

        # ====================================================
        # GET PROGRESS
        # ====================================================

        progress = get_progress(
            db=db,
            plan_id=plan_id,
        )

        # ====================================================
        # GET ALL TASKS
        # ====================================================

        tasks = get_tasks(
            db=db,
            plan_id=plan_id,
        )

        # ====================================================
        # GET REMAINING TASKS
        # ====================================================

        remaining_tasks = get_remaining_tasks(
            db=db,
            plan_id=plan_id,
        )

        # ====================================================
        # TODAY
        # ====================================================

        today = date.today()

        # ====================================================
        # COMPLETED TASKS
        # ====================================================

        completed_tasks = [
            task
            for task in tasks
            if task.completed
        ]

        # ====================================================
        # MISSED / OVERDUE TASKS
        # ====================================================

        overdue_tasks = [
            task
            for task in remaining_tasks
            if task.scheduled_date < today
        ]

        # ====================================================
        # TODAY'S REMAINING TASKS
        # ====================================================

        today_tasks = [
            task
            for task in remaining_tasks
            if task.scheduled_date == today
        ]

        # ====================================================
        # REMAINING WORKLOAD
        # ====================================================

        remaining_minutes = sum(
            task.duration_minutes
            for task in remaining_tasks
        )

        # ====================================================
        # DAYS REMAINING
        # ====================================================

        # Use the actual exam date from the database.
        # Do NOT depend on days_remaining from PlannerState.

        days_remaining = (
            exam_date - today
        ).days

        # If exam day is today or has already passed,
        # keep at least one planning day.
        if days_remaining < 1:
            days_remaining = 1

        # ====================================================
        # AVAILABLE DAILY STUDY TIME
        # ====================================================

        # Use the actual daily study hours from database.

        available_daily_minutes = (
            daily_hours * 60
        )

        # ====================================================
        # REQUIRED DAILY STUDY TIME
        # ====================================================

        if days_remaining > 0:

            required_daily_minutes = (
                remaining_minutes
                / days_remaining
            )

        else:

            required_daily_minutes = (
                remaining_minutes
            )

        # ====================================================
        # ACTUAL COMPLETION
        # ====================================================

        completion_percentage = (
            progress.get(
                "completion_percentage",
                0,
            )
        )

        # ====================================================
        # EXPECTED COMPLETION
        # ====================================================

        total_tasks = len(tasks)

        past_and_today_tasks = [
            task
            for task in tasks
            if task.scheduled_date <= today
        ]

        expected_tasks = len(
            past_and_today_tasks
        )

        if total_tasks > 0:

            expected_completion_percentage = (
                expected_tasks
                / total_tasks
            ) * 100

        else:

            expected_completion_percentage = 0

        # ====================================================
        # PROGRESS GAP
        # ====================================================

        progress_gap = (
            expected_completion_percentage
            - completion_percentage
        )

        if progress_gap < 0:

            progress_gap = 0

        # ====================================================
        # DETERMINE STATUS
        # ====================================================

        # ----------------------------------------------------
        # CASE 1: Everything completed
        # ----------------------------------------------------

        if total_tasks > 0 and not remaining_tasks:

            status = "completed"

            reason = (
                "All study tasks have been completed."
            )

        # ----------------------------------------------------
        # CASE 2: Missed tasks exist
        # ----------------------------------------------------

        elif overdue_tasks:

            status = "behind"

            reason = (
                f"{len(overdue_tasks)} incomplete "
                "task(s) are past their scheduled date."
            )

        # ----------------------------------------------------
        # CASE 3: Workload exceeds available time
        # ----------------------------------------------------

        elif (
            required_daily_minutes
            > available_daily_minutes
        ):

            status = "behind"

            reason = (
                "The remaining study workload "
                "cannot be completed within the "
                "available daily study time."
            )

        # ----------------------------------------------------
        # CASE 4: Actual progress is behind expected
        # ----------------------------------------------------

        elif (
            expected_completion_percentage > 0
            and completion_percentage
            < expected_completion_percentage
        ):

            status = "behind"

            reason = (
                "Actual study progress is below "
                "the expected progress."
            )

        # ----------------------------------------------------
        # CASE 5: Student is on track
        # ----------------------------------------------------

        else:

            status = "on_track"

            reason = (
                "The student's current progress "
                "is sufficient for the remaining "
                "study schedule."
            )

        # ====================================================
        # BUILD ANALYSIS
        # ====================================================

        analysis = {

            "status": status,

            "reason": reason,

            # ----------------------------------------------
            # PROGRESS
            # ----------------------------------------------

            "completion_percentage": round(
                completion_percentage,
                2,
            ),

            "expected_completion_percentage": round(
                expected_completion_percentage,
                2,
            ),

            "progress_gap": round(
                progress_gap,
                2,
            ),

            # ----------------------------------------------
            # TASK COUNTS
            # ----------------------------------------------

            "total_tasks": total_tasks,

            "completed_tasks": len(
                completed_tasks
            ),

            "remaining_tasks": len(
                remaining_tasks
            ),

            "overdue_tasks": len(
                overdue_tasks
            ),

            "today_tasks": len(
                today_tasks
            ),

            # ----------------------------------------------
            # TIME
            # ----------------------------------------------

            "remaining_minutes": round(
                remaining_minutes,
                2,
            ),

            "days_remaining": days_remaining,

            "required_daily_minutes": round(
                required_daily_minutes,
                2,
            ),

            "available_daily_minutes": round(
                available_daily_minutes,
                2,
            ),
        }

        # ====================================================
        # DEBUG OUTPUT
        # ====================================================

        print(
            "----------------------------------------"
        )

        print(
            f"Exam date: {exam_date}"
        )

        print(
            f"Daily study hours: {daily_hours}"
        )

        print(
            "Agent: Progress analysis"
        )

        print(
            f"Status: {status}"
        )

        print(
            f"Completion: "
            f"{completion_percentage:.2f}%"
        )

        print(
            f"Expected: "
            f"{expected_completion_percentage:.2f}%"
        )

        print(
            f"Progress gap: "
            f"{progress_gap:.2f}%"
        )

        print(
            f"Completed tasks: "
            f"{len(completed_tasks)}"
        )

        print(
            f"Remaining tasks: "
            f"{len(remaining_tasks)}"
        )

        print(
            f"Missed tasks: "
            f"{len(overdue_tasks)}"
        )

        print(
            f"Remaining minutes: "
            f"{remaining_minutes}"
        )

        print(
            f"Days remaining: "
            f"{days_remaining}"
        )

        print(
            f"Required/day: "
            f"{required_daily_minutes:.2f} min"
        )

        print(
            f"Available/day: "
            f"{available_daily_minutes:.2f} min"
        )

        print(
            f"Reason: {reason}"
        )

        print(
            "----------------------------------------"
        )

        print(
            "Agent: Progress analysis completed."
        )

        # ====================================================
        # RETURN STATE
        # ====================================================

        return {

            "progress_data": progress,

            "progress_analysis": analysis,

            # ----------------------------------------------
            # KEEP THESE VALUES IN STATE
            # ----------------------------------------------

            "completed_tasks": [
                {
                    "title": task.title,
                    "scheduled_date": str(
                        task.scheduled_date
                    ),
                    "duration_minutes": (
                        task.duration_minutes
                    ),
                }
                for task in completed_tasks
            ],

            "remaining_tasks": [
                {
                    "title": task.title,
                    "scheduled_date": str(
                        task.scheduled_date
                    ),
                    "duration_minutes": (
                        task.duration_minutes
                    ),
                    "priority": task.priority,
                }
                for task in remaining_tasks
            ],

            "missed_tasks": [
                {
                    "title": task.title,
                    "scheduled_date": str(
                        task.scheduled_date
                    ),
                    "duration_minutes": (
                        task.duration_minutes
                    ),
                    "priority": task.priority,
                }
                for task in overdue_tasks
            ],

            "completion_percentage": (
                completion_percentage
            ),

            "expected_completion_percentage": (
                expected_completion_percentage
            ),

            "days_remaining": days_remaining,

            "remaining_minutes": (
                remaining_minutes
            ),

            "required_daily_minutes": (
                required_daily_minutes
            ),

            "available_daily_minutes": (
                available_daily_minutes
            ),

            "agent_events": [

                (
                    "Analyzed student progress "
                    f"({completion_percentage:.2f}% complete)"
                ),

                (
                    f"Progress status: {status}"
                ),

                (
                    f"Progress gap: "
                    f"{progress_gap:.2f}%"
                ),

            ],
        }

    finally:

        db.close()