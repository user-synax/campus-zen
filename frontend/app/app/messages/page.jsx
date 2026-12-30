"use client";

import {
  ArrowLeft,
  ArrowUp,
  Loader2,
  MessageCircle,
  MoreVertical,
  Plus,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CzImage } from "@/components/app/CzImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserBadge } from "@/components/ui/verified-badge";
import { api } from "@/lib/api";
import { useRequireSession } from "@/lib/hooks/useRequireSession";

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
  const typingTimer = useRef(null);
  const endRef = useRef(null);
  const searchTimer = useRef(null);
  // Per-conversation message cache: reopening a chat paints instantly from
  // here while a fresh copy loads in the background.
  const messagesCache = useRef(new Map());

  const applyMessages = useCallback(
    (conversationId, updater) => {
      const key = String(conversationId);
      const next = updater(messagesCache.current.get(key) || []);
      messagesCache.current.set(key, next);
      if (key === String(selectedId)) setMessages(next);
      return next;
    },
    [selectedId],
  );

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
    setSending(true);
    try {
      const response = await api.sendMessage(selectedId, text);
      const message = response.data?.message;
      if (message) {
        applyMessages(selectedId, (rows) => [...rows, message]);
        setConversations((rows) =>
          rows.map((row) =>
            row._id === selectedId
              ? {
                  ...row,
                  lastMessage: message,
                  lastMessageAt: message.createdAt,
                }
              : row,
          ),
        );
      }
      setDraft("");
      await api.setConversationTyping(selectedId, false).catch(() => {});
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

  return (
    <div
      className={`flex min-h-0 flex-col overflow-hidden md:h-dvh md:flex-row ${
        selectedId
          ? "h-[100dvh]"
          : "h-[calc(100dvh-60px-68px-env(safe-area-inset-bottom))]"
      }`}
    >
      <aside
        className={`flex min-h-0 w-full flex-1 flex-col border-b border-[var(--cz-border)] md:w-[350px] md:flex-none md:shrink-0 md:border-r md:border-b-0 ${selectedId ? "hidden md:flex" : ""}`}
      >
        <div className="shrink-0 border-b border-[var(--cz-border)] px-4 py-4">
          <h1 className="text-xl font-extrabold">Messages</h1>
          <div className="relative mt-3">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--cz-text-secondary)]"
              aria-hidden
            />
            <Input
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
          <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto">
            {conversations.map((conversation) => (
              <button
                type="button"
                key={conversation._id}
                onClick={() => {
                  setParticipant(conversation.participant);
                  setSelectedId(conversation._id);
                }}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-[var(--cz-surface-strong)] ${selectedId === conversation._id ? "bg-[var(--cz-surface-strong)]" : ""}`}
              >
                <Avatar user={conversation.participant} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">
                    {conversation.participant?.fullName ||
                      (conversation.participant?.username
                        ? `@${conversation.participant.username}`
                        : "Deleted user")}
                  </span>
                  <span className="block truncate text-sm text-[var(--cz-text-secondary)]">
                    {conversation.lastMessage?.text || "Start a conversation"}
                  </span>
                </span>
                {conversation.unreadCount > 0 ? (
                  <span className="rounded-full bg-[var(--cz-accent)] px-2 py-0.5 text-xs font-bold text-white">
                    {conversation.unreadCount}
                  </span>
                ) : null}
              </button>
            ))}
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
                <div className="absolute inset-x-0 top-2.5 flex flex-col items-center">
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
                  <p className="font-bold">{participantName}</p>
                  <p className="text-sm text-[var(--cz-text-secondary)]">
                    {participantStatus}
                  </p>
                </div>
              </div>
            </header>
            <div className="scrollbar-none min-h-0 flex-1 space-y-2 overflow-x-hidden overflow-y-auto px-4 pt-[112px] pb-5 md:py-5">
              {messages.map((message) => (
                <div
                  key={message._id}
                  className={`group flex ${message.isOwn ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`relative max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-[15px] ${message.isOwn ? "bg-[var(--cz-accent)] text-white" : "bg-[var(--cz-surface-strong)]"}`}
                  >
                    {message.text}
                    {message.isOwn && !message.deletedAt ? (
                      <button
                        type="button"
                        className="absolute -right-7 top-1 opacity-0 group-hover:opacity-100"
                        aria-label="Delete message"
                        onClick={() =>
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
                            .catch(() => {})
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>
            <form
              onSubmit={send}
              className="flex shrink-0 items-center gap-2 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:border-t md:border-[var(--cz-border)] md:bg-[var(--cz-bg)] md:p-3 md:pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
            >
              <button
                type="button"
                onClick={() => toast("Attachments coming soon")}
                aria-label="Add attachment"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--cz-surface-strong)] text-[var(--cz-text-primary)] transition-transform active:scale-95 md:hidden"
              >
                <Plus className="h-5 w-5" aria-hidden />
              </button>
              <Input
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
    </div>
  );
}
