import { useState, useEffect } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";

let toastNotifier = null;

export function showToast(message, type = "info", duration = 3500) {
  if (toastNotifier) {
    toastNotifier(message, type, duration);
  }
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    toastNotifier = (message, type = "info", duration = 3500) => {
      const id = Date.now() + Math.random().toString(36).substr(2, 5);
      const newToast = { id, message, type, duration };

      setToasts((prev) => [...prev, newToast]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    };

    return () => {
      toastNotifier = null;
    };
  }, []);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  if (toasts.length === 0) return null;

  return (
    <div className="toast-portal-container">
      {toasts.map((toast) => {
        let Icon = Info;
        let iconClass = "toast-icon-info";

        if (toast.type === "success") {
          Icon = CheckCircle2;
          iconClass = "toast-icon-success";
        } else if (toast.type === "warning") {
          Icon = AlertTriangle;
          iconClass = "toast-icon-warning";
        } else if (toast.type === "error") {
          Icon = XCircle;
          iconClass = "toast-icon-error";
        }

        return (
          <div key={toast.id} className={`toast-card toast-${toast.type}`}>
            <div className={`toast-icon-wrap ${iconClass}`}>
              <Icon size={18} />
            </div>
            <div className="toast-text">{toast.message}</div>
            <button
              className="toast-close-btn"
              onClick={() => removeToast(toast.id)}
              aria-label="Close notification"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
