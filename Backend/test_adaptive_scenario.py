from datetime import date, timedelta

from app.database.database import SessionLocal

from app.agent.db_tools import (
    create_study_plan,
    create_task,
)

from app.agent.adaptive_graph import (
    adaptive_graph,
)


# ============================================================
# CREATE TEST PLAN
# ============================================================

db = SessionLocal()

try:

    plan = create_study_plan(

        db=db,

        title="Adaptive Agent Test",

        goal=(
            "Test StudyPilot's ability to "
            "detect a student falling behind."
        ),

        duration_days=5,

        daily_hours=1.0,
    )

    # --------------------------------------------------------
    # OVERDUE TASK
    # --------------------------------------------------------

    create_task(

        db=db,

        plan_id=plan.id,

        title="Normalization",

        description=(
            "Study normalization and "
            "functional dependencies."
        ),

        scheduled_date=(
            date.today()
            - timedelta(days=2)
        ),

        duration_minutes=60,

        priority="high",
    )

    # --------------------------------------------------------
    # FUTURE TASK
    # --------------------------------------------------------

    create_task(

        db=db,

        plan_id=plan.id,

        title="Transactions",

        description=(
            "Study ACID properties "
            "and serializability."
        ),

        scheduled_date=(
            date.today()
            + timedelta(days=1)
        ),

        duration_minutes=60,

        priority="high",
    )

    plan_id = plan.id

finally:

    db.close()


# ============================================================
# RUN ADAPTIVE AGENT
# ============================================================

state = {

    "plan_id": plan_id,

    "user_goal": (
        "Prepare for a DBMS exam."
    ),

    "exam_date": "2026-08-20",

    "daily_hours": 1.0,

    "current_level": "intermediate",

    "weak_topics": [
        "Normalization",
        "Transactions",
    ],

    "adaptive_replan_count": 0,

    "max_adaptive_replans": 3,

    "agent_events": [],
}


print("\n")
print("=" * 60)
print("ADAPTIVE AGENT SCENARIO TEST")
print("=" * 60)


result = adaptive_graph.invoke(
    state
)


print("\n")
print("=" * 60)
print("RESULT")
print("=" * 60)


print("\nPROGRESS:")

print(
    result.get(
        "progress_data"
    )
)


print("\nANALYSIS:")

print(
    result.get(
        "progress_analysis"
    )
)


print("\nVALID:")

print(
    result.get(
        "plan_valid"
    )
)

print("\nADAPTIVE REPLAN COUNT:")

print(
    result.get(
        "adaptive_replan_count",
        0,
    )
)

print("\nEVENTS:")

for event in result.get(
    "agent_events",
    [],
):

    print(
        f"  ✓ {event}"
    )