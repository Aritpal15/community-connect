import type { Metadata } from "next";
import { AdminConsole } from "@/features/admin/AdminConsole";

export const metadata: Metadata = {
  title: "Admin Console",
  description:
    "Verify organizer accounts, manage users, and moderate volunteer drives.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminConsole />;
}
