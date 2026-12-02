from app.agent.db_tools import (
    get_remaining_tasks,
    save_agent_event,
)

from app.database.database import SessionLocal

from app.database.models import Task


# ============================================================
# APPLY ADAPTIVE PLAN
# ============================================================

def apply_adaptive_plan(
    plan_id: int,
    new_plan,
):
    """
    Apply an AI-generated adaptive plan to an
    existing study plan.

    Completed tasks remain untouched.

    Incomplete tasks are removed and replaced
    with the newly generated adaptive schedule.
    """

    db = SessionLocal()

    try:

        # ====================================================
        # GET CURRENT INCOMPLETE TASKS
        # ====================================================

        remaining_tasks = get_remaining_tasks(
            db=db,
            plan_id=plan_id,
        )

        print(
            f"Agent: Found "
            f"{len(remaining_tasks)} incomplete "
            f"tasks to replace."
        )

        # ====================================================
        # REMOVE OLD INCOMPLETE TASKS
        # ====================================================

        for task in remaining_tasks:

            db.delete(task)

        db.flush()

        print(
            "Agent: Old incomplete tasks removed."
        )

        # ====================================================
        # CREATE NEW ADAPTIVE TASKS
        # ====================================================

        created_count = 0

        for task in new_plan.tasks:

            new_task = Task(

                plan_id=plan_id,

                title=task.title,

                description=task.description,

                scheduled_date=(
                    task.scheduled_date
                ),

                duration_minutes=(
                    task.duration_minutes
                ),

                priority=task.priority,

                completed=False,
            )

            db.add(new_task)

            created_count += 1

        # ====================================================
        # FLUSH NEW TASKS
        # ====================================================

        db.flush()

        print(
            f"Agent: Created "
            f"{created_count} adaptive tasks."
        )

        # ====================================================
        # SAVE AGENT EVENT
        # ====================================================

        save_agent_event(
            db=db,

            plan_id=plan_id,

            event_type="adaptive_replan",

            message=(
                "Study plan was automatically "
                "adjusted based on student progress."
            ),
        )

        # ====================================================
        # FINAL COMMIT
        # ====================================================

        db.commit()

        print(
            "Agent: Adaptive plan successfully "
            "saved to database."
        )

        return True

    # ========================================================
    # ROLLBACK ON ERROR
    # ========================================================

    except Exception as error:

        db.rollback()

        print(
            "Agent: Failed to apply adaptive plan."
        )

        print(
            f"Error: {error}"
        )

        raise

    # ========================================================
    # CLOSE DATABASE
    # ========================================================

    finally:

        db.close()