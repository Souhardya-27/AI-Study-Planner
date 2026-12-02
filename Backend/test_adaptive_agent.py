from pprint import pprint

from app.agent.adaptive_graph import (
    adaptive_graph,
)


# ============================================================
# SELECT EXISTING PLAN
# ============================================================

PLAN_ID = 4


# ============================================================
# STATE
# ============================================================

state = {

    "plan_id": PLAN_ID,

    "user_goal": (
        "Prepare for a Database Management "
        "Systems exam."
    ),

    "exam_date": "2026-08-20",

    "daily_hours": 3.0,

    "current_level": "intermediate",

    "weak_topics": [
        "Normalization",
        "Transactions",
    ],

    "agent_events": [],
}


# ============================================================
# RUN
# ============================================================

print("\n")
print("=" * 60)
print("STUDYPILOT ADAPTIVE AGENT TEST")
print("=" * 60)


result = adaptive_graph.invoke(
    state
)


# ============================================================
# RESULT
# ============================================================

print("\n")
print("=" * 60)
print("ADAPTIVE RESULT")
print("=" * 60)


print("\nPROGRESS:")

pprint(
    result.get(
        "progress_data",
        {},
    )
)


print("\nPROGRESS ANALYSIS:")

pprint(
    result.get(
        "progress_analysis",
        {},
    )
)


print("\nPLAN VALID:")

print(
    result.get(
        "plan_valid"
    )
)


print("\nAGENT EVENTS:")

for event in result.get(
    "agent_events",
    [],
):

    print(
        f"  ✓ {event}"
    )


if result.get("study_plan"):

    print("\nNEW ADAPTIVE PLAN:")

    pprint(
        result[
            "study_plan"
        ].model_dump()
    )