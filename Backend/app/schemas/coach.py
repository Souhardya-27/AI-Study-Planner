from pydantic import BaseModel


# ============================================================
# AI COACH REQUEST
# ============================================================

class CoachRequest(BaseModel):

    plan_id: int

    message: str


# ============================================================
# AI COACH RESPONSE
# ============================================================

class CoachResponse(BaseModel):

    plan_id: int

    reply: str

    status: str

    completion_percentage: float

    completed_tasks: int

    total_tasks: int

    missed_tasks: int

    remaining_tasks: int