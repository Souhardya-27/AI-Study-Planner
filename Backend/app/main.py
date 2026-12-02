from fastapi import FastAPI
from app.database.database import Base, engine
from app.database import models
from app.api.plans import router as plans_router
from app.api.tasks import router as tasks_router
from fastapi.middleware.cors import CORSMiddleware
from app.api.ai_coach import router as ai_coach_router


Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="StudyPilot AI",
    description=(
        "AI-powered adaptive study planning system "
        "using Gemini and LangGraph."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================
# ROUTERS
# ============================================================

app.include_router(
    plans_router,
    prefix="/api/plans",
    tags=["Plans"],
)

app.include_router(
    tasks_router,
    prefix="/api/tasks",
    tags=["Tasks"]
)

app.include_router(
    ai_coach_router,
    prefix="/api/ai-coach",
    tags=["AI Coach"],
)

# ============================================================
# ROOT
# ============================================================


@app.get("/")
def root():
    return {
        "name": "StudyPilot AI",
        "message": (
            "AI Study Planner API is running."
        ),
        "version": "1.0.0",
    }

# ============================================================
# HEALTH CHECK
# ============================================================

@app.get("/health")
def health():
    return {
        "status": "healthy"
    }