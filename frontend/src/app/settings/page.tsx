import { Suspense } from "react";
import type { Metadata } from "next";
import { LedgerRowSkeleton } from "@/components/EditorialSkeleton";
import { SettingsView } from "@/features/auth/SettingsView";

export const metadata: Metadata = {
  title: "Settings",
  description: "Update your Community Connect profile and check account status.",
  robots: { index: false, follow: false },
};

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-6 py-16 md:px-8">
          <LedgerRowSkeleton rows={4} />
        </div>
      }
    >
      <SettingsView />
    </Suspense>
  );
}
