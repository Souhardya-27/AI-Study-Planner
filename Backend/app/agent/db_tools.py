# from datetime import date
# from typing import Optional

# from sqlalchemy.orm import Session

# from app.database.models import (
#     StudyPlan,
#     Task,
#     AgentEvent,
# )

# # ============================================================
# # CREATE STUDY PLAN
# # ============================================================

# def create_study_plan(
#     db: Session,
#     title: str,
#     goal: str,
#     duration_days: int,
#     exam_date: date,
#     daily_hours: float,
# ) -> StudyPlan:
#     """
#     Create and save a new study plan.

#     Parameters:
#         db:
#             SQLAlchemy database session.

#         title:
#             Name of the study plan.

#         goal:
#             Main objective of the study plan.

#         duration_days:
#             Number of days in the plan.

#         daily_hours:
#             Student's available study hours per day.
#     """

#     plan = StudyPlan(
#         title=title,
#         goal=goal,
#         duration_days=duration_days,
#         exam_date=exam_date,
#         daily_hours=daily_hours,
#     )

#     db.add(plan)

#     db.commit()

#     db.refresh(plan)

#     return plan


# # ============================================================
# # CREATE TASK
# # ============================================================

# def create_task(
#     db: Session,
#     plan_id: int,
#     title: str,
#     description: str,
#     scheduled_date: date,
#     duration_minutes: int,
#     priority: str = "medium",
# ) -> Task:
#     """
#     Create a task belonging to a study plan.
#     """

#     task = Task(
#         plan_id=plan_id,
#         title=title,
#         description=description,
#         scheduled_date=scheduled_date,
#         duration_minutes=duration_minutes,
#         priority=priority,
#         completed=False,
#     )

#     db.add(task)

#     db.commit()

#     db.refresh(task)

#     return task


# # ============================================================
# # GET TASKS
# # ============================================================

# def get_tasks(
#     db: Session,
#     plan_id: int,
#     scheduled_date: Optional[date] = None,
# ):
#     """
#     Retrieve tasks belonging to a study plan.

#     If scheduled_date is provided,
#     only tasks for that date are returned.
#     """

#     query = (
#         db.query(Task)
#         .filter(
#             Task.plan_id == plan_id
#         )
#     )

#     if scheduled_date is not None:

#         query = query.filter(
#             Task.scheduled_date == scheduled_date
#         )

#     return (
#         query
#         .order_by(
#             Task.scheduled_date
#         )
#         .all()  
#     )

# # ============================================================
# # COMPLETE TASK
# # ============================================================

# def complete_task(
#     db: Session,
#     task_id: int,
# ) -> Optional[Task]:

#     task = (
#         db.query(Task)
#         .filter(
#             Task.id == task_id
#         )
#         .first()
#     )

#     if task is None:
#         return None
#     task.completed = True

#     db.commit()
#     db.refresh(task)

#     return task

# # ============================================================
# # UNCOMPLETE TASK
# # ============================================================

# def uncomplete_task(
#     db: Session,
#     task_id: int,
# ) -> Optional[Task]:
#     """
#     Mark a previously completed task as incomplete.
#     """

#     task = (
#         db.query(Task)
#         .filter(
#             Task.id == task_id
#         )
#         .first()
#     )

#     if task is None:
#         return None

#     task.completed = False

#     db.commit()

#     db.refresh(task)

#     return task


# # ============================================================
# # GET PROGRESS
# # ============================================================

# def get_progress(
#     db: Session,
#     plan_id: int,
# ):
#     """
#     Calculate progress for a study plan.
#     """

#     tasks = get_tasks(
#         db=db,
#         plan_id=plan_id,
#     )

#     total_tasks = len(tasks)

#     completed_tasks = sum(
#         1
#         for task in tasks
#         if task.completed
#     )

#     remaining_tasks = (
#         total_tasks - completed_tasks
#     )

#     total_minutes = sum(
#         task.duration_minutes
#         for task in tasks
#     )

#     completed_minutes = sum(
#         task.duration_minutes
#         for task in tasks
#         if task.completed
#     )

#     remaining_minutes = (
#         total_minutes - completed_minutes
#     )

#     if total_tasks == 0:

#         percentage = 0.0

#     else:

#         percentage = (
#             completed_tasks
#             / total_tasks
#         ) * 100

#     return {
#         "total_tasks": total_tasks,

#         "completed_tasks": completed_tasks,

#         "remaining_tasks": remaining_tasks,

#         "total_minutes": total_minutes,

#         "completed_minutes": completed_minutes,

#         "remaining_minutes": remaining_minutes,

#         "completion_percentage": round(
#             percentage,
#             2,
#         ),
#     }


# # ============================================================
# # GET REMAINING TASKS
# # ============================================================

# def get_remaining_tasks(
#     db: Session,
#     plan_id: int,
# ):
#     """
#     Get all incomplete tasks for a study plan.
#     """

#     return (
#         db.query(Task)
#         .filter(
#             Task.plan_id == plan_id,
#             Task.completed == False,
#         )
#         .order_by(
#             Task.scheduled_date
#         )
#         .all()
#     )


# # ============================================================
# # SAVE AGENT EVENT
# # ============================================================

# def save_agent_event(
#     db: Session,
#     plan_id: int,
#     event_type: str,
#     message: str,
# ) -> AgentEvent:
#     """
#     Save an event generated by the AI agent.
#     """

#     event = AgentEvent(
#         plan_id=plan_id,
#         event_type=event_type,
#         message=message,
#     )

#     db.add(event)

#     db.commit()

#     db.refresh(event)

#     return event



from datetime import date
from typing import Optional

from sqlalchemy.orm import Session

from app.database.models import (
    StudyPlan,
    Task,
    AgentEvent,
)


# ============================================================
# CREATE STUDY PLAN
# ============================================================

def create_study_plan(
    db: Session,
    title: str,
    goal: str,
    duration_days: int,
    exam_date: date,
    daily_hours: float,
) -> StudyPlan:
    """
    Create and save a new study plan.

    Parameters:
        db:
            SQLAlchemy database session.

        title:
            Name of the study plan.

        goal:
            Main objective of the study plan.

        duration_days:
            Number of days in the plan.

        exam_date:
            Date of the student's exam.

        daily_hours:
            Student's available study hours per day.
    """

    plan = StudyPlan(
        title=title,
        goal=goal,
        duration_days=duration_days,
        exam_date=exam_date,
        daily_hours=daily_hours,
    )

    db.add(plan)

    db.commit()

    db.refresh(plan)

    return plan


# ============================================================
# CREATE TASK
# ============================================================

def create_task(
    db: Session,
    plan_id: int,
    title: str,
    description: str,
    scheduled_date: date,
    duration_minutes: int,
    priority: str = "medium",
) -> Task:
    """
    Create a task belonging to a study plan.
    """

    task = Task(
        plan_id=plan_id,
        title=title,
        description=description,
        scheduled_date=scheduled_date,
        duration_minutes=duration_minutes,
        priority=priority,
        completed=False,
    )

    db.add(task)

    db.commit()

    db.refresh(task)

    return task


# ============================================================
# GET TASKS
# ============================================================

def get_tasks(
    db: Session,
    plan_id: int,
    scheduled_date: Optional[date] = None,
):
    """
    Retrieve tasks belonging to a study plan.

    If scheduled_date is provided,
    only tasks for that date are returned.
    """

    query = (
        db.query(Task)
        .filter(
            Task.plan_id == plan_id
        )
    )

    if scheduled_date is not None:

        query = query.filter(
            Task.scheduled_date == scheduled_date
        )

    return (
        query
        .order_by(
            Task.scheduled_date,
            Task.id,
        )
        .all()
    )


# ============================================================
# COMPLETE TASK
# ============================================================

def complete_task(
    db: Session,
    task_id: int,
) -> Optional[Task]:
    """
    Mark a task as completed.
    """

    task = (
        db.query(Task)
        .filter(
            Task.id == task_id
        )
        .first()
    )

    if task is None:
        return None

    task.completed = True

    db.commit()

    db.refresh(task)

    return task


# ============================================================
# UNCOMPLETE TASK
# ============================================================

def uncomplete_task(
    db: Session,
    task_id: int,
) -> Optional[Task]:
    """
    Mark a previously completed task as incomplete.
    """

    task = (
        db.query(Task)
        .filter(
            Task.id == task_id
        )
        .first()
    )

    if task is None:
        return None

    task.completed = False

    db.commit()

    db.refresh(task)

    return task


# ============================================================
# GET PROGRESS
# ============================================================

def get_progress(
    db: Session,
    plan_id: int,
):
    """
    Calculate progress for a study plan.

    Progress is calculated from:
        - total tasks
        - completed tasks
        - remaining tasks
        - total study minutes
        - completed study minutes
        - remaining study minutes
        - completion percentage
    """

    tasks = get_tasks(
        db=db,
        plan_id=plan_id,
    )

    # --------------------------------------------------------
    # TASK COUNTS
    # --------------------------------------------------------

    total_tasks = len(tasks)

    completed_tasks = sum(
        1
        for task in tasks
        if task.completed
    )

    remaining_tasks = (
        total_tasks - completed_tasks
    )

    # --------------------------------------------------------
    # STUDY TIME
    # --------------------------------------------------------

    total_minutes = sum(
        task.duration_minutes
        for task in tasks
    )

    completed_minutes = sum(
        task.duration_minutes
        for task in tasks
        if task.completed
    )

    remaining_minutes = (
        total_minutes - completed_minutes
    )

    # --------------------------------------------------------
    # COMPLETION PERCENTAGE
    # --------------------------------------------------------

    if total_tasks == 0:

        percentage = 0.0

    else:

        percentage = (
            completed_tasks
            / total_tasks
        ) * 100

    # --------------------------------------------------------
    # RETURN PROGRESS
    # --------------------------------------------------------

    return {
        "total_tasks": total_tasks,

        "completed_tasks": completed_tasks,

        "remaining_tasks": remaining_tasks,

        "total_minutes": total_minutes,

        "completed_minutes": completed_minutes,

        "remaining_minutes": remaining_minutes,

        "completion_percentage": round(
            percentage,
            2,
        ),
    }


# ============================================================
# GET REMAINING TASKS
# ============================================================

def get_remaining_tasks(
    db: Session,
    plan_id: int,
):
    """
    Get all incomplete tasks for a study plan.
    """

    return (
        db.query(Task)
        .filter(
            Task.plan_id == plan_id,
            Task.completed.is_(False),
        )
        .order_by(
            Task.scheduled_date,
            Task.id,
        )
        .all()
    )


# ============================================================
# SAVE AGENT EVENT
# ============================================================

def save_agent_event(
    db: Session,
    plan_id: int,
    event_type: str,
    message: str,
) -> AgentEvent:
    """
    Save an event generated by the AI agent.
    """

    event = AgentEvent(
        plan_id=plan_id,
        event_type=event_type,
        message=message,
    )

    db.add(event)

    db.commit()

    db.refresh(event)

    return event