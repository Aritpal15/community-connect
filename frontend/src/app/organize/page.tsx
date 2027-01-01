import type { Metadata } from "next";
import { OrganizeConsole } from "@/features/organize/OrganizeConsole";

export const metadata: Metadata = {
  title: "Organize Drives",
  description:
    "Publish volunteer drives, manage capacity, and review applicants.",
  robots: { index: false, follow: false },
};

export default function OrganizePage() {
  return <OrganizeConsole />;
}
