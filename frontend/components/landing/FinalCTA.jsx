import Link from "next/link";

export function FinalCTA() {
  return (
    <section className="py-14 text-center sm:py-20">
      <h2 className="text-[28px] leading-[1.12] font-extrabold tracking-[-0.03em] text-balance text-[var(--cz-text-primary)] sm:text-[36px]">
        Find your campus.
      </h2>
      <p className="mx-auto mt-4 max-w-[46ch] text-[16px] leading-[24px] text-balance text-[var(--cz-text-secondary)]">
        Create your profile, add your college, and say hello to the first
        person on your list.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <Link
          href="/signup"
          className="inline-flex h-[48px] items-center justify-center rounded-full bg-white px-7 text-[15px] font-bold text-black transition-all duration-200 hover:bg-zinc-200 active:scale-[0.98]"
        >
          Create account
        </Link>
        <Link
          href="/login"
          className="text-[15px] font-bold text-zinc-300 underline-offset-4 transition-colors duration-200 hover:text-white hover:underline"
        >
          Log in
        </Link>
      </div>
    </section>
  );
}
