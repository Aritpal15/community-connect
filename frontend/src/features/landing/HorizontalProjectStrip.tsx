"use client";

import { useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight } from "@phosphor-icons/react";
import { ProjectCard } from "@/features/projects/ProjectCard";
import { StatusStamp } from "@/components/StatusStamp";
import type { Project } from "@/lib/types";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface HorizontalProjectStripProps {
  projects: Project[];
}

export function HorizontalProjectStrip({
  projects,
}: HorizontalProjectStripProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        () => {
          const track = trackRef.current;
          const section = sectionRef.current;
          if (!track || !section) return;

          const getDistance = () => {
            const parentWidth = track.parentElement?.clientWidth ?? section.clientWidth;
            return Math.max(0, track.scrollWidth - parentWidth);
          };

          if (getDistance() <= 0) return;

          gsap.to(track, {
            x: () => -getDistance(),
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top top+=64",
              end: () => `+=${getDistance()}`,
              scrub: 0.5,
              pin: true,
              invalidateOnRefresh: true,
            },
          });
        }
      );
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="section-featured"
      ref={sectionRef}
      aria-labelledby="featured-strip-heading"
      className="scroll-mt-16 overflow-x-clip border-b-[1.5px] border-prussian/30 bg-recessed py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-6 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-prussian/25 pb-6">
          <div className="space-y-2">
            <StatusStamp tone="blue">Upcoming Schedule</StatusStamp>
            <h2
              id="featured-strip-heading"
              className="font-serif text-[32px] font-normal tracking-[-0.02em] text-prussian md:text-[38px]"
            >
              Featured drives across India
            </h2>
          </div>

          <Link
            href="/projects"
            className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-prussian transition-[color,transform] duration-[150ms] ease-[var(--ease-out)] hover:text-whale-red-text active:scale-[0.97]"
          >
            <span>See all projects</span>
            <ArrowRight size={16} weight="regular" />
          </Link>
        </div>

        <div className="mt-8 overflow-x-auto pb-4 lg:overflow-visible lg:pb-0">
          <div
            ref={trackRef}
            className="flex snap-x snap-mandatory gap-6 lg:w-max lg:snap-none"
          >
            {projects.map((project) => (
              <div
                key={project.project_id}
                className="w-[82vw] max-w-[340px] shrink-0 snap-start lg:w-[340px]"
              >
                <ProjectCard project={project} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
