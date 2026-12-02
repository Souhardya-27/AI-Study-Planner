import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock3,
  Sparkles,
  Target,
  AlertCircle,
  X,
  Timer,
} from "lucide-react";
import api from "../services/api";
import sounds from "../utils/sound";
import triggerConfetti from "../utils/confetti";
import { showToast } from "../components/common/Toast";
import PomodoroTimer from "../components/common/PomodoroTimer";
import "../styles/Calendar.css";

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

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function Calendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [selectedDateKey, setSelectedDateKey] = useState(getLocalDateKey());
  const [loading, setLoading] = useState(true);

  // Pomodoro
  const [showPomodoro, setShowPomodoro] = useState(false);
  const [focusedTaskTitle, setFocusedTaskTitle] = useState("");

  const PLAN_ID =
    Number(localStorage.getItem("activePlanId")) || 4;

  const todayKey = getLocalDateKey();

  useEffect(() => {
    async function loadTasks() {
      try {
        setLoading(true);
        const res = await api.get(`/api/plans/${PLAN_ID}/tasks`);
        setTasks(normalizeTasks(res.data));
      } catch (err) {
        console.error("Calendar task fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    loadTasks();
  }, [PLAN_ID]);

  // Tasks mapped by date key
  const tasksByDate = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      if (!t.scheduled_date) return;
      if (!map[t.scheduled_date]) map[t.scheduled_date] = [];
      map[t.scheduled_date].push(t);
    });
    return map;
  }, [tasks]);

  // Handle task completion toggle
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
    } catch (err) {
      console.error("Failed to toggle task in calendar:", err);
      showToast("Error updating task.", "error");
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, completed: !isCompleting } : t
        )
      );
    }
  };

  // Calendar navigation
  const prevMonth = () => {
    sounds.playClick();
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    sounds.playClick();
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const jumpToToday = () => {
    sounds.playClick();
    setCurrentDate(new Date());
    setSelectedDateKey(todayKey);
  };

  // Build calendar matrix
  const calendarGrid = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const days = [];

    // Previous month filler days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const prevMonthIdx = month === 0 ? 11 : month - 1;
      const prevYear = month === 0 ? year - 1 : year;
      const dateKey = `${prevYear}-${String(prevMonthIdx + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({
        dayNumber: d,
        dateKey,
        isCurrentMonth: false,
      });
    }

    // Current month days
    for (let d = 1; d <= totalDaysInMonth; d++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({
        dayNumber: d,
        dateKey,
        isCurrentMonth: true,
      });
    }

    // Next month filler days (fill up to 35 or 42 grid slots)
    const remaining = (7 - (days.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const nextMonthIdx = month === 11 ? 0 : month + 1;
      const nextYear = month === 11 ? year + 1 : year;
      const dateKey = `${nextYear}-${String(nextMonthIdx + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({
        dayNumber: d,
        dateKey,
        isCurrentMonth: false,
      });
    }

    return days;
  }, [currentDate]);

  const selectedDateTasks = tasksByDate[selectedDateKey] || [];
  const selectedDateCompleted = selectedDateTasks.filter((t) => t.completed).length;
  const selectedDateTotalMinutes = selectedDateTasks.reduce(
    (acc, t) => acc + (t.duration_minutes || 60),
    0
  );

  return (
    <div className="calendar-page">
      <PomodoroTimer
        isOpen={showPomodoro}
        onClose={() => setShowPomodoro(false)}
        currentTaskTitle={focusedTaskTitle}
      />

      {/* HEADER CONTROLS */}
      <div className="calendar-header-card glass-card">
        <div className="calendar-header-left">
          <div className="calendar-header-icon-box">
            <CalendarDays size={22} />
          </div>
          <div>
            <h1 className="calendar-title">
              {MONTH_NAMES[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h1>
            <p className="calendar-subtitle">
              Interactive timeline and cognitive schedule density
            </p>
          </div>
        </div>

        <div className="calendar-header-right">
          <button onClick={jumpToToday} className="calendar-today-btn">
            Today
          </button>
          <div className="calendar-nav-arrows">
            <button onClick={prevMonth} className="calendar-arrow-btn" aria-label="Previous Month">
              <ChevronLeft size={18} />
            </button>
            <button onClick={nextMonth} className="calendar-arrow-btn" aria-label="Next Month">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* TWO-COLUMN GRID: CALENDAR + DAY DRAWER */}
      <div className="calendar-layout-grid">
        {/* MONTH VIEW */}
        <div className="glass-card calendar-grid-card">
          {/* Weekday headers */}
          <div className="calendar-weekdays-row">
            {WEEKDAY_NAMES.map((name) => (
              <div key={name} className="calendar-weekday-cell">
                {name}
              </div>
            ))}
          </div>

          {/* Month day matrix */}
          <div className="calendar-days-matrix">
            {calendarGrid.map((day) => {
              const dayTasks = tasksByDate[day.dateKey] || [];
              const isToday = day.dateKey === todayKey;
              const isSelected = day.dateKey === selectedDateKey;
              const isPast = day.dateKey < todayKey;
              const hasCompleted = dayTasks.length > 0 && dayTasks.every((t) => t.completed);
              const hasPending = dayTasks.some((t) => !t.completed);

              let statusClass = "";
              if (dayTasks.length > 0) {
                if (hasCompleted) statusClass = "cal-status-done";
                else if (isPast && hasPending) statusClass = "cal-status-missed";
                else statusClass = "cal-status-active";
              }

              return (
                <div
                  key={day.dateKey}
                  onClick={() => {
                    sounds.playClick();
                    setSelectedDateKey(day.dateKey);
                  }}
                  className={`calendar-day-box ${!day.isCurrentMonth ? "cal-day-other-month" : ""} ${isToday ? "cal-day-today" : ""} ${isSelected ? "cal-day-selected" : ""} ${statusClass}`}
                >
                  <div className="cal-day-number-row">
                    <span className="cal-day-number">{day.dayNumber}</span>
                    {isToday && <span className="cal-today-badge">TODAY</span>}
                  </div>

                  {dayTasks.length > 0 && (
                    <div className="cal-day-task-indicators">
                      <div className="cal-task-pill">
                        <span className="cal-task-count">{dayTasks.length} {dayTasks.length === 1 ? "task" : "tasks"}</span>
                      </div>
                      <div className="cal-task-dots-wrap">
                        {dayTasks.slice(0, 3).map((t, idx) => (
                          <div
                            key={idx}
                            className={`cal-task-dot ${t.completed ? "cal-dot-completed" : "cal-dot-pending"}`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* DAY DETAILS SIDE DRAWER */}
        <div className="glass-card calendar-drawer-card">
          <div className="calendar-drawer-header">
            <div>
              <div className="drawer-date-badge">
                {selectedDateKey === todayKey
                  ? "TODAY'S SCHEDULE"
                  : "SCHEDULE FOR DATE"}
              </div>
              <h2 className="drawer-date-title">
                {new Date(`${selectedDateKey}T00:00:00`).toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </h2>
            </div>
          </div>

          <div className="drawer-stats-bar">
            <div className="drawer-stat-col">
              <span className="drawer-stat-val">{selectedDateTasks.length}</span>
              <span className="drawer-stat-lbl">Tasks</span>
            </div>
            <div className="drawer-stat-col">
              <span className="drawer-stat-val">{selectedDateCompleted}/{selectedDateTasks.length}</span>
              <span className="drawer-stat-lbl">Completed</span>
            </div>
            <div className="drawer-stat-col">
              <span className="drawer-stat-val">{(selectedDateTotalMinutes / 60).toFixed(1)}h</span>
              <span className="drawer-stat-lbl">Allocated</span>
            </div>
          </div>

          {/* Task list for selected date */}
          <div className="drawer-task-list">
            {selectedDateTasks.length === 0 ? (
              <div className="drawer-empty-state">
                <Target size={32} style={{ color: "var(--text-muted)", margin: "0 auto 10px" }} />
                <h4>No Study Tasks Scheduled</h4>
                <p>This day is open for rest or review.</p>
              </div>
            ) : (
              selectedDateTasks.map((task) => (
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

                    {!task.completed && (
                      <button
                        onClick={() => {
                          sounds.playClick();
                          setFocusedTaskTitle(task.title);
                          setShowPomodoro(true);
                        }}
                        className="plan-task-action-btn"
                        title="Study with Pomodoro"
                      >
                        <Timer size={12} />
                        <span>Focus</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}