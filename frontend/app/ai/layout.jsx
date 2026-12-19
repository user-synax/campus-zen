import { AppShell } from "@/components/app/AppShell";

export const metadata = {
  title: "AI Assistant",
  description:
    "Ask CampusZen AI about posts, feeds, colleges, messages, privacy, settings, and more. Your guide to using CampusZen.",
  alternates: { canonical: "/ai" },
};

export default function AiLayout({ children }) {
  return <AppShell requireAuth>{children}</AppShell>;
}
