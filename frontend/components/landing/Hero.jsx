import { GraduationCap, MailCheck, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { HeroVisual } from "./HeroVisual";
import { Reveal } from "./Reveal";

const trust = [
  { icon: MailCheck, label: "Email-verified accounts" },
  { icon: GraduationCap, label: "College, course & year on every profile" },
  { icon: ShieldCheck, label: "Private accounts · block & report" },
];

export function Hero() {
  return (
    <section className="py-12 sm:py-16">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-x-16 lg:gap-y-14">
        <div>
          <Reveal>
            <h1 className="max-w-[16ch] text-[36px] leading-[1.08] font-extrabold tracking-[-0.03em] text-balance text-[var(--cz-text-primary)] sm:text-[56px]">
              Talk to people on your campus.
            </h1>
          </Reveal>

          <Reveal delay={0.08}>
            <p className="mt-5 max-w-[46ch] text-[17px] leading-[26px] text-[var(--cz-text-secondary)]">
              CampusZen is a social network for email-verified students. Add
              your college, course and year, find your classmates, and talk —
              with posts, streaks and badges along the way.
            </p>
          </Reveal>

          <Reveal delay={0.16}>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href="/signup"
                className="inline-flex h-[52px] items-center justify-center rounded-[12px] bg-[var(--lz-accent-fill)] px-7 text-[16px] font-bold text-white transition-all duration-200 hover:bg-[var(--lz-accent-fill-hover)] active:scale-[0.98]"
              >
                Create account
              </Link>
              <Link
                href="/login"
                className="text-[16px] font-bold text-[var(--lz-accent-ink)] underline-offset-4 transition-colors duration-200 hover:underline"
              >
                Log in
              </Link>
            </div>
            <p className="mt-4 text-[13px] leading-[18px] text-[var(--cz-text-secondary)]">
              Free to join · Gmail or Proton email · About a minute
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.12} y={16}>
          <HeroVisual />
        </Reveal>

        <Reveal delay={0.2} className="lg:col-span-2">
          <ul className="flex flex-wrap gap-x-8 gap-y-2.5 border-t border-[var(--cz-border)] pt-6">
            {trust.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-2 text-[13px] leading-[18px] font-semibold text-[var(--cz-text-secondary)]"
              >
                <Icon
                  className="h-4 w-4 shrink-0 text-[var(--lz-accent-ink)]"
                  aria-hidden
                />
                {label}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
