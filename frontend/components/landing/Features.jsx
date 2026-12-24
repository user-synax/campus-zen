import {
  Bell,
  CheckCheck,
  Compass,
  Feather,
  ImagePlus,
  MessagesSquare,
  VenetianMask,
} from "lucide-react";

const card =
  "rounded-[16px] border border-[var(--cz-border-strong)] bg-[var(--cz-surface)] p-5 shadow-[0_1px_2px_rgba(16,24,40,0.06),0_8px_24px_rgba(16,24,40,0.05)] sm:p-6";
const mock = "mt-4 rounded-[12px] bg-[var(--cz-surface-strong)] p-3.5";
const iconCls = "h-5 w-5 text-[var(--lz-accent-ink)]";
const bubble =
  "max-w-[85%] rounded-[14px] px-3 py-2 text-[13px] leading-[18px]";

function CardTitle({ icon: Icon, children }) {
  return (
    <h3 className="flex items-center gap-2.5 text-[17px] leading-[22px] font-bold text-[var(--cz-text-primary)]">
      <Icon className={iconCls} aria-hidden />
      {children}
    </h3>
  );
}

const pollOptions = [
  { label: "Workshop week", pct: 62 },
  { label: "Pro nights", pct: 38 },
];

const hubs = [
  "Coding",
  "Design",
  "Cybersecurity",
  "DevOps",
  "Drawing",
  "Business",
];

export function Features() {
  return (
    <section className="border-t border-[var(--cz-border-strong)] py-12 sm:py-16">
      <h2 className="max-w-[26ch] text-[28px] leading-[1.12] font-extrabold tracking-[-0.03em] text-balance text-[var(--cz-text-primary)] sm:text-[36px]">
        Everything campus life needs, in one place.
      </h2>
      <p className="mt-4 max-w-[58ch] text-[16px] leading-[24px] text-[var(--cz-text-secondary)]">
        Chat, post, publish, post anonymously — the core loop, plus realtime
        notifications to pull you back in.
      </p>

      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <div className={`${card} md:col-span-2`}>
          <CardTitle icon={MessagesSquare}>1:1 chats, in realtime</CardTitle>
          <p className="mt-2 max-w-[52ch] text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
            Direct messages with typing indicators and read receipts — no
            refreshing, no &ldquo;did you see my message?&rdquo;
          </p>
          <div aria-hidden className={`${mock} space-y-2.5`}>
            <div className="flex">
              <p
                className={`${bubble} rounded-bl-[5px] bg-[var(--cz-surface)] text-[var(--cz-text-primary)]`}
              >
                Hackathon team tonight — we need one designer. You in?
              </p>
            </div>
            <div className="flex justify-end">
              <p
                className={`${bubble} rounded-br-[5px] bg-[var(--lz-accent-soft)] text-[var(--cz-text-primary)]`}
              >
                I am in. Sending the Figma link now.
              </p>
            </div>
            <p className="flex items-center justify-end gap-1 pr-1 text-[11px] font-semibold text-[var(--lz-accent-ink)]">
              Seen <CheckCheck className="h-3.5 w-3.5" />
            </p>
          </div>
        </div>

        <div className={card}>
          <CardTitle icon={Bell}>Never miss a reply</CardTitle>
          <p className="mt-2 text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
            Likes, mentions, follows and reposts land instantly — in-app, or as
            a push even when the app is closed.
          </p>
          <div aria-hidden className={`${mock} space-y-3`}>
            {[
              ["A", "Aarav liked your post", "now"],
              ["S", "Sana mentioned you", "2m"],
            ].map(([initial, text, time]) => (
              <div key={text} className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--lz-accent-soft)] text-[12px] font-extrabold text-[var(--lz-accent-ink)]">
                  {initial}
                </span>
                <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[var(--cz-text-primary)]">
                  {text}
                </p>
                <span className="text-[11px] text-[var(--cz-text-secondary)]">
                  {time}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className={card}>
          <CardTitle icon={ImagePlus}>Posts, polls &amp; media</CardTitle>
          <p className="mt-2 text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
            Short posts with photos, GIFs or video — or a 2–4 option poll when
            the campus needs to decide.
          </p>
          <div aria-hidden className={`${mock} space-y-2.5`}>
            <p className="text-[13px] font-bold text-[var(--cz-text-primary)]">
              Best theme for fest week?
            </p>
            {pollOptions.map(({ label, pct }) => (
              <div key={label} className="flex items-center gap-2">
                <span className="w-[104px] shrink-0 truncate text-[12px] font-semibold text-[var(--cz-text-primary)]">
                  {label}
                </span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--cz-surface)]">
                  <span
                    className="block h-full rounded-full bg-[var(--lz-accent)]"
                    style={{ width: `${pct}%` }}
                  />
                </span>
                <span className="text-[12px] font-bold text-[var(--lz-accent-ink)]">
                  {pct}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className={card}>
          <CardTitle icon={Feather}>Long-form articles</CardTitle>
          <p className="mt-2 text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
            When 500 characters will not cut it: Markdown articles for prep
            notes, club recaps and structured hot takes.
          </p>
          <div aria-hidden className={`${mock}`}>
            <p className="font-serif text-[15px] leading-[20px] font-semibold text-[var(--cz-text-primary)]">
              Placement season: my 30-day DSA plan
            </p>
            <div className="mt-3 space-y-1.5">
              <div className="h-2 w-full rounded-full bg-[var(--cz-surface)]" />
              <div className="h-2 w-[86%] rounded-full bg-[var(--cz-surface)]" />
              <div className="h-2 w-[64%] rounded-full bg-[var(--cz-surface)]" />
            </div>
            <p className="mt-3 text-[11px] font-bold tracking-wide text-[var(--lz-accent-ink)] uppercase">
              Article · 6 min read
            </p>
          </div>
        </div>

        <div className={card}>
          <CardTitle icon={VenetianMask}>Anonymous Hub</CardTitle>
          <p className="mt-2 text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
            Say it without your name on it. Masked posts from verified students,
            kept separate from your profile.
          </p>
          <div aria-hidden className={`${mock} flex items-center gap-2.5`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--cz-text-primary)] text-[13px] font-extrabold text-[var(--cz-surface)]">
              ?
            </span>
            <p className="rounded-[14px] rounded-bl-[5px] bg-[var(--cz-surface)] px-3 py-2 text-[13px] leading-[18px] text-[var(--cz-text-primary)]">
              Anonymous · Hot take: the library at 6am hits different.
            </p>
          </div>
        </div>

        <div className={`${card} md:col-span-2 lg:col-span-3`}>
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="max-w-[46ch]">
              <CardTitle icon={Compass}>Interest Hubs</CardTitle>
              <p className="mt-2 text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
                Topic feeds for what you actually care about — pick up to three
                interests and post straight into them.
              </p>
            </div>
            <div aria-hidden className="flex flex-wrap gap-2">
              {hubs.map((hub, i) => (
                <span
                  key={hub}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] font-bold ${
                    i === 0
                      ? "bg-[var(--lz-accent-soft)] text-[var(--lz-accent-ink)]"
                      : "border border-[var(--cz-border-strong)] bg-[var(--cz-surface)] text-[var(--cz-text-primary)]"
                  }`}
                >
                  {hub}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
