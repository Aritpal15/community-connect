import type { Metadata } from "next";
import Link from "next/link";
import { StatusStamp } from "@/components/StatusStamp";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "Ground rules for volunteers and verified organizers using Community Connect.",
};

const SECTIONS = [
  {
    heading: "Using the directory",
    body: "Community Connect lists volunteer drives run by independent local groups across India. By creating an account or applying to a drive, you agree to provide accurate contact information and attend sessions you commit to.",
  },
  {
    heading: "Seat reservations and withdrawals",
    body: "Each project has a fixed number of open seats set by the organizer. When you apply, one seat is reserved for you immediately. If your plans change, withdraw your application early so the seat returns to the open pool.",
  },
  {
    heading: "Organizer responsibilities",
    body: "New organizer accounts start in a pending state until reviewed by an administrator. Verified organizers must post accurate dates, venues, reporting times, and safety notes, and must treat applicant details solely for organizing the listed drive.",
  },
  {
    heading: "Safety on site",
    body: "Physical events are run by the listed local organizers, not by Community Connect. Follow on-site instructions, carry water and appropriate footwear, and report unsafe or misleading listings to an administrator so the project can be paused.",
  },
  {
    heading: "Moderation",
    body: "Administrators may archive projects or disable accounts that share false listings, spam, harassment, or unsafe instructions. Organizers cannot re-publish a project that has been paused by an administrator.",
  },
] as const;

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-6 py-16 md:px-8 md:py-20">
      <div className="space-y-4 border-b border-hairline pb-8">
        <StatusStamp tone="neutral">Legal</StatusStamp>
        <h1 className="font-serif text-4xl font-normal tracking-[-0.02em] text-prussian md:text-5xl">
          Terms of use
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
        <span>Read our </span>
        <Link
          href="/privacy"
          className="text-prussian underline decoration-prussian/40 underline-offset-4 hover:text-whale-red-text hover:decoration-whale-red-text"
        >
          Privacy policy
        </Link>
        <span>.</span>
      </div>
    </article>
  );
}
