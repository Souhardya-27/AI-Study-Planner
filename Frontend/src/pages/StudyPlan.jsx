import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  Clock3,
  CalendarDays,
  Sparkles,
  AlertTriangle,
  RotateCw,
  Search,
  ChevronDown,
  ChevronUp,
  Target,
  Timer,
  Share2,
  Check,
  PlusCircle,
  HelpCircle,
} from "lucide-react";
import api from "../services/api";
import sounds from "../utils/sound";
import triggerConfetti from "../utils/confetti";
import { showToast } from "../components/common/Toast";
import PomodoroTimer from "../components/common/PomodoroTimer";
import GeneratePlanModel from "../components/dashboard/GeneratePlanModel";
import "../styles/StudyPlan.css";

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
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

export default function StudyPlan() {
  const [plan, setPlan] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [adapting, setAdapting] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'today' | 'upcoming' | 'overdue' | 'completed'
  const [collapsedDays, setCollapsedDays] = useState({});

  // Modals
  const [showPomodoro, setShowPomodoro] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [focusedTaskTitle, setFocusedTaskTitle] = useState("");

  const navigate = useNavigate();

  const PLAN_ID =
    Number(localStorage.getItem("activePlanId")) || 4;

  const todayKey = getLocalDateKey();

  const fetchPlanData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [planRes, tasksRes, progressRes] = await Promise.all([
        api.get(`/api/plans/${PLAN_ID}`).catch(() => null),
        api.get(`/api/plans/${PLAN_ID}/tasks`).catch(() => null),
        api.get(`/api/plans/${PLAN_ID}/progress`).catch(() => null),
      ]);

      if (planRes?.data) setPlan(planRes.data);
      if (tasksRes?.data) setTasks(normalizeTasks(tasksRes.data));
      if (progressRes?.data) setProgress(progressRes.data);
    } catch (err) {
      console.error("Error fetching study plan:", err);
      setError("Failed to load study plan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlanData();
  }, [PLAN_ID]);

  // Handle Task Completion Toggle
  const handleToggleTask = async (task, e) => {
    e.stopPropagation();
    sounds.playClick();

    const isCompleting = !task.completed;
    const endpoint = isCompleting
      ? `/api/tasks/${task.id}/complete`
      : `/api/tasks/${task.id}/undo`;

    // Optimistic update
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
      const progRes = await api.get(`/api/plans/${PLAN_ID}/progress`);
      if (progRes.data) setProgress(progRes.data);
    } catch (err) {
      console.error("Error updating task:", err);
      showToast("Failed to update task state.", "error");
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, completed: !isCompleting } : t
        )
      );
    }
  };

  // Handle AI Schedule Adaptation
  const handleAdaptSchedule = async () => {
    sounds.playClick();
    setAdapting(true);
    try {
      const res = await api.post(`/api/plans/${PLAN_ID}/adapt`);
      if (res.data?.adapted) {
        sounds.playSuccess();
        triggerConfetti(0.5, 0.4);
        showToast(res.data.message || "Schedule adapted successfully!", "success");
      } else {
        showToast(res.data.message || "Your schedule is on track.", "info");
      }
      await fetchPlanData();
    } catch (err) {
      console.error("Adaptation error:", err);
      showToast("Unable to adapt study schedule.", "error");
    } finally {
      setAdapting(false);
    }
  };

  // Toggle day collapse
  const toggleDayCollapse = (dateStr) => {
    sounds.playClick();
    setCollapsedDays((prev) => ({
      ...prev,
      [dateStr]: !prev[dateStr],
    }));
  };

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      // Search query filter
      if (
        searchQuery &&
        !task.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !task.description?.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }

      // Status filter
      if (statusFilter === "completed") return task.completed;
      if (statusFilter === "today") return task.scheduled_date === todayKey;
      if (statusFilter === "upcoming")
        return task.scheduled_date > todayKey && !task.completed;
      if (statusFilter === "overdue")
        return task.scheduled_date < todayKey && !task.completed;

      return true;
    });
  }, [tasks, searchQuery, statusFilter, todayKey]);

  // Group tasks by scheduled date
  const groupedTasksByDate = useMemo(() => {
    const groups = {};
    filteredTasks.forEach((task) => {
      const dateKey = task.scheduled_date || "Unscheduled";
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(task);
    });

    // Sort dates ascending
    return Object.keys(groups)
      .sort()
      .reduce((acc, key) => {
        acc[key] = groups[key];
        return acc;
      }, {});
  }, [filteredTasks]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const completionPercentage =
    totalTasks > 0
      ? Math.round((completedTasks / totalTasks) * 100)
      : progress?.completion_percentage || 0;

  return (
    <div className="study-plan-page">
      {/* Pomodoro Timer Modal */}
      <PomodoroTimer
        isOpen={showPomodoro}
        onClose={() => setShowPomodoro(false)}
        currentTaskTitle={focusedTaskTitle}
      />

      {/* Generate Plan Modal */}
      {showGenerateModal && (
        <GeneratePlanModel
          onClose={() => setShowGenerateModal(false)}
          onGenerated={(data) => {
            setShowGenerateModal(false);
            fetchPlanData();
          }}
        />
      )}

      {/* PLAN HEADER HERO CARD */}
      <div className="study-plan-hero-card">
        <div className="plan-hero-main">
          <div className="plan-hero-badge">
            <Sparkles size={14} />
            <span>Active Study Roadmap #{PLAN_ID}</span>
          </div>

          <h1 className="plan-hero-title">
            {plan?.goal || "AI Personalized Study Plan"}
          </h1>

          <div className="plan-hero-meta-row">
            <div className="plan-hero-meta-item">
              <CalendarDays size={16} />
              <span>Target Exam: <strong>{plan?.exam_date || "Upcoming"}</strong></span>
            </div>
            <div className="plan-hero-meta-item">
              <Clock3 size={16} />
              <span>Daily Target: <strong>{plan?.daily_hours || 3} Hours</strong></span>
            </div>
            <div className="plan-hero-meta-item">
              <CheckCircle2 size={16} />
              <span>Milestones: <strong>{completedTasks} / {totalTasks} Completed ({completionPercentage}%)</strong></span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="plan-hero-progress-track">
            <div
              className="plan-hero-progress-fill"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>

        <div className="plan-hero-actions">
          <button
            onClick={handleAdaptSchedule}
            disabled={adapting}
            className="topbar-btn"
            style={{ background: "rgba(255, 255, 255, 0.08)" }}
          >
            <RotateCw size={15} style={{ animation: adapting ? "spin 1s linear infinite" : "none" }} />
            <span>{adapting ? "Adapting..." : "AI Re-balance"}</span>
          </button>

          <button
            onClick={() => {
              sounds.playClick();
              setShowGenerateModal(true);
            }}
            className="topbar-btn topbar-btn-primary"
          >
            <PlusCircle size={15} />
            <span>New Plan</span>
          </button>
        </div>
      </div>

      {/* SEARCH & FILTER CONTROLS BAR */}
      <div className="study-plan-filter-bar">
        <div className="plan-search-input-wrap">
          <Search size={16} className="plan-search-icon" />
          <input
            type="text"
            placeholder="Search tasks, modules, keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="plan-status-pills">
          {[
            { id: "all", label: `All (${tasks.length})` },
            { id: "today", label: `Today (${tasks.filter((t) => t.scheduled_date === todayKey).length})` },
            { id: "upcoming", label: `Upcoming (${tasks.filter((t) => t.scheduled_date > todayKey && !t.completed).length})` },
            { id: "overdue", label: `Overdue (${tasks.filter((t) => t.scheduled_date < todayKey && !t.completed).length})` },
            { id: "completed", label: `Done (${tasks.filter((t) => t.completed).length})` },
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => {
                sounds.playClick();
                setStatusFilter(pill.id);
              }}
              className={`plan-filter-pill ${statusFilter === pill.id ? "plan-filter-pill-active" : ""}`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* ROADMAP TIMELINE CONTAINER */}
      {Object.keys(groupedTasksByDate).length === 0 ? (
        <div className="glass-card" style={{ textAlign: "center", padding: "48px 24px" }}>
          <BookOpen size={36} style={{ color: "var(--text-muted)", margin: "0 auto 12px" }} />
          <h3 style={{ fontSize: "17px", color: "#ffffff", marginBottom: "6px" }}>
            No tasks match your criteria
          </h3>
          <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
            Try resetting your search query or status filter.
          </p>
        </div>
      ) : (
        <div className="plan-timeline-container">
          {Object.entries(groupedTasksByDate).map(([dateStr, dayTasks]) => {
            const isToday = dateStr === todayKey;
            const isOverdue = dateStr < todayKey && dayTasks.some((t) => !t.completed);
            const isCollapsed = !!collapsedDays[dateStr];

            const dayCompletedCount = dayTasks.filter((t) => t.completed).length;
            const dayTotalCount = dayTasks.length;
            const dayPercentage = Math.round((dayCompletedCount / dayTotalCount) * 100);

            // Format readable date
            let formattedDay = dateStr;
            try {
              formattedDay = new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-US", {
                weekday: "long",
                month: "short",
                day: "numeric",
              });
            } catch {}

            return (
              <div
                key={dateStr}
                className={`plan-day-card ${isToday ? "plan-day-today" : ""} ${isOverdue ? "plan-day-overdue" : ""}`}
              >
                {/* Day Header */}
                <div
                  className="plan-day-header"
                  onClick={() => toggleDayCollapse(dateStr)}
                >
                  <div className="plan-day-header-left">
                    <div className="plan-day-badge">
                      {isToday ? "TODAY" : isOverdue ? "OVERDUE" : "SCHEDULED"}
                    </div>
                    <h3 className="plan-day-title">{formattedDay}</h3>
                    <span className="plan-day-stat">
                      {dayCompletedCount}/{dayTotalCount} Completed ({dayPercentage}%)
                    </span>
                  </div>

                  <div className="plan-day-header-right">
                    <button className="plan-day-collapse-btn">
                      {isCollapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
                    </button>
                  </div>
                </div>

                {/* Day Tasks List */}
                {!isCollapsed && (
                  <div className="plan-day-tasks-list">
                    {dayTasks.map((task) => (
                      <div
                        key={task.id}
                        className={`task-card-item ${task.completed ? "task-card-completed" : ""}`}
                      >
                        <div className="task-card-left">
                          <button
                            className={`task-check-circle ${task.completed ? "task-check-circle-done" : ""}`}
                            onClick={(e) => handleToggleTask(task, e)}
                            aria-label="Mark task completed"
                          >
                            {task.completed && <CheckCircle2 size={16} />}
                          </button>

                          <div className="task-details-wrap">
                            <div className={`task-title-text ${task.completed ? "task-title-done" : ""}`}>
                              {task.title}
                            </div>
                            {task.description && (
                              <div className="task-description-snippet">
                                {task.description}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="task-meta-tags">
                          <span className="task-tag-chip task-tag-duration">
                            <Clock3 size={12} />
                            <span>{task.duration_minutes || 60}m</span>
                          </span>

                          {/* Focus with Pomodoro */}
                          {!task.completed && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                sounds.playClick();
                                setFocusedTaskTitle(task.title);
                                setShowPomodoro(true);
                              }}
                              className="plan-task-action-btn"
                              title="Study with Pomodoro"
                            >
                              <Timer size={13} />
                              <span>Focus</span>
                            </button>
                          )}

                          {/* Ask AI Coach */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              sounds.playClick();
                              navigate("/ai-coach");
                            }}
                            className="plan-task-action-btn"
                            title="Ask AI Coach about this concept"
                          >
                            <Sparkles size={13} />
                            <span>Coach</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}