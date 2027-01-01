import { Suspense } from "react";
import type { Metadata } from "next";
import { ProjectCardSkeletonGrid } from "@/components/EditorialSkeleton";
import { ProjectsDirectory } from "@/features/projects/ProjectsDirectory";

export const metadata: Metadata = {
  title: "Volunteer Projects",
  description:
    "Browse open volunteer drives across India by city, state, and cause.",
};

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-16 md:px-8">
          <ProjectCardSkeletonGrid count={6} />
        </div>
      }
    >
      <ProjectsDirectory />
    </Suspense>
  );
}
