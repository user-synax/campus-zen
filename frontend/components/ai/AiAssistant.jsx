"use client";

import { Orb } from "@yogesharc/thinking-orbs";
import {
  AlertCircle,
  ArrowUp,
  History as HistoryIcon,
  Info,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Markdown } from "@/components/app/Markdown";
import { useCurrentUser } from "@/lib/hooks/useRequireSession";
import { cn } from "@/lib/utils";

const QUICK_QUESTIONS = [
  "How do I write my first post?",
  "What is the Anonymous Hub?",
  "How do I make my account private?",
  "How do streaks and badges work?",
  "How do I delete my account?",
];

const MAX_HISTORY = 30;
const HISTORY_PREFIX = "cz-ai-history:";

function newId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function titleFrom(text) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 52 ? `${clean.slice(0, 52).trimEnd()}…` : clean;
}

function timeLabel(timestamp) {
  const diff = Math.max(0, Date.now() - timestamp);
  if (diff < 60_000) return "Just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  if (diff < 604_800_000) return `${Math.floor(diff / 86_400_000)}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

function loadHistory(storageKey) {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (conversation) =>
          conversation &&
          typeof conversation.id === "string" &&
          Array.isArray(conversation.messages),
      )
      .map((conversation) => {
        const createdAt = Number(conversation.createdAt) || Date.now();
        return {
          id: conversation.id,
          title:
            typeof conversation.title === "string" &&
            conversation.title.trim()
              ? conversation.title.trim()
              : "Chat",
          createdAt,
          updatedAt: Number(conversation.updatedAt) || createdAt,
          messages: conversation.messages
            .filter(
              (message) =>
                message &&
                (message.role === "user" || message.role === "assistant") &&
                typeof message.content === "string" &&
                message.content.trim(),
            )
            .map((message) => ({
              id: typeof message.id === "string" ? message.id : newId(),
              role: message.role,
              content: message.content,
            })),
        };
      })
      .filter((conversation) => conversation.messages.length > 0)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

function ActiveOrb({ size = 20, label, paused = false, speed = 1 }) {
  return (
    <Orb
      state="reasoning"
      variant="twins"
      size={size}
      speed={speed}
      paused={paused}
      label={label}
      className="text-[var(--cz-accent)]"
    />
  );
}

function AiAvatar({ active = false }) {
  return (
    <span className="grid h-[32px] w-[32px] shrink-0 place-items-center rounded-full border border-[var(--cz-border-strong)] bg-[var(--cz-bg)]">
      {active ? (
        <ActiveOrb size={20} speed={1.15} label="CampusZen AI is thinking" />
      ) : (
        <Orb
          state="idle"
          variant="blink"
          size={19}
          paused
          className="text-[var(--cz-accent)]"
        />
      )}
    </span>
  );
}

function EmptyState({ onPick }) {
  return (
    <div className="flex flex-1 flex-col justify-center py-8 sm:py-10">
      <div className="grid h-[64px] w-[64px] place-items-center rounded-full border border-[var(--cz-border-strong)] bg-[var(--cz-surface)]">
        <ActiveOrb size={40} speed={0.9} label="CampusZen AI" />
      </div>

      <h2 className="mt-5 text-[26px] leading-[1.1] font-extrabold tracking-[-0.03em] text-balance text-[var(--cz-text-primary)] sm:text-[32px]">
        Ask CampusZen AI anything.
      </h2>
      <p className="mt-2.5 max-w-[54ch] text-[15px] leading-[22px] text-[var(--cz-text-secondary)] sm:text-[16px] sm:leading-[24px]">
        Your guide to CampusZen. Learn how to post, find students and colleges,
        change your privacy, or solve an account problem.
      </p>

      <div className="mt-7">
        <p className="text-[13px] leading-[18px] font-bold text-[var(--cz-text-secondary)]">
          Quick questions
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {QUICK_QUESTIONS.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => onPick(question)}
              className="max-w-full cursor-pointer rounded-full border border-[var(--cz-border-strong)] bg-[var(--cz-bg)] px-4 py-2 text-left text-[14px] leading-[20px] font-medium break-words text-[var(--cz-text-primary)] transition-colors duration-150 hover:bg-[var(--cz-surface-strong)] active:bg-[var(--cz-border)] sm:text-[15px]"
            >
              {question}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-7 max-w-[56ch]">
        <p className="flex items-start gap-2 text-[13px] leading-[19px] text-[var(--cz-text-secondary)]">
          <Info className="mt-0.5 h-[16px] w-[16px] shrink-0" aria-hidden />
          CampusZen AI explains the app. It cannot see your account or make
          changes for you.
        </p>
        <p className="mt-2 pl-6 text-[13px] leading-[19px] text-[var(--cz-text-secondary)]">
          Still stuck? Email{" "}
          <a
            href="mailto:support@campuszen.tech"
            className="font-medium text-[var(--cz-accent)] hover:underline"
          >
            support@campuszen.tech
          </a>
          .
        </p>
      </div>
    </div>
  );
}

function ChatMessage({ message }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[86%] rounded-[20px] bg-[var(--cz-text-primary)] px-4 py-2.5 text-[15px] leading-[22px] break-words whitespace-pre-wrap text-[var(--cz-brand-contrast)] sm:max-w-[78%]">
          {message.content}
        </div>
      </div>
    );
  }

  if (message.streaming && !message.content) return null;

  return (
    <div className="flex items-start gap-3">
      <AiAvatar />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-[18px] font-bold text-[var(--cz-text-primary)]">
          CampusZen AI
        </p>
        <div
          className={cn(
            "ai-reply mt-1 max-w-[68ch] text-[15px] leading-[23px] text-[var(--cz-text-primary)]",
            message.streaming && "is-streaming",
          )}
        >
          <Markdown body={message.content} />
        </div>
      </div>
    </div>
  );
}

function ThinkingRow() {
  return (
    <output className="flex items-center gap-3" aria-live="polite">
      <AiAvatar active />
      <p className="text-[15px] leading-[22px]">
        <span className="font-bold text-[var(--cz-text-primary)]">
          CampusZen AI
        </span>{" "}
        <span className="text-[var(--cz-text-secondary)]">is thinking…</span>
      </p>
    </output>
  );
}

function ErrorRow({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-[16px] border border-[color-mix(in_srgb,var(--cz-error)_35%,var(--cz-border))] bg-[color-mix(in_srgb,var(--cz-error)_6%,var(--cz-bg))] px-4 py-3"
    >
      <AlertCircle
        className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--cz-error)]"
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] leading-[20px] font-bold text-[var(--cz-text-primary)]">
          I couldn&apos;t answer that.
        </p>
        <p className="mt-0.5 text-[14px] leading-[20px] text-[var(--cz-text-secondary)]">
          {message}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-2.5 inline-flex h-[32px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--cz-border-strong)] bg-[var(--cz-bg)] px-3.5 text-[13px] font-bold text-[var(--cz-text-primary)] transition-colors duration-150 hover:bg-[var(--cz-surface-strong)]"
        >
          <RotateCcw className="h-[14px] w-[14px]" aria-hidden />
          Try again
        </button>
      </div>
    </div>
  );
}

function HistoryPanel({ conversations, activeId, onOpen, onNew, onClose }) {
  return (
    <>
      <div className="flex h-[53px] shrink-0 items-center justify-between gap-2 border-b border-[var(--cz-border)] px-4">
        <h2 className="min-w-0 truncate text-[20px] leading-6 font-extrabold text-[var(--cz-text-primary)]">
          History
        </h2>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onNew}
            className="inline-flex h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--cz-border-strong)] bg-[var(--cz-bg)] px-3.5 text-[13px] font-bold text-[var(--cz-text-primary)] transition-colors duration-150 hover:bg-[var(--cz-surface-strong)]"
          >
            <Plus className="h-[15px] w-[15px]" aria-hidden />
            New chat
          </button>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close history"
              className="grid h-[36px] w-[36px] cursor-pointer place-items-center rounded-full text-[var(--cz-text-secondary)] transition-colors duration-150 hover:bg-[var(--cz-surface-strong)] hover:text-[var(--cz-text-primary)]"
            >
              <X className="h-[18px] w-[18px]" aria-hidden />
            </button>
          ) : null}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
        {conversations.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <span className="grid h-[44px] w-[44px] place-items-center rounded-full border border-[var(--cz-border)] bg-[var(--cz-surface-strong)] text-[var(--cz-text-secondary)]">
              <HistoryIcon className="h-[20px] w-[20px]" aria-hidden />
            </span>
            <p className="mt-3 text-[15px] leading-[20px] font-bold text-[var(--cz-text-primary)]">
              No chats yet
            </p>
            <p className="mt-1 max-w-[26ch] text-[13px] leading-[18px] text-[var(--cz-text-secondary)]">
              Your conversations will show up here.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {conversations.map((conversation) => {
              const active = conversation.id === activeId;
              const count = conversation.messages.length;
              return (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(conversation.id)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "flex w-full cursor-pointer flex-col gap-0.5 rounded-[16px] px-3 py-2.5 text-left transition-colors duration-150",
                      active
                        ? "bg-[var(--cz-surface-strong)]"
                        : "hover:bg-[var(--cz-surface-strong)]",
                    )}
                  >
                    <span className="line-clamp-2 text-[14px] leading-[19px] font-medium text-[var(--cz-text-primary)]">
                      {conversation.title}
                    </span>
                    <span className="text-[12px] leading-[16px] text-[var(--cz-text-secondary)]">
                      {timeLabel(conversation.updatedAt)} · {count}{" "}
                      {count === 1 ? "message" : "messages"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}

export function AiAssistant() {
  const { user } = useCurrentUser();
  const userId = user?._id || user?.username || null;
  const storageKey = userId ? `${HISTORY_PREFIX}${userId}` : null;

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loadedKey, setLoadedKey] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);

  const endRef = useRef(null);
  const textareaRef = useRef(null);
  const abortRef = useRef(null);
  const stopStreamRef = useRef(null);
  const requestRef = useRef(0);

  const hasMessages = messages.length > 0;
  const streamingNow = messages.some((message) => message.streaming);
  const streamHasText = messages.some(
    (message) => message.streaming && message.content.length > 0,
  );
  const lastContentLength = messages[messages.length - 1]?.content.length ?? 0;
  const showThread = hasMessages || busy || Boolean(error);
  const scrollKey = [
    activeId ?? "new",
    messages.length,
    lastContentLength,
    streamingNow ? "streaming" : "idle",
    busy ? "busy" : "idle",
    error ? "error" : "ok",
  ].join(":");

  // Load this user's history when the account is ready or changes.
  useEffect(() => {
    if (!storageKey) return;
    stopStreamRef.current?.();
    stopStreamRef.current = null;
    abortRef.current?.abort();
    abortRef.current = null;
    requestRef.current += 1;
    setBusy(false);
    setError("");
    setInput("");
    setActiveId(null);
    setMessages([]);
    setConversations(loadHistory(storageKey));
    setLoadedKey(storageKey);
  }, [storageKey]);

  // Save history only after the current storage key has been loaded.
  useEffect(() => {
    if (!storageKey || loadedKey !== storageKey) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify(conversations.slice(0, MAX_HISTORY)),
      );
    } catch {
      // Storage may be full or blocked; keep the session usable.
    }
  }, [conversations, storageKey, loadedKey]);

  // Keep the newest turn in view, but never move the page on the empty state.
  useEffect(() => {
    if (!showThread || !scrollKey) return;
    const el = endRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollIntoView({
      behavior: reduce || streamingNow ? "auto" : "smooth",
      block: "end",
    });
  }, [showThread, scrollKey, streamingNow]);

  useEffect(() => {
    return () => {
      stopStreamRef.current?.();
      stopStreamRef.current = null;
      abortRef.current?.abort();
    };
  }, []);

  // Mobile/tablet history drawer: Escape closes it, desktop resize closes it,
  // and the page behind it stays still while it is open.
  useEffect(() => {
    if (!historyOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia?.("(min-width: 1280px)");
    if (desktop?.matches) {
      document.body.style.overflow = previousOverflow;
      setHistoryOpen(false);
      return;
    }
    const onDesktop = (event) => {
      if (event.matches) setHistoryOpen(false);
    };
    desktop?.addEventListener?.("change", onDesktop);
    const onKeyDown = (event) => {
      if (event.key === "Escape") setHistoryOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      desktop?.removeEventListener?.("change", onDesktop);
    };
  }, [historyOpen]);

  const requestAnswer = useCallback(async (history, conversationId) => {
    requestRef.current += 1;
    const requestId = requestRef.current;
    stopStreamRef.current?.();
    stopStreamRef.current = null;
    abortRef.current?.abort();

    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setError("");

    const isCurrent = () => requestRef.current === requestId;
    const assistantId = newId();
    let timer = null;
    let stopped = false;
    let started = false;
    let streamDone = false;
    let streamError = "";
    let pending = "";
    let displayed = "";

    const stopTimer = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };

    const finish = () => {
      if (stopped || !isCurrent()) return;
      stopTimer();
      stopStreamRef.current = null;
      abortRef.current = null;

      if (started) {
        if (displayed && !streamError) {
          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantId
                ? { ...message, content: displayed, streaming: false }
                : message,
            ),
          );
          setConversations((prev) =>
            prev.map((conversation) =>
              conversation.id === conversationId
                ? {
                    ...conversation,
                    messages: [
                      ...conversation.messages,
                      {
                        id: assistantId,
                        role: "assistant",
                        content: displayed,
                      },
                    ],
                    updatedAt: Date.now(),
                  }
                : conversation,
            ),
          );
        } else {
          setMessages((prev) =>
            prev.filter((message) => message.id !== assistantId),
          );
        }
      }

      if (streamError) setError(streamError);
      setBusy(false);
    };

    const stop = () => {
      if (stopped) return;
      stopped = true;
      stopTimer();
      controller.abort();
    };
    stopStreamRef.current = stop;

    const beginReveal = () => {
      if (started) return;
      started = true;
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", content: "", streaming: true },
      ]);

      // Reveal buffered text in small steps so bursts still feel like typing.
      timer = setInterval(() => {
        if (stopped || !isCurrent()) return;

        if (pending.length > 0) {
          const step = Math.min(
            pending.length,
            24,
            Math.max(3, Math.ceil(pending.length / 12)),
          );
          displayed += pending.slice(0, step);
          pending = pending.slice(step);
          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantId
                ? { ...message, content: displayed, streaming: true }
                : message,
            ),
          );
        }

        if (streamDone && pending.length === 0) finish();
      }, 30);
    };

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
        }),
        signal: controller.signal,
      });

      if (stopped || !isCurrent()) return;

      if (!res.ok) {
        let data = {};
        try {
          data = await res.json();
        } catch {
          // Use the friendly fallback below when the server sends no JSON.
        }
        throw new Error(
          data?.error ||
            "CampusZen AI could not answer right now. Please try again in a moment.",
        );
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("text/event-stream")) {
        const data = await res.json().catch(() => ({}));
        const reply = typeof data?.reply === "string" ? data.reply.trim() : "";
        if (!reply) {
          throw new Error(
            data?.error ||
              "CampusZen AI returned an empty answer. Please try again.",
          );
        }
        beginReveal();
        pending = reply;
        streamDone = true;
        return;
      }

      if (!res.body) {
        throw new Error(
          "CampusZen AI could not answer right now. Please try again in a moment.",
        );
      }

      beginReveal();

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = "";
      let received = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (stopped || !isCurrent()) {
          await reader.cancel().catch(() => {});
          return;
        }

        sseBuffer += decoder.decode(value, { stream: true });
        let boundary = sseBuffer.indexOf("\n\n");
        while (boundary !== -1) {
          const block = sseBuffer.slice(0, boundary);
          sseBuffer = sseBuffer.slice(boundary + 2);
          const payload = block
            .split("\n")
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.slice(5).trimStart())
            .join("\n");

          if (payload && payload !== "[DONE]") {
            let event = null;
            try {
              event = JSON.parse(payload);
            } catch {
              event = null;
            }
            if (event?.type === "delta" && typeof event.text === "string") {
              pending += event.text;
              received += event.text;
            } else if (event?.type === "error") {
              streamError =
                typeof event.error === "string" && event.error.trim()
                  ? event.error.trim()
                  : "CampusZen AI stopped answering. Please try again.";
              pending = "";
              displayed = "";
            }
          }

          boundary = sseBuffer.indexOf("\n\n");
        }
      }

      if (!received.trim() && !streamError) {
        streamError =
          "CampusZen AI returned an empty answer. Please try again.";
      }
      streamDone = true;
    } catch (err) {
      if (stopped || err?.name === "AbortError" || !isCurrent()) return;
      const message =
        err?.message ||
        "CampusZen AI could not answer right now. Please try again in a moment.";
      if (started) {
        streamError = message;
        pending = "";
        streamDone = true;
      } else {
        stopStreamRef.current = null;
        abortRef.current = null;
        setError(message);
        setBusy(false);
      }
    }
  }, []);

  const sendMessage = useCallback(
    (rawText) => {
      const text = (rawText ?? input).trim();
      if (!text || busy) return;
      const userMessage = {
        id: newId(),
        role: "user",
        content: text.slice(0, 1500),
      };
      const next = [...messages, userMessage];
      const conversationId = activeId ?? newId();
      const now = Date.now();

      if (activeId === null) setActiveId(conversationId);
      setMessages(next);
      setConversations((prev) => {
        const existing = prev.find(
          (conversation) => conversation.id === conversationId,
        );
        const updated = existing
          ? { ...existing, messages: next, updatedAt: now }
          : {
              id: conversationId,
              title: titleFrom(text),
              messages: next,
              createdAt: now,
              updatedAt: now,
            };
        return [
          updated,
          ...prev.filter(
            (conversation) => conversation.id !== conversationId,
          ),
        ].slice(0, MAX_HISTORY);
      });
      setInput("");
      if (textareaRef.current) textareaRef.current.style.height = "auto";
      setError("");
      requestAnswer(next, conversationId);
    },
    [activeId, busy, input, messages, requestAnswer],
  );

  const retry = useCallback(() => {
    if (busy || !activeId) return;
    const last = messages[messages.length - 1];
    if (last?.role !== "user") return;
    requestAnswer(messages, activeId);
  }, [activeId, busy, messages, requestAnswer]);

  const openConversation = useCallback(
    (conversationId) => {
      const conversation = conversations.find(
        (item) => item.id === conversationId,
      );
      if (!conversation) return;
      stopStreamRef.current?.();
      stopStreamRef.current = null;
      abortRef.current?.abort();
      abortRef.current = null;
      requestRef.current += 1;
      setBusy(false);
      setError("");
      setInput("");
      if (textareaRef.current) textareaRef.current.style.height = "auto";
      setActiveId(conversation.id);
      setMessages(conversation.messages);
      setHistoryOpen(false);
    },
    [conversations],
  );

  const newChat = useCallback(() => {
    stopStreamRef.current?.();
    stopStreamRef.current = null;
    abortRef.current?.abort();
    abortRef.current = null;
    requestRef.current += 1;
    setActiveId(null);
    setMessages([]);
    setInput("");
    setError("");
    setBusy(false);
    setHistoryOpen(false);
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    textareaRef.current?.focus();
  }, []);

  const onSubmit = (event) => {
    event.preventDefault();
    sendMessage(input);
  };

  const onKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="flex h-[calc(100dvh-128px-env(safe-area-inset-bottom))] min-h-0 flex-col overflow-hidden bg-[var(--cz-bg)] text-[var(--cz-text-primary)] md:h-dvh">
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="flex min-h-0 min-w-0 flex-col">
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 px-4 pt-3 sm:px-6 xl:hidden">
            {hasMessages ? (
              <button
                type="button"
                onClick={newChat}
                className="inline-flex h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--cz-border-strong)] bg-[var(--cz-bg)] px-3.5 text-[13px] font-bold text-[var(--cz-text-primary)] transition-colors duration-150 hover:bg-[var(--cz-surface-strong)]"
              >
                <Plus className="h-[15px] w-[15px]" aria-hidden />
                New chat
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--cz-border-strong)] bg-[var(--cz-bg)] px-3.5 text-[13px] font-bold text-[var(--cz-text-primary)] transition-colors duration-150 hover:bg-[var(--cz-surface-strong)]"
            >
              <HistoryIcon className="h-[15px] w-[15px]" aria-hidden />
              History
              {conversations.length > 0 ? (
                <span className="text-[var(--cz-text-secondary)]">
                  {conversations.length}
                </span>
              ) : null}
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col px-4 sm:px-6">
              {showThread ? (
                <div
                  className="flex flex-1 flex-col gap-6 py-6 sm:py-8"
                  aria-live={streamingNow ? "off" : "polite"}
                  aria-busy={busy}
                >
                  {messages.map((message) => (
                    <ChatMessage key={message.id} message={message} />
                  ))}
                  {busy && !streamHasText ? <ThinkingRow /> : null}
                  {error ? (
                    <ErrorRow message={error} onRetry={retry} />
                  ) : null}
                  <div
                    ref={endRef}
                    aria-hidden
                    className="h-px w-full shrink-0"
                  />
                </div>
              ) : (
                <EmptyState onPick={sendMessage} />
              )}
            </div>
          </div>

          <div className="shrink-0 border-t border-[var(--cz-border)] bg-[var(--cz-bg)]">
            <div className="mx-auto w-full max-w-[760px] px-4 pt-3 pb-3 sm:px-6">
              <form onSubmit={onSubmit} aria-label="Message CampusZen AI">
                <div className="flex items-end gap-2 rounded-[20px] border border-[var(--cz-border-strong)] bg-[var(--cz-bg)] px-4 py-2.5 transition-[border-color,box-shadow] duration-150 focus-within:border-[var(--cz-accent)] focus-within:shadow-[0_0_0_1px_var(--cz-accent)]">
                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(event) => {
                      setInput(event.target.value);
                      const el = event.target;
                      el.style.height = "auto";
                      el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
                    }}
                    onKeyDown={onKeyDown}
                    rows={1}
                    maxLength={1500}
                    placeholder="Ask anything about CampusZen…"
                    aria-label="Ask CampusZen AI"
                    aria-describedby="ai-composer-help"
                    className="max-h-[144px] min-h-[28px] flex-1 resize-none bg-transparent py-1 text-[16px] leading-[22px] text-[var(--cz-text-primary)] outline-none placeholder:text-[var(--cz-text-secondary)] sm:text-[15px]"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || busy}
                    aria-label="Send message"
                    className="grid h-[36px] w-[36px] shrink-0 cursor-pointer place-items-center rounded-full bg-[var(--cz-accent)] text-[var(--cz-text-inverse)] transition-colors duration-150 hover:bg-[var(--cz-accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--cz-surface-strong)] disabled:text-[var(--cz-text-tertiary)]"
                  >
                    <ArrowUp
                      className="h-[19px] w-[19px]"
                      strokeWidth={2.4}
                      aria-hidden
                    />
                  </button>
                </div>

                <div className="mt-2 flex items-center justify-between gap-3 px-1">
                  <p
                    id="ai-composer-help"
                    className="text-[12px] leading-[16px] text-[var(--cz-text-secondary)]"
                  >
                    <span className="hidden sm:inline">
                      Enter to send · Shift + Enter for a new line
                    </span>
                    <span className="sm:hidden">
                      CampusZen AI can make mistakes.
                    </span>
                  </p>
                  {input.length > 1200 ? (
                    <p className="shrink-0 text-[12px] leading-[16px] text-[var(--cz-text-secondary)] tabular-nums">
                      {input.length}/1500
                    </p>
                  ) : null}
                </div>
              </form>
            </div>
          </div>
        </section>

        <aside
          aria-label="Chat history"
          className="hidden min-h-0 flex-col border-l border-[var(--cz-border)] xl:flex"
        >
          <HistoryPanel
            conversations={conversations}
            activeId={activeId}
            onOpen={openConversation}
            onNew={newChat}
          />
        </aside>
      </div>

      {historyOpen ? (
        <div className="fixed inset-0 z-50 xl:hidden">
          <button
            type="button"
            aria-label="Close history"
            onClick={() => setHistoryOpen(false)}
            className="absolute inset-0 cursor-default bg-black/35 backdrop-blur-[2px]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Chat history"
            className="absolute inset-y-0 right-0 flex w-[min(340px,88vw)] flex-col border-l border-[var(--cz-border)] bg-[var(--cz-bg)] pb-[env(safe-area-inset-bottom)] shadow-[var(--shadow-pop)]"
          >
            <HistoryPanel
              conversations={conversations}
              activeId={activeId}
              onOpen={openConversation}
              onNew={newChat}
              onClose={() => setHistoryOpen(false)}
            />
          </aside>
        </div>
      ) : null}
    </div>
  );
}
