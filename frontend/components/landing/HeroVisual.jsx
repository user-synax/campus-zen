import { BadgeCheck, CheckCheck, Send } from "lucide-react";
import { AchievementBadge } from "@/components/ui/achievement-badge";
import { StreakFlame } from "@/components/ui/streak-flame";

function Avatar({ initial, className = "" }) {
  return (
    <span
      aria-hidden
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--lz-accent-soft)] text-[14px] font-extrabold text-[var(--lz-accent-ink)] ${className}`}
    >
      {initial}
    </span>
  );
}

const bubble =
  "max-w-[82%] rounded-[16px] px-3.5 py-2.5 text-[15px] leading-[21px]";
const incoming = `${bubble} rounded-bl-[6px] bg-[var(--cz-surface-strong)] text-[var(--cz-text-primary)]`;
const outgoing = `${bubble} rounded-br-[6px] bg-[var(--lz-accent-soft)] text-[var(--cz-text-primary)]`;

/** Static, illustrative chat preview — the real product, calmly shown. */
export function HeroVisual() {
  return (
    <div className="relative pb-6">
      <div
        role="img"
        aria-label="Illustration of a CampusZen chat between two students planning a hackathon team"
        className="overflow-hidden rounded-[16px] border border-[var(--cz-border)] bg-[var(--cz-surface)]"
      >
        <div className="flex items-center gap-3 border-b border-[var(--cz-border)] px-4 py-3">
          <Avatar initial="A" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 text-[15px] leading-[20px] font-bold text-[var(--cz-text-primary)]">
              Aarav
              <BadgeCheck
                className="h-4 w-4 shrink-0 text-[var(--lz-accent-ink)]"
                aria-hidden
              />
            </p>
            <p className="truncate text-[13px] leading-[17px] text-[var(--cz-text-secondary)]">
              @aarav_dev · B.Tech CSE, 2nd Year
            </p>
          </div>
        </div>

        <div className="space-y-2.5 px-4 py-4">
          <div className="flex">
            <p className={incoming}>
              Hackathon team tonight — we need one designer. You in?
            </p>
          </div>
          <div className="flex justify-end">
            <p className={outgoing}>
              I&apos;m in. Sending you the Figma link now.
            </p>
          </div>
          <div className="flex items-center justify-end gap-1 pr-1 text-[12px] font-medium text-[var(--lz-accent-ink)]">
            Seen
            <CheckCheck className="h-3.5 w-3.5" aria-hidden />
          </div>
          <div className="flex">
            <p className={incoming}>
              Perfect. Sana is joining too — team of three, locked.
            </p>
          </div>
          <div className="flex" aria-hidden>
            <span className="inline-flex items-center gap-1 rounded-[16px] rounded-bl-[6px] bg-[var(--cz-surface-strong)] px-3.5 py-3">
              {[0, 150, 300].map((d) => (
                <span
                  key={d}
                  className="h-1.5 w-1.5 rounded-full bg-[var(--cz-text-secondary)] motion-safe:animate-pulse"
                  style={{ animationDelay: `${d}ms` }}
                />
              ))}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-[var(--cz-border)] px-4 py-3">
          <span className="flex-1 text-[15px] text-[var(--cz-text-secondary)]">
            Message Aarav…
          </span>
          <span
            aria-hidden
            className="grid h-9 w-9 place-items-center rounded-full bg-[var(--lz-accent-fill)] text-white"
          >
            <Send className="h-4 w-4" />
          </span>
        </div>
      </div>

      <div className="absolute -bottom-0 left-4 inline-flex items-center gap-2 rounded-full border border-[var(--cz-border)] bg-[var(--cz-surface)] py-1.5 pr-4 pl-3 shadow-[var(--shadow-sm)]">
        <StreakFlame count={12} size={18} />
        <span className="text-[13px] leading-none font-bold text-[var(--cz-text-primary)]">
          12-day streak
        </span>
        <span aria-hidden className="h-3.5 w-px bg-[var(--cz-border-strong)]" />
        <AchievementBadge tier={7} size={18} />
        <span className="text-[13px] leading-none font-bold text-[var(--cz-text-primary)]">
          Gold badge
        </span>
      </div>
    </div>
  );
}
