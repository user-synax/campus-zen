"use client";

import { Loader2, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AccountSuspended } from "@/components/app/AccountSuspended";
import { BottomNav } from "@/components/app/BottomNav";
import { Avatar, LeftNav } from "@/components/app/LeftNav";
import { MobileDrawer } from "@/components/app/MobileDrawer";
import { OfflineBanner } from "@/components/app/OfflineBanner";
import { PushEnableBanner } from "@/components/app/PushEnableBanner";
import { RightMinimal } from "@/components/app/RightMinimal";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { BrandMark, BrandWordmark } from "@/components/BrandLogo";
import { NewYearBanner, Snowfall } from "@/components/NewYearSnow";
import {
  formatAccountDateTime,
  isRestrictionActive,
} from "@/lib/accountStatus";
import { redirectToVerify } from "@/lib/authRedirect";
import { useCurrentUser } from "@/lib/hooks/useRequireSession";
import { useSSE } from "@/lib/hooks/useSSE";
import { cn } from "@/lib/utils";

/**
 * The three-column desktop shell, shared by /app, /u, /c and /ai so those
 * routes sit in exactly the same frame as every other tab.
 *
 *   md   240px left rail  ·  feed (fluid)
 *   xl   240px left rail  ·  640px feed  ·  340px right rail
 *
 * Reading (article reader /app/a/…, post page /app/p/…), messages, and the AI
 * assistant (/ai) drop the default right rail on xl. /ai renders its own chat
 * history rail inside the page.
 *
 * Columns are separated by hairlines, not gaps — the page is one
 * continuous surface.
 */
export function AppShell({ children, requireAuth = false }) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    user,
    loading,
    signedOut,
    failed,
    needsVerification,
    pendingEmail,
    suspended: suspendedSession,
  } = useCurrentUser();
  // A suspended account keeps a read-only session: it gets the standing
  // notice instead of the app, and the menu (index or its /app/menu/account
  // section) so it can still read its own record.
  const suspended = suspendedSession || Boolean(user?.isSuspended);
  const restricted = isRestrictionActive(user);
  const restrictedUntil = formatAccountDateTime(user?.restrictedUntil);
  const onMenu = pathname === "/app/menu" || pathname.startsWith("/app/menu/");
  const onConsentGate = pathname === "/app/consent";
  const needsPrivacyGate = Boolean(
    user &&
      (user.dobRequired || user.consentRequired || user.guardianConsentPending),
  );

  // Reading surfaces: the long-form reader and the single-post page. On xl
  // the right rail unmounts and the main column grows into the freed width.
  const isArticleReader = Boolean(pathname?.startsWith("/app/a/"));
  const isPostPage = Boolean(pathname?.startsWith("/app/p/"));
  const isReading = isArticleReader || isPostPage;
  const isMessages =
    pathname === "/app/messages" || pathname?.startsWith("/app/messages/");
  const isAi = pathname === "/ai" || Boolean(pathname?.startsWith("/ai/"));
  const hideRightRail = isReading || isMessages || isAi;

  // Mobile profile drawer, opened from the top-bar avatar.
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  // An open DM chat takes the full mobile screen (X-style): the messages
  // page announces it so the shell drops its top bar, the floating tab
  // pill and the spacer that made room for it.
  const [chatOpen, setChatOpen] = useState(false);
  useEffect(() => {
    const onChatOpen = (event) =>
      setChatOpen(Boolean(event.detail?.open));
    window.addEventListener("cz:chat-open", onChatOpen);
    return () => window.removeEventListener("cz:chat-open", onChatOpen);
  }, []);
  const hideMobileChrome = isMessages && chatOpen;

  // One live-notification stream for the whole shell.
  useSSE(!suspended);

  // /app/* has no guest reading experience, so a signed-out visitor goes to
  // sign in. /u and /c don't: their own pages gate themselves with
  // useRequireSession, and /u/[username] stays public by design.
  //
  // Unverified accounts are a separate state in every segment: they hold no
  // usable session (signup/login issue none) and must finish OTP first.
  useEffect(() => {
    if (loading) return;
    if (needsVerification) {
      redirectToVerify(router, pendingEmail);
      return;
    }
    if (requireAuth && (signedOut || failed)) router.replace("/login");
  }, [
    loading,
    signedOut,
    failed,
    requireAuth,
    router,
    needsVerification,
    pendingEmail,
  ]);

  // Existing accounts need an age on file, guardian approval where required,
  // and consent to the current notice. Reads stay open, writes are blocked by
  // the API; this route is where the user completes the missing step.
  useEffect(() => {
    if (loading || !user) return;
    if (needsPrivacyGate && !onConsentGate) router.replace("/app/consent");
  }, [loading, user, needsPrivacyGate, onConsentGate, router]);

  // Only the auth-gated segments wait on the session. The public profile at
  // /u/[username] renders immediately and the sign-in redirect happens
  // alongside it, so a slow or failing /me never blanks the page.
  if (requireAuth && loading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[var(--cz-bg)] px-4">
        <div className="flex flex-col items-center gap-3 text-[var(--cz-text-primary)]">
          <BrandMark size={40} priority />
          <span className="inline-flex items-center gap-2 text-[15px] text-[var(--cz-text-secondary)]">
            <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden />
            Loading CampusZen…
          </span>
        </div>
      </div>
    );
  }

  if (requireAuth && !user && !suspended) return null;

  // The standing notice renders without a user record too (an error state
  // where /me itself was refused): it still has to offer a way out.

  // Redirect is in flight — don't flash the app frame for an unverified
  // account (also covers /u and /c, which are not requireAuth).
  if (needsVerification) return null;

  return (
    <div className="min-h-dvh bg-[var(--cz-bg)] text-[var(--cz-text-primary)]">
      <NewYearBanner />
      <Snowfall />
      <OfflineBanner />
      {user && !suspended ? <PushEnableBanner /> : null}
      {/* mobile top bar: avatar (drawer) · centered logo · theme.
          No hairline under it on home — the feed tabs sit flush
          below the logo bar, like X. */}
      <header
        style={hideMobileChrome ? { display: "none" } : undefined}
        className={cn(
          "sticky top-0 z-30 grid h-[60px] grid-cols-[1fr_auto_1fr] items-center bg-[var(--cz-bg)]/85 px-4 backdrop-blur md:hidden",
          pathname !== "/app" && "border-b border-[var(--cz-border)]",
        )}
      >
        <div className="flex justify-start">
          {user ? (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Open menu, signed in as @${user.username}`}
              aria-haspopup="dialog"
              aria-expanded={drawerOpen}
              className="grid h-[40px] w-[40px] cursor-pointer place-items-center rounded-full transition-transform active:scale-95"
            >
              <Avatar user={user} size={28} />
            </button>
          ) : null}
        </div>
        <Link
          href="/app"
          aria-label="CampusZen home"
          className="grid h-[40px] place-items-center rounded-full px-2 transition-opacity hover:opacity-70"
        >
          <BrandWordmark />
        </Link>
        <div className="flex justify-end">
          <ThemeToggle className="h-[40px] w-[40px]" />
        </div>
      </header>

      {/* Temporary restriction: still signed in and browsing, but the API
          rejects every engagement write until the deadline passes. */}
      {restricted && !suspended ? (
        <div className="border-b border-[color-mix(in_srgb,var(--cz-warn)_35%,var(--cz-border))] bg-[color-mix(in_srgb,var(--cz-warn)_10%,var(--cz-bg))]">
          <div className="mx-auto flex max-w-[1300px] items-start gap-2 px-4 py-2.5 text-[14px] leading-[19px] text-[var(--cz-text-primary)]">
            <ShieldAlert
              className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--cz-warn)]"
              aria-hidden
            />
            <p className="min-w-0 flex-1">
              <span className="font-bold">
                Your account is temporarily restricted.
              </span>{" "}
              You can browse, but posting and interactions are paused
              {restrictedUntil ? ` until ${restrictedUntil}` : ""}.{" "}
              <Link
                href="/app/menu"
                className="font-bold text-[var(--cz-accent)] hover:underline"
              >
                Details
              </Link>
            </p>
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          "mx-auto grid w-full max-w-[1300px]",
          isMessages
            ? "md:grid-cols-[72px_minmax(0,1fr)]"
            : "md:grid-cols-[240px_minmax(0,1fr)]",
          hideRightRail
            ? isMessages
              ? "xl:grid-cols-[72px_minmax(0,1fr)]"
              : "xl:grid-cols-[240px_minmax(0,1fr)]"
            : "xl:grid-cols-[260px_minmax(0,660px)_380px]",
        )}
      >
        <aside className="sticky top-0 hidden h-[100dvh] min-h-0 flex-col border-r border-[var(--cz-border)] md:flex">
          <LeftNav user={user} compact={isMessages} />
        </aside>

        <main
          className={cn(
            "min-w-0",
            !hideRightRail && "xl:border-r xl:border-[var(--cz-border)]",
          )}
        >
          {/* room for the floating mobile tab pill */}
          <div
            className={
              hideMobileChrome
                ? "pb-0"
                : "pb-[calc(68px+env(safe-area-inset-bottom))] md:pb-0"
            }
          >
            {requireAuth && suspended && !onMenu ? (
              <AccountSuspended user={user} />
            ) : (
              children
            )}
          </div>
        </main>

        {hideRightRail ? null : (
          /* Rail scrolls on its own with no visible scrollbar. */
          <aside className="scrollbar-none sticky top-0 hidden h-[100dvh] min-h-0 overflow-y-auto xl:block">
            <RightMinimal currentUser={user} />
          </aside>
        )}
      </div>

      {hideMobileChrome ? null : <BottomNav />}
      <MobileDrawer user={user} open={drawerOpen} onClose={closeDrawer} />
    </div>
  );
}
