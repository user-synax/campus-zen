"use client";

import { useEffect, useState } from "react";
import { Snowflake, Sparkles, X } from "lucide-react";
import PixelSnow from "@/components/PixelSnow";
import { cn } from "@/lib/utils";

const SNOW_KEY = "cz:snowfall";
const BANNER_KEY = "cz:newyear-banner-dismissed";

// New Year season: 1 Dec – 15 Jan (visitor's local date). Returns the year
// being welcomed, or null outside the window. Checked after mount so the
// statically prerendered landing never bakes in the build-time date.
function seasonYear(now = new Date()) {
  const month = now.getMonth() + 1;
  if (month === 12) return now.getFullYear() + 1;
  if (month === 1 && now.getDate() <= 15) return now.getFullYear();
  return null;
}

function readSnowPref() {
  try {
    const saved = localStorage.getItem(SNOW_KEY);
    if (saved === "off") return false;
    if (saved === "on") return true;
  } catch {}
  // No saved choice: on by default, unless the visitor prefers reduced motion.
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Full-screen subtle PixelSnow overlay + floating on/off pill. Season-limited. */
export function Snowfall() {
  const [inSeason, setInSeason] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [dark, setDark] = useState(true);

  useEffect(() => {
    if (!seasonYear()) return;
    setInSeason(true);
    setEnabled(readSnowPref());
  }, []);

  // Snow colour depends on the surface: white glow on dark, icy blue on light.
  // Landing is always dark (.cz-landing); the app follows the <html> theme.
  useEffect(() => {
    const root = document.documentElement;
    const update = () =>
      setDark(
        root.classList.contains("dark") ||
          Boolean(document.querySelector(".cz-landing")),
      );
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  if (!inSeason) return null;

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    try {
      localStorage.setItem(SNOW_KEY, next ? "on" : "off");
    } catch {}
  };

  return (
    <>
      {enabled ? (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
        >
          <PixelSnow
            color={dark ? "#ffffff" : "#60a5fa"}
            lightMode={!dark}
            variant="snowflake"
            density={0.1}
            speed={0.8}
            opacity={dark ? 0.4 : 0.3}
            glow={0.15}
            mouseInteraction={false}
          />
        </div>
      ) : null}
      <button
        type="button"
        onClick={toggle}
        aria-pressed={enabled}
        aria-label={enabled ? "Turn snowfall off" : "Turn snowfall on"}
        className={cn(
          "fixed z-30 inline-flex h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--cz-border-strong)] bg-[var(--cz-bg)]/85 px-3 text-[13px] font-semibold shadow-[var(--shadow-pop)] backdrop-blur transition-all duration-150 active:scale-95",
          "left-4 bottom-[calc(84px+env(safe-area-inset-bottom))] md:bottom-[76px] md:left-4",
          enabled
            ? "text-[var(--cz-text-primary)] hover:bg-[var(--cz-surface-strong)]"
            : "text-[var(--cz-text-secondary)] hover:text-[var(--cz-text-primary)]",
        )}
      >
        <Snowflake
          className={cn("h-4 w-4", !enabled && "opacity-40")}
          aria-hidden
        />
        {enabled ? "Snow on" : "Snow off"}
      </button>
    </>
  );
}

/** Slim dismissible New Year strip. Season-limited, dismissed per year. */
export function NewYearBanner() {
  const [year, setYear] = useState(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    const y = seasonYear();
    setYear(y);
    if (!y) return;
    try {
      setDismissed(localStorage.getItem(BANNER_KEY) === String(y));
    } catch {
      setDismissed(false);
    }
  }, []);

  if (!year || dismissed) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(BANNER_KEY, String(year));
    } catch {}
    setDismissed(true);
  };

  return (
    <div
      role="status"
      className="relative z-20 text-[var(--cz-text-inverse)]"
      style={{
        background:
          "linear-gradient(90deg, var(--cz-accent-hover), var(--cz-accent), var(--cz-accent-hover))",
      }}
    >
      <div className="relative mx-auto flex max-w-[1300px] items-center justify-center gap-2 px-10 py-2 text-center">
        <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
        <p className="text-[13px] font-semibold sm:text-[14px]">
          Happy New Year {year}!
          <span className="hidden opacity-80 sm:inline">
            {" "}
            Wishing you a semester full of wins, new people &amp; good posts.
          </span>
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss New Year banner"
          className="absolute right-2 grid h-[28px] w-[28px] cursor-pointer place-items-center rounded-full transition-colors hover:bg-white/20"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
