from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)

from sqlalchemy.orm import Session

from datetime import date

from app.database.database import SessionLocal

from app.database.models import StudyPlan

from app.agent.db_tools import get_tasks

from app.agent.coach import get_ai_coach_response

from app.schemas.coach import (
    CoachRequest,
    CoachResponse,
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
# AI COACH CHAT
# ============================================================

@router.post(
    "/chat",
    response_model=CoachResponse,
)

def chat_with_coach(

    request: CoachRequest,

    db: Session = Depends(get_db),

):


    # ========================================================
    # VERIFY PLAN
    # ========================================================

    plan = (
        db.query(StudyPlan)
        .filter(
            StudyPlan.id == request.plan_id
        )
        .first()
    )


    if plan is None:

        raise HTTPException(

            status_code=404,

            detail="Study plan not found.",

        )


    # ========================================================
    # GET TASKS
    # ========================================================

    tasks = get_tasks(

        db=db,

        plan_id=request.plan_id,

    )


    # ========================================================
    # TODAY
    # ========================================================

    today = date.today()


    # ========================================================
    # TOTAL TASKS
    # ========================================================

    total_tasks = len(tasks)


    # ========================================================
    # COMPLETED TASKS
    # ========================================================

    completed_tasks = sum(

        1

        for task in tasks

        if task.completed

    )


    # ========================================================
    # REMAINING TASKS
    # ========================================================

    remaining_tasks = sum(

        1

        for task in tasks

        if not task.completed

    )


    # ========================================================
    # MISSED TASKS
    # ========================================================

    missed_tasks = sum(

        1

        for task in tasks

        if (

            task.scheduled_date < today

            and not task.completed

        )

    )


    # ========================================================
    # COMPLETION PERCENTAGE
    # ========================================================

    if total_tasks > 0:

        completion_percentage = (

            completed_tasks / total_tasks

        ) * 100

    else:

        completion_percentage = 0


    # ========================================================
    # DAYS REMAINING
    # ========================================================

    days_remaining = (

        plan.exam_date - today

    ).days


    if days_remaining <= 0:

        days_remaining = 1


    # ========================================================
    # REMAINING STUDY TIME
    # ========================================================

    remaining_minutes = sum(

        task.duration_minutes

        for task in tasks

        if not task.completed

    )


    # ========================================================
    # REQUIRED DAILY TIME
    # ========================================================

    required_daily_minutes = (

        remaining_minutes / days_remaining

    )


    # ========================================================
    # AVAILABLE DAILY TIME
    # ========================================================

    available_daily_minutes = (

        plan.daily_hours * 60

    )


    # ========================================================
    # DETERMINE STATUS
    # ========================================================

    if missed_tasks > 0:

        status = "behind"


    elif (

        required_daily_minutes
        > available_daily_minutes

    ):

        status = "behind"


    else:

        status = "on_track"


    # ========================================================
    # STATUS DATA
    # ========================================================

    status_data = {

        "status": status,

        "completion_percentage": round(
            completion_percentage,
            2,
        ),

        "completed_tasks": completed_tasks,

        "total_tasks": total_tasks,

        "missed_tasks": missed_tasks,

        "remaining_tasks": remaining_tasks,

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

    }


    # ========================================================
    # AI COACH RESPONSE
    # ========================================================

    try:

        reply = get_ai_coach_response(

            student_message=request.message,

            plan=plan,

            status_data=status_data,

        )


        # ----------------------------------------------------
        # Ensure reply is always text
        # ----------------------------------------------------

        reply = str(reply).strip()


    except Exception as error:

        print(
            "AI Coach Error:",
            repr(error),
        )

        raise HTTPException(

            status_code=500,

            detail=(
                "AI Coach was unable to generate "
                "a response."
            ),

        )


    # ========================================================
    # RESPONSE
    # ========================================================

    return {

        "plan_id": request.plan_id,

        "reply": reply,

        "status": status_data["status"],

        "completion_percentage":
            status_data[
                "completion_percentage"
            ],

        "completed_tasks":
            completed_tasks,

        "total_tasks":
            total_tasks,

        "missed_tasks":
            missed_tasks,

        "remaining_tasks":
            remaining_tasks,

    }