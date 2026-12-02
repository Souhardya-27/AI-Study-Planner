# StudyPilot AI — Adaptive AI Study Planner

StudyPilot AI is an intelligent study-planning application that helps students organize exam preparation into a structured, manageable schedule. Instead of manually planning every study session, students can provide their learning goal, target date, daily availability, preparation level, and weak topics to generate a study plan.

The application brings study planning, task tracking, progress monitoring, adaptive re-planning, and study support together in one workspace. Its goal is to help students stay organized, understand their progress, and adjust their study schedule when they fall behind.

## Features

**AI Study Plan Generation:** Create a study schedule based on a study goal, target exam or completion date, available daily study hours, current preparation level, and optional weak topics.

**Dashboard:** View the active study plan, tasks, progress, plan status, and scheduled study activities.

**Task Tracking:** Mark study tasks as completed or undo completion, with progress information updated through the backend.

**Adaptive Re-planning:** Request an updated plan when preparation progress or schedule status indicates that the current plan needs adjustment.

**AI Study Coach:** Get study-related guidance through the AI Coach feature.

**Pomodoro Focus Timer:** Use a focus timer to structure study sessions.

**Personalized Settings:** Configure display name, daily study target, preparation level, AI Coach response style, active plan, and UI sound effects.

## How It Works

### 1. Generate a Study Plan

The student enters a study goal, target date, daily study hours, preparation level, and optionally weak topics. The frontend sends this information to the FastAPI backend through the plan-generation endpoint:

`POST /api/plans/`

The backend processes the request and returns the generated plan and its plan ID.

### 2. Load the Active Plan

After a plan is generated or selected, the frontend saves the active plan ID and requests the corresponding plan information. The dashboard loads plan details, tasks, progress, and status from the backend.

### 3. Track Study Tasks

Students interact with their scheduled tasks by marking them completed or undoing completion. The application updates task and progress information through the backend API.

### 4. Adapt the Study Schedule

The application can request adaptive re-planning through:

`POST /api/plans/{plan_id}/adapt`

The Dashboard also includes logic to request adaptation when the plan status indicates that the student is behind. A session-based guard is used to avoid repeatedly triggering automatic adaptation for the same plan during the same day.

### 5. Study and Review

The student can use the dashboard to review the plan and progress, use the AI Coach for study-related assistance, and use the Pomodoro timer to structure focused study sessions.

## Technology Stack

**Frontend:** React, Vite, JavaScript, React Router, Axios, and Lucide React icons.

**Backend:** Python and FastAPI.

**AI Workflow:** LangGraph was used in the study-planning workflow during development.

**AI Model Provider:** Gemini API. The project was configured to use Gemini rather than OpenAI.

## Requirements

Before running the application, install:

- Python, using a version compatible with the backend dependencies.
- Node.js and npm.
- A Gemini API key, if required by the backend's AI configuration.

Check the project's backend dependency and configuration files for the exact dependencies and environment-variable requirements.

## Run the Backend

Open a terminal in the backend directory—the directory containing the FastAPI application entry point.

Create a Python virtual environment if you do not already have one:

```powershell
python -m venv venv
```

Activate it on Windows:

```powershell
venv\Scripts\activate
```

Install dependencies using the project's dependency file. If the project uses `requirements.txt`, run:

```powershell
pip install -r requirements.txt
```

Configure the required environment variables, including the Gemini API key if needed. Follow the project's existing configuration and keep secrets out of Git.

If the FastAPI application is defined as `app` in `main.py`, and the terminal is currently in the directory containing `main.py`, start the backend with:

```powershell
uvicorn main:app --reload --port 8000
```

If the entry point or module location differs, use the corresponding command for the project.

The backend runs at:

`http://127.0.0.1:8000`

FastAPI API documentation is available at:

`http://127.0.0.1:8000/docs`

## Run the Frontend

Open a separate terminal in the `Frontend` directory.

Install frontend dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Use the frontend URL printed by Vite in the terminal. During development, this project has been run at:

`http://localhost:5174`

Vite may use another port if the current port is unavailable.

## Frontend–Backend Connection

The frontend API client in `Frontend/src/services/api.js` uses the backend base URL:

`http://127.0.0.1:8000`

The backend CORS middleware must allow the frontend's origin, including its port. The following origins were configured during this project's development:

- `http://localhost:5173`
- `http://127.0.0.1:5173`
- `http://localhost:5174`
- `http://127.0.0.1:5174`

If Vite runs on a different port, the corresponding origin must be permitted by the backend CORS configuration.

## API Endpoints Used by the Dashboard

Plan generation:

`POST /api/plans/`

Retrieve plan details:

`GET /api/plans/{plan_id}`

Retrieve plan tasks:

`GET /api/plans/{plan_id}/tasks`

Retrieve plan progress:

`GET /api/plans/{plan_id}/progress`

Retrieve plan status:

`GET /api/plans/{plan_id}/status`

Request adaptive re-planning:

`POST /api/plans/{plan_id}/adapt`

Mark a task as completed:

`PATCH /api/tasks/{task_id}/complete`

Undo task completion:

`PATCH /api/tasks/{task_id}/undo`

The complete API schema and any additional endpoints can be checked through the FastAPI documentation at `/docs`.

## Settings and Local Storage

The Settings page allows the student to configure the display name, active plan identifier, daily study target, preparation level, AI Coach response depth, and UI sound effects.

Frontend preferences and active-plan-related values are stored in browser local storage. Keys used in the frontend include `studypilot_settings`, `activePlanId`, `activePlanGoal`, and `userName`.

## Troubleshooting

**Study plan generation fails:** Confirm that the FastAPI server is running on port 8000 and that the API documentation at `http://127.0.0.1:8000/docs` loads. Check the browser's Console and Network tabs for the actual request error.

**CORS error:** Ensure that the exact frontend origin, including the port number, is included in the FastAPI CORS `allow_origins` configuration.

**Repeated backend request logs:** The dashboard fetches plan, task, progress, and status information. Repeated requests may be caused by frontend refresh triggers or event listeners. Check the dashboard's `useEffect` and refresh events if requests continue while the dashboard is idle.

**Stop a development server:** Press `Ctrl + C` in the terminal running that server.

## Security

- Do not commit API keys, passwords, or secret environment variables.
- Keep local environment files out of version control.
- Review configuration and security settings before exposing the application publicly.

## Possible Future Improvements

These are possible future directions, not claims about existing features:

- Authentication and multi-user support.
- Deployment and production configuration.
- More monitoring and logging.
- Additional progress analytics.
- Automated testing and CI/CD.

---

StudyPilot AI — A smarter, more structured approach to studying.