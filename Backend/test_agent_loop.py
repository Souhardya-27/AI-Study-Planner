from pprint import pprint

from app.agent.graph import planner_graph
from app.schemas.planner import (
    GoalAnalysis,
    StudyPlanOutput,
    StudyTask,
)


# ============================================================
# INTENTIONALLY INVALID PLAN
# ============================================================

invalid_plan = StudyPlanOutput(

    title="Overloaded Test Plan",

    summary=(
        "This plan is intentionally overloaded "
        "to test autonomous replanning."
    ),

    tasks=[

        StudyTask(
            title="Normalization",
            description=(
                "Study normalization concepts."
            ),
            scheduled_date="2026-08-17",
            duration_minutes=120,
            priority="high",
        ),

        StudyTask(
            title="Transactions",
            description=(
                "Study transaction concepts."
            ),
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
# INITIAL STATE
# ============================================================

initial_state = {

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

    # Existing invalid plan.
    "study_plan": invalid_plan,

    "replan_count": 0,

    "max_replans": 3,

    "force_replan_test": True,

    "agent_events": [],
}


# ============================================================
# RUN COMPLETE LANGGRAPH WORKFLOW
# ============================================================

print("\n")
print("=" * 60)
print("STUDYPILOT AUTONOMOUS LOOP TEST")
print("=" * 60)

result = planner_graph.invoke(
    initial_state
)


# ============================================================
# RESULT
# ============================================================

print("\n")
print("=" * 60)
print("FINAL RESULT")
print("=" * 60)


print("\nVALID:")

print(
    result["plan_valid"]
)


print("\nREPLAN COUNT:")

print(
    result.get(
        "replan_count",
        0,
    )
)


print("\nVALIDATION ERRORS:")

pprint(
    result.get(
        "validation_errors",
        [],
    )
)


print("\nFINAL PLAN:")

pprint(
    result["study_plan"].model_dump()
)


print("\nAGENT EVENTS:")

for event in result.get(
    "agent_events",
    [],
):

    print(
        f"  ✓ {event}"
    )