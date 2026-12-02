import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  BarChart3,
  Sparkles,
  Settings,
  PlusCircle,
  Timer,
  X,
  ArrowRight,
} from "lucide-react";
import sounds from "../../utils/sound";

export default function CommandPalette({ isOpen, onClose, onOpenGenerateModal, onOpenPomodoro }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onClose ? onClose(!isOpen) : null;
      } else if (e.key === "Escape" && isOpen) {
        onClose(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const actions = [
    {
      id: "dashboard",
      name: "Go to Dashboard",
      category: "Navigation",
      icon: LayoutDashboard,
      perform: () => navigate("/dashboard"),
    },
    {
      id: "study-plan",
      name: "View Study Plan & Tasks",
      category: "Navigation",
      icon: BookOpen,
      perform: () => navigate("/study-plan"),
    },
    {
      id: "calendar",
      name: "Open Study Calendar",
      category: "Navigation",
      icon: CalendarDays,
      perform: () => navigate("/calendar"),
    },
    {
      id: "progress",
      name: "View Analytics & Progress",
      category: "Navigation",
      icon: BarChart3,
      perform: () => navigate("/progress"),
    },
    {
      id: "ai-coach",
      name: "Chat with AI Study Coach",
      category: "AI Tools",
      icon: Sparkles,
      perform: () => navigate("/ai-coach"),
    },
    {
      id: "generate-plan",
      name: "Generate New AI Study Plan",
      category: "Actions",
      icon: PlusCircle,
      perform: () => {
        if (onOpenGenerateModal) onOpenGenerateModal();
      },
    },
    {
      id: "pomodoro",
      name: "Open Pomodoro Focus Timer",
      category: "Tools",
      icon: Timer,
      perform: () => {
        if (onOpenPomodoro) onOpenPomodoro();
      },
    },
    {
      id: "settings",
      name: "Open Settings & Preferences",
      category: "Navigation",
      icon: Settings,
      perform: () => navigate("/settings"),
    },
  ];

  const filtered = actions.filter(
    (action) =>
      action.name.toLowerCase().includes(query.toLowerCase()) ||
      action.category.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (action) => {
    sounds.playClick();
    action.perform();
    onClose(false);
  };

  return (
    <div className="command-palette-backdrop" onClick={() => onClose(false)}>
      <div className="command-palette-modal" onClick={(e) => e.stopPropagation()}>
        <div className="command-palette-search">
          <Search size={20} className="command-search-icon" />
          <input
            type="text"
            placeholder="Type a command or jump to page... (Esc to exit)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <button className="command-close-btn" onClick={() => onClose(false)}>
            <X size={16} />
          </button>
        </div>

        <div className="command-palette-list">
          {filtered.length === 0 ? (
            <div className="command-empty">No matching commands found.</div>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="command-item"
                  onClick={() => handleSelect(item)}
                >
                  <div className="command-item-left">
                    <div className="command-icon-box">
                      <Icon size={16} />
                    </div>
                    <span className="command-item-name">{item.name}</span>
                  </div>
                  <div className="command-item-right">
                    <span className="command-category-tag">{item.category}</span>
                    <ArrowRight size={14} className="command-arrow" />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="command-palette-footer">
          <span>Use <strong>Navigation</strong> or search commands</span>
          <span className="command-shortcut-tip"><kbd>ESC</kbd> to close</span>
        </div>
      </div>
    </div>
  );
}
