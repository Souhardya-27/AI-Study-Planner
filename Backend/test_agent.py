from pprint import pprint

from app.agent.graph import planner_graph


# ============================================================
# TEST INPUT
# ============================================================

initial_state = {

    "user_goal": (
        "I have a Database Management Systems "
        "exam and want to prepare properly."
    ),

    "exam_date": "2026-08-20",

    "daily_hours": 3.0,

    "current_level": "intermediate",

    "weak_topics": [
        "Normalization",
        "Transactions",
    ],

    # --------------------------------------------------------
    # Replanning configuration
    # --------------------------------------------------------

    "replan_count": 0,

    "max_replans": 3,

    # --------------------------------------------------------
    # Agent activity
    # --------------------------------------------------------

    "agent_events": [],
}


# ============================================================
# RUN AGENT
# ============================================================

result = planner_graph.invoke(
    initial_state
)


# ============================================================
# DISPLAY RESULT
# ============================================================

print("\n")
print("=" * 60)
print("STUDYPILOT AI RESULT")
print("=" * 60)


print("\nGOAL ANALYSIS:")

pprint(
    result["goal_analysis"].model_dump()
)


print("\nSTUDY PLAN:")

pprint(
    result["study_plan"].model_dump()
)


print("\nVALID:")

print(
    result["plan_valid"]
)


print("\nVALIDATION ERRORS:")

pprint(
    result.get(
        "validation_errors",
        [],
    )
)

print("\nDATABASE PLAN ID:")

print(
    result.get(
        "plan_id"
    )
)


print("\nREPLAN COUNT:")

print(
    result.get(
        "replan_count",
        0,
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