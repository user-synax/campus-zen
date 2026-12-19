"use client";

import {
  BarChart3,
  Bookmark,
  LogOut,
  School,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CzImage } from "@/components/app/CzImage";
import { Avatar } from "@/components/app/LeftNav";
import { StreakFlame } from "@/components/ui/streak-flame";
import { UserBadge } from "@/components/ui/verified-badge";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

// Mobile drawer (phones only) — slides in from the left over a
// blurred backdrop, opened from the top-bar avatar. Top half is a
// short profile preview (banner, big avatar, badge, streak, CTA);
// the bottom half reuses the desktop rail's main destinations,
// then Settings and sign-out. Always mounted so open/close both
// animate; `inert` keeps the closed drawer out of the tab order.
const links = [
  { href: "/ai", label: "AI Assistant", icon: Sparkles },
  { href: "/app/bookmarks", label: "Bookmarks", icon: Bookmark },
  { href: "/app/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/u", label: "Students", icon: Users, exact: true },
  { href: "/c", label: "Colleges", icon: School, exact: true },
];

export function MobileDrawer({ user, open, onClose }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  // Navigating anywhere closes the drawer.
  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

  // Lock page scroll behind the drawer; Escape closes it.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!user) return null;

  const onLogout = async () => {
    setLoggingOut(true);
    try {
      const { ensureUnsubscribed } = await import("@/lib/push");
      await ensureUnsubscribed(api);
    } catch {}
    try {
      await api.logout();
    } catch {}
    onClose();
    router.replace("/login");
    router.refresh();
  };

  const isActive = (it) =>
    it.exact ? pathname === it.href : pathname.startsWith(it.href);

  const rowClass = (active) =>
    cn(
      "flex h-[50px] items-center gap-4 rounded-full px-4 text-[16px] transition-colors duration-150 active:bg-[var(--cz-surface-strong)]",
      active
        ? "font-bold text-[var(--cz-accent)]"
        : "text-[var(--cz-text-primary)]",
    );

  return (
    <div className="md:hidden">
      {/* Blurred backdrop over the whole app while the drawer is open. */}
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-40 bg-black/35 backdrop-blur-[6px] transition-opacity duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)]",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[300px] max-w-[85vw] flex-col bg-[var(--cz-bg)] shadow-[var(--shadow-pop)] transition-transform ease-[var(--panel-ease)] duration-[var(--panel-close-dur)] will-change-transform",
          open
            ? "translate-x-0 duration-[var(--panel-open-dur)]"
            : "-translate-x-full",
        )}
      >
        <div className="cz-scrollbar min-h-0 flex-1 overflow-y-auto">
          {/* Profile preview: banner + big avatar + identity + CTA. */}
          <div>
            <div className="relative h-[92px] w-full overflow-hidden bg-[color-mix(in_srgb,var(--cz-accent)_16%,var(--cz-surface-strong))]">
              {user.coverUrl ? (
                <CzImage
                  src={user.coverUrl}
                  alt=""
                  className="absolute inset-0 h-full w-full"
                  imgClassName="absolute inset-0 h-full w-full"
                />
              ) : null}
            </div>
            <div className="px-4 pb-4">
              <span className="-mt-10 block w-fit rounded-full ring-4 ring-[var(--cz-bg)]">
                <Avatar user={user} size={80} />
              </span>
              <p className="mt-2.5 flex items-center gap-1.5 text-[18px] leading-[22px] font-extrabold text-[var(--cz-text-primary)]">
                <span className="truncate">
                  {user.fullName || user.username}
                </span>
                <UserBadge user={user} size="sm" />
              </p>
              <p className="truncate text-[14px] leading-[18px] text-[var(--cz-text-secondary)]">
                @{user.username}
              </p>
              {user.bio ? (
                <p className="mt-1.5 line-clamp-2 text-[14px] leading-[19px] text-[var(--cz-text-primary)]">
                  {user.bio}
                </p>
              ) : null}
              {(user.streakCount || 0) > 0 ? (
                <p className="mt-2 flex items-center gap-1.5 text-[13px] font-bold text-[var(--cz-text-secondary)]">
                  <StreakFlame count={user.streakCount} size={18} />
                  {user.streakCount}-day streak
                </p>
              ) : null}
              <Link
                href="/app/profile"
                onClick={onClose}
                className="mt-3 flex h-[40px] items-center justify-center rounded-full bg-[var(--cz-text-primary)] px-5 text-[14px] font-extrabold text-[var(--cz-brand-contrast)] transition-opacity active:opacity-90"
              >
                View profile
              </Link>
            </div>
          </div>

          {/* Main destinations, then account actions. */}
          <nav aria-label="Menu" className="px-3 pb-4">
            <ul className="flex flex-col gap-0.5">
              {links.map((it) => {
                const on = isActive(it);
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      aria-current={on ? "page" : undefined}
                      onClick={onClose}
                      className={rowClass(on)}
                    >
                      <it.icon
                        className="h-[24px] w-[24px] shrink-0"
                        strokeWidth={on ? 2.2 : 1.9}
                        aria-hidden
                      />
                      {it.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div
              aria-hidden
              className="my-3 border-t border-[var(--cz-border)]"
            />
            <div className="flex flex-col gap-0.5">
              <Link
                href="/app/menu"
                aria-current={
                  pathname === "/app/menu" || pathname.startsWith("/app/menu/")
                    ? "page"
                    : undefined
                }
                onClick={onClose}
                className={rowClass(
                  pathname === "/app/menu" ||
                    pathname.startsWith("/app/menu/"),
                )}
              >
                <Settings
                  className="h-[24px] w-[24px] shrink-0"
                  strokeWidth={1.9}
                  aria-hidden
                />
                Settings
              </Link>
              <button
                type="button"
                onClick={onLogout}
                disabled={loggingOut}
                className={cn(rowClass(false), "w-full cursor-pointer disabled:opacity-50")}
              >
                <LogOut
                  className="h-[24px] w-[24px] shrink-0"
                  strokeWidth={1.9}
                  aria-hidden
                />
                {loggingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
}
