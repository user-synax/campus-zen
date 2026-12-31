import { Colleges } from "@/components/landing/Colleges";
import { Faq } from "@/components/landing/Faq";
import { Features } from "@/components/landing/Features";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { Grow } from "@/components/landing/Grow";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingNav } from "@/components/landing/LandingNav";
import { LandingRedirect } from "@/components/landing/LandingRedirect";
import { Safety } from "@/components/landing/Safety";
import { NewYearBanner, Snowfall } from "@/components/NewYearSnow";

export const metadata = {
  description:
    "CampusZen is a student-first social network: 500-char posts with photos, video & polls, 50k Markdown articles, college feeds, realtime notifications, author analytics & merit verification. Join free.",
};

export default function Home() {
  return (
    <div className="cz-landing dark relative flex min-h-dvh flex-col bg-[var(--cz-bg)] text-[var(--cz-text-primary)]">
      <LandingRedirect />
      <NewYearBanner />
      <Snowfall />
      <LandingNav />
      <Hero />
      <main className="relative z-10 mx-auto w-full max-w-[1080px] flex-1 px-4">
        <HowItWorks />
        <Features />
        <Colleges />
        <Grow />
        <Safety />
        <Faq />
        <FinalCTA />
      </main>
      <LandingFooter />
    </div>
  );
}
