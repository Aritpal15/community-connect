import type { Metadata } from "next";
import { ProjectDetailClient } from "@/features/projects/ProjectDetailClient";

export const metadata: Metadata = {
  title: "Drive Details",
  description: "Schedule, venue, capacity, and application details for this volunteer drive.",
};

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProjectDetailClient projectId={id} />;
}
