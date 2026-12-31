"use client";

import {
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  Clock,
  Copy,
  Flag,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  MoreVertical,
  Plus,
  Reply,
  Search,
  Send,
  SquarePen,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CzImage } from "@/components/app/CzImage";
import { ReportDialog } from "@/components/app/ReportDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserBadge } from "@/components/ui/verified-badge";
import { api } from "@/lib/api";
import { useRequireSession } from "@/lib/hooks/useRequireSession";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// X-style compact counts: 999 -> "999", 1700 -> "1.7K".
function formatCount(n) {
  const v = Number(n || 0);
  if (v >= 1_000_000)
    return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(v);
}

// Right-aligned recency label in the chat list: now / 5m / 2h / 3d / 2w.
function timeAgoLabel(iso) {
  const then = new Date(iso).getTime();
  if (!iso || Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo`;
  return `${Math.floor(days / 365)}y`;
}

// "Sent Oct 24 at 3:48 AM" — the timestamp row in the message menu.
function sentAtLabel(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const hour12 = d.getHours() % 12 || 12;
  const ampm = d.getHours() >= 12 ? "PM" : "AM";
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${MONTHS[d.getMonth()]} ${d.getDate()} at ${hour12}:${minutes} ${ampm}`;
}

function Avatar({ user, size = 40 }) {
  const initials = (user?.fullName || user?.username || "U")
    .slice(0, 1)
    .toUpperCase();
  // Green dot when online, grey when offline. No dot for deleted/
  // unavailable accounts, where a status would be meaningless.
  const showDot =
    typeof user?.online === "boolean" && !user?.deleted && !user?.unavailable;
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--cz-border-strong)] font-bold text-[var(--cz-text-primary)]"
      style={{ width: size, height: size }}
    >
      {user?.avatarUrl ? (
        <CzImage
          src={user.avatarUrl}
          alt=""
          className="h-full w-full"
          imgClassName="h-full w-full"
        />
      ) : (
        initials
      )}
      {showDot ? (
        <span
          aria-hidden
          className={`absolute right-0 bottom-0 h-[11px] w-[11px] rounded-full ring-2 ring-[var(--cz-bg)] ${
            user.online
              ? "bg-[var(--cz-success)]"
              : "bg-[var(--cz-text-secondary)]"
          }`}
        />
      ) : null}
    </span>
  );
}

export default function MessagesPage() {
  const { user, checking } = useRequireSession();
  const searchParams = useSearchParams();
  const requestedUserId = searchParams.get("userId");
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [participant, setParticipant] = useState(null);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [listFilter, setListFilter] = useState("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [suggested, setSuggested] = useState([]);
  const [suggestedHidden, setSuggestedHidden] = useState(false);
  const [menu, setMenu] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [reportFor, setReportFor] = useState(null);
  const [pressedId, setPressedId] = useState(null);
  const typingTimer = useRef(null);
  const endRef = useRef(null);
  const searchTimer = useRef(null);
  // Per-conversation message cache: reopening a chat paints instantly from
  // here while a fresh copy loads in the background.
  const messagesCache = useRef(new Map());
  const holdRef = useRef({ timer: null, x: 0, y: 0 });
  const inputRef = useRef(null);
  const searchInputRef = useRef(null);

  const selectedIdRef = useRef(null);
  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const applyMessages = useCallback((conversationId, updater) => {
    const key = String(conversationId);
    const next = updater(messagesCache.current.get(key) || []);
    messagesCache.current.set(key, next);
    if (key === String(selectedIdRef.current)) setMessages(next);
    return next;
  }, []);

  const closeMenu = useCallback(() => setMenu(null), []);

  const openMenuForMessage = (message, anchorRect) => {
    const width = 240;
    const estimatedHeight = 242;
    const left = Math.min(
      Math.max(8, message.isOwn ? anchorRect.right - width : anchorRect.left),
      window.innerWidth - width - 8,
    );
    let top = anchorRect.bottom + 6;
    if (top + estimatedHeight > window.innerHeight - 8) {
      top = Math.max(8, anchorRect.top - estimatedHeight - 6);
    }
    setMenu({ message, left, top });
  };

  // The menu is viewport-fixed: any scroll/resize leaves it floating away
  // from its bubble, so close it instead of tracking.
  useEffect(() => {
    if (!menu) return undefined;
    const close = () => setMenu(null);
    const onKey = (event) => {
      if (event.key === "Escape") setMenu(null);
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const cancelHold = useCallback(() => {
    clearTimeout(holdRef.current.timer);
    holdRef.current.timer = null;
    setPressedId(null);
  }, []);

  const startHold = (event, message) => {
    if (event.pointerType === "mouse" || message.deletedAt) return;
    holdRef.current.x = event.clientX;
    holdRef.current.y = event.clientY;
    // Capture now: currentTarget is null by the time the timer fires.
    const rect = event.currentTarget.getBoundingClientRect();
    setPressedId(message._id);
    clearTimeout(holdRef.current.timer);
    holdRef.current.timer = setTimeout(() => {
      holdRef.current.timer = null;
      setPressedId(null);
      try {
        navigator.vibrate?.(10);
      } catch {}
      openMenuForMessage(message, rect);
    }, 450);
  };

  const moveHold = (event) => {
    if (!holdRef.current.timer) return;
    const dx = event.clientX - holdRef.current.x;
    const dy = event.clientY - holdRef.current.y;
    if (dx * dx + dy * dy > 100) cancelHold();
  };

  const deleteMessage = (message) => {
    api
      .deleteMessage(message._id)
      .then(() =>
        applyMessages(selectedId, (rows) =>
          rows.map((row) =>
            row._id === message._id
              ? {
                  ...row,
                  text: "Message deleted",
                  deletedAt: new Date().toISOString(),
                }
              : row,
          ),
        ),
      )
      .catch(() => toast.error("Couldn't delete message"));
  };

  const copyMessage = async (message) => {
    try {
      await navigator.clipboard.writeText(message.text);
      toast.success("Copied");
    } catch {
      toast.error("Couldn't copy message");
    }
  };

  const startReply = (message) => {
    setReplyTo(message);
    inputRef.current?.focus();
  };

  // Full-screen mobile chat: tell the shell to drop its top bar + bottom
  // nav while a conversation is open (and restore them on the way out).
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("cz:chat-open", { detail: { open: Boolean(selectedId) } }),
    );
  }, [selectedId]);

  useEffect(
    () => () => {
      window.dispatchEvent(
        new CustomEvent("cz:chat-open", { detail: { open: false } }),
      );
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await api.listConversations();
        if (cancelled) return;
        const rows = response.data?.conversations || [];
        setConversations(rows);
        if (requestedUserId) {
          const created = await api.createConversation(requestedUserId);
          if (cancelled) return;
          const conversationId = created.data?.conversation?._id;
          const newParticipant = created.data?.participant;
          setSelectedId(conversationId);
          setParticipant(newParticipant);
          if (conversationId && newParticipant) {
            setConversations((rows) =>
              rows.some((row) => String(row._id) === String(conversationId))
                ? rows
                : [
                    {
                      _id: conversationId,
                      participant: newParticipant,
                      lastMessage: null,
                      lastMessageAt: null,
                      unreadCount: 0,
                    },
                    ...rows,
                  ],
            );
          }
        } else if (rows[0]) {
          setSelectedId(rows[0]._id);
        }
      } catch {
        // The shell displays auth and network errors; keep the empty state here.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [requestedUserId]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    api
      .getSuggestions({ limit: 8 })
      .then((response) => {
        if (!cancelled) setSuggested(response.data?.users || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    const query = search.trim();
    clearTimeout(searchTimer.current);
    if (query.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    searchTimer.current = setTimeout(async () => {
      try {
        const response = await api.searchChatParticipants({ q: query });
        setSearchResults(response.data?.users || []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => clearTimeout(searchTimer.current);
  }, [search]);

  const openParticipant = async (target) => {
    try {
      const response = await api.createConversation(target._id);
      const conversationId = response.data?.conversation?._id;
      const newParticipant = response.data?.participant || target;
      if (!conversationId) return;
      setConversations((rows) =>
        rows.some((row) => String(row._id) === String(conversationId))
          ? rows
          : [
              {
                _id: conversationId,
                participant: newParticipant,
                lastMessage: null,
                lastMessageAt: null,
                unreadCount: 0,
              },
              ...rows,
            ],
      );
      setSelectedId(conversationId);
      setParticipant(newParticipant);
      setSearch("");
      setSearchResults([]);
    } catch {}
  };

  // Presence is live via SSE (`cz:chat:presence`, listener below) — the
  // old 30s poll of the whole conversation list is gone.

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    const key = String(selectedId);
    const cached = messagesCache.current.get(key);
    if (cached) setMessages(cached);
    (async () => {
      const response = await api.getConversationMessages(selectedId);
      if (cancelled) return;
      const rows = response.data?.messages || [];
      messagesCache.current.set(key, rows);
      setMessages(rows);
      const fetchedParticipant = response.data?.conversation?.participant;
      if (fetchedParticipant) setParticipant(fetchedParticipant);
      await api.markConversationRead(selectedId);
      setConversations((current) =>
        current.map((row) =>
          String(row._id) === key ? { ...row, unreadCount: 0 } : row,
        ),
      );
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
    // Only the conversation id drives loading — depending on the selected
    // row re-fetched messages whenever the list refreshed.
  }, [selectedId]);

  useEffect(() => {
    const onMessage = (event) => {
      const message = event.detail;
      if (!message?.conversationId) return;
      if (String(message.conversationId) === String(selectedId)) {
        applyMessages(message.conversationId, (rows) =>
          rows.some((row) => row._id === message._id)
            ? rows
            : [...rows, { ...message, isOwn: false }],
        );
        api.markConversationRead(selectedId).catch(() => {});
      }
      setConversations((rows) =>
        rows.map((row) =>
          String(row._id) === String(message.conversationId)
            ? {
                ...row,
                lastMessage: message,
                lastMessageAt: message.createdAt,
                unreadCount:
                  String(row._id) === String(selectedId)
                    ? 0
                    : (row.unreadCount || 0) + 1,
              }
            : row,
        ),
      );
    };
    const onTyping = (event) => {
      if (String(event.detail?.conversationId) === String(selectedId))
        setTyping(Boolean(event.detail?.isTyping));
    };
    const onPresence = (event) => {
      const { userId, online } = event.detail || {};
      if (!userId) return;
      setParticipant((current) =>
        current && String(current._id) === String(userId)
          ? { ...current, online }
          : current,
      );
      setConversations((rows) =>
        rows.map((row) =>
          row.participant && String(row.participant._id) === String(userId)
            ? { ...row, participant: { ...row.participant, online } }
            : row,
        ),
      );
    };
    window.addEventListener("cz:chat:message", onMessage);
    window.addEventListener("cz:chat:typing", onTyping);
    window.addEventListener("cz:chat:presence", onPresence);
    return () => {
      window.removeEventListener("cz:chat:message", onMessage);
      window.removeEventListener("cz:chat:typing", onTyping);
      window.removeEventListener("cz:chat:presence", onPresence);
    };
  }, [selectedId, applyMessages]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll whenever messages or typing state changes
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const handleDraftChange = (event) => {
    const value = event.target.value;
    setDraft(value);
    if (!selectedId) return;
    api
      .setConversationTyping(selectedId, value.trim().length > 0)
      .catch(() => {});
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      api.setConversationTyping(selectedId, false).catch(() => {});
    }, 1200);
  };

  const send = async (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !selectedId || sending) return;
    const convId = selectedId;
    const replySnapshot = replyTo;
    const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    // Optimistic: show the message instantly, swap in the server copy
    // when it lands, roll back (and restore the draft) on failure.
    const optimistic = {
      _id: tempId,
      conversationId: convId,
      text,
      sender: {
        _id: user._id,
        fullName: user.fullName,
        username: user.username,
        avatarUrl: user.avatarUrl || null,
      },
      isOwn: true,
      replyTo: replySnapshot
        ? {
            _id: replySnapshot._id,
            text: replySnapshot.text,
            deletedAt: replySnapshot.deletedAt || null,
            sender: replySnapshot.sender,
          }
        : null,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    setSending(true);
    applyMessages(convId, (rows) => [...rows, optimistic]);
    setDraft("");
    setReplyTo(null);
    try {
      const response = await api.sendMessage(convId, text, replySnapshot?._id);
      const message = response.data?.message;
      if (message) {
        applyMessages(convId, (rows) =>
          rows.map((row) => (row._id === tempId ? message : row)),
        );
        setConversations((rows) =>
          rows.map((row) =>
            String(row._id) === String(convId)
              ? {
                  ...row,
                  lastMessage: message,
                  lastMessageAt: message.createdAt,
                }
              : row,
          ),
        );
      }
      api.setConversationTyping(convId, false).catch(() => {});
    } catch {
      applyMessages(convId, (rows) =>
        rows.filter((row) => row._id !== tempId),
      );
      setDraft(text);
      setReplyTo(replySnapshot);
      toast.error("Couldn't send message");
    } finally {
      setSending(false);
    }
  };

  if (checking || !user) return null;

  const participantName =
    participant?.fullName ||
    (participant?.username ? `@${participant.username}` : "Deleted user");
  const participantStatus = typing
    ? "typing…"
    : participant?.deleted || participant?.unavailable
      ? "Unavailable"
      : participant?.online
        ? "Online"
        : "Offline";
  const replyingToLabel = !replyTo
    ? ""
    : String(replyTo.sender?._id || "") === String(user?._id)
      ? "yourself"
      : replyTo.sender?.fullName || replyTo.sender?.username || participantName;
  const visibleConversations =
    listFilter === "unread"
      ? conversations.filter((c) => c.unreadCount > 0)
      : conversations;
  const suggestedVisible = suggested.filter(
    (u) =>
      String(u._id) !== String(user._id) &&
      !conversations.some(
        (c) => String(c.participant?._id) === String(u._id),
      ),
  );

  return (
    <div
      className={`flex min-h-0 flex-col overflow-hidden md:h-dvh md:flex-row ${
        selectedId
          ? "h-[100dvh]"
          : "h-[calc(100dvh-60px-68px-env(safe-area-inset-bottom))]"
      }`}
    >
      <aside
        className={`flex min-h-0 w-full flex-1 flex-col border-b border-[var(--cz-border)] md:w-[320px] md:flex-none md:shrink-0 md:border-r md:border-b-0 xl:w-[350px] ${selectedId ? "hidden md:flex" : ""}`}
      >
        <div className="shrink-0 border-b border-[var(--cz-border)] px-4 py-4 md:py-3">
          <div className="relative mb-3 hidden items-center md:flex">
            <button
              type="button"
              onClick={() => searchInputRef.current?.focus()}
              aria-label="New message"
              className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-[var(--cz-surface-strong)]"
            >
              <SquarePen className="h-5 w-5" aria-hidden />
            </button>
            <h1 className="absolute left-1/2 -translate-x-1/2 text-[19px] leading-[22px] font-extrabold">
              Chat
            </h1>
            <div className="relative ml-auto">
              <button
                type="button"
                onClick={() => setFilterOpen((value) => !value)}
                aria-haspopup="menu"
                aria-expanded={filterOpen}
                className="flex items-center gap-1 rounded-full px-2 py-1 text-[15px] font-medium transition-colors hover:bg-[var(--cz-surface-strong)]"
              >
                {listFilter === "unread" ? "Unread" : "All"}
                <ChevronDown className="h-4 w-4" aria-hidden />
              </button>
              {filterOpen ? (
                <>
                  <button
                    type="button"
                    aria-label="Close filter"
                    onClick={() => setFilterOpen(false)}
                    className="fixed inset-0 z-20 cursor-default bg-transparent"
                  />
                  <div
                    role="menu"
                    className="absolute top-[calc(100%+6px)] right-0 z-30 w-[170px] rounded-xl border border-[var(--cz-border)] bg-[var(--cz-elevated)] p-1 shadow-[var(--shadow-pop)]"
                  >
                    {[
                      ["all", "All messages"],
                      ["unread", "Unread"],
                    ].map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setListFilter(value);
                          setFilterOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[15px] ${
                          listFilter === value
                            ? "font-bold"
                            : "hover:bg-[var(--cz-surface-strong)]"
                        }`}
                      >
                        {label}
                        {listFilter === value ? (
                          <span className="h-2 w-2 rounded-full bg-[var(--cz-accent)]" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          </div>
          <h1 className="text-xl font-extrabold md:hidden">Messages</h1>
          <div className="relative mt-3 md:mt-0">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--cz-text-secondary)]"
              aria-hidden
            />
            <Input
              ref={searchInputRef}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search students to chat"
              aria-label="Search students to chat"
              className="pl-9"
            />
            {search.trim().length >= 2 ? (
              <div className="absolute inset-x-0 top-[calc(100%+6px)] z-20 overflow-hidden rounded-xl border border-[var(--cz-border)] bg-[var(--cz-elevated)] shadow-[var(--shadow-sm)]">
                {searching ? (
                  <div className="flex items-center gap-2 px-3 py-3 text-sm text-[var(--cz-text-secondary)]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Searching…
                  </div>
                ) : searchResults.length ? (
                  searchResults.map((result) => (
                    <button
                      type="button"
                      key={result._id}
                      onClick={() => openParticipant(result)}
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-[var(--cz-surface-strong)]"
                    >
                      <Avatar user={result} size={34} />
                      <span className="min-w-0">
                        <span className="block truncate font-bold">
                          {result.fullName || result.username}
                        </span>
                        <span className="block truncate text-sm text-[var(--cz-text-secondary)]">
                          @{result.username}
                        </span>
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="px-3 py-3 text-sm text-[var(--cz-text-secondary)]">
                    No students found.
                  </p>
                )}
              </div>
            ) : null}
          </div>
        </div>
        {loading ? (
          <div className="grid place-items-center p-8">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : conversations.length ? (
          <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto md:px-2 md:py-2">
            {visibleConversations.map((conversation) => {
              const isOwnLast =
                conversation.lastMessage?.sender &&
                String(conversation.lastMessage.sender) === String(user._id);
              return (
                <button
                  type="button"
                  key={conversation._id}
                  onClick={() => {
                    setParticipant(conversation.participant);
                    setSelectedId(conversation._id);
                  }}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-[var(--cz-surface-strong)] md:rounded-2xl md:px-2 ${
                    selectedId === conversation._id
                      ? "bg-[var(--cz-surface-strong)]"
                      : ""
                  }`}
                >
                  <Avatar user={conversation.participant} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1">
                      <span className="min-w-0 truncate font-bold">
                        {conversation.participant?.fullName ||
                          (conversation.participant?.username
                            ? `@${conversation.participant.username}`
                            : "Deleted user")}
                      </span>
                      <UserBadge user={conversation.participant} size="sm" />
                    </span>
                    <span className="block truncate text-sm text-[var(--cz-text-secondary)]">
                      {isOwnLast ? "You: " : ""}
                      {conversation.lastMessage?.text ||
                        "Start a conversation"}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1 self-start pt-1">
                    {conversation.lastMessageAt ? (
                      <span className="text-[12px] leading-[14px] text-[var(--cz-text-secondary)]">
                        {timeAgoLabel(conversation.lastMessageAt)}
                      </span>
                    ) : null}
                    {conversation.unreadCount > 0 ? (
                      <span className="rounded-full bg-[var(--cz-accent)] px-2 py-0.5 text-xs font-bold text-white">
                        {conversation.unreadCount}
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
            {visibleConversations.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-[var(--cz-text-secondary)]">
                No unread conversations.
              </p>
            ) : null}
            {!suggestedHidden && suggestedVisible.length ? (
              <div className="hidden md:block">
                <div className="flex items-center justify-between px-4 pt-4 pb-1">
                  <h2 className="text-[15px] font-extrabold">Suggested</h2>
                  <button
                    type="button"
                    onClick={() => setSuggestedHidden(true)}
                    className="text-[13px] text-[var(--cz-text-secondary)] hover:underline"
                  >
                    Snooze
                  </button>
                </div>
                {suggestedVisible.map((u) => (
                  <div
                    key={u._id}
                    className="flex items-center gap-3 rounded-2xl px-4 py-2.5 hover:bg-[var(--cz-surface-strong)]"
                  >
                    <Avatar user={u} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1">
                        <span className="min-w-0 truncate font-bold">
                          {u.fullName || u.username}
                        </span>
                        <UserBadge user={u} size="sm" />
                      </span>
                      <span className="block truncate text-sm text-[var(--cz-text-secondary)]">
                        {u.suggestReason || "Suggested for you"}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => openParticipant(u)}
                      className="shrink-0 rounded-full bg-[var(--cz-surface-strong)] px-4 py-1.5 text-[14px] font-bold transition-colors hover:bg-[var(--cz-border)]"
                    >
                      Chat
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-[var(--cz-text-secondary)]">
            <MessageCircle className="mx-auto mb-2 h-7 w-7" />
            No conversations yet.
          </div>
        )}
      </aside>

      <section
        className={`relative flex min-h-0 min-w-0 flex-1 flex-col ${selectedId ? "" : "hidden md:flex"}`}
      >
        {selectedId && participant ? (
          <>
            <header className="absolute inset-x-0 top-0 z-20 bg-[color-mix(in_srgb,var(--cz-bg)_70%,transparent)] backdrop-blur-xl md:static md:border-b md:border-[var(--cz-border)] md:bg-transparent md:backdrop-blur-none">
              {/* Mobile: back left, pfp + name + badge centered, right empty.
                  The header floats over the messages (blur shows them
                  scrolling underneath), X-style. */}
              <div className="relative h-[104px] md:hidden">
                <button
                  type="button"
                  className="absolute top-2.5 left-3 grid h-10 w-10 place-items-center rounded-full bg-[var(--cz-surface-strong)] transition-transform active:scale-95"
                  onClick={() => setSelectedId(null)}
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden />
                </button>
                <div className="pointer-events-none absolute inset-x-0 top-2.5 flex flex-col items-center">
                  <Avatar user={participant} size={44} />
                  <p className="mt-1 flex max-w-[220px] items-center gap-1 text-[15px] leading-[18px] font-bold">
                    <span className="truncate">{participantName}</span>
                    <UserBadge user={participant} size="sm" />
                  </p>
                  <p className="text-[12px] leading-[14px] text-[var(--cz-text-secondary)]">
                    {participantStatus}
                  </p>
                </div>
              </div>
              {/* Desktop: unchanged row header. */}
              <div className="hidden items-center gap-3 px-4 py-3 md:flex">
                <Avatar user={participant} size={38} />
                <div>
                  <p className="flex items-center gap-1 font-bold">
                    {participantName}
                    <UserBadge user={participant} size="sm" />
                  </p>
                  <p className="text-sm text-[var(--cz-text-secondary)]">
                    {participantStatus}
                  </p>
                </div>
              </div>
            </header>
            <div className="scrollbar-none min-h-0 flex-1 space-y-2 overflow-x-hidden overflow-y-auto px-4 pt-[112px] pb-5 md:py-5">
              {participant.createdAt &&
              !participant.deleted &&
              !participant.unavailable ? (
                <div className="hidden flex-col items-center gap-0.5 pb-3 text-center md:flex">
                  <p className="text-[13px] leading-[16px] text-[var(--cz-text-secondary)]">
                    Joined{" "}
                    {new Date(participant.createdAt).toLocaleDateString(
                      "en-US",
                      { month: "long", year: "numeric" },
                    )}
                  </p>
                  <p className="text-[13px] leading-[16px] text-[var(--cz-text-secondary)]">
                    <span className="font-bold text-[var(--cz-text-primary)]">
                      {formatCount(participant.followersCount)}
                    </span>{" "}
                    Followers
                  </p>
                  <Link
                    href={`/u/${participant.username}`}
                    className="mt-2 rounded-full bg-[var(--cz-surface-strong)] px-4 py-1.5 text-[14px] leading-[18px] font-bold transition-colors hover:bg-[var(--cz-border)]"
                  >
                    View Profile
                  </Link>
                </div>
              ) : null}
              {messages.map((message, idx) => {
                const quote = message.replyTo;
                const quoteLabel = !quote?.sender
                  ? "Message"
                  : String(quote.sender._id) === String(user._id)
                    ? "You"
                    : quote.sender.fullName ||
                      quote.sender.username ||
                      participantName;
                const dotsButton = (
                  <button
                    type="button"
                    aria-label="Message options"
                    onClick={(event) =>
                      openMenuForMessage(
                        message,
                        event.currentTarget.getBoundingClientRect(),
                      )
                    }
                    className="hidden h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--cz-text-secondary)] opacity-0 transition-opacity hover:bg-[var(--cz-surface-strong)] hover:text-[var(--cz-text-primary)] focus-visible:opacity-100 group-hover:opacity-100 md:grid"
                  >
                    <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden />
                  </button>
                );
                const dayKey = message.createdAt
                  ? new Date(message.createdAt).toDateString()
                  : "";
                const prevMessage = messages[idx - 1];
                const prevDayKey = prevMessage?.createdAt
                  ? new Date(prevMessage.createdAt).toDateString()
                  : null;
                const showDaySeparator = Boolean(
                  dayKey && dayKey !== prevDayKey,
                );
                const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
                return (
                  <div key={message._id} className="flex flex-col gap-2">
                    {showDaySeparator ? (
                      <p className="pt-2 text-center text-[13px] leading-[16px] text-[var(--cz-text-secondary)]">
                        {
                          weekdays[new Date(message.createdAt).getDay()]
                        }, {sentAtLabel(message.createdAt)}
                      </p>
                    ) : null}
                    <div
                      className={`group flex items-center gap-1 ${message.isOwn ? "justify-end" : "justify-start"}`}
                    >
                    {message.isOwn && !message.deletedAt ? dotsButton : null}
                    {/* biome-ignore lint/a11y/noStaticElementInteractions: long-press opens the message menu; the three-dots button is the keyboard path */}
                    <div
                      onPointerDown={(event) => startHold(event, message)}
                      onPointerUp={cancelHold}
                      onPointerCancel={cancelHold}
                      onPointerLeave={cancelHold}
                      onPointerMove={moveHold}
                      onContextMenu={(event) => {
                        if (window.matchMedia("(hover: none)").matches) {
                          event.preventDefault();
                        }
                      }}
                      className={`relative max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-[15px] select-none [-webkit-touch-callout:none] transition-transform duration-150 ${
                        pressedId === message._id ? "scale-[0.95]" : "scale-100"
                      } ${message.pending ? "opacity-70" : ""} ${message.isOwn ? "bg-[var(--cz-accent)] text-white" : "bg-[var(--cz-surface-strong)]"}`}
                    >
                      {quote ? (
                        <div className="mb-1.5 min-w-0 rounded-lg bg-[color-mix(in_srgb,var(--cz-bg)_16%,transparent)] px-2 py-1.5">
                          <p className="truncate text-[12px] leading-[14px] font-bold">
                            {quoteLabel}
                          </p>
                          <p
                            className={`line-clamp-2 text-[13px] leading-[16px] ${
                              quote.deletedAt ? "italic opacity-70" : ""
                            }`}
                          >
                            {quote.text}
                          </p>
                        </div>
                      ) : null}
                      {message.text}
                    </div>
                    {!message.isOwn && !message.deletedAt ? dotsButton : null}
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>
            <form
              onSubmit={send}
              className="shrink-0 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:border-t md:border-[var(--cz-border)] md:bg-[var(--cz-bg)] md:p-3 md:pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
            >
              {replyTo ? (
                <div className="mb-2 flex items-center gap-3 rounded-xl bg-[var(--cz-surface-strong)] px-3 py-2">
                  <Reply
                    className="h-4 w-4 shrink-0 text-[var(--cz-text-secondary)]"
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] leading-[16px] font-bold">
                      Replying to {replyingToLabel}
                    </p>
                    <p className="truncate text-[13px] leading-[16px] text-[var(--cz-text-secondary)]">
                      {replyTo.text}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    aria-label="Cancel reply"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--cz-text-secondary)] transition-colors hover:bg-[var(--cz-border)] hover:text-[var(--cz-text-primary)]"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              ) : null}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toast("Attachments coming soon")}
                  aria-label="Add attachment"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--cz-surface-strong)] text-[var(--cz-text-primary)] transition-transform active:scale-95 md:hidden"
                >
                  <Plus className="h-5 w-5" aria-hidden />
                </button>
                <Input
                  ref={inputRef}
                  value={draft}
                  onChange={handleDraftChange}
                  maxLength={2000}
                  disabled={participant.deleted || participant.unavailable}
                  placeholder={
                    participant.deleted || participant.unavailable
                      ? "This user is unavailable"
                      : `Message @${participant.username}`
                  }
                  aria-label="Message"
                  className="flex-1 rounded-full px-4 md:rounded-[4px]"
                />
                <Button
                  type="submit"
                  size="iconLg"
                  disabled={
                    sending ||
                    !draft.trim() ||
                    participant.deleted ||
                    participant.unavailable
                  }
                  aria-label="Send message"
                  className="shrink-0 rounded-full"
                >
                  <ArrowUp className="h-5 w-5 md:hidden" aria-hidden />
                  <Send className="hidden h-4 w-4 md:block" aria-hidden />
                </Button>
              </div>
            </form>
          </>
        ) : (
          <div className="grid flex-1 place-items-center p-8 text-center text-[var(--cz-text-secondary)]">
            <div>
              <MoreVertical className="mx-auto mb-2 h-8 w-8" />
              <p>Select a conversation to start chatting.</p>
            </div>
          </div>
        )}
      </section>

      {menu ? (
        <>
          <button
            type="button"
            aria-label="Close menu"
            onClick={closeMenu}
            className="fixed inset-0 z-40 cursor-default bg-transparent"
          />
          <div
            role="menu"
            className="fixed z-50 w-[240px] rounded-2xl border border-[var(--cz-border)] bg-[var(--cz-elevated)] p-1.5 shadow-[var(--shadow-pop)]"
            style={{ left: menu.left, top: menu.top }}
          >
            {menu.message.isOwn ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  deleteMessage(menu.message);
                  closeMenu();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-medium text-[var(--cz-error)] hover:bg-[var(--cz-surface-strong)]"
              >
                <Trash2 className="h-[18px] w-[18px] shrink-0" aria-hidden />
                Delete for me
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setReportFor(menu.message);
                  closeMenu();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-medium hover:bg-[var(--cz-surface-strong)]"
              >
                <Flag className="h-[18px] w-[18px] shrink-0" aria-hidden />
                Report
              </button>
            )}
            <div className="mx-3 my-1.5 border-t border-[var(--cz-border)]" />
            <div className="flex items-center gap-3 px-3 py-2 text-[13px] text-[var(--cz-text-secondary)]">
              <Clock className="h-4 w-4 shrink-0" aria-hidden />
              <span>Sent {sentAtLabel(menu.message.createdAt)}</span>
            </div>
            <div className="mx-3 my-1.5 border-t border-[var(--cz-border)]" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                copyMessage(menu.message);
                closeMenu();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-medium hover:bg-[var(--cz-surface-strong)]"
            >
              <Copy className="h-[18px] w-[18px] shrink-0" aria-hidden />
              Copy
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                startReply(menu.message);
                closeMenu();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-medium hover:bg-[var(--cz-surface-strong)]"
            >
              <Reply className="h-[18px] w-[18px] shrink-0" aria-hidden />
              Reply
            </button>
          </div>
        </>
      ) : null}

      <ReportDialog
        open={Boolean(reportFor)}
        targetType="message"
        targetId={reportFor?._id}
        targetLabel={reportFor?.text}
        onClose={() => setReportFor(null)}
        onSubmitted={() => setReportFor(null)}
      />
    </div>
  );
}
