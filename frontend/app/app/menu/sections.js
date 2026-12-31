import {
  BarChart3,
  Bell,
  Bookmark,
  Download,
  EyeOff,
  Flag,
  Lock,
  MonitorSmartphone,
  Palette,
  School,
  Sparkles,
  User,
  Users,
} from "lucide-react";

// One entry per settings sub-page. The index renders straight from this list
// and filters with the same predicate, so the visible rows and the search
// results can never drift apart.
//
// `keywords` is the search bag: title and sub are already matched, this adds
// the vocabulary people actually type ("dark mode", "block", "delete").
export const SECTIONS = [
  {
    id: "account",
    title: "Account",
    sub: "Profile, status and verified badge",
    keywords:
      "profile name username handle avatar photo edit identity verified badge tick email address details status standing good limited restricted suspended member since joined last login",
    Icon: User,
  },
  {
    id: "appearance",
    title: "Appearance",
    sub: "Theme, color and motion",
    keywords:
      "theme dark light mode color colour accent primary blue yellow pink purple orange green highlight reduce motion animation display",
    Icon: Palette,
  },
  {
    id: "notifications",
    title: "Notifications",
    sub: "Push alerts on this device",
    keywords: "push alerts bell device browser os closed app",
    Icon: Bell,
  },
  {
    id: "content",
    title: "Content",
    sub: "18+ posts and sensitive media",
    keywords: "18+ sensitive mature blur spoiler date of birth age dob reveal",
    Icon: EyeOff,
  },
  {
    id: "privacy",
    title: "Privacy",
    sub: "Replies, mentions and who sees you",
    keywords:
      "private account approval followers reply replies mention mentions visibility college course year hide hidden who can",
    Icon: Lock,
  },
  {
    id: "people",
    title: "People",
    sub: "Follow requests and blocked accounts",
    keywords:
      "follow requests followers following requests approve decline block blocked unblock unfollow remove",
    Icon: Users,
  },
  {
    id: "safety",
    title: "Safety",
    sub: "Reports and appeals",
    keywords: "reports appeals moderation flag abuse review status",
    Icon: Flag,
  },
  {
    id: "security",
    title: "Security",
    sub: "Devices and active sessions",
    keywords:
      "devices sessions sign out log out login password where signed in",
    Icon: MonitorSmartphone,
  },
  {
    id: "data",
    title: "Your data",
    sub: "Export, deactivate or delete",
    keywords: "export download delete deactivate restore account json",
    Icon: Download,
  },
];

// Mobile has no left rail, so these product links live at the top of
// Settings. Desktop keeps them in the rail; the rows are harmless there too
// and save a jump back to the rail.
export const EXPLORE = [
  {
    id: "ai",
    title: "AI Assistant",
    sub: "Ask about CampusZen posts, privacy and settings",
    href: "/ai",
    Icon: Sparkles,
  },
  {
    id: "students",
    title: "Students",
    sub: "Find classmates, seniors and teammates",
    href: "/u",
    Icon: Users,
  },
  {
    id: "colleges",
    title: "Colleges",
    sub: "Browse colleges and their members",
    href: "/c",
    Icon: School,
  },
  {
    id: "bookmarks",
    title: "Bookmarks",
    sub: "Posts you saved to read later",
    href: "/app/bookmarks",
    Icon: Bookmark,
  },
  {
    id: "analytics",
    title: "Analytics",
    sub: "Reach and engagement on your posts",
    href: "/app/analytics",
    Icon: BarChart3,
  },
];

// One predicate for the whole page: a section matches when its title, its
// one-line sub, or its keyword bag contains the query.
export function matches(query, ...texts) {
  if (!query) return true;
  return texts.join(" ").toLowerCase().includes(query);
}
