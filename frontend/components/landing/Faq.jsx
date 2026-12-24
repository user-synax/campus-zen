import { ChevronDown } from "lucide-react";

const faqs = [
  {
    q: "Who can join CampusZen?",
    a: "Email-verified students. Signup works with a Gmail or Proton address and a 6-digit email code, and you must be 13 or older — accounts for 13–17 year olds need guardian consent under DPDP rules.",
  },
  {
    q: "Is CampusZen free?",
    a: "Yes. Creating an account and using the core features — posts, chats, college pages, articles and hubs — is free.",
  },
  {
    q: "What can I post?",
    a: "Short posts (500 characters) with photos, GIFs or video, 2–4 option polls, long-form Markdown articles, and posts to the Anonymous Hub or an Interest Hub.",
  },
  {
    q: "How do I find my classmates?",
    a: "Add your college, course and year to your profile, join your college page, and browse the student directory or search by name, post or college.",
  },
  {
    q: "Can I control who sees me?",
    a: "Yes. Make your account private and approve follow requests, or block and report anyone. Blocked users cannot DM you.",
  },
];

export function Faq() {
  return (
    <section className="border-t border-[var(--cz-border-strong)] py-12 sm:py-16">
      <h2 className="text-[28px] leading-[1.12] font-extrabold tracking-[-0.03em] text-[var(--cz-text-primary)] sm:text-[36px]">
        Questions, answered.
      </h2>
      <div className="mt-8 max-w-[760px]">
        {faqs.map(({ q, a }) => (
          <details
            key={q}
            className="group border-b border-[var(--cz-border-strong)] first:border-t"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] leading-[21px] font-bold text-[var(--cz-text-primary)] [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDown
                className="h-4 w-4 shrink-0 text-[var(--cz-text-secondary)] transition-transform duration-200 group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <p className="max-w-[62ch] pb-4 text-[15px] leading-[22px] text-[var(--cz-text-secondary)]">
              {a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
