import { useEffect, useRef, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Flame,
  CheckCircle2,
  Clock3,
  CalendarDays,
  Sparkles,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  RotateCw,
  PlusCircle,
  Timer,
  BookOpen,
  Target,
  Zap,
} from "lucide-react";
import api from "../services/api";
import sounds from "../utils/sound";
import triggerConfetti from "../utils/confetti";
import { showToast } from "../components/common/Toast";
import GeneratePlanModel from "../components/dashboard/GeneratePlanModel";
import PomodoroTimer from "../components/common/PomodoroTimer";

function getLocalDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeTask(task) {
  if (!task) return task;
  return {
    ...task,
    scheduled_date: task.scheduled_date
      ? String(task.scheduled_date).slice(0, 10)
      : null,
  };
}

function normalizeTasks(responseData) {
  if (Array.isArray(responseData)) return responseData.map(normalizeTask);
  if (responseData && Array.isArray(responseData.tasks))
    return responseData.tasks.map(normalizeTask);
  if (responseData && Array.isArray(responseData.data))
    return responseData.data.map(normalizeTask);
  if (responseData?.data && Array.isArray(responseData.data.tasks))
    return responseData.data.tasks.map(normalizeTask);
  return [];
}

export default function Dashboard() {
  const [plan, setPlan] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [progress, setProgress] = useState(null);
  const [studyStatus, setStudyStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [adapting, setAdapting] = useState(false);
  const [activeTab, setActiveTab] = useState("all"); // 'all' | 'pending' | 'completed'

  // Modals
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showPomodoro, setShowPomodoro] = useState(false);
  const [focusedTaskTitle, setFocusedTaskTitle] = useState("");

  const autoAdaptTriggered = useRef(false);
  const navigate = useNavigate();

  const [planId, setPlanId] = useState(
    Number(localStorage.getItem("activePlanId")) || null
  );

  const PLAN_ID = planId;

  const [userName, setUserName] = useState(
    localStorage.getItem("userName") || "Student"
  );

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [planRes, tasksRes, progressRes, statusRes] = await Promise.all([
        api.get(`/api/plans/${PLAN_ID}`).catch((e) => null),
        api.get(`/api/plans/${PLAN_ID}/tasks`).catch((e) => null),
        api.get(`/api/plans/${PLAN_ID}/progress`).catch((e) => null),
        api.get(`/api/plans/${PLAN_ID}/status`).catch((e) => null),
      ]);

      if (planRes?.data) {
        setPlan(planRes.data);

        if (planRes.data.goal) {
          const previousGoal = localStorage.getItem("activePlanGoal");

          localStorage.setItem("activePlanGoal", planRes.data.goal);

          // Dispatch event only when the goal actually changes
          if (previousGoal !== planRes.data.goal) {
            window.dispatchEvent(new Event("activePlanUpdated"));
          }
        }
      }

      if (tasksRes?.data) {
        setTasks(normalizeTasks(tasksRes.data));
      }

      if (progressRes?.data) {
        setProgress(progressRes.data);
      }

      if (statusRes?.data) {
        setStudyStatus(statusRes.data);

        const todayKey = getLocalDateKey();
        const adaptationKey = `autoAdapted_${PLAN_ID}_${todayKey}`;
        const alreadyAdaptedToday = sessionStorage.getItem(adaptationKey);

        if (
          statusRes.data.status === "behind" &&
          !autoAdaptTriggered.current &&
          !alreadyAdaptedToday
        ) {
          autoAdaptTriggered.current = true;
          sessionStorage.setItem(adaptationKey, "true");
          handleAdaptiveReplan(false);
        }
      }
    } catch (err) {
      console.error("Error loading dashboard data:", err);
      setError("Unable to connect to study plan backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    const handleRefresh = () => fetchDashboardData();
    window.addEventListener("refreshPlanData", handleRefresh);
    window.addEventListener("activePlanUpdated", handleRefresh);

    return () => {
      window.removeEventListener("refreshPlanData", handleRefresh);
      window.removeEventListener("activePlanUpdated", handleRefresh);
    };
  }, [PLAN_ID]);

  // Handle Manual/Auto Adaptive Re-plan
  const handleAdaptiveReplan = async (isManual = true) => {
    sounds.playClick();
    setAdapting(true);
    try {
      const res = await api.post(`/api/plans/${PLAN_ID}/adapt`);
      if (res.data?.adapted) {
        sounds.playSuccess();
        triggerConfetti(0.5, 0.3);
        showToast(
          res.data.message || "Plan re-balanced successfully by AI!",
          "success"
        );
      } else {
        showToast(
          res.data.message || "Your schedule is already well optimized.",
          "info"
        );
      }
      await fetchDashboardData();
    } catch (err) {
      console.error("Adaptive replan error:", err);
      showToast("Adaptive re-plan failed. Please try again.", "error");
    } finally {
      setAdapting(false);
    }
  };

  // Toggle Task Completion
  const handleToggleTask = async (task, e) => {
    e.stopPropagation();
    sounds.playClick();

    const isCompleting = !task.completed;
    const endpoint = isCompleting
      ? `/api/tasks/${task.id}/complete`
      : `/api/tasks/${task.id}/undo`;

    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, completed: isCompleting } : t))
    );

    if (isCompleting) {
      sounds.playSuccess();
      const rect = e.currentTarget.getBoundingClientRect();
      const originX = (rect.left + rect.width / 2) / window.innerWidth;
      const originY = (rect.top + rect.height / 2) / window.innerHeight;
      triggerConfetti(originX, originY);
      showToast(`Completed: ${task.title}`, "success");
    }

    try {
      await api.patch(endpoint);
      const [progRes, statRes] = await Promise.all([
        api.get(`/api/plans/${PLAN_ID}/progress`),
        api.get(`/api/plans/${PLAN_ID}/status`),
      ]);
      if (progRes.data) setProgress(progRes.data);
      if (statRes.data) setStudyStatus(statRes.data);
    } catch (err) {
      console.error("Task toggle error:", err);
      showToast("Failed to update task state on server.", "error");
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, completed: !isCompleting } : t
        )
      );
    }
  };

  const todayStr = getLocalDateKey();

  const todayTasks = useMemo(() => {
    return tasks.filter((t) => t.scheduled_date === todayStr);
  }, [tasks, todayStr]);

  const filteredTodayTasks = useMemo(() => {
    if (activeTab === "pending") return todayTasks.filter((t) => !t.completed);
    if (activeTab === "completed") return todayTasks.filter((t) => t.completed);
    return todayTasks;
  }, [todayTasks, activeTab]);

  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 17
      ? "Good afternoon"
      : "Good evening";

  const totalTasksCount = tasks.length;
  const completedTasksCount = tasks.filter((t) => t.completed).length;
  const completionPercent =
    totalTasksCount > 0
      ? Math.round((completedTasksCount / totalTasksCount) * 100)
      : progress?.completion_percentage || 0;

  const daysRemaining = studyStatus?.days_remaining ?? (
    plan?.exam_date
      ? Math.max(
          1,
          Math.round(
            (new Date(plan.exam_date).getTime() -
              new Date().setHours(0, 0, 0, 0)) /
              (1000 * 60 * 60 * 24)
          )
        )
      : 30
  );

  const todayMinutes = todayTasks.reduce(
    (acc, t) => acc + (t.duration_minutes || 60),
    0
  );
  const todayHours = (todayMinutes / 60).toFixed(1);

  return (
    <div className="dashboard-page">
      {showGenerateModal && (
        <GeneratePlanModel
          onClose={() => setShowGenerateModal(false)}
          onGenerated={(data) => {
            const newPlanId = data?.plan_id;

            if (newPlanId) {
              localStorage.setItem("activePlanId", String(newPlanId));
              setPlanId(newPlanId);
            }

            setShowGenerateModal(false);
          }}
        />
      )}

      {/* Pomodoro Timer Modal */}
      <PomodoroTimer
        isOpen={showPomodoro}
        onClose={() => setShowPomodoro(false)}
        currentTaskTitle={focusedTaskTitle}
      />

      {/* HERO GREETING BANNER */}
      <div
        className="glass-card"
        style={{
          background:
            "linear-gradient(135deg, rgba(37, 99, 235, 0.12) 0%, rgba(14, 165, 233, 0.06) 50%, rgba(16, 185, 129, 0.03) 100%)",
          borderColor: "rgba(37, 99, 235, 0.25)",
          marginBottom: "28px",
          padding: "28px 32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "20px",
        }}
      >
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 10px",
              borderRadius: "var(--radius-full)",
              background: "rgba(37, 99, 235, 0.18)",
              color: "var(--primary-light)",
              fontSize: "12px",
              fontWeight: "700",
              marginBottom: "10px",
            }}
          >
            <Sparkles size={13} />
            <span>AI Autonomous Engine Active</span>
          </div>

          <h1 style={{ fontSize: "28px", fontWeight: "800", color: "#ffffff", marginBottom: "6px" }}>
            {greeting}, {userName}! 👋
          </h1>

          <p style={{ fontSize: "14px", color: "var(--text-secondary)", maxWidth: "600px", lineHeight: "1.5" }}>
            {plan?.goal ? (
              <>
                Pursuing <strong style={{ color: "#35634B" }}>{plan.goal}</strong>. Target exam in{" "}
                <strong style={{ color: "var(--primary-light)" }}>{daysRemaining} days</strong>.
              </>
            ) : (
              "Welcome to StudyPilot AI. Let's conquer your academic milestones today."
            )}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            onClick={() => {
              sounds.playClick();
              setShowPomodoro(true);
            }}
            className="topbar-btn"
            style={{ padding: "10px 18px", background: "rgba(255, 255, 255, 0.08)" }}
          >
            <Timer size={17} style={{ color: "var(--primary-light)" }} />
            <span>Focus Timer</span>
          </button>

          <button
            onClick={() => {
              sounds.playClick();
              setShowGenerateModal(true);
            }}
            className="topbar-btn topbar-btn-primary"
            style={{ padding: "10px 20px" }}
          >
            <Sparkles size={17} />
            <span>Generate Plan</span>
          </button>
        </div>
      </div>

      {/* 4 KEY METRIC CARDS */}
      <div className="stats-grid-4">
        {/* Streak */}
        <div className="stat-metric-card">
          <div className="stat-card-top">
            <div className="stat-card-icon" style={{ background: "rgba(245, 158, 11, 0.15)", color: "var(--accent-amber)" }}>
              <Flame size={22} />
            </div>
            <span className="stat-card-badge" style={{ background: "rgba(245, 158, 11, 0.15)", color: "var(--accent-amber)" }}>
              🔥 Active
            </span>
          </div>
          <div className="stat-metric-value">4 Days</div>
          <div className="stat-metric-label">Daily Study Streak</div>
        </div>

        {/* Total Progress */}
        <div className="stat-metric-card">
          <div className="stat-card-top">
            <div className="stat-card-icon" style={{ background: "rgba(16, 185, 129, 0.15)", color: "var(--accent-emerald)" }}>
              <CheckCircle2 size={22} />
            </div>
            <span className="stat-card-badge" style={{ background: "rgba(16, 185, 129, 0.15)", color: "var(--accent-emerald)" }}>
              {completedTasksCount}/{totalTasksCount} Tasks
            </span>
          </div>
          <div className="stat-metric-value">{completionPercent}%</div>
          <div className="stat-metric-label">Overall Plan Completed</div>
        </div>

        {/* Days to Exam */}
        <div className="stat-metric-card">
          <div className="stat-card-top">
            <div className="stat-card-icon" style={{ background: "rgba(37, 99, 235, 0.15)", color: "var(--primary-light)" }}>
              <CalendarDays size={22} />
            </div>
            <span className="stat-card-badge" style={{ background: "rgba(37, 99, 235, 0.15)", color: "var(--primary-light)" }}>
              {plan?.exam_date || "Exam Target"}
            </span>
          </div>
          <div className="stat-metric-value">{daysRemaining} Days</div>
          <div className="stat-metric-label">Countdown to Exam</div>
        </div>

        {/* Today's Target */}
        <div className="stat-metric-card">
          <div className="stat-card-top">
            <div className="stat-card-icon" style={{ background: "rgba(14, 165, 233, 0.15)", color: "var(--accent-cyan)" }}>
              <Clock3 size={22} />
            </div>
            <span className="stat-card-badge" style={{ background: "rgba(14, 165, 233, 0.15)", color: "var(--accent-cyan)" }}>
              {todayTasks.length} Tasks
            </span>
          </div>
          <div className="stat-metric-value">{todayHours}h Load</div>
          <div className="stat-metric-label">Today's Study Allocation</div>
        </div>
      </div>

      {/* ADAPTIVE AI STATUS & SCHEDULE HEALTH DIAGNOSTIC */}
      <div className="adaptive-health-banner">
        <div className="adaptive-banner-left">
          <div
            className="adaptive-icon-badge"
            style={{
              background:
                studyStatus?.status === "behind"
                  ? "linear-gradient(135deg, #f43f5e, #e11d48)"
                  : "linear-gradient(135deg, #2563eb, #0284c7)",
            }}
          >
            {studyStatus?.status === "behind" ? (
              <AlertTriangle size={24} />
            ) : (
              <TrendingUp size={24} />
            )}
          </div>
          <div className="adaptive-banner-text">
            <h3>
              <span>AI Pacing Status:</span>
              <span
                style={{
                  color:
                    studyStatus?.status === "behind"
                      ? "var(--accent-rose)"
                      : "var(--accent-emerald)",
                }}
              >
                {studyStatus?.status === "behind"
                  ? "Schedule Needs Adjustment"
                  : "Optimally On Track"}
              </span>
            </h3>
            <p>
              {studyStatus?.message ||
                "Your learning trajectory matches your target milestones perfectly."}
            </p>
          </div>
        </div>

        <button
          onClick={() => handleAdaptiveReplan(true)}
          disabled={adapting}
          className="adaptive-replan-btn"
          style={{ opacity: adapting ? 0.7 : 1 }}
        >
          <RotateCw
            size={16}
            style={{
              animation: adapting ? "spin 1s linear infinite" : "none",
            }}
          />
          <span>{adapting ? "AI Re-balancing..." : "AI Re-balance Schedule"}</span>
        </button>
      </div>

      {/* MAIN TWO-COLUMN DASHBOARD GRID */}
      <div style={{ display: "grid", gridTemplateColumns: "1.8fr 1.2fr", gap: "24px" }}>
        {/* LEFT COLUMN: TODAY'S FOCUS TASKS */}
        <div className="glass-card">
          <div className="card-header-flex">
            <div className="card-title-group">
              <h2>
                <Target size={20} style={{ color: "var(--primary-light)" }} />
                <span>Today's Focus Tasks</span>
              </h2>
              <p>Execute your high-impact micro-sessions for today</p>
            </div>

            {/* Filter Tabs */}
            <div style={{ display: "flex", gap: "4px", background: "rgba(255, 255, 255, 0.04)", padding: "3px", borderRadius: "8px" }}>
              {[
                { id: "all", label: `All (${todayTasks.length})` },
                { id: "pending", label: `Pending (${todayTasks.filter((t) => !t.completed).length})` },
                { id: "completed", label: `Done (${todayTasks.filter((t) => t.completed).length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    sounds.playClick();
                    setActiveTab(tab.id);
                  }}
                  style={{
                    padding: "4px 10px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: activeTab === tab.id ? "#ffffff" : "var(--text-muted)",
                    background: activeTab === tab.id ? "rgba(255, 255, 255, 0.12)" : "transparent",
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredTodayTasks.length === 0 ? (
            <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-muted)" }}>
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "50%",
                  background: "rgba(255, 255, 255, 0.04)",
                  display: "grid",
                  placeItems: "center",
                  margin: "0 auto 12px",
                }}
              >
                <CheckCircle2 size={24} style={{ color: "var(--accent-emerald)" }} />
              </div>
              <h4 style={{ fontSize: "15px", color: "#ffffff", marginBottom: "4px" }}>
                {todayTasks.length > 0 && activeTab === "pending"
                  ? "All tasks for today are completed! 🎉"
                  : "No tasks scheduled for today."}
              </h4>
              <p style={{ fontSize: "13px" }}>
                Take a break or review upcoming modules in your Study Plan.
              </p>
            </div>
          ) : (
            <div className="tasks-container-list">
              {filteredTodayTasks.map((task) => (
                <div
                  key={task.id}
                  className={`task-card-item ${task.completed ? "task-card-completed" : ""}`}
                >
                  <div className="task-card-left">
                    <button
                      className={`task-check-circle ${task.completed ? "task-check-circle-done" : ""}`}
                      onClick={(e) => handleToggleTask(task, e)}
                      aria-label="Toggle task status"
                    >
                      {task.completed && <CheckCircle2 size={16} />}
                    </button>

                    <div className="task-details-wrap">
                      <div className={`task-title-text ${task.completed ? "task-title-done" : ""}`}>
                        {task.title}
                      </div>
                      {task.description && (
                        <div className="task-description-snippet">{task.description}</div>
                      )}
                    </div>
                  </div>

                  <div className="task-meta-tags">
                    <span className="task-tag-chip task-tag-duration">
                      <Clock3 size={12} />
                      <span>{task.duration_minutes || 60}m</span>
                    </span>

                    {/* Quick Focus Button */}
                    {!task.completed && (
                      <button
                        onClick={() => {
                          sounds.playClick();
                          setFocusedTaskTitle(task.title);
                          setShowPomodoro(true);
                        }}
                        style={{
                          padding: "4px 8px",
                          borderRadius: "6px",
                          background: "rgba(37, 99, 235, 0.15)",
                          color: "var(--primary-light)",
                          fontSize: "11px",
                          fontWeight: "600",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                        title="Focus on this task in Pomodoro"
                      >
                        <Timer size={12} />
                        <span>Focus</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: "18px", paddingTop: "14px", borderTop: "1px solid var(--border-subtle)", display: "flex", justifyContent: "flex-end" }}>
            <button
              onClick={() => {
                sounds.playClick();
                navigate("/study-plan");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "13px",
                fontWeight: "600",
                color: "var(--primary-light)",
              }}
            >
              <span>View Full Study Roadmap</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: AI COACH ADVICE & QUICK STRATEGY */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* AI Coach Card */}
          <div
            className="glass-card"
            style={{
              background: "linear-gradient(135deg, rgba(37, 99, 235, 0.10) 0%, rgba(14, 165, 233, 0.04) 100%)",
              borderColor: "rgba(37, 99, 235, 0.25)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "10px",
                  background: "var(--grad-primary)",
                  display: "grid",
                  placeItems: "center",
                  color: "#ffffff",
                }}
              >
                <Sparkles size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#ffffff" }}>
                  AI Study Coach
                </h3>
                <span style={{ fontSize: "11.5px", color: "var(--primary-light)" }}>
                  Personalized Cognitive Strategy
                </span>
              </div>
            </div>

            <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.5", marginBottom: "16px" }}>
              "Break down your complex tasks into 25-minute Pomodoro sprints. Prioritize weak topic areas first when your cognitive focus is highest."
            </p>

            <button
              onClick={() => {
                sounds.playClick();
                navigate("/ai-coach");
              }}
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: "10px",
                background: "rgba(255, 255, 255, 0.08)",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                color: "#111827",
                fontSize: "13px",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <span>Ask AI Coach a Question</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {/* Quick Study Navigation */}
          <div className="glass-card">
            <h3 style={{ fontSize: "15px", fontWeight: "700", marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
              <BookOpen size={17} style={{ color: "var(--accent-cyan)" }} />
              <span>Quick Workspaces</span>
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <div
                onClick={() => {
                  sounds.playClick();
                  navigate("/calendar");
                }}
                style={{
                  padding: "10px 14px",
                  borderRadius: "8px",
                  background: "rgba(255, 255, 255, 0.03)",
                  border: "1px solid var(--border-subtle)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", fontWeight: "500" }}>
                  <CalendarDays size={16} style={{ color: "var(--primary-light)" }} />
                  <span>Interactive Calendar</span>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>

              <div
                onClick={() => {
                  sounds.playClick();
                  navigate("/progress");
                }}
                style={{
                  padding: "10px 14px",
                  borderRadius: "8px",
                  background: "rgba(255, 255, 255, 0.03)",
                  border: "1px solid var(--border-subtle)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", fontWeight: "500" }}>
                  <TrendingUp size={16} style={{ color: "var(--accent-emerald)" }} />
                  <span>Progress & Analytics</span>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}