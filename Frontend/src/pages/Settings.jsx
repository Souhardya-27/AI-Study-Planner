import { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  User,
  Clock,
  Brain,
  Save,
  Check,
  Volume2,
  VolumeX,
  Layers,
  Sparkles,
  RotateCcw,
  BookOpen,
} from "lucide-react";
import sounds from "../utils/sound";
import { showToast } from "../components/common/Toast";
import "../styles/Settings.css";

export default function Settings() {
  const [name, setName] = useState("Student");
  const [dailyHours, setDailyHours] = useState(3);
  const [currentLevel, setCurrentLevel] = useState("intermediate");
  const [coachStyle, setCoachStyle] = useState("short");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activePlanId, setActivePlanId] = useState(4);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem("studypilot_settings");
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        if (parsed.name) setName(parsed.name);
        if (parsed.dailyHours) setDailyHours(parsed.dailyHours);
        if (parsed.currentLevel) setCurrentLevel(parsed.currentLevel);
        if (parsed.coachStyle) setCoachStyle(parsed.coachStyle);
        if (parsed.soundEnabled !== undefined) setSoundEnabled(parsed.soundEnabled);
      }
      const storedPlanId = localStorage.getItem("activePlanId");
      if (storedPlanId) setActivePlanId(Number(storedPlanId));
      const storedName = localStorage.getItem("userName");
      if (storedName) setName(storedName);
    } catch (e) {
      console.error("Error reading settings:", e);
    }
  }, []);

  const handleSave = () => {
    sounds.playClick();

    const settings = {
      name: name.trim() || "Student",
      dailyHours: Number(dailyHours),
      currentLevel,
      coachStyle,
      soundEnabled,
    };

    localStorage.setItem("studypilot_settings", JSON.stringify(settings));
    localStorage.setItem("userName", settings.name);
    localStorage.setItem("activePlanId", String(activePlanId));

    sounds.setEnabled(soundEnabled);

    window.dispatchEvent(new Event("userNameUpdated"));
    window.dispatchEvent(new Event("studypilotSettingsUpdated"));
    window.dispatchEvent(new Event("activePlanUpdated"));

    sounds.playSuccess();
    setSaved(true);
    showToast("Settings saved successfully!", "success");

    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="settings-page">
      {/* HEADER */}
      <div className="glass-card settings-header-card">
        <div className="settings-header-left">
          <div className="settings-header-icon-mark">
            <SettingsIcon size={24} />
          </div>
          <div>
            <h1 className="settings-title">Preferences & Configuration</h1>
            <p className="settings-subtitle">
              Customize your study profile, active roadmap, and AI coach behavior
            </p>
          </div>
        </div>

        <button onClick={handleSave} className="settings-save-top-btn">
          {saved ? <Check size={16} /> : <Save size={16} />}
          <span>{saved ? "Saved" : "Save Changes"}</span>
        </button>
      </div>

      <div className="settings-grid-container">
        {/* PROFILE CARD */}
        <div className="glass-card settings-card">
          <div className="settings-card-header">
            <div className="settings-card-icon" style={{ background: "rgba(37, 99, 235, 0.15)", color: "var(--primary-light)" }}>
              <User size={18} />
            </div>
            <div>
              <h3>Student Profile</h3>
              <p>Personalize your workspace display</p>
            </div>
          </div>

          <div className="settings-field-group">
            <label className="settings-label">Display Name</label>
            <input
              type="text"
              className="settings-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex"
            />
          </div>

          <div className="settings-field-group">
            <label className="settings-label">Active Plan Identifier</label>
            <div style={{ display: "flex", gap: "10px" }}>
              <input
                type="number"
                min="1"
                className="settings-input"
                value={activePlanId}
                onChange={(e) => setActivePlanId(Number(e.target.value))}
              />
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem("activePlanId", String(activePlanId));
                  window.dispatchEvent(new Event("activePlanUpdated"));
                  showToast(`Switched active plan to #${activePlanId}`, "info");
                }}
                className="topbar-btn"
                style={{ background: "rgba(255, 255, 255, 0.08)", whiteSpace: "nowrap" }}
              >
                Switch Plan
              </button>
            </div>
          </div>
        </div>

        {/* STUDY PREFERENCES */}
        <div className="glass-card settings-card">
          <div className="settings-card-header">
            <div className="settings-card-icon" style={{ background: "rgba(16, 185, 129, 0.15)", color: "var(--accent-emerald)" }}>
              <Clock size={18} />
            </div>
            <div>
              <h3>Study Pacing</h3>
              <p>Configure your daily study capacity</p>
            </div>
          </div>

          <div className="settings-field-group">
            <label className="settings-label">Daily Study Target: {dailyHours} Hours</label>
            <input
              type="range"
              min="1"
              max="12"
              step="1"
              value={dailyHours}
              onChange={(e) => setDailyHours(Number(e.target.value))}
              className="settings-range-slider"
            />
          </div>

          <div className="settings-field-group">
            <label className="settings-label">Current Mastery Level</label>
            <select
              className="settings-select"
              value={currentLevel}
              onChange={(e) => setCurrentLevel(e.target.value)}
            >
              <option value="beginner">Beginner — Step-by-step foundation</option>
              <option value="intermediate">Intermediate — Balanced core coverage</option>
              <option value="advanced">Advanced — High-speed review & testing</option>
            </select>
          </div>
        </div>

        {/* AI COACH BEHAVIOR */}
        <div className="glass-card settings-card">
          <div className="settings-card-header">
            <div className="settings-card-icon" style={{ background: "rgba(37, 99, 235, 0.15)", color: "var(--primary-light)" }}>
              <Brain size={18} />
            </div>
            <div>
              <h3>AI Coach Persona</h3>
              <p>Tailor how the agent responds</p>
            </div>
          </div>

          <div className="settings-field-group">
            <label className="settings-label">Response Depth</label>
            <select
              className="settings-select"
              value={coachStyle}
              onChange={(e) => setCoachStyle(e.target.value)}
            >
              <option value="short">Concise & Direct Action Items</option>
              <option value="detailed">In-depth Explanations & Examples</option>
              <option value="socratic">Socratic Questioning & Recall</option>
            </select>
          </div>

          <div className="settings-toggle-row">
            <div>
              <div style={{ fontSize: "13.5px", fontWeight: "600", color: "#ffffff" }}>
                UI Sound Effects
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Audio chimes on task completion and Pomodoro finish
              </div>
            </div>
            <button
              onClick={() => {
                sounds.playClick();
                setSoundEnabled(!soundEnabled);
              }}
              className="settings-toggle-btn"
              style={{
                background: soundEnabled ? "#302e2d" : "rgba(107, 114, 128, 0.15)",
              }}
            >
              {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}