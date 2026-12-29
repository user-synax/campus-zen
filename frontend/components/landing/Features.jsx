import {
  Bell,
  Compass,
  Feather,
  ImagePlus,
  MessagesSquare,
  VenetianMask,
} from "lucide-react";

const features = [
  {
    icon: MessagesSquare,
    title: "1:1 chats, in realtime",
    text: "Direct messages with typing indicators and read receipts — no refreshing, no “did you see my message?”",
  },
  {
    icon: Bell,
    title: "Never miss a reply",
    text: "Likes, mentions, follows and reposts land instantly — in-app, or as a push even when the app is closed.",
  },
  {
    icon: ImagePlus,
    title: "Posts, polls & media",
    text: "Short posts with photos, GIFs or video — or a 2–4 option poll when the campus needs to decide.",
  },
  {
    icon: Feather,
    title: "Long-form articles",
    text: "When 500 characters will not cut it: Markdown articles for prep notes, club recaps and structured hot takes.",
  },
  {
    icon: VenetianMask,
    title: "Anonymous Hub",
    text: "Say it without your name on it. Masked posts from verified students, kept separate from your profile.",
  },
  {
    icon: Compass,
    title: "Interest Hubs",
    text: "Topic feeds for what you actually care about — pick up to three interests and post straight into them.",
  },
];

export function Features() {
  return (
    <section className="py-14 sm:py-20">
      <h2 className="max-w-[26ch] text-[28px] leading-[1.12] font-extrabold tracking-[-0.03em] text-balance text-[var(--cz-text-primary)] sm:text-[36px]">
        Everything campus life needs, in one place.
      </h2>
      <p className="mt-4 max-w-[58ch] text-[16px] leading-[24px] text-[var(--cz-text-secondary)]">
        Chat, post, publish, post anonymously — the core loop, plus realtime
        notifications to pull you back in.
      </p>

      <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-[var(--cz-border)] bg-[var(--cz-border)] sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="bg-[var(--cz-bg)] p-6">
            <Icon className="h-5 w-5 text-[var(--lz-accent-ink)]" aria-hidden />
            <h3 className="mt-4 text-[16px] leading-[21px] font-bold text-[var(--cz-text-primary)]">
              {title}
            </h3>
            <p className="mt-2 max-w-[42ch] text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
              {text}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
