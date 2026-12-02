import { useState } from "react";
import {
  Sparkles,
  Calendar,
  Clock,
  GraduationCap,
  Layers,
  X,
  Check,
  Zap,
  ArrowRight,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import api from "../../services/api";
import sounds from "../../utils/sound";

const PRESETS = [
  {
    name: "GATE Computer Science",
    goal: "GATE Computer Science 2026 - Master Core Subjects & PYQs",
    hours: 4,
    level: "intermediate",
    weak: "Dynamic Programming, Operating Systems Paging, DBMS Normalization",
  },
  {
    name: "Full-Stack Development",
    goal: "Master Modern Full-Stack (React 19, FastAPI, PostgreSQL, System Design)",
    hours: 3,
    level: "intermediate",
    weak: "Microservices Architecture, Database Indexing, State Management",
  },
  {
    name: "Machine Learning & AI",
    goal: "Deep Learning, PyTorch, Transformers and LLM Fine-Tuning",
    hours: 3,
    level: "advanced",
    weak: "Backpropagation Math, Attention Mechanisms, Model Optimization",
  },
  {
    name: "UPSC Civil Services",
    goal: "UPSC Prelims Comprehensive GS & CSAT Preparation",
    hours: 6,
    level: "intermediate",
    weak: "Indian Economy, Modern History, Environment & Ecology",
  },
];

export default function GeneratePlanModel({ onClose, onGenerated }) {
  const [userGoal, setUserGoal] = useState("");
  const [examDate, setExamDate] = useState("");
  const [dailyHours, setDailyHours] = useState(3);
  const [currentLevel, setCurrentLevel] = useState("intermediate");
  const [weakTopics, setWeakTopics] = useState("");
  const [loading, setLoading] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [error, setError] = useState("");

  const applyPreset = (preset) => {
    sounds.playClick();
    setUserGoal(preset.goal);
    setDailyHours(preset.hours);
    setCurrentLevel(preset.level);
    setWeakTopics(preset.weak);

    if (!examDate) {
      const d = new Date();
      d.setDate(d.getDate() + 60);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      setExamDate(`${yyyy}-${mm}-${dd}`);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();

    if (!userGoal.trim()) {
      setError("Please describe what exam or skill you want to prepare for.");
      return;
    }
    if (!examDate) {
      setError("Please specify your target exam or completion date.");
      return;
    }
    if (!dailyHours || Number(dailyHours) <= 0) {
      setError("Please enter your available daily study hours.");
      return;
    }

    setError("");
    setLoading(true);
    setGenerationStep(1);

    const timer1 = setTimeout(() => setGenerationStep(2), 1200);
    const timer2 = setTimeout(() => setGenerationStep(3), 2800);

    try {
      const weakTopicList = weakTopics
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const response = await api.post("/api/plans/", {
        user_goal: userGoal.trim(),
        exam_date: examDate,
        daily_hours: Number(dailyHours),
        current_level: currentLevel,
        weak_topics: weakTopicList,
      });

      clearTimeout(timer1);
      clearTimeout(timer2);
      setGenerationStep(4);

      setTimeout(() => {
        if (onGenerated) {
          onGenerated(response.data);
        }
      }, 500);
    } catch (err) {
      clearTimeout(timer1);
      clearTimeout(timer2);
      console.error("Plan generation error:", err);

      const detail = err?.response?.data?.detail;
      if (typeof detail === "string") {
        setError(detail);
      } else if (detail?.message) {
        setError(detail.message);
      } else {
        setError(
          "Unable to generate study plan. Please ensure your Python FastAPI server is running on port 8000."
        );
      }
      setLoading(false);
      setGenerationStep(0);
    }
  };

  const daysUntilExam = examDate
    ? Math.max(
        1,
        Math.round(
          (new Date(examDate).getTime() - new Date().setHours(0, 0, 0, 0)) /
            (1000 * 60 * 60 * 24)
        )
      )
    : null;

  return (
    <div className="generate-modal-backdrop" onClick={!loading ? onClose : null}>
      <div
        className="generate-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "680px",
          maxHeight: "92vh",
          overflowY: "auto",
          background: "#0B1020",
          border: "1px solid rgba(99, 102, 241, 0.30)",
          borderRadius: "24px",
          padding: "32px",
          boxShadow: "0 25px 70px rgba(0, 0, 0, 0.65), 0 0 40px rgba(99, 102, 241, 0.15)",
          position: "relative",
          animation: "modalScale 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "22px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "46px",
                height: "46px",
                borderRadius: "14px",
                background: "linear-gradient(135deg, #6366F1 0%, #22D3EE 100%)",
                display: "grid",
                placeItems: "center",
                color: "#ffffff",
                boxShadow: "0 8px 24px rgba(99, 102, 241, 0.35)",
              }}
            >
              <Sparkles size={24} />
            </div>
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: "800", background: "linear-gradient(90deg, #818cf8, #38bdf8)",WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", margin: 0 }}>
                Generate AI Study Plan
              </h2>
              <p style={{ fontSize: "13px", color: "var(--text-secondary)", margin: "3px 0 0 0" }}>
                Study Plan
              </p>
            </div>
          </div>
          {!loading && (
            <button
              onClick={onClose}
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "8px",
                display: "grid",
                placeItems: "center",
                color: "var(--text-muted)",
                background: "rgba(255, 255, 255, 0.05)",
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Presets Bar */}
        {!loading && (
          <div style={{ marginBottom: "22px" }}>
            <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px" }}>
              Quick 1-Click Templates
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "8px",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid rgba(148, 163, 184, 0.15)",
                    fontSize: "12px",
                    fontWeight: "500",
                    color: "var(--text-secondary)",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = "var(--primary-light)";
                    e.currentTarget.style.color = "#ffffff";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)";
                    e.currentTarget.style.color = "var(--text-secondary)";
                  }}
                >
                  <Zap size={13} style={{ color: "var(--accent-amber)" }} />
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: "10px",
              background: "rgba(244, 63, 94, 0.12)",
              border: "1px solid rgba(244, 63, 94, 0.3)",
              color: "var(--accent-rose)",
              fontSize: "13px",
              marginBottom: "20px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Generation loading step animation */}
        {loading ? (
          <div style={{ padding: "40px 20px", textAlign: "center" }}>
            <div
              style={{
                width: "60px",
                height: "60px",
                margin: "0 auto 24px",
                borderRadius: "50%",
                border: "3px solid rgba(99, 102, 241, 0.2)",
                borderTopColor: "#22D3EE",
                animation: "spin 1s linear infinite",
              }}
            />
            <h3 style={{ fontSize: "18px", color: "#ffffff", marginBottom: "8px" }}>
              Synthesizing Adaptive Study Schedule
            </h3>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "28px" }}>
              The LangGraph multi-agent system is building your personalized roadmap.
            </p>

            <div style={{ maxWidth: "380px", margin: "0 auto", textAlign: "left", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "13px", color: generationStep >= 1 ? "var(--accent-emerald)" : "var(--text-muted)" }}>
                {generationStep > 1 ? <Check size={16} /> : <div style={{ width: "16px", height: "16px", borderRadius: "50%", border: "2px solid currentColor" }} />}
                <span>1. Deconstructing Goal & Analyzing Milestones</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "13px", color: generationStep >= 2 ? "var(--accent-emerald)" : "var(--text-muted)" }}>
                {generationStep > 2 ? <Check size={16} /> : <div style={{ width: "16px", height: "16px", borderRadius: "50%", border: "2px solid currentColor" }} />}
                <span>2. Allocating Cognitive Load & Priority Topics</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "13px", color: generationStep >= 3 ? "var(--accent-emerald)" : "var(--text-muted)" }}>
                {generationStep > 3 ? <Check size={16} /> : <div style={{ width: "16px", height: "16px", borderRadius: "50%", border: "2px solid currentColor" }} />}
                <span>3. Validating Daily Pacing & Workload Integrity</span>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleGenerate} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#ffffff", marginBottom: "6px" }}>
                Target Exam / Study Goal <span style={{ color: "var(--accent-rose)" }}>*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Master GATE Computer Science 2026 or IELTS Academic Band 8"
                value={userGoal}
                onChange={(e) => setUserGoal(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px 14px",
                  borderRadius: "10px",
                  background: "#151D33",
                  border: "1px solid rgba(148, 163, 184, 0.20)",
                  color: "#ffffff",
                  fontSize: "14px",
                }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#ffffff", marginBottom: "6px" }}>
                  Target Exam Date <span style={{ color: "var(--accent-rose)" }}>*</span>
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "12px 14px",
                      borderRadius: "10px",
                      background: "rgba(13, 20, 36, 0.9)",
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                      color: "#ffffff",
                      fontSize: "14px",
                    }}
                  />
                </div>
                {daysUntilExam && (
                  <span style={{ fontSize: "11px", color: "var(--primary-light)", display: "block", marginTop: "4px" }}>
                    ⏱️ {daysUntilExam} days preparation window
                  </span>
                )}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#ffffff", marginBottom: "6px" }}>
                  Available Daily Study Hours <span style={{ color: "var(--accent-rose)" }}>*</span>
                </label>
                <input
                  type="number"
                  min="0.5"
                  max="16"
                  step="0.5"
                  value={dailyHours}
                  onChange={(e) => setDailyHours(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    borderRadius: "10px",
                    background: "rgba(13, 20, 36, 0.9)",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    color: "#ffffff",
                    fontSize: "14px",
                  }}
                />
                <span style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginTop: "4px" }}>
                  Total capacity: ~{daysUntilExam ? Math.round(daysUntilExam * Number(dailyHours || 0)) : 0} study hours
                </span>
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#ffffff", marginBottom: "6px" }}>
                Current Preparation Level
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
                {[
                  { key: "beginner", title: "Beginner", desc: "Starting from fundamentals" },
                  { key: "intermediate", title: "Intermediate", desc: "Familiar with core concepts" },
                  { key: "advanced", title: "Advanced", desc: "Rapid review & test series" },
                ].map((level) => (
                  <div
                    key={level.key}
                    onClick={() => {
                      sounds.playClick();
                      setCurrentLevel(level.key);
                    }}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      cursor: "pointer",
                      background: currentLevel === level.key ? "rgba(99, 102, 241, 0.18)" : "rgba(255, 255, 255, 0.03)",
                      border: `1px solid ${currentLevel === level.key ? "#6366F1" : "rgba(148, 163, 184, 0.15)"}`,
                      transition: "all 0.2s ease",
                    }}
                  >
                    <div style={{ fontSize: "13px", fontWeight: "700", color: currentLevel === level.key ? "#ffffff" : "var(--text-secondary)" }}>
                      {level.title}
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
                      {level.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#ffffff", marginBottom: "6px" }}>
                Weak / Priority Topics <span style={{ fontSize: "12px", fontWeight: "400", color: "var(--text-muted)" }}>(comma separated)</span>
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Dynamic Programming, Graph Algorithms, Database Normalization"
                value={weakTopics}
                onChange={(e) => setWeakTopics(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  background: "rgba(13, 20, 36, 0.9)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  color: "#ffffff",
                  fontSize: "13.5px",
                  resize: "none",
                }}
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "12px", marginTop: "10px" }}>
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: "11px 18px",
                  borderRadius: "10px",
                  color: "var(--text-secondary)",
                  background: "#151D33",
                  fontSize: "13.5px",
                  fontWeight: "600",
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                style={{
                  padding: "12px 24px",
                  borderRadius: "10px",
                  background: "linear-gradient(135deg, #6366F1, #4F46E5)",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: "700",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 4px 18px rgba(99, 102, 241, 0.35)",
                }}
              >
                <Sparkles size={17} />
                <span>Generate Plan with AI</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}