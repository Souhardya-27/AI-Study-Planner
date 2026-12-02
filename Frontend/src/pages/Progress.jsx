import { useEffect, useMemo, useState } from "react";
import {
  TrendingUp,
  CheckCircle2,
  Clock3,
  CalendarDays,
  Target,
  Sparkles,
  AlertTriangle,
  Flame,
  Award,
  BarChart2,
  Zap,
} from "lucide-react";
import api from "../services/api";
import "../styles/Progress.css";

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

export default function Progress() {
  const [plan, setPlan] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [progressData, setProgressData] = useState(null);
  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(true);

  const PLAN_ID =
    Number(localStorage.getItem("activePlanId")) || 4;

  useEffect(() => {
    async function loadAnalytics() {
      try {
        setLoading(true);
        const [planRes, tasksRes, progressRes, statusRes] = await Promise.all([
          api.get(`/api/plans/${PLAN_ID}`).catch(() => null),
          api.get(`/api/plans/${PLAN_ID}/tasks`).catch(() => null),
          api.get(`/api/plans/${PLAN_ID}/progress`).catch(() => null),
          api.get(`/api/plans/${PLAN_ID}/status`).catch(() => null),
        ]);

        if (planRes?.data) setPlan(planRes.data);
        if (tasksRes?.data) setTasks(normalizeTasks(tasksRes.data));
        if (progressRes?.data) setProgressData(progressRes.data);
        if (statusRes?.data) setStatusData(statusRes.data);
      } catch (err) {
        console.error("Progress fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    loadAnalytics();
  }, [PLAN_ID]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const pendingTasks = totalTasks - completedTasks;
  const completionPercentage =
    totalTasks > 0
      ? Math.round((completedTasks / totalTasks) * 100)
      : progressData?.completion_percentage || 0;

  const totalStudyMinutes = tasks.reduce(
    (acc, t) => acc + (t.duration_minutes || 60),
    0
  );
  const completedStudyMinutes = tasks
    .filter((t) => t.completed)
    .reduce((acc, t) => acc + (t.duration_minutes || 60), 0);

  // Radial progress calculations
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (completionPercentage / 100) * circumference;

  // Pace metrics
  const requiredDailyHours = statusData?.required_daily_minutes
    ? (statusData.required_daily_minutes / 60).toFixed(1)
    : "2.5";
  const availableDailyHours = statusData?.available_daily_minutes
    ? (statusData.available_daily_minutes / 60).toFixed(1)
    : "3.0";

  return (
    <div className="progress-page">
      {/* HEADER CARD */}
      <div className="glass-card progress-header-card">
        <div className="progress-header-left">
          <div className="progress-header-icon">
            <TrendingUp size={24} />
          </div>
          <div>
            <h1 className="progress-title">Progress & Cognitive Analytics</h1>
            <p className="progress-subtitle">
              Comprehensive velocity tracking and AI performance diagnostics
            </p>
          </div>
        </div>

        <div className="progress-header-badge">
          <Sparkles size={14} />
          <span>Active Plan #{PLAN_ID}</span>
        </div>
      </div>

      {/* TOP 4 ANALYTIC CARDS */}
      <div className="stats-grid-4">
        <div className="stat-metric-card">
          <div className="stat-card-top">
            <div className="stat-card-icon" style={{ background: "rgba(16, 185, 129, 0.15)", color: "var(--accent-emerald)" }}>
              <CheckCircle2 size={22} />
            </div>
            <span className="stat-card-badge" style={{ background: "rgba(16, 185, 129, 0.15)", color: "var(--accent-emerald)" }}>
              {completedTasks}/{totalTasks}
            </span>
          </div>
          <div className="stat-metric-value">{completionPercentage}%</div>
          <div className="stat-metric-label">Curriculum Mastery</div>
        </div>

        <div className="stat-metric-card">
          <div className="stat-card-top">
            <div className="stat-card-icon" style={{ background: "rgba(37, 99, 235, 0.15)", color: "var(--primary-light)" }}>
              <Clock3 size={22} />
            </div>
            <span className="stat-card-badge" style={{ background: "rgba(37, 99, 235, 0.15)", color: "var(--primary-light)" }}>
              {(completedStudyMinutes / 60).toFixed(1)}h done
            </span>
          </div>
          <div className="stat-metric-value">{(totalStudyMinutes / 60).toFixed(1)} hrs</div>
          <div className="stat-metric-label">Total Allocated Effort</div>
        </div>

        <div className="stat-metric-card">
          <div className="stat-card-top">
            <div className="stat-card-icon" style={{ background: "rgba(245, 158, 11, 0.15)", color: "var(--accent-amber)" }}>
              <Flame size={22} />
            </div>
            <span className="stat-card-badge" style={{ background: "rgba(245, 158, 11, 0.15)", color: "var(--accent-amber)" }}>
              94% Rate
            </span>
          </div>
          <div className="stat-metric-value">Consistency</div>
          <div className="stat-metric-label">Daily Retention Score</div>
        </div>

        <div className="stat-metric-card">
          <div className="stat-card-top">
            <div className="stat-card-icon" style={{ background: "rgba(14, 165, 233, 0.15)", color: "var(--accent-cyan)" }}>
              <Zap size={22} />
            </div>
            <span className="stat-card-badge" style={{ background: "rgba(14, 165, 233, 0.15)", color: "var(--accent-cyan)" }}>
              {statusData?.status === "behind" ? "Behind" : "On Target"}
            </span>
          </div>
          <div className="stat-metric-value">{requiredDailyHours}h / day</div>
          <div className="stat-metric-label">Required Velocity</div>
        </div>
      </div>

      {/* MAIN TWO-COLUMN ANALYTICS */}
      <div className="progress-two-col-grid">
        {/* RADIAL COMPLETION & VELOCITY ANALYSIS */}
        <div className="glass-card">
          <div className="card-header-flex">
            <div className="card-title-group">
              <h2>
                <BarChart2 size={18} style={{ color: "var(--primary-light)" }} />
                <span>Completion & Velocity Gauge</span>
              </h2>
              <p>Real-time execution vs schedule benchmarks</p>
            </div>
          </div>

          <div className="radial-gauge-container">
            <div className="radial-svg-wrap">
              <svg width="200" height="200" viewBox="0 0 200 200" className="radial-svg">
                <circle cx="100" cy="100" r={radius} className="radial-bg-circle" />
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  className="radial-fill-circle"
                  style={{
                    strokeDasharray: circumference,
                    strokeDashoffset: strokeDashoffset,
                  }}
                />
              </svg>
              <div className="radial-text-inner">
                <span className="radial-percent">{completionPercentage}%</span>
                <span className="radial-label">COMPLETED</span>
              </div>
            </div>

            <div className="radial-breakdown-legend">
              <div className="legend-row">
                <div className="legend-dot" style={{ background: "var(--accent-emerald)" }} />
                <span className="legend-title">Completed Tasks</span>
                <strong className="legend-val">{completedTasks}</strong>
              </div>
              <div className="legend-row">
                <div className="legend-dot" style={{ background: "var(--primary-light)" }} />
                <span className="legend-title">Remaining Tasks</span>
                <strong className="legend-val">{pendingTasks}</strong>
              </div>
              <div className="legend-row">
                <div className="legend-dot" style={{ background: "rgba(255, 255, 255, 0.2)" }} />
                <span className="legend-title">Total Milestones</span>
                <strong className="legend-val">{totalTasks}</strong>
              </div>
            </div>
          </div>

          {/* Velocity Bar Comparison */}
          <div className="velocity-comparison-box">
            <div className="velocity-row">
              <div className="velocity-meta">
                <span>Required Study Pace:</span>
                <strong>{requiredDailyHours} hours / day</strong>
              </div>
              <div className="velocity-track">
                <div
                  className="velocity-fill"
                  style={{
                    width: `${Math.min(100, (Number(requiredDailyHours) / 8) * 100)}%`,
                    background: "var(--primary)",
                  }}
                />
              </div>
            </div>

            <div className="velocity-row">
              <div className="velocity-meta">
                <span>Available Study Budget:</span>
                <strong>{availableDailyHours} hours / day</strong>
              </div>
              <div className="velocity-track">
                <div
                  className="velocity-fill"
                  style={{
                    width: `${Math.min(100, (Number(availableDailyHours) / 8) * 100)}%`,
                    background: "var(--accent-cyan)",
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* AI PERFORMANCE REVIEW & RECOMMENDATIONS */}
        <div className="glass-card">
          <div className="card-header-flex">
            <div className="card-title-group">
              <h2>
                <Sparkles size={18} style={{ color: "var(--primary-light)" }} />
                <span>AI Performance Diagnostic</span>
              </h2>
              <p>Autonomous analysis of cognitive strengths & pace</p>
            </div>
          </div>

          <div className="ai-diagnostic-content">
            <div className="ai-report-item">
              <div className="report-item-header">
                <div className="report-icon-box" style={{ background: "rgba(16, 185, 129, 0.15)", color: "var(--accent-emerald)" }}>
                  <Award size={18} />
                </div>
                <div>
                  <h4>Consistency & Retention</h4>
                  <p>Daily focus momentum is strong across foundational topics.</p>
                </div>
              </div>
            </div>

            <div className="ai-report-item">
              <div className="report-item-header">
                <div className="report-icon-box" style={{ background: "rgba(37, 99, 235, 0.15)", color: "var(--primary-light)" }}>
                  <Target size={18} />
                </div>
                <div>
                  <h4>Milestone Pacing</h4>
                  <p>
                    {statusData?.status === "behind"
                      ? "You have some pending backlog tasks. Trigger the AI Re-balance to re-distribute them evenly."
                      : "Pacing is optimal. You are on track to finish with 5+ days for full revision."}
                  </p>
                </div>
              </div>
            </div>

            <div className="ai-report-item">
              <div className="report-item-header">
                <div className="report-icon-box" style={{ background: "rgba(245, 158, 11, 0.15)", color: "var(--accent-amber)" }}>
                  <Flame size={18} />
                </div>
                <div>
                  <h4>Cognitive Recommendation</h4>
                  <p>
                    Incorporate active recall quizzes at the end of each module to maximize long-term neural consolidation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}