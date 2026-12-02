from datetime import date

from app.agent.llm import llm

from app.agent.prompt import (
    ADAPTIVE_REPLAN_PROMPT,
)

from app.agent.state import PlannerState

from app.schemas.planner import (
    StudyPlanOutput,
)

from app.agent.db_tools import (
    get_remaining_tasks,
)

from app.database.database import SessionLocal
from app.database.models import StudyPlan

from app.database.models import StudyPlan


# ============================================================
# NODE: ADAPTIVE REPLAN
# ============================================================

def adaptive_replan(state: PlannerState):
    """
    Generate an adaptive study plan based on the student's
    actual progress and the real study-plan data stored
    in the database.

    The database is treated as the source of truth for:

        - exam date
        - daily study hours
        - remaining tasks
    """

    # ========================================================
    # REPLAN COUNT
    # ========================================================

    current_count = state.get(
        "adaptive_replan_count",
        0,
    )

    next_count = current_count + 1

    print(
        "Agent: Creating adaptive study plan..."
    )

    # ========================================================
    # PLAN ID
    # ========================================================

    plan_id = state.get(
        "plan_id"
    )

    if plan_id is None:

        raise ValueError(
            "plan_id is missing from adaptive state."
        )

    # ========================================================
    # CURRENT DATE
    # ========================================================

    today = date.today()

    # ========================================================
    # DATABASE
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
                f"Study plan {plan_id} "
                "was not found."
            )

        # ====================================================
        # DATABASE IS SOURCE OF TRUTH
        # ====================================================

        exam_date = db_plan.exam_date

        daily_hours = float(
            db_plan.daily_hours
        )

        # ====================================================
        # GET REMAINING TASKS
        # ====================================================

        remaining_tasks = get_remaining_tasks(
            db=db,
            plan_id=plan_id,
        )

        # ====================================================
        # CONVERT TASKS
        # ====================================================

        task_data = [

            {
                "title": task.title,

                "description": task.description,

                "scheduled_date": str(
                    task.scheduled_date
                ),

                "duration_minutes": (
                    task.duration_minutes
                ),

                "priority": task.priority,
            }

            for task in remaining_tasks

        ]

    finally:

        db.close()

    # ========================================================
    # DAYS REMAINING
    # ========================================================

    days_remaining = (
        exam_date - today
    ).days

    if days_remaining < 1:

        days_remaining = 1

    # ========================================================
    # AVAILABLE DAILY MINUTES
    # ========================================================

    available_daily_minutes = int(
        daily_hours * 60
    )

    # ========================================================
    # REMAINING WORKLOAD
    # ========================================================

    remaining_minutes = sum(
        task["duration_minutes"]
        for task in task_data
    )

    remaining_task_count = len(
        task_data
    )

    # ========================================================
    # REQUIRED DAILY MINUTES
    # ========================================================

    if days_remaining > 0:

        required_daily_minutes = (
            remaining_minutes
            / days_remaining
        )

    else:

        required_daily_minutes = (
            remaining_minutes
        )

    # ========================================================
    # ONE-DAY MODE
    # ========================================================

    force_today = (
        days_remaining == 1
    )

    # ========================================================
    # DEBUG INFORMATION
    # ========================================================

    print(
        "========================================"
    )

    print(
        "Adaptive Planning Constraints"
    )

    print(
        f"Plan ID: {plan_id}"
    )

    print(
        f"Today: {today}"
    )

    print(
        f"Database exam date: {exam_date}"
    )

    print(
        f"Days remaining: {days_remaining}"
    )

    print(
        f"Remaining tasks: "
        f"{remaining_task_count}"
    )

    print(
        f"Remaining minutes: "
        f"{remaining_minutes}"
    )

    print(
        f"Daily study hours: "
        f"{daily_hours}"
    )

    print(
        f"Available daily minutes: "
        f"{available_daily_minutes}"
    )

    print(
        f"Required daily minutes: "
        f"{required_daily_minutes:.2f}"
    )

    print(
        f"ONE-DAY MODE: "
        f"{force_today}"
    )

    print(
        "========================================"
    )

    # ========================================================
    # GET PROGRESS FROM STATE
    # ========================================================

    progress = state.get(
        "progress_data"
    )

    if not progress:

        progress = {
            "total_tasks": remaining_task_count,
            "completed_tasks": 0,
            "remaining_tasks": remaining_task_count,
            "remaining_minutes": remaining_minutes,
            "completion_percentage": 0,
        }

    analysis = state.get(
        "progress_analysis"
    )

    if not analysis:

        analysis = {
            "status": "behind",
            "remaining_tasks": remaining_task_count,
            "remaining_minutes": remaining_minutes,
            "overdue_tasks": 0,
            "today_tasks": 0,
        }

    # ========================================================
    # BUILD PROMPT
    # ========================================================

    prompt = ADAPTIVE_REPLAN_PROMPT.format(

        user_goal=state.get(
            "user_goal",
            "Study plan",
        ),

        exam_date=str(
            exam_date
        ),

        daily_hours=daily_hours,

        current_level=state.get(
            "current_level",
            "unknown",
        ),

        weak_topics=", ".join(
            state.get(
                "weak_topics",
                [],
            )
        ),

        progress=progress,

        progress_analysis=analysis,

        remaining_tasks=task_data,
    )

    # ========================================================
    # HARD CONSTRAINTS
    # ========================================================

    prompt += f"""

============================================================
MANDATORY ADAPTIVE PLANNING RULES
============================================================

TODAY:
{today}

EXAM DATE:
{exam_date}

DAYS REMAINING:
{days_remaining}

REMAINING TOPICS:
{remaining_task_count}

REMAINING MINUTES:
{remaining_minutes}

AVAILABLE MINUTES PER DAY:
{available_daily_minutes}

REQUIRED DAILY MINUTES:
{required_daily_minutes:.2f}

============================================================
IMPORTANT
============================================================

You MUST NOT create more study time than the student
actually has.

Daily total MUST NOT exceed:

{available_daily_minutes} minutes.

"""

    # ========================================================
    # ONE-DAY MODE
    # ========================================================

    if force_today:

        prompt += f"""

============================================================
CRITICAL ONE-DAY EMERGENCY MODE
============================================================

ONLY ONE DAY REMAINS.

TODAY IS:

{today}

THEREFORE:

EVERY SINGLE REMAINING TOPIC MUST BE SCHEDULED ON:

{today}

DO NOT USE ANY OTHER DATE.

DO NOT SCHEDULE TASKS ON:

{exam_date}

unless today's date itself is {exam_date}.

ALL {remaining_task_count} remaining topics must
fit into today's {available_daily_minutes} minutes.

For example:

If there are 12 topics and 120 minutes:

10 + 10 + 10 + 10 + 10 + 10
+ 10 + 10 + 10 + 10 + 10 + 10

= 120 minutes.

Another valid distribution could be:

20 + 15 + 15 + 10 + 10 + 10
+ 10 + 10 + 10 + 5 + 5 + 5

The exact distribution is up to you.

BUT:

TOTAL <= {available_daily_minutes}

AND

EVERY TASK DATE = {today}

DO NOT give every topic 60 minutes.

"""

    # ========================================================
    # MULTI-DAY MODE
    # ========================================================

    else:

        prompt += f"""

============================================================
MULTI-DAY MODE
============================================================

There are {days_remaining} preparation days.

Tasks may be scheduled between:

{today}

and

{exam_date}

Do NOT schedule any task before today.

Do NOT schedule any task after the exam date.

Do NOT exceed {available_daily_minutes}
minutes on any individual day.

"""

    # ========================================================
    # STRUCTURED GEMINI OUTPUT
    # ========================================================

    structured_llm = (
        llm.with_structured_output(
            StudyPlanOutput
        )
    )

    result = structured_llm.invoke(
        prompt
    )

    # ========================================================
    # SAFETY: FORCE DATES
    # ========================================================

    if force_today:

        print(
            "Agent: Enforcing today's date "
            "on all adaptive tasks..."
        )

        for task in result.tasks:

            task.scheduled_date = today

    else:

        for task in result.tasks:

            task_date = task.scheduled_date

            if isinstance(
                task_date,
                str,
            ):

                task_date = date.fromisoformat(
                    task_date
                )

            if task_date < today:

                task.scheduled_date = today

            elif task_date > exam_date:

                task.scheduled_date = exam_date

    # ========================================================
    # FINAL SAFETY CHECK
    # ========================================================

    daily_totals = {}

    for task in result.tasks:

        task_date = task.scheduled_date

        day = str(
            task_date
        )

        if day not in daily_totals:

            daily_totals[day] = 0

        daily_totals[day] += (
            task.duration_minutes
        )

    # ========================================================
    # PRINT FINAL PLAN
    # ========================================================

    print(
        "========================================"
    )

    print(
        "FINAL ADAPTIVE PLAN"
    )

    for task in result.tasks:

        print(
            f"{task.scheduled_date} | "
            f"{task.title} | "
            f"{task.duration_minutes} min"
        )

    print(
        "----------------------------------------"
    )

    for day, minutes in daily_totals.items():

        print(
            f"{day}: {minutes} minutes"
        )

    print(
        "========================================"
    )

    print(
        "Agent: Adaptive study plan generated."
    )

    # ========================================================
    # RETURN STATE
    # ========================================================

    return {

        "study_plan": result,

        "adaptive_replan_count": (
            next_count
        ),

        "progress_data": progress,

        "progress_analysis": analysis,

        "agent_events": [

            (
                "Generated adaptive study "
                f"(attempt {next_count})"
            ),

        ],
    }