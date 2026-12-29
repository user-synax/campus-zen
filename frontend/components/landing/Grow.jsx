import { Award, BadgeCheck, Eye, Flame } from "lucide-react";

const features = [
  {
    icon: Award,
    title: "Achievement ladder",
    text: "Nine tiers from Bronze to Gold, earned from your posts, quality followers and likes — shown on your profile.",
  },
  {
    icon: Flame,
    title: "Posting streaks",
    text: "Post or publish on consecutive days to grow your streak flame. Miss a day, it resets.",
  },
  {
    icon: Eye,
    title: "Author analytics",
    text: "Views on your posts and articles over the last day or week — spot what actually landed.",
  },
];

export function Grow() {
  return (
    <section className="py-14 sm:py-20">
      <h2 className="max-w-[26ch] text-[28px] leading-[1.12] font-extrabold tracking-[-0.03em] text-balance text-[var(--cz-text-primary)] sm:text-[36px]">
        Show up daily. Watch it add up.
      </h2>
      <p className="mt-4 max-w-[58ch] text-[16px] leading-[24px] text-[var(--cz-text-secondary)]">
        Streaks, an achievement ladder and author analytics — progress you can
        see, not just feel.
      </p>

      <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-[var(--cz-border)] bg-[var(--cz-border)] sm:grid-cols-3">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="bg-[var(--cz-bg)] p-6">
            <Icon className="h-5 w-5 text-[var(--lz-accent-ink)]" aria-hidden />
            <h3 className="mt-4 text-[16px] leading-[21px] font-bold text-[var(--cz-text-primary)]">
              {title}
            </h3>
            <p className="mt-2 text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
              {text}
            </p>
          </div>
        ))}
      </div>

      <p className="mt-6 flex items-center gap-2 text-[14px] leading-[20px] text-[var(--cz-text-secondary)]">
        <BadgeCheck
          className="h-4 w-4 shrink-0 text-[var(--lz-accent-ink)]"
          aria-hidden
        />
        Verified accounts carry the blue tick after review — the ladder above
        is earned by posting, by everyone.
      </p>
    </section>
  );
}
