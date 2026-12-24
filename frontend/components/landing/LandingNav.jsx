import Link from "next/link";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { BrandLockup, BrandMark } from "@/components/BrandLogo";

// No base `inline-flex` here — it would fight `hidden` below md.
const quietLink =
  "hidden h-[36px] items-center rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap text-zinc-300 transition-colors duration-200 hover:bg-white/10 hover:text-white md:inline-flex";

export function LandingNav() {
  return (
    <header className="sticky top-0 z-30 bg-[#050709]/95 text-white backdrop-blur">
      <div className="mx-auto flex h-[62px] max-w-[1080px] items-center justify-between px-4">
        <Link
          href="/"
          className="text-white transition-opacity duration-200 hover:opacity-70"
          aria-label="CampusZen home"
        >
          {/* Mark only on small phones so the wordmark can't crowd the CTA out. */}
          <span className="sm:hidden">
            <BrandMark size={28} />
          </span>
          <span className="hidden items-center gap-2 sm:inline-flex">
            <BrandLockup markSize={28} />
            <span className="text-[13px] font-medium whitespace-nowrap text-zinc-500">
              / for students
            </span>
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
            className="hidden h-[36px] items-center rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap text-zinc-300 transition-colors duration-200 hover:bg-white/10 hover:text-white sm:inline-flex"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-[36px] items-center justify-center rounded-full bg-white px-4 text-[13px] font-bold whitespace-nowrap text-black transition-all duration-200 hover:bg-zinc-200 active:scale-[0.98] sm:px-4.5"
          >
            Create account
          </Link>
          <ThemeToggle className="h-[36px] w-[36px] text-zinc-300 hover:bg-white/10 hover:text-white" />
        </nav>
      </div>
    </header>
  );
}
