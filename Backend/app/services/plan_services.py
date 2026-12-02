from datetime import date

from sqlalchemy.orm import Session

from app.agent.db_tools import (
    create_study_plan,
    create_task,
    save_agent_event,
)

from app.schemas.planner import StudyPlanOutput


# ============================================================
# SAVE GENERATED STUDY PLAN
# ============================================================

def save_generated_plan(
    db: Session,
    plan: StudyPlanOutput,
    goal: str,
    exam_date: date,
    daily_hours: float,
) -> int:
    """
    Convert the AI-generated StudyPlanOutput into
    persistent database records.

    Returns:
        The database ID of the created StudyPlan.
    """

    # ========================================================
    # VALIDATE PLAN
    # ========================================================

    if not plan.tasks:
        raise ValueError(
            "Cannot save an empty study plan."
        )

    # ========================================================
    # DETERMINE PLAN DURATION
    # ========================================================

    dates = [
        task.scheduled_date
        for task in plan.tasks
    ]

    start_date = min(dates)
    end_date = max(dates)

    duration_days = (
        end_date - start_date
    ).days + 1

    # ========================================================
    # CREATE STUDY PLAN
    # ========================================================
    if isinstance(exam_date, str):
        exam_date = date.fromisoformat(exam_date)

    db_plan = create_study_plan(
        db=db,
        title=plan.title,
        goal=goal,
        duration_days=duration_days,
        exam_date=exam_date,
        daily_hours=daily_hours,
    )

    # ========================================================
    # CREATE TASKS
    # ========================================================

    for task in plan.tasks:

        create_task(
            db=db,
            plan_id=db_plan.id,
            title=task.title,
            description=task.description,
            scheduled_date=task.scheduled_date,
            duration_minutes=task.duration_minutes,
            priority=task.priority,
        )

    # ========================================================
    # SAVE AGENT EVENT
    # ========================================================

    save_agent_event(
        db=db,
        plan_id=db_plan.id,
        event_type="plan_created",
        message=(
            f"Study plan '{plan.title}' "
            "was generated and saved."
        ),
    )

    # ========================================================
    # RETURN DATABASE PLAN ID
    # ========================================================

    return db_plan.id