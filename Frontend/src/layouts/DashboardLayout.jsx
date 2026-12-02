import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import ToastContainer, { showToast } from "../components/common/Toast";
import CommandPalette from "../components/common/CommandPalette";
import PomodoroTimer from "../components/common/PomodoroTimer";
import GeneratePlanModel from "../components/dashboard/GeneratePlanModel";
import triggerConfetti from "../utils/confetti";
import sounds from "../utils/sound";

export default function DashboardLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [pomodoroOpen, setPomodoroOpen] = useState(false);
  const [generateModalOpen, setGenerateModalOpen] = useState(false);

  const handlePlanGenerated = (data) => {
    sounds.playSuccess();
    triggerConfetti(0.5, 0.4);

    if (data?.plan_id) {
      localStorage.setItem("activePlanId", String(data.plan_id));
      if (data?.study_plan?.goal) {
        localStorage.setItem("activePlanGoal", data.study_plan.goal);
      }
      window.dispatchEvent(new Event("activePlanUpdated"));
      showToast(`🚀 Study Plan #${data.plan_id} generated successfully!`, "success");
    }

    setGenerateModalOpen(false);

    // Reload or refresh views
    window.dispatchEvent(new Event("refreshPlanData"));
  };

  return (
    <div className="app-shell">
      {/* Toast Notification Portal */}
      <ToastContainer />

      {/* Global Command Palette */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={setCommandPaletteOpen}
        onOpenGenerateModal={() => setGenerateModalOpen(true)}
        onOpenPomodoro={() => setPomodoroOpen(true)}
      />

      {/* Global Pomodoro Timer */}
      <PomodoroTimer
        isOpen={pomodoroOpen}
        onClose={() => setPomodoroOpen(false)}
      />

      {/* Global Generate Plan Modal */}
      {generateModalOpen && (
        <GeneratePlanModel
          onClose={() => setGenerateModalOpen(false)}
          onGenerated={handlePlanGenerated}
        />
      )}

      {/* Main Sidebar */}
      <Sidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onOpenGenerateModal={() => setGenerateModalOpen(true)}
      />

      {/* Main Page Area */}
      <div className="main-area">
        <Topbar
          onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onOpenPomodoro={() => setPomodoroOpen(true)}
          onOpenGenerateModal={() => setGenerateModalOpen(true)}
        />

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}