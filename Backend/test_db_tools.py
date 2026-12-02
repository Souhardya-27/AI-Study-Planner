from datetime import date
from app.database.database import SessionLocal
from app.agent.db_tools import (
    create_study_plan,
    create_task,
    get_tasks,
    complete_task,
    get_progress,
    get_remaining_tasks,
    save_agent_event,
)


# ============================================================
# DATABASE SESSION
# ============================================================

db = SessionLocal()

try:
    print("\n")
    print("=" * 60)
    print("STUDYPILOT DATABASE TEST")
    print("=" * 60)

    # ========================================================
    # CREATE STUDY PLAN
    # ========================================================

    plan = create_study_plan(
        db=db,
        title="DBMS Exam Preparation",
        goal=(
            "Prepare thoroughly for the "
            "Database Management Systems exam."
        ),
        duration_days=6,
        daily_hours=3.0,
    )
    print("\nPLAN CREATED:")
    print(
        f"ID: {plan.id}"
    )
    print(
        f"Title: {plan.title}"
    )
    print(
        f"Goal: {plan.goal}"
    )
    print(
        f"Duration: {plan.duration_days} days"
    )
    print(
        f"Daily Hours: {plan.daily_hours}"
    )

    # ========================================================
    # CREATE TASK 1
    # ========================================================

    task1 = create_task(

        db=db,
        plan_id=plan.id,
        title="Normalization",
        description=(
            "Study 1NF, 2NF, 3NF and BCNF."
        ),
        scheduled_date=date(
            2026,
            8,
            17,
        ),
        duration_minutes=60,
        priority="high",
    )

    # ========================================================
    # CREATE TASK 2
    # ========================================================

    task2 = create_task(
        db=db,
        plan_id=plan.id,
        title="Transactions",
        description=(
            "Study ACID properties "
            "and serializability."
        ),
        scheduled_date=date(
            2026,
            8,
            18,
        ),
        duration_minutes=60,
        priority="high",
    )

    print("\nTASKS CREATED:")

    print(
        f"{task1.id}: "
        f"{task1.title} | "
        f"Completed = {task1.completed}"
    )

    print(
        f"{task2.id}: "
        f"{task2.title} | "
        f"Completed = {task2.completed}"
    )

    # ========================================================
    # GET ALL TASKS
    # ========================================================

    tasks = get_tasks(
        db=db,
        plan_id=plan.id,
    )

    print("\nALL TASKS:")

    for task in tasks:

        print(
            f"{task.id} | "
            f"{task.title} | "
            f"{task.duration_minutes} min | "
            f"{task.priority} | "
            f"completed={task.completed}"
        )

    # ========================================================
    # PROGRESS BEFORE COMPLETION
    # ========================================================

    progress = get_progress(
        db=db,
        plan_id=plan.id,
    )

    print("\nPROGRESS BEFORE COMPLETION:")

    print(progress)

    # ========================================================
    # COMPLETE TASK
    # ========================================================

    completed_task = complete_task(
        db=db,
        task_id=task1.id,
    )

    print("\nTASK COMPLETED:")

    print(
        f"{completed_task.title} "
        f"→ completed={completed_task.completed}"
    )

    # ========================================================
    # PROGRESS AFTER COMPLETION
    # ========================================================

    progress = get_progress(
        db=db,
        plan_id=plan.id,
    )

    print("\nPROGRESS AFTER COMPLETION:")
    print(progress)

    # ========================================================
    # GET REMAINING TASKS
    # ========================================================

    remaining_tasks = get_remaining_tasks(
        db=db,
        plan_id=plan.id,
    )

    print("\nREMAINING TASKS:")

    for task in remaining_tasks:

        print(
            f"{task.id} | "
            f"{task.title}"
        )

    # ========================================================
    # SAVE AGENT EVENT
    # ========================================================

    event = save_agent_event(

        db=db,
        plan_id=plan.id,
        event_type="progress",
        message=(
            "Student completed the "
            "Normalization task."
        ),
    )

    print("\nAGENT EVENT SAVED:")
    print(
        f"{event.event_type}: "
        f"{event.message}"
    )

finally:

    db.close()