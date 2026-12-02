from datetime import date

from app.agent.state import PlannerState

from app.agent.tools import (
    calculate_available_minutes,
)


# ============================================================
# NODE: VALIDATE ADAPTIVE PLAN
# ============================================================

def validate_adaptive_plan(
    state: PlannerState,
):
    """
    Validate an AI-generated adaptive study plan.

    The adaptive validator checks:

    1. Plan is not empty
    2. Task duration is valid
    3. Task does not exceed maximum duration
    4. Task is not scheduled after exam date
    5. Daily workload does not exceed available time

    Very short tasks are allowed because the adaptive
    planner must be able to handle emergency situations.

    Example:

        12 topics
        120 minutes
        1 day

        120 / 12 = 10 minutes per topic

    Therefore 10-minute tasks are valid.
    """

    print(
        "Agent: Validating adaptive plan..."
    )

    # ========================================================
    # GET PLAN
    # ========================================================

    plan = state.get(
        "study_plan"
    )

    if plan is None:

        return {
            "validation_errors": [
                "Adaptive study plan is missing."
            ],

            "plan_valid": False,

            "agent_events": [
                "Adaptive study plan validation failed"
            ],
        }

    # ========================================================
    # CHECK EMPTY PLAN
    # ========================================================

    if not plan.tasks:

        return {
            "validation_errors": [
                "Adaptive study plan contains no tasks."
            ],

            "plan_valid": False,

            "agent_events": [
                "Adaptive study plan validation failed"
            ],
        }

    # ========================================================
    # AVAILABLE DAILY STUDY TIME
    # ========================================================

    available_minutes = (
        calculate_available_minutes(
            state["daily_hours"]
        )
    )

    # ========================================================
    # EXAM DATE
    # ========================================================

    exam_date = state.get(
        "exam_date"
    )

    # Convert exam date to Python date if necessary.
    if isinstance(
        exam_date,
        str,
    ):

        exam_date = date.fromisoformat(
            exam_date
        )

    # ========================================================
    # DAILY WORKLOAD
    # ========================================================

    daily_minutes = {}

    errors = []

    # ========================================================
    # VALIDATE EVERY TASK
    # ========================================================

    for task in plan.tasks:

        # ----------------------------------------------------
        # TASK DATE
        # ----------------------------------------------------

        task_date = task.scheduled_date

        if isinstance(
            task_date,
            str,
        ):

            task_date = date.fromisoformat(
                task_date
            )

        day = str(
            task_date
        )

        # ----------------------------------------------------
        # DURATION
        # ----------------------------------------------------

        if task.duration_minutes <= 0:

            errors.append(
                f"{task.title}: task duration "
                "must be greater than 0 minutes."
            )

        # ----------------------------------------------------
        # MAXIMUM DURATION
        # ----------------------------------------------------

        if task.duration_minutes > 240:

            errors.append(
                f"{task.title}: task duration "
                "exceeds the 240-minute maximum."
            )

        # ----------------------------------------------------
        # DEADLINE
        # ----------------------------------------------------

        if task_date > exam_date:

            errors.append(
                f"{task.title}: scheduled "
                f"after exam date ({exam_date})."
            )

        # ----------------------------------------------------
        # DAILY WORKLOAD
        # ----------------------------------------------------

        if day not in daily_minutes:

            daily_minutes[day] = 0

        daily_minutes[day] += (
            task.duration_minutes
        )

    # ========================================================
    # CHECK DAILY STUDY LIMIT
    # ========================================================

    for day, minutes in daily_minutes.items():

        if minutes > available_minutes:

            errors.append(
                f"{day}: {minutes} minutes "
                f"scheduled but only "
                f"{available_minutes} minutes "
                "available."
            )

    # ========================================================
    # CHECK REMAINING WORKLOAD
    # ========================================================

    total_adaptive_minutes = sum(
        daily_minutes.values()
    )

    print(
        "----------------------------------------"
    )

    print(
        "Adaptive Plan Validation"
    )

    print(
        f"Available daily minutes: "
        f"{available_minutes}"
    )

    print(
        f"Adaptive plan minutes: "
        f"{total_adaptive_minutes}"
    )

    for day, minutes in daily_minutes.items():

        print(
            f"{day}: {minutes} minutes"
        )

    print(
        "----------------------------------------"
    )

    # ========================================================
    # FINAL RESULT
    # ========================================================

    valid = (
        len(errors) == 0
    )

    print(
        f"Agent: Adaptive plan valid = "
        f"{valid}"
    )

    # ========================================================
    # PRINT ERRORS
    # ========================================================

    if errors:

        for error in errors:

            print(
                f"  Validation error: "
                f"{error}"
            )

    # ========================================================
    # RETURN STATE
    # ========================================================

    return {

        "validation_errors": errors,

        "plan_valid": valid,

        "agent_events": [

            (
                "Adaptive study plan "
                "passed validation"
                if valid
                else
                "Adaptive study plan "
                "failed validation"
            ),

        ],
    }