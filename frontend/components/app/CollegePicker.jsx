"use client";

import { Check, Loader2, School, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

/**
 * Canonical college picker. Typing only searches; membership is set by
 * choosing a row (a real College slug) or by asking for the college to be
 * added. Used by signup, profile edit, and anything else that changes college.
 */
export function CollegePicker({
  id = "college-picker",
  value,
  valueName,
  onChange,
  error,
  disabled = false,
  allowClear = true,
}) {
  const [changing, setChanging] = useState(false);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const [requestOpen, setRequestOpen] = useState(false);
  const [reqName, setReqName] = useState("");
  const [reqCity, setReqCity] = useState("");
  const [sending, setSending] = useState(false);
  const boxRef = useRef(null);
  const inputRef = useRef(null);

  const trimmed = q.trim();
  const showChip = Boolean(value) && !changing;

  // Debounced directory search. Two characters is the minimum where a list is
  // more useful than noise; below that the panel stays closed.
  useEffect(() => {
    if (!open || trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await api.listColleges({ q: trimmed, page: 1, limit: 8 });
        if (!cancelled) setResults(res.data?.colleges || []);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [trimmed, open]);

  // Click-away closes the list but never clears a selection.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const choose = (college) => {
    onChange?.({ slug: college.slug, name: college.name });
    setQ("");
    setResults([]);
    setActive(-1);
    setOpen(false);
    setChanging(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(results[active]);
    }
  };

  const sendRequest = async () => {
    if (sending || reqName.trim().length < 3) return;
    setSending(true);
    try {
      const res = await api.requestCollege({
        name: reqName.trim(),
        city: reqCity.trim() || undefined,
      });
      toast.success(
        res?.data?.alreadyRequested
          ? "This college is already waiting for review."
          : "Request sent — we'll review it soon.",
      );
      setReqName("");
      setReqCity("");
      setRequestOpen(false);
    } catch (e) {
      toast.error(e?.data?.message || "Couldn't send the request. Try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div ref={boxRef} className="relative">
      {showChip ? (
        <div className="flex h-[44px] items-center gap-2 rounded-[4px] border border-[var(--cz-border)] bg-transparent px-3">
          <School
            className="h-4 w-4 shrink-0 text-[var(--cz-text-secondary)]"
            aria-hidden
          />
          <span className="min-w-0 flex-1 truncate text-[15px] text-[var(--cz-text-primary)]">
            {valueName || value}
          </span>
          <button
            type="button"
            onClick={() => {
              setChanging(true);
              setOpen(true);
              setQ("");
              requestAnimationFrame(() => inputRef.current?.focus());
            }}
            className="shrink-0 text-[13px] font-bold text-[var(--cz-accent)] hover:underline"
          >
            Change
          </button>
          {allowClear ? (
            <button
              type="button"
              aria-label="Clear college"
              onClick={() => onChange?.({ slug: null, name: null })}
              className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full text-[var(--cz-text-secondary)] transition-colors hover:bg-[var(--cz-surface-strong)] hover:text-[var(--cz-text-primary)]"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          ) : null}
        </div>
      ) : (
        <div
          className={`flex h-[44px] items-center gap-2 rounded-[4px] border px-3 transition-colors ${
            error
              ? "border-[var(--cz-error)]"
              : "border-[var(--cz-border)] focus-within:border-[var(--cz-accent)]"
          }`}
        >
          <Search
            className="h-4 w-4 shrink-0 text-[var(--cz-text-secondary)]"
            aria-hidden
          />
          <input
            ref={inputRef}
            id={id}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={`${id}-listbox`}
            aria-autocomplete="list"
            aria-activedescendant={
              active >= 0 && results[active]
                ? `${id}-option-${results[active]._id || results[active].slug}`
                : undefined
            }
            autoComplete="off"
            disabled={disabled}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
              setActive(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            placeholder="Search your college"
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-[var(--cz-text-primary)] outline-none placeholder:text-[var(--cz-text-secondary)] disabled:opacity-60"
          />
          {loading ? (
            <Loader2
              className="h-4 w-4 shrink-0 animate-spin text-[var(--cz-text-secondary)]"
              aria-hidden
            />
          ) : null}
        </div>
      )}

      {open && !showChip ? (
        <div
          id={`${id}-listbox`}
          role="listbox"
          aria-label="Colleges"
          className="absolute inset-x-0 top-[calc(100%+4px)] z-30 max-h-[264px] overflow-y-auto rounded-[8px] border border-[var(--cz-border)] bg-[var(--cz-elevated)] py-1 shadow-[var(--shadow-sm)]"
        >
          {trimmed.length < 2 ? (
            <p className="px-3 py-2 text-[13px] text-[var(--cz-text-secondary)]">
              Type at least 2 characters.
            </p>
          ) : loading && results.length === 0 ? (
            <p className="px-3 py-2 text-[13px] text-[var(--cz-text-secondary)]">
              Searching…
            </p>
          ) : results.length === 0 ? (
            <p className="px-3 py-2 text-[13px] text-[var(--cz-text-secondary)]">
              No college matches “{trimmed}”.
            </p>
          ) : (
            results.map((c, i) => (
              <button
                key={c._id || c.slug}
                id={`${id}-option-${c._id || c.slug}`}
                type="button"
                role="option"
                aria-selected={value === c.slug}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(c)}
                className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors ${
                  i === active
                    ? "bg-[var(--cz-surface-strong)]"
                    : "hover:bg-[var(--cz-surface-strong)]"
                }`}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--cz-surface-strong)] text-[13px] font-bold text-[var(--cz-text-primary)]">
                  {(c.name || c.slug || "C").trim().slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-bold text-[var(--cz-text-primary)]">
                    {c.name}
                  </span>
                  <span className="block text-[13px] text-[var(--cz-text-secondary)]">
                    {c.memberCount ?? 0} student
                    {c.memberCount === 1 ? "" : "s"}
                  </span>
                </span>
                {value === c.slug ? (
                  <Check
                    className="h-4 w-4 shrink-0 text-[var(--cz-accent)]"
                    aria-hidden
                  />
                ) : null}
              </button>
            ))
          )}
        </div>
      ) : null}

      {error ? (
        <p className="mt-1 text-[13px] leading-[17px] text-[var(--cz-error)]">
          {error}
        </p>
      ) : null}

      {requestOpen ? (
        <div className="mt-2 flex flex-col gap-2 rounded-[8px] border border-[var(--cz-border)] p-3">
          <p className="text-[13px] leading-[18px] text-[var(--cz-text-secondary)]">
            Tell us the full name so we can add it. An admin reviews requests
            before the college appears in the directory.
          </p>
          <input
            value={reqName}
            onChange={(e) => setReqName(e.target.value)}
            maxLength={120}
            placeholder="College name"
            aria-label="Missing college name"
            className="h-[38px] rounded-[4px] border border-[var(--cz-border)] bg-transparent px-3 text-[14px] text-[var(--cz-text-primary)] outline-none placeholder:text-[var(--cz-text-secondary)] focus:border-[var(--cz-accent)]"
          />
          <input
            value={reqCity}
            onChange={(e) => setReqCity(e.target.value)}
            maxLength={80}
            placeholder="City (optional)"
            aria-label="College city"
            className="h-[38px] rounded-[4px] border border-[var(--cz-border)] bg-transparent px-3 text-[14px] text-[var(--cz-text-primary)] outline-none placeholder:text-[var(--cz-text-secondary)] focus:border-[var(--cz-accent)]"
          />
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={sendRequest}
              disabled={sending || reqName.trim().length < 3}
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : null}
              Send request
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setRequestOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setRequestOpen(true);
            setOpen(false);
            setReqName(trimmed.length >= 3 ? trimmed : "");
          }}
          className="mt-1.5 text-[13px] font-bold text-[var(--cz-accent)] hover:underline"
        >
          My college isn’t listed
        </button>
      )}
    </div>
  );
}
