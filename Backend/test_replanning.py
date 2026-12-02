from pprint import pprint

from app.agent.graph import planner_graph
from app.agent.nodes import replan_schedule
from app.schemas.planner import (
    GoalAnalysis,
    StudyPlanOutput,
    StudyTask,
)


# ============================================================
# FIRST: CREATE AN INTENTIONALLY OVERLOADED PLAN
# ============================================================

previous_plan = StudyPlanOutput(
    title="Overloaded DBMS Plan",

    summary=(
        "This plan is intentionally overloaded "
        "for testing the replanning system."
    ),

    tasks=[
        StudyTask(
            title="Normalization",
            description="Study normalization deeply.",
            scheduled_date="2026-08-17",
            duration_minutes=120,
            priority="high",
        ),

        StudyTask(
            title="Transactions",
            description="Study transactions and ACID.",
            scheduled_date="2026-08-17",
            duration_minutes=120,
            priority="high",
        ),
    ],

    strategy=[
        "Focus on weak topics."
    ],
)


# ============================================================
# GOAL ANALYSIS
# ============================================================

goal_analysis = GoalAnalysis(

    goal_summary=(
        "Prepare thoroughly for the DBMS examination."
    ),

    subject="Database Management Systems",

    topics=[
        "Normalization",
        "Transactions",
        "SQL",
        "Indexing",
        "Concurrency Control",
    ],

    difficulty="intermediate",

    priority_topics=[
        "Normalization",
        "Transactions",
    ],

    assumptions=[
        "Student has basic DBMS knowledge."
    ],
)


# ============================================================
# CREATE INVALID STATE
# ============================================================

state = {

    "user_goal": (
        "Prepare for a Database Management Systems exam."
    ),

    "exam_date": "2026-08-20",

    # Only 1 hour available.
    "daily_hours": 1.0,

    "current_level": "intermediate",

    "weak_topics": [
        "Normalization",
        "Transactions",
    ],

    "goal_analysis": goal_analysis,

    "study_plan": previous_plan,

    # INTENTIONALLY INVALID
    #
    # 240 minutes scheduled
    # 60 minutes available
    #
    "validation_errors": [
        (
            "2026-08-17: 240 minutes scheduled "
            "but only 60 minutes available."
        )
    ],

    "plan_valid": False,

    "replan_count": 0,

    "max_replans": 3,

    "agent_events": [],
}


# ============================================================
# TEST REPLANNING NODE DIRECTLY
# ============================================================

print("\n")
print("=" * 60)
print("STUDYPILOT REPLANNING NODE TEST")
print("=" * 60)

result = replan_schedule(state)


# ============================================================
# DISPLAY RESULT
# ============================================================

print("\nREPLAN COUNT:")

print(
    result["replan_count"]
)


print("\nNEW STUDY PLAN:")

pprint(
    result["study_plan"].model_dump()
)


print("\nAGENT EVENTS:")

for event in result["agent_events"]:

    print(
        f"  ✓ {event}"
    )