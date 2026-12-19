"use client";

import { Hash, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CzImage } from "@/components/app/CzImage";
import { Button } from "@/components/ui/button";
import { UserBadge } from "@/components/ui/verified-badge";
import { StreakFlame } from "@/components/ui/streak-flame";
import { api } from "@/lib/api";
import { withAvatarRing } from "@/lib/avatar";
import {
  RAIL_TTL,
  isRailFresh,
  railKey,
  readRail,
  readRailMem,
  writeRail,
} from "@/lib/railCache";

function initialsFor(u) {
  return (u.fullName || u.username || "U").trim().slice(0, 1).toUpperCase();
}

function Avatar({ user, size = 40 }) {
  return (
    <span
      className={withAvatarRing(user, "grid shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--cz-border-strong)] font-bold text-[var(--cz-text-primary)]")}
      style={{ height: size, width: size, fontSize: size * 0.36 }}
    >
      {user.avatarUrl ? (
        <CzImage
          src={user.avatarUrl}
          alt=""
          className="h-full w-full rounded-full"
          imgClassName="h-full w-full"
        />
      ) : (
        initialsFor(user)
      )}
    </span>
  );
}

/** Compact suggestion row with an optimistic Follow toggle — shared by the
 *  desktop rail and the /app/search explore state. */
export function SuggestRow({ user, onFollowed, compact = false }) {
  const [following, setFollowing] = useState(Boolean(user.isFollowing));
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (following) {
        await api.unfollowUser(user._id);
        setFollowing(false);
      } else {
        await api.followUser(user._id);
        setFollowing(true);
      }
      onFollowed?.(user._id, !following);
    } catch {
      // silent — button stays in its prior state
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3 py-3">
      <Link href={`/u/${user.username}`} className="shrink-0">
        <Avatar user={user} size={compact ? 38 : 40} />
      </Link>
      <Link href={`/u/${user.username}`} className="min-w-0 flex-1">
        <span className="flex items-center gap-1">
          <span className="truncate text-[15px] font-bold text-[var(--cz-text-primary)]">
            {user.fullName || user.username}
          </span>
          <UserBadge user={user} size="sm" />
        </span>
        <span className="block truncate text-[15px] leading-[20px] text-[var(--cz-text-secondary)]">
          {user.suggestReason ||
            user.college ||
            (user.course ? user.course : `@${user.username}`)}
        </span>
      </Link>
      {/* Followed state inverts to outlined — DESIGN.md */}
      <Button
        type="button"
        onClick={toggle}
        disabled={busy}
        size="sm"
        variant={following ? "secondary" : "primary"}
        className="shrink-0"
      >
        {busy ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : following ? (
          "Following"
        ) : (
          "Follow"
        )}
      </Button>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="flex flex-col">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          style={{ "--skel-idx": i }}
          className="t-skel-item flex items-center gap-3 py-3"
        >
          <div className="t-shimmer h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="t-shimmer h-3 w-28 rounded" />
            <div className="t-shimmer h-3 w-20 rounded" />
          </div>
          <div className="t-shimmer h-8 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function RightMinimal({ currentUser }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [suggested, setSuggested] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trending, setTrending] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);

  // Cache identity — suggestions are per-account, so the key embeds the
  // user id. Switching accounts never reads the previous account's cache.
  const userKey = currentUser?._id || currentUser?.username || "guest";

  const filterSuggested = useCallback(
    (users) => {
      const me = currentUser?.username?.toLowerCase();
      return (users || [])
        .filter((u) => u.username?.toLowerCase() !== me && !u.isFollowing)
        .slice(0, 3);
    },
    [currentUser?.username],
  );

  // Suggestions: paint memory → IndexedDB instantly, then fetch only when
  // the entry is missing or older than TTL. Tab switches inside TTL cost
  // zero requests.
  useEffect(() => {
    let cancelled = false;
    const key = railKey("suggestions", userKey);
    (async () => {
      const fast = readRailMem(key) || (await readRail(key));
      if (cancelled) return;
      if (fast) {
        setSuggested(filterSuggested(fast.value));
        setLoading(false);
        if (isRailFresh(fast, RAIL_TTL.SUGGESTIONS)) return;
      }
      try {
        const res = await api.getSuggestions({ limit: 6 });
        if (cancelled) return;
        const users = res.data?.users || [];
        writeRail(key, users);
        setSuggested(filterSuggested(users));
      } catch {
        if (cancelled) return;
        // ranked endpoint unavailable — fall back to recent users
        try {
          const res = await api.listUsers({ limit: 6 });
          if (cancelled) return;
          const users = res.data?.users || [];
          writeRail(key, users);
          setSuggested(filterSuggested(users));
        } catch {
          if (!cancelled && !readRailMem(key)) setSuggested([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userKey, filterSuggested]);

  // Trending is global (same for everyone): paint cache instantly, refresh
  // in the background only when stale. New posts force a refresh via the
  // cz:hashtag-trending event.
  useEffect(() => {
    let cancelled = false;
    const key = railKey("trending");
    const load = async (force) => {
      if (!force) {
        const fast = readRailMem(key) || (await readRail(key));
        if (cancelled) return;
        if (fast) {
          setTrending(fast.value || []);
          setTrendingLoading(false);
          if (isRailFresh(fast, RAIL_TTL.TRENDING)) return;
        }
      }
      try {
        const res = await api.getTrendingHashtags({ limit: 6 });
        if (cancelled) return;
        const tags = res.data?.tags || [];
        writeRail(key, tags);
        setTrending(tags);
      } catch {
        if (!cancelled && !readRailMem(key)) setTrending([]);
      } finally {
        if (!cancelled) setTrendingLoading(false);
      }
    };
    load(false);
    const refresh = () => {
      setTrendingLoading(true);
      load(true);
    };
    window.addEventListener("cz:hashtag-trending", refresh);
    return () => {
      cancelled = true;
      window.removeEventListener("cz:hashtag-trending", refresh);
    };
  }, []);

  const handleFollowed = (id, isNowFollowing) => {
    if (!isNowFollowing) return;
    setSuggested((prev) => prev.filter((u) => u._id !== id));
    // Patch the cached raw list too, or the followed user pops back in on
    // the next tab switch while the entry is still fresh.
    const key = railKey("suggestions", userKey);
    const entry = readRailMem(key);
    if (entry) {
      writeRail(
        key,
        (entry.value || []).map((u) =>
          String(u._id) === String(id) ? { ...u, isFollowing: true } : u,
        ),
      );
    }
  };

  const submitSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q) router.push(`/app/search?q=${encodeURIComponent(q)}`);
  };

  const showVerifiedCard = currentUser && !currentUser.isVerified;

  return (
    <div className="sticky top-0 flex flex-col gap-4 px-2 py-3">
      {/* DESIGN.md — Search Input: mist fill, no visible border */}
      <form onSubmit={submitSearch} role="search">
        <div className="flex h-[44px] items-center gap-3 rounded-full bg-[var(--cz-surface-strong)] px-4 transition-colors focus-within:ring-1 focus-within:ring-[var(--cz-accent)]">
          <Search
            className="h-[18px] w-[18px] shrink-0 text-[var(--cz-text-secondary)]"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search CampusZen"
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-[var(--cz-text-primary)] outline-none placeholder:text-[var(--cz-text-secondary)]"
          />
        </div>
      </form>

      {(currentUser?.streakCount || 0) > 0 ? (
        <section className="overflow-hidden rounded-[20px] border cz-rail-card border border-[var(--cz-border)] p-4">
          <div className="flex items-center gap-3">
            <StreakFlame count={currentUser.streakCount} size={28} showCount={false} />
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-extrabold leading-5 text-[var(--cz-text-primary)]">
                {currentUser.streakCount}-day streak
              </span>
              <span className="block text-[13px] text-[var(--cz-text-secondary)]">
                Keep posting daily to grow it.
              </span>
            </span>
          </div>
        </section>
      ) : null}

      {showVerifiedCard ? (
        <section className="overflow-hidden rounded-[20px] border cz-rail-card border border-[var(--cz-border)] p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--cz-border-strong)] font-bold">
              {currentUser.avatarUrl ? (
                <CzImage src={currentUser.avatarUrl} alt="" className="h-full w-full rounded-full" imgClassName="h-full w-full" />
              ) : (
                initialsFor(currentUser)
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1">
                <span className="truncate text-[15px] font-bold">
                  {currentUser.fullName || currentUser.username}
                </span>
                <UserBadge user={{ ...currentUser, isVerified: true }} size="sm" />
              </span>
              <span className="block truncate text-[13px] text-[var(--cz-text-secondary)]">
                See your blue tick preview
              </span>
            </span>
          </div>
          <Link
            href="/app/verified"
            className="mt-3 flex h-[36px] items-center justify-center rounded-full bg-[var(--cz-accent)] px-4 text-[14px] font-bold text-white transition-opacity hover:opacity-90"
          >
            Get Verified
          </Link>
          <p className="mt-2 text-[12px] leading-[16px] text-[var(--cz-text-secondary)]">
            50+ posts or 100+ followers to apply.
          </p>
        </section>
      ) : null}

      <section className="overflow-hidden rounded-[20px] border cz-rail-card border border-[var(--cz-border)]">
        <h2 className="px-4 pt-3 pb-1 text-[20px] leading-6 font-extrabold text-[var(--cz-text-primary)]">
          What&apos;s happening
        </h2>
        {trendingLoading ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                style={{ "--skel-idx": i }}
                className="t-skel-item t-shimmer h-9 rounded"
              />
            ))}
          </div>
        ) : trending.length === 0 ? (
          <p className="px-4 pt-1 pb-4 text-[15px] leading-[20px] text-[var(--cz-text-secondary)]">
            No trends yet. Be the first to post with a #hashtag.
          </p>
        ) : (
          <ul>
            {trending.map((t) => (
              <li key={t.tag}>
                <Link
                  href={`/app/tag/${encodeURIComponent(t.tag)}`}
                  className="block px-4 py-2 transition-colors hover:bg-[color-mix(in_srgb,var(--cz-text-primary)_6%,transparent)]"
                >
                  <span className="block text-[13px] leading-[16px] text-[var(--cz-text-secondary)]">
                    {t.count} {t.count === 1 ? "post" : "posts"}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-[15px] font-bold leading-[20px] text-[var(--cz-text-primary)]">
                    <Hash className="h-[15px] w-[15px] shrink-0" aria-hidden />
                    {t.tag}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/app/search"
          className="block px-4 py-3 text-[15px] text-[var(--cz-accent)] transition-colors hover:bg-[color-mix(in_srgb,var(--cz-text-primary)_6%,transparent)]"
        >
          Show more
        </Link>
      </section>

      <section className="overflow-hidden rounded-[20px] border cz-rail-card border border-[var(--cz-border)]">
        <h2 className="px-4 pt-3 pb-1 text-[20px] leading-6 font-extrabold text-[var(--cz-text-primary)]">
          Who to follow
        </h2>
        {loading ? (
          <Skeleton />
        ) : suggested.length === 0 ? (
          <p className="px-4 pt-1 pb-4 text-[15px] leading-[20px] text-[var(--cz-text-secondary)]">
            You&apos;re all caught up.{" "}
            <Link href="/u" className="text-[var(--cz-accent)] hover:underline">
              Browse students
            </Link>{" "}
            to find more.
          </p>
        ) : (
          <div>
            {suggested.map((u) => (
              <div key={u._id} className="px-4">
                <SuggestRow user={u} onFollowed={handleFollowed} />
              </div>
            ))}
          </div>
        )}
        {suggested.length > 0 ? (
          <Link
            href="/u"
            className="block px-4 py-3 text-[15px] text-[var(--cz-accent)] transition-colors hover:bg-[color-mix(in_srgb,var(--cz-text-primary)_6%,transparent)]"
          >
            Show more
          </Link>
        ) : null}
      </section>

      <footer className="px-1 py-2">
        <nav aria-label="Footer" className="flex flex-wrap gap-x-3 gap-y-1">
          {[
            { href: "/terms", label: "Terms of Service" },
            { href: "/privacy", label: "Privacy Policy" },
            { href: "/c", label: "Colleges" },
            { href: "/u", label: "Students" },
            { href: "/app/menu", label: "Settings" },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-[13px] text-[var(--cz-text-secondary)] hover:underline"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="mt-2 text-[13px] text-[var(--cz-text-secondary)]">
          © {new Date().getFullYear()} CampusZen
        </p>
      </footer>
    </div>
  );
}
