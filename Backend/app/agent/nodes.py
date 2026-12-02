from app.agent.llm import llm
from datetime import date

from app.agent.prompt import (
    GOAL_ANALYSIS_PROMPT,
    PLAN_GENERATION_PROMPT,
    REPLAN_PROMPT,
)

from app.agent.state import PlannerState

from app.agent.tools import (
    calculate_available_minutes,
)

from app.schemas.planner import (
    GoalAnalysis,
    StudyPlanOutput,
)

from app.database.database import SessionLocal

from app.services.plan_services import (
    save_generated_plan,
)


# ============================================================
# NODE 1: ANALYZE GOAL
# ============================================================

def analyze_goal(state: PlannerState):
    """
    Analyze the student's study goal.

    Input:
        User's goal, deadline, available time,
        current level and weak topics.

    Output:
        Structured GoalAnalysis object.
    """

    print("Agent: Analyzing study goal...")

    prompt = GOAL_ANALYSIS_PROMPT.format(
        user_goal=state["user_goal"],
        exam_date=state["exam_date"],
        daily_hours=state["daily_hours"],
        current_level=state["current_level"],
        weak_topics=", ".join(
            state.get("weak_topics", [])
        ),
    )

    # Ask Gemini to return structured GoalAnalysis.
    structured_llm = llm.with_structured_output(
        GoalAnalysis
    )

    result = structured_llm.invoke(prompt)

    print("Agent: Goal analysis completed.")

    return {
        "goal_analysis": result,

        "agent_events": [
            "Analyzed student's study goal",
            "Identified important topics",
            "Identified priority areas",
        ],
    }

# ============================================================
# DAILY STUDY BUDGET ALGORITHM
# ============================================================


def enforce_daily_budget(
    tasks,
    daily_hours: float,
    exam_date,
):
    """
    Make sure the study plan fits inside the student's
    available daily study time.

    Special case:
    If only one study day remains before the exam,
    all topics are moved to today and the available
    study time is distributed across all topics.

    Example:

        5 topics
        2 hours available

        120 minutes total

        Topic 1 -> 24 min
        Topic 2 -> 24 min
        Topic 3 -> 24 min
        Topic 4 -> 24 min
        Topic 5 -> 24 min

        Total -> 120 min
    """

    daily_budget = int(
        daily_hours * 60
    )

    if daily_budget <= 0:
        return tasks

    if not tasks:
        return tasks

    # ========================================================
    # GET TODAY
    # ========================================================

    today = date.today()

    # --------------------------------------------------------
    # Convert exam_date to Python date if necessary
    # --------------------------------------------------------

    if isinstance(exam_date, str):
        exam_date = date.fromisoformat(
            exam_date
        )

    # ========================================================
    # CALCULATE DAYS REMAINING
    # ========================================================

    days_remaining = (
        exam_date - today
    ).days

    print(
        f"Agent: Days remaining = {days_remaining}"
    )

    print(
        f"Agent: Daily study budget = "
        f"{daily_budget} minutes"
    )

    # ========================================================
    # ONE-DAY PREPARATION MODE
    # ========================================================

    if days_remaining <= 1:

        print(
            "Agent: Only one study day remains."
        )

        print(
            "Agent: Moving all topics to today."
        )

        # ----------------------------------------------------
        # Move every topic to today
        # ----------------------------------------------------

        for task in tasks:

            task.scheduled_date = today

        # ----------------------------------------------------
        # Divide available time across all topics
        # ----------------------------------------------------

        total_tasks = len(tasks)

        base_minutes = (
            daily_budget // total_tasks
        )

        remainder = (
            daily_budget % total_tasks
        )

        for index, task in enumerate(tasks):

            duration = base_minutes

            if index < remainder:
                duration += 1

            task.duration_minutes = max(
                duration,
                1,
            )

        print(
            "Agent: One-day study budget enforced."
        )

        print(
            f"Agent: {total_tasks} topics "
            f"fit into {daily_budget} minutes."
        )

        return tasks

    # ========================================================
    # NORMAL MULTI-DAY MODE
    # ========================================================

    tasks_by_date = {}

    for task in tasks:

        task_date = task.scheduled_date

        if task_date not in tasks_by_date:

            tasks_by_date[task_date] = []

        tasks_by_date[task_date].append(
            task
        )

    # ========================================================
    # PROCESS EACH DAY
    # ========================================================

    for task_date, day_tasks in tasks_by_date.items():

        if not day_tasks:
            continue

        total_tasks = len(day_tasks)

        total_duration = sum(
            task.duration_minutes
            for task in day_tasks
        )

        # ----------------------------------------------------
        # Already within daily budget
        # ----------------------------------------------------

        if total_duration <= daily_budget:
            continue

        print(
            f"Agent: {task_date} has "
            f"{total_duration} minutes."
        )

        print(
            f"Agent: Reducing to "
            f"{daily_budget} minutes."
        )

        # ----------------------------------------------------
        # Divide time between tasks
        # ----------------------------------------------------

        base_minutes = (
            daily_budget // total_tasks
        )

        remainder = (
            daily_budget % total_tasks
        )

        for index, task in enumerate(day_tasks):

            duration = base_minutes

            if index < remainder:
                duration += 1

            task.duration_minutes = max(
                duration,
                1,
            )

    print(
        "Agent: Daily study budget enforced."
    )

    return tasks


# ============================================================
# NODE 2: GENERATE STUDY SCHEDULE
# ============================================================

def generate_schedule(state: PlannerState):
    """
    Generate the personalized study schedule.
    """

    # ========================================================
    # TEST MODE
    # ========================================================

    if state.get("force_replan_test", False):

        print(
            "Agent: Using intentionally overloaded "
            "test schedule..."
        )

        return {
            "study_plan": state["study_plan"],

            "agent_events": [
                "Loaded intentionally invalid test plan"
            ],
        }

    # --------------------------------------------------------
    # Safety check
    # --------------------------------------------------------

    print("Agent: Generating study schedule...")

    goal_analysis = state.get("goal_analysis")

    if goal_analysis is None:

        raise ValueError(
            "Goal analysis is missing from the agent state. "
            "The analyze_goal node did not produce "
            "goal_analysis."
        )

    # --------------------------------------------------------
    # Calculate available study time
    # --------------------------------------------------------

    available_minutes = calculate_available_minutes(
        state["daily_hours"]
    )

    # --------------------------------------------------------
    # Build prompt
    # --------------------------------------------------------

    prompt = PLAN_GENERATION_PROMPT.format(
        user_goal=state["user_goal"],
        exam_date=state["exam_date"],
        daily_hours=state["daily_hours"],
        current_level=state["current_level"],
        weak_topics=", ".join(
            state.get("weak_topics", [])
        ),

        goal_analysis=(
            goal_analysis.model_dump_json()
        ),
    )

    # --------------------------------------------------------
    # Ask Gemini for structured study plan
    # --------------------------------------------------------

    structured_llm = llm.with_structured_output(
        StudyPlanOutput
    )

    result = structured_llm.invoke(prompt)

    print("Agent: Study schedule generated.")

    # --------------------------------------------------------
    # Enforce student's daily study-hour limit
    # --------------------------------------------------------
    tasks = result.tasks or []

    result.tasks = enforce_daily_budget(
        tasks=result.tasks,
        daily_hours=state["daily_hours"],
        exam_date=state["exam_date"],
    )

    result.tasks = tasks

    print(
        "Agent: Daily study budget enforced."
    )

    return {
        "study_plan": result,
        "agent_events": [
            (
                f"Calculated {available_minutes} "
                "available minutes per day"
            ),
            "Generated personalized study schedule",
            "Daily study budget enforced.",
        ],
    }


# ============================================================
# NODE 3: VALIDATE STUDY PLAN
# ============================================================

def validate_plan(state: PlannerState):
    """
    Validate the generated study plan.

    Checks:
    1. Daily study workload
    2. Task duration
    3. Deadline
    4. Basic plan quality
    """

    print("Agent: Validating study plan...")

    plan = state["study_plan"]
    available_minutes = calculate_available_minutes(
        state["daily_hours"]
    )
    exam_date = state["exam_date"]
    daily_minutes = {}
    errors = []

    for task in plan.tasks:

        day = str(task.scheduled_date)

        if task.duration_minutes <= 0:
            errors.append(
                f"{task.title}: task duration must be greater than 0 minutes."
            )

        if task.duration_minutes > 240:
            errors.append(
                f"{task.title}: task duration exceeds "
                    "the 240-minute maximum."
            )

        if day > exam_date:
            errors.append(
                f"{task.title}: scheduled after "
                f"the exam date ({exam_date})."
            )

        # ----------------------------------------------------
        # Add to daily workload
        # ----------------------------------------------------

        if day not in daily_minutes:
            daily_minutes[day] = 0

        daily_minutes[day] += (task.duration_minutes)

    # ========================================================
    # CHECK DAILY WORKLOAD
    # ========================================================

    # Check every day.
    for day, minutes in daily_minutes.items():

        if minutes > available_minutes:

            errors.append(
                f"{day}: {minutes} minutes scheduled "
                f"but only {available_minutes} "
                "minutes available."
            )

    plan_is_valid = len(errors) == 0

    if plan_is_valid:
        event = (
            "Study plan passed validation"
        )
    else:
        event = (
            "Study plan requires adjustment"
        )
    print(
        f"Agent: Plan valid = {plan_is_valid}"
    )

    if errors:
        for error in errors:
            print(
                f"  Validation error: {error}"
            )

    return {
        "validation_errors": errors,
        "plan_valid": plan_is_valid,
        "agent_events": [
            event
        ],
    }

# ============================================================
# NODE 4: REPLAN
# ============================================================

def replan_schedule(state: PlannerState):
    """
    Rebuild the study plan when validation fails.
    """
    print("Agent: Replanning study schedule...")

    # --------------------------------------------------------
    # Get current replanning attempt
    # --------------------------------------------------------

    current_replan_count = state.get(
        "replan_count",
        0,
    )

    next_replan_count = (
        current_replan_count + 1
    )
    goal_analysis = state["goal_analysis"]
    previous_plan = state["study_plan"]
    prompt = REPLAN_PROMPT.format(
        user_goal=state["user_goal"],

        exam_date=state["exam_date"],

        daily_hours=state["daily_hours"],

        current_level=state["current_level"],

        weak_topics=", ".join(
            state.get(
                "weak_topics",
                [],
            )
        ),

        goal_analysis=(
            goal_analysis.model_dump_json()
        ),

        previous_plan=(
            previous_plan.model_dump_json()
        ),

        validation_errors="\n".join(
            state.get(
                "validation_errors",
                [],
            )
        ),

        replan_count=next_replan_count,
    )

    # --------------------------------------------------------
    # Ask Gemini for a corrected plan
    # --------------------------------------------------------

    structured_llm = llm.with_structured_output(
        StudyPlanOutput
    )

    result = structured_llm.invoke(prompt)

    # --------------------------------------------------------
    # Enforce daily study budget after replanning
    # --------------------------------------------------------

    result.tasks = enforce_daily_budget(
        tasks=result.tasks,
        daily_hours=state["daily_hours"],
        exam_date=state["exam_date"],
    )

    print(
        "Agent: Daily study budget enforced after replanning."
    )

    print(
        f"Agent: Replanning completed "
        f"(attempt {next_replan_count})"
    )

    # --------------------------------------------------------
    # Return updated state
    # --------------------------------------------------------

    return {
        "study_plan": result,

        "replan_count": next_replan_count,

        "agent_events": [
            "Detected an overloaded schedule",

            (
                "Replanned study schedule "
                f"(attempt {next_replan_count})"
            ),
        ],
    }


# ============================================================
# NODE 5: SAVE PLAN TO DATABASE
# ============================================================

def save_plan(state: PlannerState):
    """
    Save the final validated study plan
    into the database.
    """

    print(
        "Agent: Saving study plan to datbase..."
    )

    db = SessionLocal()

    try:
        plan_id = save_generated_plan(
            db=db,
            plan=state["study_plan"],
            goal=state["user_goal"],
            exam_date=state["exam_date"],
            daily_hours=state["daily_hours"],
        )
        print(
            f"Agent: Study plan saved"
            f"with ID {plan_id}"
        )

        return {
            "plan_id": plan_id,
            "agent_events": [
                (
                    f"Study plan saved to database "
                    f"(plan_id={plan_id})"
                )
            ],
        }
    finally:
        db.close()