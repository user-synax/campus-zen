import Link from "next/link";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { BrandLockup, BrandMark } from "@/components/BrandLogo";

// No base `inline-flex` here — it would fight `hidden` below md.
const quietLink =
  "hidden h-[40px] items-center rounded-full px-4 text-[15px] font-bold whitespace-nowrap text-[var(--cz-text-primary)] transition-colors duration-200 hover:bg-[var(--cz-surface-strong)] md:inline-flex";

export function LandingNav() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--cz-border)] bg-[var(--cz-bg)]">
      <div className="mx-auto flex h-[60px] max-w-[1080px] items-center justify-between px-4">
        <Link
          href="/"
          className="text-[var(--cz-text-primary)] transition-opacity duration-200 hover:opacity-70"
          aria-label="CampusZen home"
        >
          {/* Mark only on small phones so the wordmark can't crowd the CTA out. */}
          <span className="sm:hidden">
            <BrandMark size={30} />
          </span>
          <span className="hidden sm:inline-flex">
            <BrandLockup markSize={30} />
          </span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Primary">
          <Link href="/ai" className={quietLink}>
            AI Assistant
          </Link>
          <Link href="/u" className={quietLink}>
            Students
          </Link>
          <Link href="/c" className={quietLink}>
            Colleges
          </Link>
          <Link
            href="/login"
            className="hidden h-[40px] items-center rounded-full px-4 text-[15px] font-bold whitespace-nowrap text-[var(--cz-text-primary)] transition-colors duration-200 hover:bg-[var(--cz-surface-strong)] sm:inline-flex"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-[40px] items-center justify-center rounded-[12px] bg-[var(--lz-accent-fill)] px-4 text-[15px] font-bold whitespace-nowrap text-white transition-all duration-200 hover:bg-[var(--lz-accent-fill-hover)] active:scale-[0.98] sm:px-5"
          >
            Create account
          </Link>
          <ThemeToggle className="h-[40px] w-[40px]" />
        </nav>
      </div>
    </header>
  );
}
