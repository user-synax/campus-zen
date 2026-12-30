"use client";

import { Loader2, School, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/app/EmptyState";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useCurrentUser } from "@/lib/hooks/useRequireSession";

// Deterministic gradient per college (by slug) so the directory doesn't
// look like a column of identical grey circles. Inline style, so the
// colors never depend on Tailwind generating dynamic classes.
const COLLEGE_AVATAR_GRADIENTS = [
  ["#f59e0b", "#ea580c"],
  ["#ec4899", "#8b5cf6"],
  ["#06b6d4", "#2563eb"],
  ["#10b981", "#059669"],
  ["#f43f5e", "#db2777"],
  ["#8b5cf6", "#6366f1"],
  ["#14b8a6", "#0284c7"],
  ["#eab308", "#f97316"],
];

function collegeGradient(seed) {
  const s = String(seed || "C");
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash += s.charCodeAt(i) * (i + 1);
  const [from, to] = COLLEGE_AVATAR_GRADIENTS[hash % COLLEGE_AVATAR_GRADIENTS.length];
  return `linear-gradient(135deg, ${from}, ${to})`;
}

export default function CollegesDirectoryPage() {
  const [colleges, setColleges] = useState([]);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [loading, setLoading] = useState(true);

  const { user: me, loading: checking } = useCurrentUser();
  const isGuest = !me;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await api.listColleges({ q: debouncedQ || undefined, page: 1, limit: 30 });
        if (!cancelled) setColleges(res.data?.colleges || []);
      } catch {
        if (!cancelled) setColleges([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debouncedQ]);

  if (checking) {
    return (
      <div className="flex items-center gap-2 px-4 py-10 text-[15px] text-[var(--cz-text-secondary)]">
        <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden />
        Loading colleges…
      </div>
    );
  }

  return (
    <div>
      {isGuest ? (
        <div className="mx-4 mb-3 flex flex-col items-start gap-2 rounded-[16px] border border-[var(--cz-border)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] leading-[20px] text-[var(--cz-text-secondary)]">
            Join CampusZen to discover and follow students from these colleges.
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/login">
              <Button variant="secondary">Log in</Button>
            </Link>
            <Link href="/signup">
              <Button>Sign up</Button>
            </Link>
          </div>
        </div>
      ) : null}

      {/* Just a label — same as any other tab. No sticky header. */}
      <div className="px-4 pt-4 pb-3">
        <h1 className="text-[20px] leading-6 font-extrabold text-[var(--cz-text-primary)]">
          Colleges
        </h1>
        <p className="text-[13px] leading-[16px] text-[var(--cz-text-secondary)]">
          {colleges.length} on CampusZen
        </p>
      </div>

      <div className="border-b border-[var(--cz-border)] px-4 pb-3">
        <div className="flex h-[44px] items-center gap-3 rounded-full bg-[var(--cz-surface-strong)] px-4 transition-colors focus-within:ring-1 focus-within:ring-[var(--cz-accent)]">
          <Search
            className="h-[18px] w-[18px] shrink-0 text-[var(--cz-text-secondary)]"
            aria-hidden
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search colleges"
            aria-label="Search colleges"
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-[var(--cz-text-primary)] outline-none placeholder:text-[var(--cz-text-secondary)]"
          />
          {q ? (
            <button
              type="button"
              onClick={() => setQ("")}
              className="-mr-1 shrink-0 text-[15px] font-bold text-[var(--cz-accent)] hover:underline"
            >
              Clear
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="grid place-items-center py-12">
          <Loader2
            className="h-5 w-5 animate-spin text-[var(--cz-text-secondary)]"
            aria-label="Loading colleges"
          />
        </div>
      ) : colleges.length === 0 ? (
        <EmptyState
          icon={School}
          title={
            debouncedQ ? `No colleges for "${debouncedQ}"` : "No colleges yet"
          }
          description="Colleges appear automatically once students add them to their profile."
        />
      ) : (
        <div className="grid gap-3 p-4 sm:grid-cols-2">
          {colleges.map((c) => (
            <Link
              key={c._id || c.slug}
              href={`/c/${encodeURIComponent(c.slug)}`}
              aria-label={`View ${c.name || c.slug}`}
              className="flex flex-col gap-3 rounded-[16px] border border-[var(--cz-border)] p-4 transition-colors hover:bg-[color-mix(in_srgb,var(--cz-surface-strong)_50%,transparent)]"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden
                  style={{ background: collegeGradient(c.slug || c.name) }}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[15px] font-bold text-white"
                >
                  {(c.name || c.slug || "C").trim().slice(0, 1).toUpperCase()}
                </span>
                <span className="line-clamp-2 min-w-0 flex-1 text-[15px] font-bold leading-[20px] text-[var(--cz-text-primary)]">
                  {c.name}
                </span>
              </span>
              <span className="mt-auto flex items-center gap-4 text-[13px] leading-[16px]">
                <span>
                  <b className="font-bold text-[var(--cz-text-primary)]">
                    {c.memberCount ?? 0}
                  </b>{" "}
                  <span className="text-[var(--cz-text-secondary)]">Students</span>
                </span>
                <span>
                  <b className="font-bold text-[var(--cz-text-primary)]">
                    {c.postCount ?? 0}
                  </b>{" "}
                  <span className="text-[var(--cz-text-secondary)]">Posts</span>
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
