"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  AtSign,
  Award,
  Bell,
  Check,
  CheckCheck,
  Heart,
  Loader2,
  Megaphone,
  MessageCircle,
  Repeat2,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  Ban,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CzImage } from "@/components/app/CzImage";
import { EmptyState, PostSkeleton } from "@/components/app/EmptyState";
import { PageHeader } from "@/components/app/PageHeader";
import { PushSettings } from "@/components/app/PushSettings";
import { BrandMark } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { UserBadge } from "@/components/ui/verified-badge";
import { api } from "@/lib/api";
import { withAvatarRing } from "@/lib/avatar";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationsRead,
  useNotifications,
} from "@/lib/hooks/queries";
import { useSSE } from "@/lib/hooks/useSSE";
import { cn } from "@/lib/utils";

// The glyph that leads each notification row, and the colour it takes.
// Like → pink, repost → green, everything else → X Blue.
const NOTIF_ICON = {
  follow: { Icon: UserPlus, className: "text-[var(--cz-text-secondary)]" },
  like: { Icon: Heart, className: "text-[var(--cz-like)]" },
  reply: { Icon: MessageCircle, className: "text-[var(--cz-accent)]" },
  repost: { Icon: Repeat2, className: "text-[var(--cz-repost)]" },
  mention: { Icon: AtSign, className: "text-[var(--cz-accent)]" },
  admin_broadcast: { Icon: Megaphone, className: "text-[var(--cz-accent)]" },
  admin_notice: { Icon: ShieldCheck, className: "text-[var(--cz-accent)]" },
  badge_unlock: { Icon: Award, className: "text-[var(--cz-accent)]" },
  college_kick: { Icon: UserMinus, className: "text-[var(--cz-text-secondary)]" },
  college_ban: { Icon: Ban, className: "text-[var(--cz-error)]" },
};

// Types where several rows are the same event repeated by different people.
// One like / repost / follow row per post (or per account, for follows).
const GROUPABLE = new Set(["like", "repost", "follow"]);

/**
 * Collapse a flat page of notifications into display rows.
 * Groupable rows merge on type + post; the newest row leads and its actors
 * become the avatar stack. Everything else stays a single row.
 */
function groupNotifications(list) {
  const out = [];
  const seen = new Map();
  for (const n of list) {
    if (!GROUPABLE.has(n.type)) {
      out.push({
        key: n._id,
        type: n.type,
        items: [n],
        actors: n.actor ? [n.actor] : [],
        unread: !n.read,
      });
      continue;
    }
    const key = `${n.type}:${n.post?._id || n.post || ""}`;
    const found = seen.get(key);
    if (found) {
      found.items.push(n);
      if (
        n.actor &&
        !found.actors.some((a) => String(a._id) === String(n.actor._id))
      ) {
        found.actors.push(n.actor);
      }
      if (!n.read) found.unread = true;
      continue;
    }
    const group = {
      key,
      type: n.type,
      items: [n],
      actors: n.actor ? [n.actor] : [],
      unread: !n.read,
    };
    seen.set(key, group);
    out.push(group);
  }
  return out;
}

// Marks an unread card read after ~1s in view. Fires once per card.
function AutoRead({ active, onRead, children }) {
  const ref = useRef(null);
  const firedRef = useRef(false);
  const onReadRef = useRef(onRead);
  onReadRef.current = onRead;

  useEffect(() => {
    if (!active || firedRef.current) return;
    const el = ref.current;
    if (!el) return;
    let timer = null;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !document.hidden) {
          if (!timer)
            timer = setTimeout(() => {
              firedRef.current = true;
              onReadRef.current();
            }, 1000);
        } else if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      { threshold: 0.6 },
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [active]);

  return <div ref={ref}>{children}</div>;
}

const TYPE_TABS = [
  { id: "all", label: "All" },
  { id: "follow", label: "Follows" },
  { id: "like", label: "Likes" },
  { id: "reply", label: "Replies" },
  { id: "repost", label: "Reposts" },
  { id: "mention", label: "Mentions" },
  { id: "admin_broadcast", label: "Announcements" },
];

export default function NotificationsPage() {
  const [filter, setFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [markingAll, setMarkingAll] = useState(false);
  const [clearing, setClearing] = useState(false);

  const queryClient = useQueryClient();
  const markManyMutation = useMarkNotificationsRead();
  const markAllMutation = useMarkAllNotificationsRead();

  // SSE for real-time notifications (replaces polling)
  useSSE();

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isPending,
    isFetchingNextPage,
    isError,
    error,
    refetch,
  } = useNotifications(filter, typeFilter);

  const notifications =
    data?.pages?.flatMap((p) => p.data?.notifications || []) || [];

  // Group after paging is flattened, so a group stays one row across pages.
  const groups = useMemo(() => groupNotifications(notifications), [notifications]);

  // One PATCH marks the whole group read, so a 20-actor card is one request.
  const markReadGroup = useCallback(
    (ids) => {
      const set = new Set(ids);
      queryClient.setQueryData(["notifications", filter, typeFilter], (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            data: {
              ...page.data,
              notifications: (page.data?.notifications || []).map((n) =>
                set.has(n._id) ? { ...n, read: true } : n,
              ),
            },
          })),
        };
      });
      markManyMutation.mutate(ids);
    },
    [filter, typeFilter, queryClient, markManyMutation],
  );

  const markAll = async () => {
    setMarkingAll(true);
    try {
      await markAllMutation.mutateAsync();
      queryClient.setQueryData(["notifications", filter, typeFilter], (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            data: {
              ...page.data,
              notifications: (page.data?.notifications || []).map((n) => ({
                ...n,
                read: true,
              })),
            },
          })),
        };
      });
    } catch {}
    setMarkingAll(false);
  };

  const deleteGroup = async (ids) => {
    try {
      await Promise.all(ids.map((id) => api.deleteNotification(id)));
      const set = new Set(ids);
      queryClient.setQueryData(["notifications", filter, typeFilter], (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            data: {
              ...page.data,
              notifications: (page.data?.notifications || []).filter(
                (n) => !set.has(n._id),
              ),
            },
          })),
        };
      });
    } catch {}
  };

  const clearRead = async () => {
    if (!confirm("Delete all read notifications?")) return;
    setClearing(true);
    try {
      await api.clearReadNotifications();
      queryClient.setQueryData(["notifications", filter, typeFilter], (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            data: {
              ...page.data,
              notifications: (page.data?.notifications || []).filter(
                (n) => !n.read,
              ),
            },
          })),
        };
      });
    } catch {}
    setClearing(false);
  };

  const unreadInView = notifications.filter((n) => !n.read).length;
  const readInView = notifications.length - unreadInView;

  return (
    <div className="min-w-0 overflow-x-clip">
      <PageHeader
        title="Notifications"
        right={
          <div className="flex items-center gap-1">
            {unreadInView > 0 ? (
              <button
                type="button"
                onClick={markAll}
                disabled={markingAll}
                aria-label="Mark all as read"
                className="grid h-[36px] w-[36px] place-items-center rounded-full text-[var(--cz-text-primary)] transition-colors hover:bg-[var(--cz-surface-strong)] disabled:opacity-50"
              >
                {markingAll ? (
                  <Loader2 className="h-[18px] w-[18px] animate-spin" />
                ) : (
                  <CheckCheck className="h-[18px] w-[18px]" />
                )}
              </button>
            ) : null}
            {readInView > 0 ? (
              <button
                type="button"
                onClick={clearRead}
                disabled={clearing}
                aria-label="Delete read notifications"
                className="grid h-[36px] w-[36px] place-items-center rounded-full text-[var(--cz-text-primary)] transition-colors hover:bg-[var(--cz-surface-strong)] disabled:opacity-50"
              >
                {clearing ? (
                  <Loader2 className="h-[18px] w-[18px] animate-spin" />
                ) : (
                  <Trash2 className="h-[18px] w-[18px]" />
                )}
              </button>
            ) : null}
          </div>
        }
        tabs={[
          { id: "all", label: "All" },
          ...TYPE_TABS.filter((t) => t.id !== "all"),
        ]}
        activeTab={typeFilter}
        onTabChange={setTypeFilter}
      />

      <div className="flex items-center gap-2 border-b border-[var(--cz-border)] px-4 py-2">
        {[
          { id: "all", label: "All" },
          {
            id: "unread",
            label: `Unread${unreadInView ? ` (${unreadInView})` : ""}`,
          },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            aria-pressed={filter === t.id}
            className={`h-[32px] cursor-pointer rounded-full px-4 text-[15px] font-bold transition-colors ${
              filter === t.id
                ? "bg-[var(--cz-accent)] text-[var(--cz-text-inverse)]"
                : "border border-[var(--cz-border-strong)] text-[var(--cz-text-primary)] hover:bg-[var(--cz-surface-strong)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="px-4 pt-3">
        <PushSettings />
      </div>

      {isPending ? (
        <PostSkeleton rows={5} />
      ) : isError && notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Couldn't load notifications"
          description={
            error?.data?.message ||
            error?.message ||
            "Check your connection and try again."
          }
          actionLabel="Try again"
          onAction={() => refetch()}
        />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={
            typeFilter !== "all"
              ? `No ${typeFilter} notifications`
              : filter === "unread"
                ? "No unread notifications"
                : "No notifications yet"
          }
          description="You'll be notified when someone follows you, likes, replies, reposts or mentions you."
        />
      ) : (
        <div>
          {groups.map((group) => {
            const n = group.items[0];
            const groupIds = group.items.map((item) => item._id);
            const isGroup = group.items.length > 1;
            const others = Math.max(0, group.actors.length - 2);
            const verb =
              n.type === "follow"
                ? "followed you"
                : n.type === "like"
                  ? "liked your post"
                  : n.type === "reply"
                    ? "replied to your post"
                    : n.type === "mention"
                      ? "mentioned you"
                      : "reposted your post";
            const glyph = NOTIF_ICON[n.type] ?? {
              Icon: Bell,
              className: "text-[var(--cz-text-secondary)]",
            };
            const Glyph = glyph.Icon;
            const isAdminMessage =
              n.type === "admin_broadcast" || n.type === "admin_notice" || n.type === "badge_unlock" ||
              n.type === "college_kick" || n.type === "college_ban";
            return (
              <AutoRead
                key={group.key}
                active={group.unread}
                onRead={() => markReadGroup(groupIds)}
              >
                <div
                  className={`cz-row relative flex gap-3 px-4 py-3 ${group.unread ? "bg-[var(--cz-accent-softer)]" : ""}`}
                >
                  {isAdminMessage ? (
                    <span className="shrink-0">
                      <span className="relative block h-10 w-10 overflow-hidden rounded-full bg-[var(--cz-bg)] ring-1 ring-[var(--cz-border-strong)]">
                        <BrandMark size={40} className="rounded-full" />
                        {group.unread ? (
                          <span
                            role="img"
                            aria-label="Unread"
                            className="absolute bottom-0 right-0 h-[10px] w-[10px] rounded-full bg-[var(--cz-accent)] ring-2 ring-[var(--cz-bg)]"
                          />
                        ) : null}
                      </span>
                    </span>
                  ) : (
                    <div className="flex shrink-0 items-center">
                      {group.actors.slice(0, 3).map((a, i) => (
                        <Link
                          key={a._id}
                          href={`/u/${a.username || ""}`}
                          className={cn("relative shrink-0", i > 0 && "-ml-3")}
                          style={{ zIndex: 3 - i }}
                        >
                          <span
                            className={withAvatarRing(
                              a,
                              "grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-[var(--cz-border-strong)] text-[13px] font-bold text-[var(--cz-text-primary)] ring-2 ring-[var(--cz-bg)]",
                            )}
                          >
                            {a.avatarUrl ? (
                              <CzImage
                                src={a.avatarUrl}
                                alt={a.username}
                                className="h-full w-full rounded-full"
                                imgClassName="h-full w-full"
                              />
                            ) : (
                              (a.username || "U").slice(0, 1).toUpperCase()
                            )}
                            {/* unread marker — a blue dot on the newest avatar */}
                            {i === 0 && group.unread ? (
                              <span
                                role="img"
                                aria-label="Unread"
                                className="absolute bottom-0 right-0 h-[10px] w-[10px] rounded-full bg-[var(--cz-accent)] ring-2 ring-[var(--cz-bg)]"
                              />
                            ) : null}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p
                          className={`flex items-start gap-1.5 text-[15px] leading-[20px] ${
                            group.unread
                              ? "text-[var(--cz-text-primary)]"
                              : "text-[var(--cz-text-secondary)]"
                          }`}
                        >
                          <Glyph
                            className={cn(
                              "mt-0.5 h-[18px] w-[18px] shrink-0",
                              glyph.className,
                            )}
                            strokeWidth={1.9}
                            aria-hidden
                          />
                          {isAdminMessage ? (
                            <span className="min-w-0">
                              <span className="mr-1.5 inline-flex items-center rounded-full bg-[var(--cz-accent-soft)] px-1.5 py-0.5 align-[2px] text-[10px] font-extrabold uppercase tracking-[0.06em] text-[var(--cz-accent)]">
                                Admin
                              </span>
                              <span
                                className={
                                  group.unread ? "font-bold" : "font-medium"
                                }
                              >
                                {n.title ||
                                  (n.type === "admin_broadcast"
                                    ? "Announcement from CampusZen"
                                    : "Account update")}
                              </span>
                            </span>
                          ) : (
                            <span>
                              {group.actors.slice(0, 2).map((a, i) => (
                                <span key={a._id}>
                                  <Link
                                    href={`/u/${a.username || ""}`}
                                    className={cn(
                                      "hover:underline",
                                      group.unread && "font-bold",
                                    )}
                                  >
                                    {a.fullName || a.username}
                                  </Link>
                                  {i === 0 && group.actors.length > 1
                                    ? others > 0
                                      ? ", "
                                      : " and "
                                    : null}
                                  {i === 1 ? " " : null}
                                </span>
                              ))}
                              {group.actors.length === 1 ? " " : null}
                              {others > 0 ? (
                                <span>
                                  and {others}{" "}
                                  {others === 1 ? "other" : "others"}{" "}
                                </span>
                              ) : null}
                              {isGroup ? null : (
                                <>
                                  <UserBadge user={n.actor} size="sm" />{" "}
                                </>
                              )}
                              {verb}
                            </span>
                          )}
                        </p>

                        {isAdminMessage && n.body ? (
                          <p className="mt-1.5 whitespace-pre-wrap text-[15px] leading-[20px] text-[var(--cz-text-primary)]">
                            {n.body}
                          </p>
                        ) : null}

                        {n.post?.text ? (
                          <Link
                            href={`/app/p/${n.post._id || n.post}`}
                            className="mt-1.5 block text-[15px] leading-[20px] text-[var(--cz-text-secondary)] hover:text-[var(--cz-text-primary)]"
                          >
                            {n.post.text.slice(0, 140)}
                          </Link>
                        ) : null}

                        <p className="mt-1 text-[13px] leading-[16px] text-[var(--cz-text-secondary)]">
                          {new Date(n.createdAt).toLocaleString("en-IN", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center">
                        {group.unread ? (
                          <button
                            type="button"
                            onClick={() => markReadGroup(groupIds)}
                            aria-label="Mark as read"
                            className="grid h-[36px] w-[36px] place-items-center rounded-full text-[var(--cz-text-primary)] transition-colors hover:bg-[var(--cz-surface-strong)]"
                          >
                            <Check className="h-[18px] w-[18px]" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => deleteGroup(groupIds)}
                            aria-label="Delete notification"
                            className="grid h-[36px] w-[36px] place-items-center rounded-full text-[var(--cz-text-primary)] transition-colors hover:bg-[color-mix(in_srgb,var(--cz-error)_10%,transparent)] hover:text-[var(--cz-error)]"
                          >
                            <Trash2 className="h-[18px] w-[18px]" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </AutoRead>
            );
          })}

          {hasNextPage ? (
            <div className="p-4">
              <Button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                variant="secondary"
                className="w-full"
              >
                {isFetchingNextPage ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    Loading
                  </>
                ) : (
                  "Show more"
                )}
              </Button>
            </div>
          ) : (
            <p className="py-6 text-center text-[13px] text-[var(--cz-text-secondary)]">
              {notifications.length} notification
              {notifications.length === 1 ? "" : "s"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
