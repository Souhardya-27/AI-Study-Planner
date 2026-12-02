from datetime import date

from app.database.database import SessionLocal

from app.schemas.planner import (
    StudyPlanOutput,
    StudyTask,
)

from app.services.plan_services import (
    save_generated_plan,
)


# ============================================================
# TEST PLAN
# ============================================================

plan = StudyPlanOutput(

    title="DBMS AI Study Plan",

    summary=(
        "Personalized DBMS preparation plan."
    ),

    tasks=[

        StudyTask(
            title="Normalization",

            description=(
                "Study 1NF, 2NF, 3NF and BCNF."
            ),

            scheduled_date=date(
                2026,
                8,
                17,
            ),

            duration_minutes=60,

            priority="high",
        ),

        StudyTask(
            title="Transactions",

            description=(
                "Study ACID and serializability."
            ),

            scheduled_date=date(
                2026,
                8,
                18,
            ),

            duration_minutes=60,

            priority="high",
        ),

        StudyTask(
            title="SQL Practice",

            description=(
                "Practice JOINs and subqueries."
            ),

            scheduled_date=date(
                2026,
                8,
                19,
            ),

            duration_minutes=60,

            priority="medium",
        ),
    ],

    strategy=[
        "Prioritize weak topics."
    ],
)


# ============================================================
# DATABASE SESSION
# ============================================================

db = SessionLocal()


try:

    print("\n")
    print("=" * 60)
    print("STUDYPILOT PLAN PERSISTENCE TEST")
    print("=" * 60)

    plan_id = save_generated_plan(

        db=db,

        plan=plan,

        goal=(
            "Prepare for the DBMS examination."
        ),

        daily_hours=1.0,
    )

    print("\nPLAN SAVED SUCCESSFULLY!")

    print(
        f"Database Plan ID: {plan_id}"
    )

finally:

    db.close()