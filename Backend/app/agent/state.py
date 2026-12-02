from typing import Annotated, TypedDict

from app.schemas.planner import (
    GoalAnalysis,
    StudyPlanOutput,
)

def add_agent_events(
    existing: list[str],
    new: list[str],
) -> list[str]:
    """
    Combine previous agent events with new events.
    """

    return existing + new

class PlannerState(TypedDict, total=False):

    user_goal: str
    exam_date: str
    daily_hours: float
    current_level: str
    weak_topics: list[str]

    # ========================================================
    # AI ANALYSIS
    # ========================================================

    goal_analysis: GoalAnalysis

    # ========================================================
    # GENERATED PLAN
    # ========================================================

    study_plan: StudyPlanOutput

    # ========================================================
    # REPLANNING
    # ========================================================

    validation_errors: list[str]
    plan_valid: bool

    # ========================================================
    # REPLANNING
    # ========================================================

    replan_count: int
    max_replans: int

    # ========================================================
    # DATABASE
    # ========================================================

    plan_id: int

    # ========================================================
    # PROGRESS
    # ========================================================

    progress_data: dict
    progress_analysis: dict

    # ========================================================
    # ADAPTIVE REPLANNING
    # ========================================================

    adaptive_replan_count: int
    max_adaptive_replans: int

    # ========================================================
    # TESTING
    # ========================================================

    force_replan_test: bool

    # ========================================================
    # AGENT ACTIVITY
    # ========================================================

    agent_events: Annotated[
        list[str],
        add_agent_events,
    ]