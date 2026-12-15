"use client";

import { GraduationCap, MailCheck, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { BrandLockup } from "@/components/BrandLogo";

const trust = [
  { icon: MailCheck, label: "Email-verified accounts" },
  { icon: GraduationCap, label: "College, course & year on every profile" },
  { icon: ShieldCheck, label: "Private accounts · block & report" },
];

/** Left brand panel (desktop). The product introduces itself; the form
 *  on the right stays quiet. Hidden below lg — mobile gets the lockup
 *  in the form column header instead. */
function BrandPanel() {
  return (
    <aside className="hidden border-r border-[var(--cz-border)] bg-[var(--cz-surface-strong)] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:self-start lg:items-center lg:justify-center lg:px-10">
      <div className="w-full max-w-[400px]">
        <BrandLockup markSize={42} />
        <p className="mt-9 text-[30px] leading-[1.15] font-extrabold tracking-[-0.02em] text-[var(--cz-text-primary)]">
          Talk to people on your campus.
        </p>
        <p className="mt-3 text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
          A social network for email-verified students. Find your classmates by
          college, course and year — then talk.
        </p>

        <div
          aria-hidden
          className="mt-8 rounded-[16px] border border-[var(--cz-border)] bg-[var(--cz-surface)] p-4"
        >
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--cz-accent-soft)] text-[13px] font-extrabold text-[var(--cz-accent)]">
              A
            </span>
            <div className="min-w-0">
              <p className="text-[14px] leading-[18px] font-bold text-[var(--cz-text-primary)]">
                Aarav
              </p>
              <p className="truncate text-[12px] leading-[16px] text-[var(--cz-text-secondary)]">
                @aarav_dev · B.Tech CSE, 2nd Year
              </p>
            </div>
          </div>
          <div className="mt-3.5 space-y-2.5">
            <p className="max-w-[85%] rounded-[16px] rounded-bl-[6px] bg-[var(--cz-surface-strong)] px-3.5 py-2.5 text-[14px] leading-[20px] text-[var(--cz-text-primary)]">
              Hackathon team tonight — we need one designer. You in?
            </p>
            <div className="flex justify-end">
              <p className="max-w-[85%] rounded-[16px] rounded-br-[6px] bg-[var(--cz-accent-soft)] px-3.5 py-2.5 text-[14px] leading-[20px] text-[var(--cz-text-primary)]">
                I&apos;m in. Sending the Figma now.
              </p>
            </div>
          </div>
        </div>

        <ul className="mt-8 space-y-2.5">
          {trust.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-2.5 text-[14px] leading-[19px] font-semibold text-[var(--cz-text-secondary)]"
            >
              <Icon
                className="h-4 w-4 shrink-0 text-[var(--cz-accent)]"
                aria-hidden
              />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

/**
 * Split-screen auth shell: brand panel left (lg+), form column right.
 * `.cz-auth` scopes the logo-azure accent to auth pages only.
 * Shared by signup, login, verify/forgot/reset and the admin gate —
 * all keep the same title/subtitle/children API.
 */
export function AuthShell({ children, title, subtitle }) {
  return (
    <div className="cz-auth flex min-h-dvh flex-col bg-[var(--cz-bg)] text-[var(--cz-text-primary)] lg:grid lg:grid-cols-2">
      <BrandPanel />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            aria-label="CampusZen home"
            className="transition-opacity hover:opacity-70 lg:hidden"
          >
            <BrandLockup markSize={30} />
          </Link>
          <span className="hidden lg:block" aria-hidden />
          <ThemeToggle className="h-[40px] w-[40px]" />
        </header>

        <div className="flex flex-1 items-center justify-center px-4 pt-4 pb-12 sm:px-6">
          <div className="w-full max-w-[420px]">
            {title ? (
              <h1 className="text-[28px] leading-[1.12] font-extrabold tracking-[-0.02em] text-[var(--cz-text-primary)] sm:text-[31px]">
                {title}
              </h1>
            ) : null}
            {subtitle ? (
              <p className="mt-3 max-w-[42ch] text-[15px] leading-[21px] text-[var(--cz-text-secondary)]">
                {subtitle}
              </p>
            ) : null}

            <div className="mt-7 w-full">{children}</div>

            <nav
              aria-label="Legal"
              className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-[var(--cz-text-secondary)]"
            >
              <Link href="/terms" className="hover:underline">
                Terms of Service
              </Link>
              <Link href="/privacy" className="hover:underline">
                Privacy Policy
              </Link>
              <Link href="/" className="hover:underline">
                Back to home
              </Link>
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}
