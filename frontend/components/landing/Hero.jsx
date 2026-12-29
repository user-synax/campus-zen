import Link from "next/link";
import { RegionDach } from "@/components/region-dach";
import { Reveal } from "./Reveal";

const hubs = [
  { label: "Coding", className: "text-[16px] font-extrabold" },
  { label: "Design", className: "font-serif text-[18px] italic" },
  {
    label: "Cybersecurity",
    className: "font-mono text-[12px] font-bold tracking-[0.14em] uppercase",
  },
  {
    label: "DevOps",
    className: "text-[16px] font-extrabold tracking-[-0.03em]",
  },
  { label: "Drawing", className: "font-serif text-[18px]" },
  {
    label: "Business",
    className: "text-[12px] font-bold tracking-[0.28em] uppercase",
  },
];

/** Centred hero (landing is always dark): serif headline, pill CTAs,
 *  the India map in place of the phone illustration, wordmark row. */
export function Hero() {
  return (
    <section className="relative overflow-hidden text-white">
      <div className="relative mx-auto w-full max-w-[1080px] px-4 pt-14 text-center sm:pt-20">
        <Reveal>
          <h1 className="mx-auto font-serif text-[42px] leading-[1.06] font-medium tracking-[-0.01em] text-balance sm:text-[60px] lg:text-[68px]">
            <span className="block">Find your people</span>
            <span className="block">on campus.</span>
          </h1>
        </Reveal>

        <Reveal delay={0.08}>
          <p className="mx-auto mt-5 max-w-[48ch] text-[15px] leading-[22px] text-zinc-400">
            CampusZen connects email-verified students by college, course and
            year — post, poll and DM your classmates.
          </p>
        </Reveal>

        <Reveal delay={0.16}>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex h-[46px] items-center justify-center rounded-full bg-white px-6 text-[15px] font-bold text-black transition-all duration-200 hover:bg-zinc-200 active:scale-[0.98]"
            >
              Create account
            </Link>
            <Link
              href="/login"
              className="inline-flex h-[46px] items-center justify-center rounded-full border border-white/30 px-6 text-[15px] font-bold text-white transition-all duration-200 hover:bg-white/10 active:scale-[0.98]"
            >
              Log in
            </Link>
          </div>
        </Reveal>

        <Reveal delay={0.12} y={16}>
          <div className="mx-auto mt-12 max-w-[540px] sm:mt-16">
            <RegionDach defaultRegion="in" showSwitcher={false} />
            <p className="mt-2 pb-2 text-[14px] leading-[20px] text-zinc-400">
              Colleges across India. Find yours.
            </p>
          </div>
        </Reveal>
      </div>

      <ul
        aria-label="Interest hubs on CampusZen"
        className="relative mx-auto flex max-w-[1080px] flex-wrap items-center justify-center gap-x-9 gap-y-3 px-4 pt-7 pb-10 text-white/45 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]"
      >
        {hubs.map((hub) => (
          <li
            key={hub.label}
            className={`whitespace-nowrap transition-colors duration-200 hover:text-white/80 ${hub.className}`}
          >
            {hub.label}
          </li>
        ))}
      </ul>
    </section>
  );
}
