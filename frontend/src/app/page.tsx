import type { Metadata } from "next";
import { LandingPage } from "@/features/landing/LandingPage";
import {
  FALLBACK_FEATURED_PROJECTS,
  type LandingSummaryData,
} from "@/features/landing/landing-data";
import type { ProjectListResponse } from "@/lib/types";

export const metadata: Metadata = {
  title: "Community Connect — Local Volunteer Drives Across India",
  description:
    "Find weekend cleanups, tutoring circles, food prep, and first aid desks across six Indian cities, and reserve a real seat in one step.",
};

export const dynamic = "force-dynamic";

async function loadLandingData(): Promise<LandingSummaryData> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8001";
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const response = await fetch(`${apiUrl}/api/projects?limit=50`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (response.ok) {
      const payload = (await response.json()) as ProjectListResponse;
      if (payload.items.length > 0) {
        const featured = payload.items.filter((item) => item.featured);
        const heroProject =
          payload.items.find((item) => item.project_id === "prj_blr_cubbon_001") ??
          featured[0] ??
          payload.items[0];
        return {
          heroProject,
          featuredProjects: featured.length > 0 ? featured : payload.items.slice(0, 6),
          totalProjects: payload.total,
          cityCount: payload.cities.length,
          causeCount: payload.causes.length,
        };
      }
    }
  } catch {
    // Backend may be stopped during offline static inspection; fall back cleanly.
  }

  return {
    heroProject: FALLBACK_FEATURED_PROJECTS[0],
    featuredProjects: FALLBACK_FEATURED_PROJECTS,
    totalProjects: 12,
    cityCount: 6,
    causeCount: 5,
  };
}

export default async function HomePage() {
  const data = await loadLandingData();
  return <LandingPage data={data} />;
}
