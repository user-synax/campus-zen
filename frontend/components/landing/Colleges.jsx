import {
  Activity,
  GraduationCap,
  Heart,
  MessageCircle,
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
    <section className="border-t border-[var(--cz-border-strong)] py-12 sm:py-16">
      <div className="grid items-start gap-10 lg:grid-cols-2">
        <div>
          <h2 className="text-[28px] leading-[1.12] font-extrabold tracking-[-0.03em] text-balance text-[var(--cz-text-primary)] sm:text-[36px]">
            Your college has its own page.
          </h2>
          <p className="mt-4 max-w-[52ch] text-[16px] leading-[24px] text-[var(--cz-text-secondary)]">
            Auditions, lost-and-found, fest teams — campus things live on your
            college page, not buried in a global feed.
          </p>
          <ul className="mt-8 space-y-5">
            {points.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--lz-accent-soft)]">
                  <Icon
                    className="h-5 w-5 text-[var(--lz-accent-ink)]"
                    aria-hidden
                  />
                </span>
                <div>
                  <h3 className="text-[16px] leading-[21px] font-bold text-[var(--cz-text-primary)]">
                    {title}
                  </h3>
                  <p className="mt-1 max-w-[48ch] text-[15px] leading-[21px] text-[var(--cz-text-secondary)]">
                    {text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div
          role="img"
          aria-label="Illustration of a college page on CampusZen with members, live presence and a post about fest auditions"
          className="overflow-hidden rounded-[16px] border border-[var(--cz-border-strong)] bg-[var(--cz-surface)] shadow-[0_1px_2px_rgba(16,24,40,0.06),0_8px_24px_rgba(16,24,40,0.05)]"
        >
          <div
            aria-hidden
            className="h-20 bg-[linear-gradient(120deg,#086ef4,#32b4ff)]"
          />
          <div className="px-5 pb-5">
            <div className="flex items-end justify-between">
              <span
                aria-hidden
                className="grid h-16 w-16 -translate-y-2 place-items-center rounded-full border-4 border-[var(--cz-surface)] bg-[var(--cz-surface-strong)]"
              >
                <GraduationCap
                  className="h-7 w-7 text-[var(--lz-accent-ink)]"
                  aria-hidden
                />
              </span>
              <span className="mb-1 rounded-full bg-[var(--lz-accent-fill)] px-3.5 py-1.5 text-[12px] font-bold text-white">
                Join college
              </span>
            </div>
            <p className="mt-1 text-[17px] leading-[22px] font-extrabold text-[var(--cz-text-primary)]">
              Your College
            </p>
            <p className="text-[13px] leading-[18px] text-[var(--cz-text-secondary)]">
              @your-college · Students from every course &amp; year
            </p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--cz-surface-strong)] px-2.5 py-1 text-[12px] font-bold text-[var(--cz-text-primary)]">
              <span
                aria-hidden
                className="h-1.5 w-1.5 rounded-full bg-[#00ba7c]"
              />
              Active now
            </span>
            <div className="mt-4 border-t border-[var(--cz-border-strong)] pt-4">
              <div aria-hidden className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--lz-accent-soft)] text-[13px] font-extrabold text-[var(--lz-accent-ink)]">
                  S
                </span>
                <div>
                  <p className="text-[14px] leading-[18px] font-bold text-[var(--cz-text-primary)]">
                    Sana
                  </p>
                  <p className="text-[12px] leading-[16px] text-[var(--cz-text-secondary)]">
                    Design · 3rd Year
                  </p>
                </div>
              </div>
              <p className="mt-2.5 text-[14px] leading-[20px] text-[var(--cz-text-primary)]">
                Fest auditions tonight in the main auditorium — bring your
                college ID.
              </p>
              <div
                aria-hidden
                className="mt-3 flex items-center gap-5 text-[var(--cz-text-secondary)]"
              >
                <Heart className="h-4 w-4" />
                <MessageCircle className="h-4 w-4" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
