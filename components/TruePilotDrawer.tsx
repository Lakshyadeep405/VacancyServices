"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Sparkles, 
  X, 
  Send, 
  Bot, 
  User, 
  Copy, 
  Check, 
  Briefcase, 
  ChevronRight, 
  Flame, 
  Mail, 
  HelpCircle, 
  DollarSign, 
  FileText,
  Maximize2,
  Minimize2,
  ExternalLink
} from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  isLimitReached?: boolean;
  feedbackUrl?: string;
  supportEmail?: string;
}

interface ActiveJob {
  id?: string;
  title: string;
  company: string;
  location?: string;
  salary?: string;
  skills_required?: string[] | string;
  description?: string;
}

function renderContentWithLinks(text: string) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, index) => {
    if (part.match(urlRegex)) {
      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-electric underline font-bold hover:text-blue-700 break-all inline-flex items-center gap-0.5"
        >
          {part}
          <ExternalLink size={11} className="inline ml-0.5" />
        </a>
      );
    }
    return part;
  });
}

export default function TruePilotDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "👋 Hi! I'm **TruePilot**, your AI Career Copilot. Pick a role or ask me anything — I can evaluate your job fit, draft cold recruiter emails, generate interview answers, or review salary negotiation tactics.",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeJob, setActiveJob] = useState<ActiveJob | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, loading]);

  // Global listener for "open-truepilot" custom events
  useEffect(() => {
    const handler = (e: any) => {
      const detail = e.detail || {};
      if (detail.job) {
        setActiveJob(detail.job);
      }
      setIsOpen(true);
      if (detail.action) {
        triggerAction(detail.action, detail.job);
      }
    };

    window.addEventListener("open-truepilot" as any, handler);
    return () => window.removeEventListener("open-truepilot" as any, handler);
  }, []);

  const triggerAction = async (action: string, jobOverride?: ActiveJob) => {
    const job = jobOverride || activeJob;
    let promptTitle = "";
    if (action === "evaluate_fit") promptTitle = `Evaluate my fit for ${job ? job.title + " at " + job.company : "this role"}`;
    else if (action === "cold_message") promptTitle = `Draft a cold outreach message to the recruiter at ${job?.company || "the company"}`;
    else if (action === "interview_prep") promptTitle = `Give me an interview prep cheatsheet for ${job?.title || "this role"}`;
    else if (action === "salary_negotiation") promptTitle = `Salary insights & negotiation script for ${job?.title || "this role"}`;
    else if (action === "resume_tips") promptTitle = `What ATS keywords should I add to my resume for this role?`;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: promptTitle,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch("/api/copilot/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg],
          job,
          action,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429 || data.limitReached) {
          const limitMsg: Message = {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: data.error || "Daily AI chat limit reached. Resets at midnight IST. Please contact support for more guidance or submit your request via our feedback form.",
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            isLimitReached: true,
            feedbackUrl: data.feedbackUrl || "https://forms.gle/qzrufNtQcvTjcQqh7",
            supportEmail: data.supportEmail || "lakshyadeep192@gmail.com",
          };
          setMessages((prev) => [...prev, limitMsg]);
          return;
        }
        throw new Error(data.error || "Failed to generate reply");
      }

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const isLimit = err.message?.toLowerCase().includes("limit reached") || err.message?.toLowerCase().includes("quota exceeded");
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: isLimit ? err.message : `⚠️ ${err.message || "Failed to get a response. Please try again."}`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isLimitReached: isLimit,
          feedbackUrl: "https://forms.gle/qzrufNtQcvTjcQqh7",
          supportEmail: "lakshyadeep192@gmail.com",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || loading) return;

    const userText = input.trim();
    setInput("");

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch("/api/copilot/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg],
          job: activeJob,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429 || data.limitReached) {
          const limitMsg: Message = {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: data.error || "Daily AI chat limit reached. Resets at midnight IST. Please contact support for more guidance or submit your request via our feedback form.",
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            isLimitReached: true,
            feedbackUrl: data.feedbackUrl || "https://forms.gle/qzrufNtQcvTjcQqh7",
            supportEmail: data.supportEmail || "lakshyadeep192@gmail.com",
          };
          setMessages((prev) => [...prev, limitMsg]);
          return;
        }
        throw new Error(data.error || "Failed to send message");
      }

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const isLimit = err.message?.toLowerCase().includes("limit reached") || err.message?.toLowerCase().includes("quota exceeded");
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: isLimit ? err.message : `⚠️ ${err.message || "Unable to reach TruePilot right now."}`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isLimitReached: isLimit,
          feedbackUrl: "https://forms.gle/qzrufNtQcvTjcQqh7",
          supportEmail: "lakshyadeep192@gmail.com",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <div className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-40">
          <button
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-5 py-2.5 sm:py-3.5 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 hover:from-black hover:to-indigo-900 text-white rounded-full shadow-[0_8px_30px_rgba(0,229,153,0.25)] border border-emerald-500/30 hover:border-emerald-400 transition-all duration-300 transform hover:scale-105 group active:scale-95"
            aria-label="Open TruePilot AI Career Copilot"
          >
            <div className="relative">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-[#00E599] to-emerald-400 flex items-center justify-center text-slate-950 font-black shadow-md">
                <Sparkles size={15} className="text-slate-950 animate-pulse" />
              </div>
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-slate-950 animate-ping" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-slate-950" />
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-black tracking-wider uppercase flex items-center gap-1.5 text-white">
                TruePilot <span className="text-[10px] bg-emerald-500/20 text-[#00E599] px-1.5 py-0.5 rounded font-mono">AI</span>
              </div>
              <div className="text-[10px] text-slate-300 font-medium">Your Career Copilot</div>
            </div>
          </button>
        </div>
      )}

      {/* Slide-out TruePilot Drawer */}
      {isOpen && (
        <div 
          className={`fixed bottom-0 right-0 sm:bottom-6 sm:right-6 z-50 flex flex-col bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] rounded-t-3xl sm:rounded-3xl transition-all duration-300 overflow-hidden ${
            isExpanded 
              ? "w-full sm:w-[680px] h-[100dvh] sm:h-[85vh]" 
              : "w-full sm:w-[440px] h-[88dvh] sm:h-[680px]"
          }`}
        >
          {/* Top Header */}
          <div className="bg-slate-950 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#00E599] to-emerald-400 flex items-center justify-center text-slate-950 shadow-md">
                <Bot size={20} className="text-slate-950" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-sm tracking-wide text-white">TruePilot</h3>
                  <span className="text-[10px] bg-emerald-500/20 text-[#00E599] border border-emerald-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
                    ONLINE
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">Context-aware Career Copilot</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors hidden sm:block"
                title={isExpanded ? "Collapse" : "Expand"}
              >
                {isExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                title="Close TruePilot"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Active Job Context Chip (if a job is focused) */}
          {activeJob && (
            <div className="bg-emerald-50/80 border-b border-emerald-100 px-4 py-2.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 truncate text-emerald-950 font-medium">
                <Briefcase size={14} className="text-emerald-600 flex-shrink-0" />
                <span className="truncate">
                  Focused on: <strong className="font-bold text-slate-900">{activeJob.title}</strong> at <span className="text-emerald-700 font-bold">{activeJob.company}</span>
                </span>
              </div>
              <button
                onClick={() => setActiveJob(null)}
                className="text-[11px] text-slate-400 hover:text-rose-600 font-medium ml-2 flex-shrink-0"
                title="Clear job context"
              >
                Clear
              </button>
            </div>
          )}

          {/* Quick Action Pills Row */}
          <div className="bg-slate-50 border-b border-slate-200/80 px-3 py-2 overflow-x-auto no-scrollbar flex items-center gap-1.5">
            <button
              onClick={() => triggerAction("evaluate_fit")}
              disabled={loading}
              className="flex-shrink-0 px-2.5 py-1 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-[11px] font-bold rounded-lg border border-slate-200 shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Flame size={12} className="text-amber-500" />
              Fit Score
            </button>
            <button
              onClick={() => triggerAction("cold_message")}
              disabled={loading}
              className="flex-shrink-0 px-2.5 py-1 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-[11px] font-bold rounded-lg border border-slate-200 shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Mail size={12} className="text-blue-500" />
              Cold Outreach
            </button>
            <button
              onClick={() => triggerAction("interview_prep")}
              disabled={loading}
              className="flex-shrink-0 px-2.5 py-1 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-[11px] font-bold rounded-lg border border-slate-200 shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <HelpCircle size={12} className="text-purple-500" />
              Interview Q&A
            </button>
            <button
              onClick={() => triggerAction("salary_negotiation")}
              disabled={loading}
              className="flex-shrink-0 px-2.5 py-1 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-[11px] font-bold rounded-lg border border-slate-200 shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <DollarSign size={12} className="text-emerald-500" />
              Salary Script
            </button>
            <button
              onClick={() => triggerAction("resume_tips")}
              disabled={loading}
              className="flex-shrink-0 px-2.5 py-1 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-[11px] font-bold rounded-lg border border-slate-200 shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <FileText size={12} className="text-rose-500" />
              ATS Keywords
            </button>
          </div>

          {/* Chat Messages Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/50">
            {messages.map((m) => {
              const isAssistant = m.role === "assistant";
              return (
                <div
                  key={m.id}
                  className={`flex gap-3 text-xs leading-relaxed ${
                    isAssistant ? "items-start" : "items-start flex-row-reverse"
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ${
                      isAssistant
                        ? "bg-slate-900 text-[#00E599]"
                        : "bg-indigo-600 text-white font-bold"
                    }`}
                  >
                    {isAssistant ? <Sparkles size={14} /> : <User size={14} />}
                  </div>

                  <div className={`group relative max-w-[85%] ${isAssistant ? "text-slate-800" : "text-white"}`}>
                    <div
                      className={`p-3.5 rounded-2xl shadow-sm ${
                        isAssistant
                          ? "bg-white border border-slate-200/90 text-slate-800 rounded-tl-sm whitespace-pre-wrap"
                          : "bg-gradient-to-r from-slate-950 to-indigo-950 text-white rounded-tr-sm"
                      }`}
                    >
                      {renderContentWithLinks(m.content)}

                      {m.isLimitReached && (
                        <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                          <a
                            href={m.feedbackUrl || "https://forms.gle/qzrufNtQcvTjcQqh7"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs"
                          >
                            <span>Share Feedback</span>
                            <ExternalLink size={13} />
                          </a>
                          <a
                            href={`mailto:${m.supportEmail || "lakshyadeep192@gmail.com"}?subject=${encodeURIComponent("VacancyServices AI Copilot Guidance & Limit Request")}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all"
                          >
                            <Mail size={13} />
                            <span>Contact Support</span>
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-1 px-1 text-[10px] text-slate-400">
                      <span>{m.timestamp}</span>
                      {isAssistant && (
                        <button
                          onClick={() => handleCopy(m.id, m.content)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-slate-600 flex items-center gap-1 ml-2"
                          title="Copy response"
                        >
                          {copiedId === m.id ? (
                            <>
                              <Check size={11} className="text-emerald-600" />
                              <span className="text-emerald-600 font-semibold">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy size={11} />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex gap-3 items-start">
                <div className="w-7 h-7 rounded-xl bg-slate-900 text-[#00E599] flex items-center justify-center flex-shrink-0 animate-pulse">
                  <Sparkles size={14} />
                </div>
                <div className="bg-white border border-slate-200 p-3.5 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#00E599] animate-bounce" />
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.2s]" />
                  <div className="w-2 h-2 rounded-full bg-emerald-300 animate-bounce [animation-delay:0.4s]" />
                  <span className="text-[11px] text-slate-500 font-medium ml-1">TruePilot is analyzing...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input Bar */}
          <form onSubmit={handleSend} className="p-3 sm:p-4 bg-white border-t border-slate-200 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={activeJob ? `Ask anything about ${activeJob.company}...` : "Ask TruePilot (e.g. salary, resume, tips)..."}
              className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-100/80 focus:bg-white text-slate-900 text-xs rounded-2xl border border-transparent focus:border-[#00E599] focus:outline-none transition-all placeholder:text-slate-400"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="p-2.5 bg-slate-950 hover:bg-emerald-600 disabled:bg-slate-200 text-white disabled:text-slate-400 rounded-2xl transition-all shadow-md active:scale-95 flex-shrink-0"
              title="Send message"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
