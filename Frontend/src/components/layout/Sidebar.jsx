import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  BarChart3,
  Sparkles,
  Settings,
  PlusCircle,
  ChevronRight,
} from "lucide-react";
import sounds from "../../utils/sound";

const navigation = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Study Plan",
    path: "/study-plan",
    icon: BookOpen,
  },
  {
    name: "Calendar",
    path: "/calendar",
    icon: CalendarDays,
  },
  {
    name: "Progress & Analytics",
    path: "/progress",
    icon: BarChart3,
  },
  {
    name: "AI Study Coach",
    path: "/ai-coach",
    icon: Sparkles,
  },
];

export default function Sidebar({ isOpen, onClose, onOpenGenerateModal }) {
  const [activePlanId, setActivePlanId] = useState(
    Number(localStorage.getItem("activePlanId")) || 4
  );
  const [activePlanGoal, setActivePlanGoal] = useState(
    localStorage.getItem("activePlanGoal") || "GATE Computer Science 2026"
  );
  const [userName, setUserName] = useState(
    localStorage.getItem("userName") || "Student"
  );

  const location = useLocation();

  useEffect(() => {
    const handleUpdate = () => {
      setActivePlanId(Number(localStorage.getItem("activePlanId")) || 4);
      setActivePlanGoal(localStorage.getItem("activePlanGoal") || "GATE Computer Science 2026");
      setUserName(localStorage.getItem("userName") || "Student");
    };

    window.addEventListener("studypilotSettingsUpdated", handleUpdate);
    window.addEventListener("userNameUpdated", handleUpdate);
    window.addEventListener("activePlanUpdated", handleUpdate);

    return () => {
      window.removeEventListener("studypilotSettingsUpdated", handleUpdate);
      window.removeEventListener("userNameUpdated", handleUpdate);
      window.removeEventListener("activePlanUpdated", handleUpdate);
    };
  }, []);

  return (
    <aside className={`sidebar ${isOpen ? "mobile-open" : ""}`}>
      {/* Brand Header */}
      <div className="brand-section">
        <NavLink to="/dashboard" className="brand-wrapper" onClick={() => sounds.playClick()}>
          <div className="brand-logo-mark">
            <Sparkles size={22} />
          </div>
          <div>
            <div className="brand-title">StudyPilot</div>
            <div className="brand-subtitle">AI Intelligence</div>
          </div>
        </NavLink>
      </div>

      {/* Active Plan Widget / Switcher */}
      <div
        className="sidebar-plan-card"
        onClick={() => {
          sounds.playClick();
          if (onOpenGenerateModal) onOpenGenerateModal();
        }}
        title="Click to generate or switch study plan"
      >
        <div className="sidebar-plan-header">
          <span className="sidebar-plan-tag">ACTIVE PLAN</span>
          <span className="sidebar-plan-id">#{activePlanId}</span>
        </div>
        <div className="sidebar-plan-title">{activePlanGoal}</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "8px", fontSize: "11px", color: "var(--primary-light)" }}>
          <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <PlusCircle size={12} /> New Plan
          </span>
          <ChevronRight size={13} />
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="sidebar-nav">
        <div className="sidebar-nav-label">Workspace</div>
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => {
                sounds.playClick();
                if (onClose) onClose();
              }}
              className={({ isActive }) =>
                `nav-link ${isActive ? "nav-link-active" : ""}`
              }
            >
              <Icon size={18} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}

        <div className="sidebar-nav-label" style={{ marginTop: "12px" }}>System</div>
        <NavLink
          to="/settings"
          onClick={() => {
            sounds.playClick();
            if (onClose) onClose();
          }}
          className={({ isActive }) =>
            `nav-link ${isActive ? "nav-link-active" : ""}`
          }
        >
          <Settings size={18} />
          <span>Settings</span>
        </NavLink>
      </nav>

      {/* Bottom AI Status & User Info */}
      <div className="sidebar-bottom">
        <div className="ai-status-pill">
          <div className="status-live-dot" />
          <div className="ai-status-info">
            <strong>StudyPilot</strong>
            <span>Autonomous Agent Active</span>
          </div>
        </div>
      </div>
    </aside>
  );
}