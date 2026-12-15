import {
  BadgeCheck,
  Bookmark,
  Heart,
  MessageCircle,
  Repeat2,
} from "lucide-react";
import { AchievementBadge } from "@/components/ui/achievement-badge";
import { StreakFlame } from "@/components/ui/streak-flame";

const card =
  "rounded-[16px] border border-[var(--cz-border)] bg-[var(--cz-surface)] p-5 sm:p-6";

function Person({ initial, name, meta }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--cz-surface-strong)] text-[14px] font-extrabold text-[var(--cz-text-primary)]"
      >
        {initial}
      </span>
      <div className="min-w-0">
        <p className="flex items-center gap-1 text-[15px] leading-[20px] font-bold text-[var(--cz-text-primary)]">
          {name}
          <BadgeCheck
            className="h-4 w-4 shrink-0 text-[var(--lz-accent-ink)]"
            aria-hidden
          />
        </p>
        <p className="truncate text-[13px] leading-[17px] text-[var(--cz-text-secondary)]">
          {meta}
        </p>
      </div>
    </div>
  );
}

const actions = [
  { icon: MessageCircle, name: "reply" },
  { icon: Repeat2, name: "repost" },
  { icon: Heart, name: "like" },
  { icon: Bookmark, name: "bookmark" },
];

export function Features() {
  return (
    <section className="border-t border-[var(--cz-border)] py-12 sm:py-16">
      <h2 className="max-w-[24ch] text-[28px] leading-[1.12] font-extrabold tracking-[-0.03em] text-balance text-[var(--cz-text-primary)] sm:text-[36px]">
        Chat first. The rest of campus life, too.
      </h2>
      <p className="mt-4 max-w-[58ch] text-[16px] leading-[24px] text-[var(--cz-text-secondary)]">
        Conversations are where it starts. Posts, profiles and progress sit
        right alongside them.
      </p>

      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        <div>
          <div
            role="img"
            aria-label="Illustration of a CampusZen post shared by a design student"
            className={card}
          >
            <Person initial="S" name="Sana" meta="Design · 3rd Year" />
            <p className="mt-4 text-[15px] leading-[22px] text-[var(--cz-text-primary)]">
              Placement notes are up — 30 days of DSA, sheets and mocks inside.
              Ask me anything.{" "}
              <span className="font-semibold text-[var(--lz-accent-ink)]">
                #DSA{" "}
              </span>
              <span className="font-semibold text-[var(--lz-accent-ink)]">
                @priya_cse
              </span>
            </p>
            <div
              aria-hidden
              className="mt-4 flex items-center justify-between border-t border-[var(--cz-border)] pt-3 text-[var(--cz-text-secondary)]"
            >
              {actions.map(({ icon: Icon, name }) => (
                <Icon
                  key={name}
                  className="h-[18px] w-[18px]"
                  strokeWidth={1.8}
                />
              ))}
            </div>
          </div>
          <p className="mt-3 text-[14px] leading-[20px] text-[var(--cz-text-secondary)]">
            Follow students from your college and beyond. Short posts, polls,
            photos — or a long article when it matters.
          </p>
        </div>

        <div>
          <div
            role="img"
            aria-label="Illustration of a CampusZen profile with achievement badges and a posting streak"
            className={card}
          >
            <Person initial="K" name="Kabir" meta="ECE · 2nd Year" />
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
              <span className="flex items-center gap-1.5">
                <AchievementBadge tier={8} size={28} />
                <AchievementBadge tier={4} size={28} />
                <AchievementBadge tier={1} size={28} />
              </span>
              <span className="flex items-center gap-1.5 text-[14px] font-bold text-[var(--cz-text-primary)]">
                <StreakFlame count={12} size={20} />
                12-day streak
              </span>
            </div>
            <div className="mt-5" aria-hidden>
              <div className="flex gap-1.5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={`h-1.5 flex-1 rounded-full ${
                      i < 3
                        ? "bg-[var(--lz-accent)]"
                        : "bg-[var(--cz-surface-strong)]"
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2 text-[13px] font-medium text-[var(--cz-text-secondary)]">
                Gold II — keep posting to level up
              </p>
            </div>
          </div>
          <p className="mt-3 text-[14px] leading-[20px] text-[var(--cz-text-secondary)]">
            Show up daily to keep your streak. Earn badges as your posting
            grows.
          </p>
        </div>
      </div>

      <p className="mt-8 text-[13px] leading-[18px] text-[var(--cz-text-secondary)]">
        Posts, polls, articles, college pages and author analytics are all still
        here — chat is just where campus happens first.
      </p>
    </section>
  );
}
