import { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Sparkles,
  X,
  Coffee,
  Brain,
  CheckCircle2,
} from "lucide-react";
import sounds from "../../utils/sound";
import { showToast } from "./Toast";
import triggerConfetti from "../../utils/confetti";

export default function PomodoroTimer({ isOpen, onClose, currentTaskTitle }) {
  const [mode, setMode] = useState("focus"); // 'focus' | 'shortBreak' | 'longBreak'
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);

  const timerRef = useRef(null);

  const MODES = {
    focus: { name: "Focus Session", duration: 25 * 60, icon: Brain, color: "#2563eb" },
    shortBreak: { name: "Short Break", duration: 5 * 60, icon: Coffee, color: "#10b981" },
    longBreak: { name: "Long Break", duration: 15 * 60, icon: Sparkles, color: "#0ea5e9" },
  };

  const totalDuration = MODES[mode].duration;
  const progressPercent = ((totalDuration - timeLeft) / totalDuration) * 100;

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setIsRunning(false);
            sounds.playTimerAlert();
            triggerConfetti();

            if (mode === "focus") {
              const newCount = sessionsCompleted + 1;
              setSessionsCompleted(newCount);
              showToast("🎉 Great focus session completed! Take a well-deserved break.", "success");
              setMode(newCount % 4 === 0 ? "longBreak" : "shortBreak");
              return newCount % 4 === 0 ? 15 * 60 : 5 * 60;
            } else {
              showToast("Break is over! Ready to get back into focus?", "info");
              setMode("focus");
              return 25 * 60;
            }
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [isRunning, mode, sessionsCompleted]);

  const switchMode = (newMode) => {
    sounds.playClick();
    setIsRunning(false);
    setMode(newMode);
    setTimeLeft(MODES[newMode].duration);
  };

  const toggleTimer = () => {
    sounds.playClick();
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    sounds.playClick();
    setIsRunning(false);
    setTimeLeft(MODES[mode].duration);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sounds.setEnabled(next);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  if (!isOpen) return null;

  const ActiveIcon = MODES[mode].icon;

  const radius = 96;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  return (
    <div className="pomodoro-backdrop" onClick={onClose}>
      <div className="pomodoro-modal" onClick={(e) => e.stopPropagation()}>
        <div className="pomodoro-header">
          <div className="pomodoro-title-wrap">
            <div className="pomodoro-badge-icon" style={{ background: `${MODES[mode].color}22`, color: MODES[mode].color }}>
              <ActiveIcon size={18} />
            </div>
            <div>
              <h3>Pomodoro Focus Studio</h3>
              <p>Deep work and spaced cognitive intervals</p>
            </div>
          </div>
          <div className="pomodoro-top-actions">
            <button
              className="pomo-icon-btn"
              onClick={toggleSound}
              title={soundEnabled ? "Mute sounds" : "Enable sounds"}
            >
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
            <button className="pomo-icon-btn pomo-close-btn" onClick={onClose} title="Close timer">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="pomodoro-tabs">
          <button
            className={`pomo-tab ${mode === "focus" ? "pomo-tab-active" : ""}`}
            onClick={() => switchMode("focus")}
          >
            <Brain size={15} />
            <span>Focus (25m)</span>
          </button>
          <button
            className={`pomo-tab ${mode === "shortBreak" ? "pomo-tab-active" : ""}`}
            onClick={() => switchMode("shortBreak")}
          >
            <Coffee size={15} />
            <span>Short Break (5m)</span>
          </button>
          <button
            className={`pomo-tab ${mode === "longBreak" ? "pomo-tab-active" : ""}`}
            onClick={() => switchMode("longBreak")}
          >
            <Sparkles size={15} />
            <span>Long Break (15m)</span>
          </button>
        </div>

        {/* Circular Timer Display */}
        <div className="pomodoro-clock-container">
          <div className="pomodoro-svg-wrap">
            <svg width="240" height="240" viewBox="0 0 240 240" className="pomodoro-svg">
              <circle
                cx="120"
                cy="120"
                r={radius}
                className="pomodoro-circle-bg"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                className="pomodoro-circle-fill"
                style={{
                  stroke: MODES[mode].color,
                  strokeDasharray: circumference,
                  strokeDashoffset: strokeDashoffset,
                }}
              />
            </svg>
            <div className="pomodoro-time-inner">
              <span className="pomodoro-time-digits">{formattedTime}</span>
              <span className="pomodoro-mode-label">{MODES[mode].name}</span>
            </div>
          </div>
        </div>

        {/* Current task focus banner if provided */}
        {currentTaskTitle && (
          <div className="pomodoro-task-chip">
            <CheckCircle2 size={15} className="pomo-task-icon" />
            <span className="pomo-task-label">Active Task:</span>
            <span className="pomo-task-name">{currentTaskTitle}</span>
          </div>
        )}

        {/* Controls */}
        <div className="pomodoro-controls">
          <button
            className="pomo-btn-secondary"
            onClick={resetTimer}
            title="Reset timer"
          >
            <RotateCcw size={18} />
            <span>Reset</span>
          </button>

          <button
            className={`pomo-btn-primary ${isRunning ? "pomo-btn-pause" : "pomo-btn-play"}`}
            onClick={toggleTimer}
            style={{
              background: isRunning
                ? "rgba(239, 68, 68, 0.18)"
                : `linear-gradient(135deg, ${MODES[mode].color}, #0284c7)`,
              borderColor: isRunning ? "#ef4444" : "transparent",
              color: isRunning ? "#ef4444" : "#ffffff",
            }}
          >
            {isRunning ? (
              <>
                <Pause size={20} />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play size={20} fill="currentColor" />
                <span>Start Focus</span>
              </>
            )}
          </button>
        </div>

        {/* Footer info stats */}
        <div className="pomodoro-footer-stats">
          <div className="pomo-stat-item">
            <span className="pomo-stat-label">Completed Sessions:</span>
            <span className="pomo-stat-val">🔥 {sessionsCompleted}</span>
          </div>
          <div className="pomo-stat-item">
            <span className="pomo-stat-label">Interval Strategy:</span>
            <span className="pomo-stat-val">4x Focus = Long Break</span>
          </div>
        </div>
      </div>
    </div>
  );
}
