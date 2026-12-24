const steps = [
  [
    "1",
    "Verify your email",
    "Enter the 6-digit code we send you. That's the whole gate.",
  ],
  [
    "2",
    "Add your college",
    "College, course and year on your profile, so classmates can find you.",
  ],
  [
    "3",
    "Find people, start talking",
    "Follow students, reply to posts — or just open a chat.",
  ],
];

export function HowItWorks() {
  return (
    <section className="border-t border-[var(--cz-border-strong)] py-10 sm:py-12">
      <h2 className="text-[24px] leading-[1.15] font-extrabold tracking-[-0.02em] text-[var(--cz-text-primary)] sm:text-[28px]">
        From signup to your first chat
      </h2>
      <ol className="mt-8 grid gap-8 sm:grid-cols-3 sm:gap-10">
        {steps.map(([n, title, desc]) => (
          <li
            key={n}
            className="border-t-2 border-[var(--cz-border-strong)] pt-4"
          >
            <p className="text-[13px] font-extrabold tracking-wide text-[var(--lz-accent-ink)] tabular-nums">
              {n}
            </p>
            <h3 className="mt-2 text-[16px] leading-[21px] font-bold text-[var(--cz-text-primary)]">
              {title}
            </h3>
            <p className="mt-1.5 max-w-[36ch] text-[15px] leading-[21px] text-[var(--cz-text-secondary)]">
              {desc}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
