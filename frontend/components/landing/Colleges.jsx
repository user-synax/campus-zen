import {
  Activity,
  GraduationCap,
  Search,
  ShieldCheck,
} from "lucide-react";

const points = [
  {
    icon: GraduationCap,
    title: "A page for your college",
    text: "Members and posts from your college in one place. Join yours, then post straight to it.",
  },
  {
    icon: Activity,
    title: "Active now",
    text: "A live presence strip shows who is around on campus right now.",
  },
  {
    icon: Search,
    title: "Student directory",
    text: "Find classmates by college, course and year, and open their public profiles.",
  },
  {
    icon: ShieldCheck,
    title: "Moderated by students",
    text: "College admins can kick, ban and remove posts — keeping their own page civil.",
  },
];

export function Colleges() {
  return (
    <section className="py-14 sm:py-20">
      <h2 className="text-[28px] leading-[1.12] font-extrabold tracking-[-0.03em] text-balance text-[var(--cz-text-primary)] sm:text-[36px]">
        Your college has its own page.
      </h2>
      <p className="mt-4 max-w-[58ch] text-[16px] leading-[24px] text-[var(--cz-text-secondary)]">
        Auditions, lost-and-found, fest teams — campus things live on your
        college page, not buried in a global feed.
      </p>

      <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-[var(--cz-border)] bg-[var(--cz-border)] sm:grid-cols-2">
        {points.map(({ icon: Icon, title, text }) => (
          <div key={title} className="bg-[var(--cz-bg)] p-6">
            <Icon className="h-5 w-5 text-[var(--lz-accent-ink)]" aria-hidden />
            <h3 className="mt-4 text-[16px] leading-[21px] font-bold text-[var(--cz-text-primary)]">
              {title}
            </h3>
            <p className="mt-2 max-w-[42ch] text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
              {text}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
