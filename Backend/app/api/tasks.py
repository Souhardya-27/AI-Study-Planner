from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)
from sqlalchemy.orm import Session
from app.database.database import SessionLocal
from app.database.models import Task
from app.agent.db_tools import (
    complete_task,
    uncomplete_task,
)

router = APIRouter()

# ============================================================
# DATABASE DEPENDENCY
# ============================================================

def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()

# ============================================================
# COMPLETE TASK
# ============================================================

@router.patch(
    "/{task_id}/complete",
)
def mark_task_complete(
    task_id: int,
    db: Session = Depends(get_db),
):
    task = complete_task(
        db=db,
        task_id=task_id,
    )

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found.",
        )

    return {
        "message": "Task completed.",
        "task_id": task.id,
        "completed": task.completed,
    }

# ============================================================
# UNCOMPLETE TASK
# ============================================================

@router.patch(
    "/{task_id}/undo",
)
def mark_task_incomplete(
    task_id: int,
    db: Session = Depends(get_db),
):
    task = uncomplete_task(
        db=db,
        task_id=task_id,
    )

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found.",
        )

    return {
        "message": "Task marked incomplete.",
        "task_id": task.id,
        "completed": task.completed,
    }