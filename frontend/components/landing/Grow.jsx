import { Award, BadgeCheck, Eye, Flame } from "lucide-react";
import { AchievementBadge } from "@/components/ui/achievement-badge";
import { StreakFlame } from "@/components/ui/streak-flame";

const card =
  "rounded-[16px] border border-[var(--cz-border-strong)] bg-[var(--cz-surface)] p-5 shadow-[0_1px_2px_rgba(16,24,40,0.06),0_8px_24px_rgba(16,24,40,0.05)] sm:p-6";
const iconCls = "h-5 w-5 text-[var(--lz-accent-ink)]";
const bars = [
  { day: "Mon", h: 38 },
  { day: "Tue", h: 56 },
  { day: "Wed", h: 44 },
  { day: "Thu", h: 72 },
  { day: "Fri", h: 60 },
  { day: "Sat", h: 88 },
  { day: "Sun", h: 66 },
];

function CardTitle({ icon: Icon, children }) {
  return (
    <h3 className="flex items-center gap-2.5 text-[17px] leading-[22px] font-bold text-[var(--cz-text-primary)]">
      <Icon className={iconCls} aria-hidden />
      {children}
    </h3>
  );
}

export function Grow() {
  return (
    <section className="border-t border-[var(--cz-border-strong)] py-12 sm:py-16">
      <h2 className="max-w-[26ch] text-[28px] leading-[1.12] font-extrabold tracking-[-0.03em] text-balance text-[var(--cz-text-primary)] sm:text-[36px]">
        Show up daily. Watch it add up.
      </h2>
      <p className="mt-4 max-w-[58ch] text-[16px] leading-[24px] text-[var(--cz-text-secondary)]">
        Streaks, an achievement ladder and author analytics — progress you can
        see, not just feel.
      </p>

      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <div className={card}>
          <CardTitle icon={Award}>Achievement ladder</CardTitle>
          <p className="mt-2 text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
            Nine tiers from Bronze to Gold, earned from your posts, quality
            followers and likes.
          </p>
          <div aria-hidden className="mt-4 flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((tier) => (
              <AchievementBadge key={tier} tier={tier} size={32} />
            ))}
          </div>
          <p className="mt-3 text-[13px] font-semibold text-[var(--cz-text-secondary)]">
            Bronze I → Gold III, on your profile.
          </p>
        </div>

        <div className={card}>
          <CardTitle icon={Flame}>Posting streaks</CardTitle>
          <p className="mt-2 text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
            Post or publish on consecutive days to grow your streak flame — miss
            a day, it resets.
          </p>
          <div aria-hidden className="mt-4 flex items-center gap-3">
            <StreakFlame count={20} size={52} />
            <div>
              <p className="text-[20px] leading-[24px] font-extrabold text-[var(--cz-text-primary)]">
                20-day streak
              </p>
              <p className="text-[13px] text-[var(--cz-text-secondary)]">
                Longest streak, shown on your profile
              </p>
            </div>
          </div>
        </div>

        <div className={`${card} md:col-span-2 lg:col-span-1`}>
          <CardTitle icon={Eye}>Author analytics</CardTitle>
          <p className="mt-2 text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
            See views on your posts and articles over the last day or week —
            spot what actually landed.
          </p>
          <div aria-hidden className="mt-4">
            <div className="flex h-24 items-end gap-1.5">
              {bars.map(({ day, h }) => (
                <span
                  key={day}
                  title={day}
                  className={`flex-1 rounded-t-[4px] ${
                    day === "Sat"
                      ? "bg-[var(--lz-accent-fill)]"
                      : "bg-[var(--lz-accent-soft)]"
                  }`}
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
            <p className="mt-2 border-t border-[var(--cz-border-strong)] pt-2 text-[11px] font-semibold text-[var(--cz-text-secondary)]">
              Views · last 7 days
            </p>
          </div>
        </div>
      </div>

      <p className="mt-5 flex items-center gap-2 text-[14px] leading-[20px] text-[var(--cz-text-secondary)]">
        <BadgeCheck
          className="h-4 w-4 shrink-0 text-[var(--lz-accent-ink)]"
          aria-hidden
        />
        Verified accounts carry the blue tick after review — the ladder above is
        earned by posting, by everyone.
      </p>
    </section>
  );
}
