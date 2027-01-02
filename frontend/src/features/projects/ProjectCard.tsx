"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarBlank, MapPin } from "@phosphor-icons/react";
import { CauseBanner } from "@/features/projects/CauseBanner";
import { EDITORIAL_EASE_OUT, formatIndianDate, getSlotStamp } from "@/lib/constants";
import type { Project } from "@/lib/types";

interface ProjectCardProps {
  project: Project;
  className?: string;
}

export function ProjectCard({ project, className = "" }: ProjectCardProps) {
  const slotStamp = getSlotStamp(project.open_slots, project.total_slots);
  const fillRatio =
    project.total_slots > 0
      ? Math.min(1, Math.max(0, project.filled_slots / project.total_slots))
      : 0;

  return (
    <Link
      href={`/projects/${encodeURIComponent(project.project_id)}`}
      className={`tactile-lift group flex h-full min-h-[296px] flex-col overflow-hidden rounded-[2px] border-[1.5px] border-prussian/55 bg-elevated hover:border-prussian hover:bg-card focus-visible:outline-offset-[-2px] ${className}`}
    >
      <CauseBanner
        cause={project.cause}
        slotLabel={slotStamp.label}
        slotTone={slotStamp.tone}
      />

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-2.5">
          <h3 className="font-serif text-[22px] font-normal leading-[1.18] tracking-[-0.015em] text-prussian transition-colors duration-[150ms] group-hover:text-whale-red-text">
            {project.title}
          </h3>
          <p className="line-clamp-3 text-[15px] leading-relaxed text-ink-secondary">
            {project.summary}
          </p>
        </div>

        <div className="mt-5 space-y-3.5 border-t border-prussian/20 pt-4 text-sm text-ink-secondary">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted tabular-nums">
              <span>Capacity</span>
              <span>
                {project.filled_slots} / {project.total_slots} seats
              </span>
            </div>
            <div
              className="h-[5px] w-full overflow-hidden rounded-[1px] bg-recessed"
              role="progressbar"
              aria-valuenow={project.filled_slots}
              aria-valuemin={0}
              aria-valuemax={project.total_slots}
              aria-label={`${project.filled_slots} of ${project.total_slots} seats filled`}
            >
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: fillRatio }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.55, ease: EDITORIAL_EASE_OUT }}
                style={{ transformOrigin: "left center" }}
                className="h-full w-full bg-whale-red"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <MapPin
              size={15}
              weight="regular"
              className="shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <span className="truncate">
              {project.city}, {project.state}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <CalendarBlank
                size={15}
                weight="regular"
                className="shrink-0 text-ink-muted"
                aria-hidden="true"
              />
              <span className="tabular-nums">
                {formatIndianDate(project.date_iso)}
              </span>
            </span>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-prussian underline decoration-prussian/40 underline-offset-4 group-hover:text-whale-red-text group-hover:decoration-whale-red">
              Details
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
