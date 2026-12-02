import { useEffect, useState } from "react";
import {
  Menu,
  Search,
  Timer,
  PlusCircle,
  Bell,
  Sparkles,
  User,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import sounds from "../../utils/sound";

export default function Topbar({
  onToggleMobileMenu,
  onOpenCommandPalette,
  onOpenPomodoro,
  onOpenGenerateModal,
}) {
  const [userName, setUserName] = useState(
    localStorage.getItem("userName") || "Student"
  );
  const navigate = useNavigate();

  useEffect(() => {
    const updateUserName = () => {
      setUserName(localStorage.getItem("userName") || "Student");
    };

    window.addEventListener("userNameUpdated", updateUserName);
    window.addEventListener("studypilotSettingsUpdated", updateUserName);

    return () => {
      window.removeEventListener("userNameUpdated", updateUserName);
      window.removeEventListener("studypilotSettingsUpdated", updateUserName);
    };
  }, []);

  const getInitials = (name) => {
    if (!name) return "S";
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="mobile-menu-trigger"
          onClick={onToggleMobileMenu}
          aria-label="Open Navigation Menu"
        >
          <Menu size={20} />
        </button>

        {/* Global Search / Command Bar Trigger */}
        <div
          className="topbar-search-trigger"
          onClick={() => {
            sounds.playClick();
            if (onOpenCommandPalette) onOpenCommandPalette();
          }}
          title="Search anything or run commands"
        >
          <Search size={16} />
          <span>Quick actions & search...</span>
          <kbd className="search-shortcut-kbd">Ctrl K</kbd>
        </div>
      </div>

      <div className="topbar-right">
        {/* Pomodoro Focus Studio Trigger */}
        <button
          className="topbar-btn"
          onClick={() => {
            sounds.playClick();
            if (onOpenPomodoro) onOpenPomodoro();
          }}
          title="Open Pomodoro Focus Timer"
        >
          <Timer size={16} style={{ color: "var(--accent-purple)" }} />
          <span style={{ display: "inline-block" }}>Focus Timer</span>
        </button>

        {/* Generate Plan Button */}
        <button
          className="topbar-btn topbar-btn-primary"
          onClick={() => {
            sounds.playClick();
            if (onOpenGenerateModal) onOpenGenerateModal();
          }}
          title="Generate AI Study Plan"
        >
          <Sparkles size={16} />
          <span>New Plan</span>
        </button>

        {/* User Profile Pill */}
        <div
          className="topbar-user-pill"
          onClick={() => {
            sounds.playClick();
            navigate("/settings");
          }}
          title="Open Settings & Profile"
        >
          <div className="user-avatar-circle">{getInitials(userName)}</div>
          <span className="user-name-text">{userName}</span>
        </div>
      </div>
    </header>
  );
}