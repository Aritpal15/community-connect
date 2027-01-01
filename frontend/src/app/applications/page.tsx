import type { Metadata } from "next";
import { ApplicationsLedger } from "@/features/applications/ApplicationsLedger";

export const metadata: Metadata = {
  title: "Applications",
  description:
    "Track your volunteer drive applications and manage open seats.",
  robots: { index: false, follow: false },
};

export default function ApplicationsPage() {
  return <ApplicationsLedger />;
}
