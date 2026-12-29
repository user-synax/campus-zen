"use client";

import { Check, Loader2, School, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import {
  AdminAvatar,
  EmptyRows,
  ErrorBanner,
  LoadingRows,
  Panel,
  PanelHeader,
  SectionIntro,
  timeAgo,
} from "./ui";

const FILTERS = [
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "all", label: "All" },
];

/**
 * Missing-college requests. Approving is the only place a new College doc is
 * created, so this queue is also the directory's gate.
 */
export function CollegeRequestsSection({ refreshStats }) {
  const [status, setStatus] = useState("pending");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [seeding, setSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.adminCollegeRequests({
        status,
        page: 1,
        limit: 50,
      });
      setData(res.data || { requests: [], total: 0 });
    } catch (e) {
      setError(e?.data?.message || "Couldn't load college requests.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const seedIndia = async () => {
    if (seeding) return;
    if (
      !window.confirm(
        "Seed the curated India college dataset into the directory? Colleges that already exist are kept exactly as-is — this only adds the missing ones.",
      )
    )
      return;
    setSeeding(true);
    setSeedResult(null);
    setError(null);
    try {
      const res = await api.adminSeedIndiaColleges();
      const d = res.data || {};
      setSeedResult(
        `Seeded ${d.inserted ?? 0} new colleges · ${d.alreadyPresent ?? 0} already present · ${d.attempted ?? 0} in dataset`,
      );
      await refreshStats?.();
    } catch (e) {
      setError(e?.data?.message || "Couldn't seed colleges.");
    } finally {
      setSeeding(false);
    }
  };

  const review = async (request, nextStatus) => {
    if (busyId) return;
    setBusyId(request._id);
    setError(null);
    try {
      await api.adminReviewCollegeRequest(request._id, { status: nextStatus });
      setData((prev) =>
        prev
          ? {
              ...prev,
              requests: prev.requests.filter((r) => r._id !== request._id),
              total: Math.max(0, (prev.total || 1) - 1),
            }
          : prev,
      );
      await refreshStats?.();
    } catch (e) {
      setError(e?.data?.message || "Couldn't update the request.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <SectionIntro
        eyebrow="Directory"
        title="College requests"
        subtitle="Students asked for these colleges. Approving adds the college to the directory so it can be picked at signup; nothing is created until you approve."
        actions={
          <div className="flex flex-wrap gap-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatus(f.id)}
                aria-pressed={status === f.id}
                className={`inline-flex h-[32px] items-center rounded-full px-3 text-[13px] font-bold transition-colors ${
                  status === f.id
                    ? "bg-[var(--cz-text-primary)] text-[var(--cz-bg)]"
                    : "text-[var(--cz-text-secondary)] hover:bg-[var(--cz-surface-strong)] hover:text-[var(--cz-text-primary)]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        }
      />

      {error ? <ErrorBanner onRetry={load}>{error}</ErrorBanner> : null}

      <Panel className="mt-4">
        <PanelHeader
          title="India college directory seed"
          subtitle="Adds any missing colleges from the curated dataset (all states & UTs). Existing colleges, aliases and member counts are never changed — safe to run more than once."
          icon={School}
          action={
            <Button size="sm" onClick={seedIndia} disabled={seeding}>
              {seeding ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <School className="h-4 w-4" aria-hidden />
              )}
              {seeding ? "Seeding…" : "Seed India colleges"}
            </Button>
          }
        />
        {seedResult ? (
          <output className="flex items-start gap-2 rounded-xl bg-[color-mix(in_srgb,var(--cz-success)_10%,transparent)] px-3 py-2.5 text-[13px] leading-[18px] text-[var(--cz-success)] m-4 mt-3">
            <Check className="mt-0.5 h-[16px] w-[16px] shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">{seedResult}</span>
          </output>
        ) : null}
      </Panel>

      <Panel className="mt-4">
        <PanelHeader
          title={`${data?.total ?? 0} ${status === "all" ? "total" : status}`}
          subtitle="Oldest and newest both surface here — review the full name before approving."
          icon={School}
        />

        {loading ? (
          <LoadingRows label="Loading requests…" />
        ) : (data?.requests || []).length === 0 ? (
          <EmptyRows
            icon={School}
            title="Nothing here"
            description={
              status === "pending"
                ? "No students are waiting on a missing college right now."
                : "No requests with this status."
            }
          />
        ) : (
          <ul>
            {data.requests.map((r) => (
              <li
                key={r._id}
                className="flex flex-col gap-3 border-b border-[var(--cz-border)] px-4 py-3.5 last:border-b-0 sm:flex-row sm:items-center"
              >
                <AdminAvatar user={r.requestedBy} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold text-[var(--cz-text-primary)]">
                    {r.name}
                  </p>
                  <p className="mt-0.5 truncate text-[12px] text-[var(--cz-text-secondary)]">
                    {r.city ? `${r.city} · ` : ""}
                    requested by{" "}
                    {r.requestedBy?.username
                      ? `@${r.requestedBy.username}`
                      : "a deleted account"}{" "}
                    · {timeAgo(r.createdAt)}
                  </p>
                  {r.note ? (
                    <p className="mt-1 text-[12px] leading-[16px] text-[var(--cz-text-secondary)]">
                      “{r.note}”
                    </p>
                  ) : null}
                  {r.collegeSlug ? (
                    <p className="mt-1 text-[12px] font-bold text-[var(--cz-accent)]">
                      /c/{r.collegeSlug}
                    </p>
                  ) : null}
                </div>
                {r.status === "pending" ? (
                  <div className="flex shrink-0 gap-2">
                    <Button
                      size="sm"
                      onClick={() => review(r, "approved")}
                      disabled={Boolean(busyId)}
                    >
                      {busyId === r._id ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      ) : (
                        <Check className="h-4 w-4" aria-hidden />
                      )}
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => review(r, "rejected")}
                      disabled={Boolean(busyId)}
                    >
                      <X className="h-4 w-4" aria-hidden />
                      Reject
                    </Button>
                  </div>
                ) : (
                  <span className="shrink-0 text-[12px] font-bold text-[var(--cz-text-secondary)]">
                    {r.status === "approved" ? "Approved" : "Rejected"}
                    {r.reviewedAt ? ` · ${timeAgo(r.reviewedAt)}` : ""}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
