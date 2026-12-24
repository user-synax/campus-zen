import Link from "next/link";

export function FinalCTA() {
  return (
    <section className="border-t border-[var(--cz-border-strong)] py-14 sm:py-16">
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-[16px] bg-[var(--lz-accent-softer)] p-6 sm:p-10">
        <div>
          <h2 className="text-[28px] leading-[1.12] font-extrabold tracking-[-0.03em] text-[var(--cz-text-primary)] sm:text-[32px]">
            Find your campus.
          </h2>
          <p className="mt-3 max-w-[44ch] text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
            Create your profile, add your college, and say hello to the first
            person on your list.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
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
      </div>
    </section>
  );
}
