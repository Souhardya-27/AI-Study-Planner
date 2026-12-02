import { useState, useEffect, useRef } from "react";
import {
  Send,
  Sparkles,
  User,
  Bot,
  Copy,
  Check,
  RotateCcw,
  Volume2,
  VolumeX,
  BookOpen,
  CalendarDays,
  Target,
  Clock,
  HelpCircle,
} from "lucide-react";
import api from "../services/api";
import sounds from "../utils/sound";
import { showToast } from "../components/common/Toast";
import "../styles/AiCoach.css";

const SUGGESTED_PROMPTS = [
  "What is the most efficient way to study my weak topics?",
  "Am I currently on track to finish all modules before my exam?",
  "Create a 5-question active recall quiz for today's syllabus.",
  "How should I split my study hours using the Pomodoro technique?",
];

export default function AiCoach() {
  const [PLAN_ID, setPlanId] = useState(
    Number(localStorage.getItem("activePlanId")) || 4
  );
  const [plan, setPlan] = useState(null);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [speakingIndex, setSpeakingIndex] = useState(null);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm your AI Study Coach powered by Gemini and LangGraph. I have full context of your personalized study plan, daily targets, and progress. How can I assist your learning today?",
    },
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    async function loadPlan() {
      try {
        const res = await api.get(`/api/plans/${PLAN_ID}`);
        setPlan(res.data);
      } catch (e) {
        console.debug("Could not fetch plan for AI Coach:", e);
      }
    }
    loadPlan();
  }, [PLAN_ID]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (customText = null) => {
    const textToSend = typeof customText === "string" ? customText : inputMessage;
    if (!textToSend.trim() || loading) return;

    sounds.playClick();
    const userMsg = { role: "user", content: textToSend.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setLoading(true);

    try {
      const res = await api.post("/api/ai-coach/chat", {
        plan_id: PLAN_ID,
        message: textToSend.trim(),
      });

      const replyContent =
        res.data?.reply ||
        "I analyzed your current study schedule and goals. Keep focusing on high-priority topics!";

      sounds.playSuccess();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: replyContent,
        },
      ]);
    } catch (err) {
      console.error("AI Coach chat error:", err);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I encountered an issue connecting to the AI agent. Please make sure the Python FastAPI backend is running.",
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text, index) => {
    navigator.clipboard.writeText(text);
    sounds.playClick();
    setCopiedIndex(index);
    showToast("Copied to clipboard", "info");
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleSpeak = (text, index) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (speakingIndex === index) {
      window.speechSynthesis.cancel();
      setSpeakingIndex(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.onend = () => setSpeakingIndex(null);
    utterance.onerror = () => setSpeakingIndex(null);

    setSpeakingIndex(index);
    window.speechSynthesis.speak(utterance);
  };

  const clearChat = () => {
    sounds.playClick();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeakingIndex(null);
    setMessages([
      {
        role: "assistant",
        content:
          "Chat history reset. How can I help you with your study plan today?",
      },
    ]);
  };

  return (
    <div className="ai-coach-page">
      {/* COACH HEADER & CONTEXT BAR */}
      <div className="glass-card ai-coach-header-card">
        <div className="coach-header-left">
          <div className="coach-header-icon-mark">
            <Sparkles size={24} />
          </div>
          <div>
            <h1 className="coach-title">AI Study Coach</h1>
            <p className="coach-subtitle">
              Interactive cognitive mentor tailored to Plan #{PLAN_ID}
            </p>
          </div>
        </div>

        {plan && (
          <div className="coach-context-pill">
            <BookOpen size={14} />
            <span className="coach-context-goal">{plan.goal}</span>
          </div>
        )}

        <button onClick={clearChat} className="coach-reset-btn" title="Clear chat history">
          <RotateCcw size={15} />
          <span>Reset Chat</span>
        </button>
      </div>

      {/* CHAT CONTAINER */}
      <div className="glass-card ai-chat-main-card">
        {/* Messages scroll area */}
        <div className="ai-chat-messages-area">
          {messages.map((msg, index) => {
            const isAssistant = msg.role === "assistant";
            return (
              <div
                key={index}
                className={`chat-message-bubble-wrap ${
                  isAssistant ? "chat-msg-assistant" : "chat-msg-user"
                }`}
              >
                <div className="chat-avatar-box">
                  {isAssistant ? <Sparkles size={16} /> : <User size={16} />}
                </div>

                <div className="chat-content-container">
                  <div className="chat-sender-name">
                    {isAssistant ? "StudyPilot AI Coach" : "You"}
                  </div>

                  <div className={`chat-bubble-text ${msg.isError ? "chat-msg-error" : ""}`}>
                    {msg.content}
                  </div>

                  {isAssistant && (
                    <div className="chat-bubble-actions">
                      <button
                        onClick={() => handleCopy(msg.content, index)}
                        className="chat-action-icon-btn"
                        title="Copy message"
                      >
                        {copiedIndex === index ? <Check size={13} style={{ color: "var(--accent-emerald)" }} /> : <Copy size={13} />}
                      </button>
                      <button
                        onClick={() => handleSpeak(msg.content, index)}
                        className="chat-action-icon-btn"
                        title={speakingIndex === index ? "Stop speaking" : "Read aloud"}
                      >
                        {speakingIndex === index ? (
                          <VolumeX size={13} style={{ color: "var(--accent-rose)" }} />
                        ) : (
                          <Volume2 size={13} />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="chat-message-bubble-wrap chat-msg-assistant">
              <div className="chat-avatar-box">
                <Sparkles size={16} />
              </div>
              <div className="chat-content-container">
                <div className="chat-sender-name">StudyPilot AI Coach</div>
                <div className="chat-typing-indicator">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Prompts Pill Row */}
        <div className="coach-suggested-prompts-row">
          {SUGGESTED_PROMPTS.map((prompt, i) => (
            <button
              key={i}
              onClick={() => handleSend(prompt)}
              className="coach-prompt-chip"
              disabled={loading}
            >
              <Sparkles size={12} style={{ color: "var(--primary-light)" }} />
              <span>{prompt}</span>
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="ai-chat-input-wrapper">
          <textarea
            rows={1}
            placeholder="Ask your coach anything about concepts, revision, time management..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />

          <button
            onClick={() => handleSend()}
            disabled={!inputMessage.trim() || loading}
            className="ai-chat-send-btn"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}