import { Flag, Lock, MailCheck, ScrollText, Smartphone } from "lucide-react";

const tiles = [
  {
    icon: MailCheck,
    title: "Email-verified students",
    text: "Signup needs a Gmail or Proton address and a 6-digit email code. No throwaway accounts at the gate.",
  },
  {
    icon: Lock,
    title: "Private accounts",
    text: "Lock your profile and approve follow requests. You choose who gets close.",
  },
  {
    icon: Flag,
    title: "Block, report, appeal",
    text: "Blocked users cannot DM you. Reported content is quarantined for review, with an appeals route back.",
  },
  {
    icon: ScrollText,
    title: "Consent & your data",
    text: "13+ only, with recorded DPDP consent. Export your data or delete your account anytime.",
  },
];

export function Safety() {
  return (
    <section className="border-t border-[var(--cz-border-strong)] py-12 sm:py-16">
      <h2 className="max-w-[24ch] text-[28px] leading-[1.12] font-extrabold tracking-[-0.03em] text-balance text-[var(--cz-text-primary)] sm:text-[36px]">
        Safe by default.
      </h2>
      <p className="mt-4 max-w-[58ch] text-[16px] leading-[24px] text-[var(--cz-text-secondary)]">
        Gated at signup, private when you want it, and policy-backed — before
        you ever need to report anything.
      </p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(({ icon: Icon, title, text }) => (
          <div
            key={title}
            className="rounded-[16px] border border-[var(--cz-border-strong)] bg-[var(--cz-surface)] p-5 shadow-[0_1px_2px_rgba(16,24,40,0.06),0_8px_24px_rgba(16,24,40,0.05)]"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--lz-accent-soft)]">
              <Icon
                className="h-5 w-5 text-[var(--lz-accent-ink)]"
                aria-hidden
              />
            </span>
            <h3 className="mt-4 text-[16px] leading-[21px] font-bold text-[var(--cz-text-primary)]">
              {title}
            </h3>
            <p className="mt-1.5 text-[14px] leading-[20px] text-[var(--cz-text-secondary)]">
              {text}
            </p>
          </div>
        ))}
      </div>

      <p className="mt-6 flex items-center gap-2 text-[13px] leading-[18px] text-[var(--cz-text-secondary)]">
        <Smartphone
          className="h-4 w-4 shrink-0 text-[var(--lz-accent-ink)]"
          aria-hidden
        />
        Per-device sessions: see where you are signed in, and sign out a lost
        device from anywhere.
      </p>
    </section>
  );
}
