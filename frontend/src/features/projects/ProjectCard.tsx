"use client";

import Link from "next/link";
import { CalendarBlank, MapPin } from "@phosphor-icons/react";
import TiltedCard from "@/components/react-bits/TiltedCard";
import { StatusStamp } from "@/components/StatusStamp";
import { formatIndianDate, getSlotStamp } from "@/lib/constants";
import type { Project } from "@/lib/types";

interface ProjectCardProps {
  project: Project;
  className?: string;
}

export function ProjectCard({ project, className = "" }: ProjectCardProps) {
  const slotStamp = getSlotStamp(project.open_slots, project.total_slots);
  const stampTone =
    slotStamp.tone === "full"
      ? "neutral"
      : slotStamp.tone === "low"
        ? "red"
        : "blue";

  return (
    <TiltedCard
      rotateAmplitude={6}
      scaleOnHover={1.015}
      glare={0}
      shadow={0.14}
      radius={2}
      smoothness={0.55}
      intro={false}
      showTooltip={false}
      className={`h-full w-full ${className}`}
    >
      <Link
        href={`/projects/${encodeURIComponent(project.project_id)}`}
        className="group flex h-full min-h-[272px] flex-col justify-between rounded-[2px] border border-prussian/35 border-t-2 border-t-transparent bg-elevated p-6 transition-[border-color,background-color,transform] duration-[180ms] ease-[var(--ease-out)] hover:border-prussian/75 hover:border-t-whale-red hover:bg-card active:scale-[0.98] focus-visible:outline-offset-[-2px]"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusStamp tone="neutral">{project.cause}</StatusStamp>
            <StatusStamp tone={stampTone}>{slotStamp.label}</StatusStamp>
          </div>

          <div className="space-y-2">
            <h3 className="font-serif text-[23px] font-normal leading-[1.18] tracking-[-0.015em] text-prussian transition-colors duration-[180ms] group-hover:text-whale-red-text">
              {project.title}
            </h3>
            <p className="text-[15px] leading-relaxed text-ink-secondary line-clamp-3">
              {project.summary}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-hairline pt-4 text-sm text-ink-secondary">
          <div className="flex items-center gap-2">
            <MapPin size={16} weight="regular" className="shrink-0 text-ink-muted" />
            <span className="truncate">
              {project.city}, {project.state}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <CalendarBlank
                size={16}
                weight="regular"
                className="shrink-0 text-ink-muted"
              />
              <span className="tabular-nums">
                {formatIndianDate(project.date_iso)}
              </span>
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-prussian underline underline-offset-4 decoration-prussian/35 group-hover:decoration-whale-red">
              Details
            </span>
          </div>
        </div>
      </Link>
    </TiltedCard>
  );
}
