from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)
from sqlalchemy.orm import Session
from app.database.database import SessionLocal
from app.agent.adaptive_graph import adaptive_graph
from app.database.models import StudyPlan
from app.agent.graph import planner_graph
from datetime import date
from app.agent.db_tools import (
    get_tasks,
    get_progress,
)
from app.schemas.planner import (
    PlanResponse,
    TaskResponse,
    ProgressResponse,
    GeneratePlanRequest,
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
# GENERATE NEW STUDY PLAN
# ============================================================

@router.post("/")
def generate_plan(
    request: GeneratePlanRequest,
):
    """
    Generate a personalized study plan using
    the LangGraph + Gemini agent.
    """

    print("API: Generating new study plan...")

    # ========================================================
    # BUILD AGENT STATE
    # ========================================================

    initial_state = {
        "user_goal": request.user_goal,
        "exam_date": request.exam_date,
        "daily_hours": request.daily_hours,
        "current_level": request.current_level,
        "weak_topics": request.weak_topics,
        "replan_count": 0,
        "max_replans": 3,
        "agent_events": [],
    }

    # ========================================================
    # RUN LANGGRAPH
    # ========================================================

    try:
        result = planner_graph.invoke(
            initial_state
        )

    except Exception as e:
        print(
            f"API: Study plan generation failed: {e}"
        )

        raise HTTPException(
            status_code=500,
            detail=str(e),
        )

    # ========================================================
    # CHECK VALIDATION
    # ========================================================

    if not result.get(
        "plan_valid",
        False,
    ):
        raise HTTPException(
            status_code=500,
            detail={
                "message": "Generated study plan is invalid.",
                "validation_errors": result.get(
                    "validation_errors",
                    [],
                ),
            },
        )

    # ========================================================
    # GET DATABASE PLAN ID
    # ========================================================

    plan_id = result.get(
        "plan_id"
    )

    if plan_id is None:

        raise HTTPException(
            status_code=500,
            detail=(
                "Study plan was generated but "
                "was not saved to the database."
            ),
        )

    # ========================================================
    # RESPONSE
    # ========================================================

    print(
        f"API: Study plan generated successfully. "
        f"Plan ID = {plan_id}"
    )

    return {
        "message": (
            "Study plan generated successfully."
        ),
        "plan_id": plan_id,
        "goal_analysis": (
            result.get(
                "goal_analysis"
            ).model_dump()
            if result.get("goal_analysis")
            else None
        ),
        "study_plan": (
            result.get(
                "study_plan"
            ).model_dump()
            if result.get("study_plan")
            else None
        ),
        "validation_errors": result.get(
            "validation_errors",
            [],
        ),
        "replan_count": result.get(
            "replan_count",
            0,
        ),
        "agent_events": result.get(
            "agent_events",
            [],
        ),
    }

# ============================================================
# ADAPT STUDY PLAN
# ============================================================

@router.post(
    "/{plan_id}/adapt",
)

def adapt_plan(
    plan_id: int,
    db: Session = Depends(get_db)
):
    """
    Analyze the student's current progress and,
    if necessary, generate an adaptive study plan.
    """

    # ========================================================
    # VERIFY PLAN EXISTS
    # ========================================================

    plan = (
        db.query(StudyPlan).filter(StudyPlan.id == plan_id).first()
    )

    if plan is None:
        raise HTTPException(
            status_code=404,
            detail="Study plan not found",
        )

    # ========================================================
    # GET CURRENT STUDY DATA
    # ========================================================

    tasks = get_tasks(
        db = db,
        plan_id=plan_id,
    )

    progress = get_progress(
        db=db,
        plan_id=plan_id,
    )

    # ========================================================
    # BUILD MISSED TASK LIST
    # ========================================================

    today = date.today()

    missed_tasks = [
        {
            "id": task.id,
            "title": task.title,
            "description": task.description,
            "scheduled_date": str(
                task.scheduled_date
            ),
            "duration_minutes": task.duration_minutes,
        }
        for task in tasks
        if (
            task.scheduled_date < today
            and not task.completed
        )
    ]

    # ========================================================
    # BUILD REMAINING TASK LIST
    # ========================================================

    remaining_tasks = [
        {
            "id": task.id,
            "title": task.title,
            "description": task.description,
            "scheduled_date": str(
                task.scheduled_date
            ),
            "duration_minutes": task.duration_minutes,
        }
        for task in tasks
        if not task.completed
    ]

    # ========================================================
    # BUILD COMPLETED TASK LIST
    # ========================================================

    completed_tasks = [
        {
            "id": task.id,
            "title": task.title,
            "description": task.description,
            "scheduled_date": str(
                task.scheduled_date
            ),
            "duration_minutes": task.duration_minutes,
        }
        for task in tasks
        if task.completed
    ]

    # ========================================================
    # BUILD ADAPTIVE AGENT STATE
    # ========================================================

    initial_state = {
        "plan_id": plan_id,
        "user_goal": plan.goal,
        "exam_date": str(plan.exam_date),
        "daily_hours": plan.daily_hours,
        "current_level": "intermediate",
        "weak_topics": [],
        "completed_tasks": completed_tasks,
        "remaining_tasks": remaining_tasks,
        "missed_tasks": missed_tasks,
        "completion_percentage": progress[
            "completion_percentage"
        ],
        # ----------------------------------------------------
        # STATUS / EXPECTED PROGRESS
        # ----------------------------------------------------

        "total_tasks": len(tasks),

        "completed_task_count": len(
            completed_tasks
        ),

        "remaining_task_count": len(
            remaining_tasks
        ),

        "missed_task_count": len(
            missed_tasks
        ),

        "adaptive_replan_count": 0,

        "max_adaptive_replans": 3,

        "agent_events": [],
    }

    # ========================================================
    # RUN ADAPTIVE AGENT
    # ========================================================

    result = adaptive_graph.invoke(
        initial_state
    )

    # ========================================================
    # CHECK RESULT
    # ========================================================

    progress_analysis = result.get(
        "progress_analysis",
        {},
    )

    # --------------------------------------------------------
    # Student is already on track
    # --------------------------------------------------------

    if(
        progress_analysis.get("status")!="behind"
    ):

        current_tasks = get_tasks(
            db=db,
            plan_id=plan_id,
        )

        current_progress = get_progress(
            db=db,
            plan_id=plan_id,
        )

        return {

            "message": (
                "No adaptation was necessary."
            ),
            "plan_id": plan_id,
            "progress": current_progress,
            "analysis": progress_analysis,
            "adapted": False,
            "tasks": current_tasks,
            "agent_events": result.get(
                "agent_events",
                [],
            ),
        }

    # --------------------------------------------------------
    # Adaptive plan generated
    # --------------------------------------------------------

    if result.get(
        "plan_valid",
        False,
    ):
        # ========================================================
        # GET UPDATED TASKS
        # ========================================================

        updated_tasks = get_tasks(
            db=db,
            plan_id=plan_id,
        )

        # ========================================================
        # GET UPDATED PROGRESS
        # ========================================================

        updated_progress = get_progress(
            db=db,
            plan_id=plan_id,
        )

        return {
            "message": (
                "Study plan adapted successfully."
            ),
            "plan_id": plan_id,
            "progress": updated_progress,
            "analysis": progress_analysis,
            "adapted": True,
            "adaptive_replan_count": result.get(
                "adaptive_replan_count",
                0,
            ),
            "tasks": updated_tasks,
            "agent_events": result.get(
                "agent_events",
                [],
            ),
        }

    # --------------------------------------------------------
    # Adaptive generation failed
    # --------------------------------------------------------

    raise HTTPException(
        status_code=500,
        detail={
            "message": (
                "Adaptive planning failed."
            ),
            "validation_errors": result.get(
                "validation_errors",
                [],
            ),
        },
    )

# ============================================================
# CHECK STUDY STATUS
# ============================================================

@router.get(
    "/{plan_id}/status",
)
def get_plan_status(
    plan_id: int,
    db: Session = Depends(get_db),
):
    """
    Check whether the student is on track or behind.
    """

    # --------------------------------------------------------
    # VERIFY PLAN
    # --------------------------------------------------------

    plan = (
        db.query(StudyPlan)
        .filter(
            StudyPlan.id == plan_id
        )
        .first()
    )

    if plan is None:
        raise HTTPException(
            status_code=404,
            detail="Study plan not found.",
        )

    # --------------------------------------------------------
    # GET TASKS
    # --------------------------------------------------------

    tasks = get_tasks(
        db=db,
        plan_id=plan_id,
    )

    # --------------------------------------------------------
    # TODAY
    # --------------------------------------------------------

    today = date.today()

    # --------------------------------------------------------
    # MISSED TASKS
    # --------------------------------------------------------

    missed_tasks = [
        task
        for task in tasks
        if (
            task.scheduled_date < today
            and not task.completed
        )
    ]

    # --------------------------------------------------------
    # TODAY'S TASKS
    # --------------------------------------------------------

    today_tasks = [
        task
        for task in tasks
        if task.scheduled_date == today
    ]

    # --------------------------------------------------------
    # TODAY'S COMPLETION
    # --------------------------------------------------------

    today_total = len(today_tasks)

    today_completed = sum(
        1
        for task in today_tasks
        if task.completed
    )

    # --------------------------------------------------------
    # STATUS
    # --------------------------------------------------------

    remaining_tasks = [
        task
        for task in tasks
        if not task.completed
    ]

    remaining_minutes = sum(
        task.duration_minutes
        for task in remaining_tasks
    )

    # --------------------------------------------------------
    # Calculate days remaining
    # --------------------------------------------------------

    days_remaining = (
        plan.exam_date - today
    ).days

    if days_remaining <= 1:
        days_remaining = 1

    # --------------------------------------------------------
    # Calculate required study time per day
    # --------------------------------------------------------

    required_daily_minutes = (
        remaining_minutes
        / days_remaining
    )

    available_daily_minutes = (
        plan.daily_hours * 60
    )

    # --------------------------------------------------------
    # Determine whether the student is behind
    # --------------------------------------------------------

    # ========================================================
    # OVERALL PROGRESS
    # ========================================================

    progress = get_progress(
        db=db,
        plan_id=plan_id,
    )

    completion_percentage = (
        progress["completion_percentage"]
    )

    # ========================================================
    # EXPECTED PROGRESS
    # ========================================================

    total_tasks = len(tasks)

    completed_tasks = sum(
        1
        for task in tasks
        if task.completed
    )

    # --------------------------------------------------------
    # Calculate how many tasks should have been completed
    # based on scheduled dates.
    # --------------------------------------------------------

    past_and_today_tasks = [
        task
        for task in tasks
        if task.scheduled_date <= today
    ]

    expected_tasks = len(
        past_and_today_tasks
    )

    if expected_tasks > 0:
        expected_completion_percentage = (
            expected_tasks / total_tasks
        ) * 100

    else:
        expected_completion_percentage = 0

    # ========================================================
    # DETERMINE STATUS
    # ========================================================

    if missed_tasks:
        status = "behind"
    elif (
        expected_completion_percentage > 0
        and completion_percentage
        < expected_completion_percentage
    ):
        status = "behind"
    elif (
        required_daily_minutes
        > available_daily_minutes
    ):
        status = "behind"
    else:
        status = "on_track"

    # --------------------------------------------------------
    # RESPONSE
    # --------------------------------------------------------

    return {
        "plan_id": plan_id,
        "status": status,
        "missed_tasks": len(
            missed_tasks
        ),
        "today_tasks": today_total,
        "today_completed": today_completed,
        "completed_tasks": completed_tasks,
        "total_tasks": total_tasks,
        "completion_percentage": round(
            completion_percentage,
            2,
        ),
        "expected_completion_percentage": round(
            expected_completion_percentage,
            2,
        ),
        # ========================================================
        # ADAPTIVE PLANNING DATA
        # ========================================================
        "remaining_tasks": len(
            remaining_tasks
        ),
        "days_remaining": days_remaining,
        "remaining_minutes": remaining_minutes,
        "required_daily_minutes": round(
            required_daily_minutes,
            2,
        ),
        "available_daily_minutes": round(
            available_daily_minutes,
            2,
        ),
        "message": (
            "Your progress is behind the expected schedule."
            if status == "behind"
            else
            "You are currently on track."
        ),
    }

# ============================================================
# GET PLAN
# ============================================================
@router.get(
    "/{plan_id}",
    response_model = PlanResponse,
)

def get_plan(
    plan_id: int,
    db: Session = Depends(get_db)
):
    plan = (
        db.query(StudyPlan).filter(StudyPlan.id == plan_id).first()
    )

    if plan is None:

        raise HTTPException(
            status_code=404,
            detail="Study plan not found.",
        )

    return plan


# ============================================================
# GET PLAN TASKS
# ============================================================

@router.get(
    "/{plan_id}/tasks",
    response_model=list[TaskResponse],
)
def get_plan_tasks(
    plan_id: int,
    db: Session = Depends(get_db),
):
    plan = (
        db.query(StudyPlan).filter(StudyPlan.id == plan_id).first()
    )

    if plan is None:

        raise HTTPException(
            status_code=404,
            detail="Study plan not found.",
        )

    return get_tasks(
        db=db,
        plan_id=plan_id,
    )


# ============================================================
# GET PLAN PROGRESS
# ============================================================

@router.get(
    "/{plan_id}/progress",
    response_model=ProgressResponse,
)
def get_plan_progress(
    plan_id: int,
    db: Session = Depends(get_db),
):

    plan = (
        db.query(StudyPlan)
        .filter(
            StudyPlan.id == plan_id
        )
        .first()
    )

    if plan is None:
        raise HTTPException(
            status_code=404,
            detail="Study plan not found.",
        )

    return get_progress(
        db=db,
        plan_id=plan_id,
    )