import type { Metadata } from "next";
import Link from "next/link";
import { StatusStamp } from "@/components/StatusStamp";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Community Connect stores account details, volunteer applications, and session cookies.",
};

const SECTIONS = [
  {
    heading: "Information we collect",
    body: "When you create an account, we store your name, email address, city, state, chosen role (volunteer or organizer), and organization name if you organize drives. When you apply to a project, we store the application note and status so the organizer can coordinate attendance.",
  },
  {
    heading: "Passwords and session cookies",
    body: "Passwords are stored as salted bcrypt hashes and are never readable in plain text. After you sign in, we set a single HttpOnly session cookie so your browser stays authenticated without exposing tokens to page scripts. Signing out revokes the session on the server.",
  },
  {
    heading: "How we use your details",
    body: "Your name, city, and application note are shown only to the verified organizer running the drive you applied to, plus platform admins for moderation and organizer verification. We do not sell personal information or run third-party advertising trackers.",
  },
  {
    heading: "Rate limits and abuse checks",
    body: "To stop automated spam on signup, login, and project applications, we store a short-lived hashed rate-limit counter that expires automatically using DynamoDB TTL.",
  },
  {
    heading: "Managing or deleting your details",
    body: "You can update your name, city, state, or organization name at any time from your Settings page. You may withdraw any pending or accepted application directly from Applications. To request account removal, contact your local Community Connect administrator.",
  },
] as const;

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-6 py-16 md:px-8 md:py-20">
      <div className="space-y-4 border-b border-hairline pb-8">
        <StatusStamp tone="neutral">Legal</StatusStamp>
        <h1 className="font-serif text-4xl font-normal tracking-[-0.02em] text-prussian md:text-5xl">
          Privacy policy
        </h1>
        <p className="font-mono text-xs uppercase tracking-[0.06em] text-ink-muted">
          Updated December 2026
        </p>
      </div>

      <div className="mt-10 space-y-10">
        {SECTIONS.map((section) => (
          <section key={section.heading} className="space-y-2.5">
            <h2 className="font-serif text-2xl font-normal tracking-[-0.015em] text-prussian">
              {section.heading}
            </h2>
            <p className="text-[16px] leading-[1.68] text-ink-secondary">
              {section.body}
            </p>
          </section>
        ))}
      </div>

      <div className="mt-12 border-t border-hairline pt-6 text-sm text-ink-secondary">
        <span>Also see our </span>
        <Link
          href="/terms"
          className="text-prussian underline decoration-prussian/40 underline-offset-4 hover:text-whale-red-text hover:decoration-whale-red-text"
        >
          Terms of use
        </Link>
        <span>.</span>
      </div>
    </article>
  );
}
