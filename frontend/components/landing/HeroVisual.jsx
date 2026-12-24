import {
  BadgeCheck,
  Heart,
  MessageCircle,
  Repeat2,
  Share2,
} from "lucide-react";
import Image from "next/image";
import { AchievementBadge } from "@/components/ui/achievement-badge";
import { StreakFlame } from "@/components/ui/streak-flame";

/**
 * Reference-faithful centrepiece: phone cropped by the hero's bottom edge,
 * pale arc behind it, pastel feature cards floating around it.
 * Phone media: "Friends" by Vijay Verma via Blush (free licence).
 */
export function HeroVisual() {
  return (
    <div className="relative mx-auto h-[360px] max-w-[920px] overflow-hidden sm:h-[440px]">
      {/* pale arc behind the phone */}
      <div
        aria-hidden
        className="absolute bottom-[-230px] left-1/2 h-[560px] w-[560px] -translate-x-1/2 rounded-full border border-white/10 bg-[radial-gradient(circle_at_50%_0%,rgba(255,214,140,0.13),rgba(255,255,255,0.03)_55%,transparent_72%)] sm:bottom-[-170px]"
      />

      {/* phone, cropped at the bottom */}
      <div className="absolute top-3 left-1/2 z-10 w-[248px] -translate-x-1/2 sm:top-5 sm:w-[278px]">
        <div className="rounded-[40px] border border-white/15 bg-[#14181d] p-2 shadow-[0_40px_90px_rgba(0,0,0,0.65)]">
          <div className="relative h-[480px] overflow-hidden rounded-[32px] bg-[#0a0d11] text-left">
            <div
              aria-hidden
              className="absolute top-2 left-1/2 z-20 h-[18px] w-[72px] -translate-x-1/2 rounded-full bg-black"
            />
            <div className="flex items-center gap-2.5 px-4 pt-8">
              <span
                aria-hidden
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0a71f4] text-[13px] font-extrabold text-white"
              >
                A
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 text-[13px] leading-[17px] font-bold text-white">
                  Aarav
                  <BadgeCheck
                    className="h-3.5 w-3.5 shrink-0 text-[#32b4ff]"
                    aria-hidden
                  />
                </p>
                <p className="truncate text-[11px] leading-[14px] text-zinc-400">
                  @aarav_dev · B.Tech CSE, 2nd Year
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f4212e] px-2 py-0.5 text-[9px] font-extrabold tracking-wide text-white">
                <span aria-hidden className="h-1 w-1 rounded-full bg-white" />
                LIVE
              </span>
            </div>

            <div className="mx-3 mt-3 aspect-[4/3] overflow-hidden rounded-2xl bg-[#e9f4fe]">
              <Image
                src="/landing/hero-students.png"
                alt=""
                width={1600}
                height={1025}
                priority
                className="h-full w-full object-cover object-[50%_18%]"
              />
            </div>

            <p className="px-4 pt-3 text-[13px] leading-[18px] text-zinc-100">
              Hackathon team tonight — we need one designer. You in?
            </p>
            <div className="flex items-center gap-5 px-4 pt-3 text-zinc-400">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#f91880]">
                <Heart className="h-4 w-4 fill-current" aria-hidden />
                248
              </span>
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold">
                <MessageCircle className="h-4 w-4" aria-hidden />
                32
              </span>
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold">
                <Repeat2 className="h-4 w-4" aria-hidden />
                18
              </span>
            </div>
            <div
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0a0d11] to-transparent"
            />
          </div>
        </div>
      </div>

      {/* top-left: streak card */}
      <div className="absolute top-[4%] left-[2%] z-20 hidden h-[132px] w-[108px] flex-col justify-between rounded-2xl bg-[linear-gradient(160deg,#ffd9a0,#ffb25e)] p-3 text-black shadow-[0_20px_50px_rgba(0,0,0,0.5)] md:flex">
        <span className="w-fit rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold">
          12-day
        </span>
        <div>
          <StreakFlame count={12} size={34} />
          <p className="mt-1 text-[13px] leading-[16px] font-extrabold">
            Daily streak
          </p>
        </div>
      </div>

      {/* mid-left: stars pill */}
      <div
        aria-hidden
        className="absolute top-[46%] left-[6%] z-20 hidden rounded-full bg-[#ffd6e8] px-3 py-1 text-[11px] font-bold tracking-[2px] text-black shadow-[0_14px_36px_rgba(0,0,0,0.45)] md:block"
      >
        ★★★★★
      </div>

      {/* bottom-left: badge card */}
      <div className="absolute bottom-[6%] left-[1%] z-20 hidden items-center gap-2.5 rounded-2xl bg-[#ffe066] p-3 text-black shadow-[0_20px_50px_rgba(0,0,0,0.5)] sm:flex sm:w-[176px]">
        <AchievementBadge tier={7} size={36} />
        <div>
          <p className="text-[14px] leading-[17px] font-extrabold">
            Gold badge
          </p>
          <p className="text-[11px] leading-[14px] font-semibold text-black/60">
            unlocked · Gold I
          </p>
        </div>
      </div>

      {/* top-right: active-now card */}
      <div className="absolute top-[3%] right-[2%] z-20 hidden w-[202px] rounded-2xl bg-[#b9f5c9] p-3.5 text-black shadow-[0_20px_50px_rgba(0,0,0,0.5)] md:block">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[19px] leading-[22px] font-extrabold">
              Active now
            </p>
            <p className="mt-0.5 text-[11px] leading-[14px] font-semibold text-black/60">
              students from your college
            </p>
          </div>
          <div aria-hidden className="flex -space-x-1.5 pt-0.5">
            {["S", "R", "K"].map((initial, i) => (
              <span
                key={initial}
                className={`grid h-6 w-6 place-items-center rounded-full border-2 border-[#b9f5c9] text-[10px] font-extrabold text-white ${
                  i === 0
                    ? "bg-[#0a71f4]"
                    : i === 1
                      ? "bg-[#f91880]"
                      : "bg-[#111827]"
                }`}
              >
                {initial}
              </span>
            ))}
          </div>
        </div>
        <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#00ba7c]" />
          128 online
        </span>
      </div>

      {/* bottom-right: message card */}
      <div className="absolute right-[1%] bottom-[5%] z-20 hidden w-[196px] rounded-2xl bg-white p-3 text-black shadow-[0_20px_50px_rgba(0,0,0,0.5)] md:block">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0a71f4] text-white"
          >
            <MessageCircle className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12px] leading-[15px] font-extrabold">
              Sana · B.Des, 3rd Year
            </p>
            <p className="truncate text-[11px] leading-[14px] text-zinc-500">
              Hackathon team tonight — you in?
            </p>
          </div>
        </div>
        <div className="mt-2.5 flex items-center gap-4 text-[11px] font-bold text-zinc-500">
          <span className="inline-flex items-center gap-1 text-[#f91880]">
            <Heart className="h-3.5 w-3.5 fill-current" aria-hidden />
            248
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageCircle className="h-3.5 w-3.5" aria-hidden />
            32
          </span>
          <Share2 className="ml-auto h-3.5 w-3.5" aria-hidden />
        </div>
      </div>
    </div>
  );
}
