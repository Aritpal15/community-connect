"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { CalendarBlank, Clock, MapPin } from "@phosphor-icons/react";
import { EditorialTextReveal } from "@/components/EditorialTextReveal";
import { MagneticActionButton } from "@/components/MagneticActionButton";
import { StatusStamp } from "@/components/StatusStamp";
import { formatIndianDate, getSlotStamp } from "@/lib/constants";
import type { Project } from "@/lib/types";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface ParallaxHeroSceneProps {
  heroProject: Project;
}

export function ParallaxHeroScene({ heroProject }: ParallaxHeroSceneProps) {
  const heroRef = useRef<HTMLElement>(null);
  const slotStamp = getSlotStamp(heroProject.open_slots, heroProject.total_slots);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.to(".hero-artwork-parallax", {
          yPercent: 4,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.5,
          },
        });

        // Bounded subtle shift: stays strictly inside the 16px gap below the frame
        gsap.to(".hero-drive-card", {
          y: -8,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.6,
          },
        });
      });
    },
    { scope: heroRef }
  );

  return (
    <section
      id="section-hero"
      ref={heroRef}
      aria-label="Featured volunteer drives"
      className="relative scroll-mt-16 border-b-[1.5px] border-prussian/35 bg-cream"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-10 px-6 py-12 md:px-8 md:py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-12">
        <div className="flex flex-col items-start gap-6">
          <StatusStamp tone="red">Six Indian Cities</StatusStamp>

          <EditorialTextReveal
            as="h1"
            text="Local volunteer drives worth showing up for"
            className="text-[42px] sm:text-[52px] lg:text-[58px]"
            delay={32}
            duration={0.6}
          />

          <p className="max-w-md text-[17px] leading-[1.6] text-ink-secondary">
            Find weekend cleanups, tutoring circles, food prep, and first aid
            desks near your neighbourhood, then reserve a real seat in one step.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <MagneticActionButton href="/projects" variant="primary">
              Browse projects
            </MagneticActionButton>
            <Link
              href="/organize"
              className="inline-flex min-h-[44px] items-center rounded-[2px] border border-transparent px-3 text-[15px] font-medium text-prussian underline decoration-prussian/45 underline-offset-4 transition-[color,background-color,text-decoration-color,transform] duration-[150ms] ease-[var(--ease-out)] hover:bg-recessed/65 hover:text-whale-red-text hover:decoration-whale-red-text active:scale-[0.97]"
            >
              List a drive
            </Link>
          </div>
        </div>

        <div className="min-w-0">
          <div className="overflow-hidden rounded-[2px] border-[1.5px] border-prussian bg-recessed p-3 sm:p-4">
            <div className="overflow-hidden rounded-[2px] border border-prussian/20 bg-cream">
              <div className="hero-artwork-parallax">
                <Image
                  src="/images/cubbon-park-hero.jpg"
                  alt="Volunteers in Bengaluru planting and watering young native saplings beneath bamboo and rain-tree branches"
                  width={1248}
                  height={832}
                  priority
                  sizes="(max-width: 1024px) 100vw, 56vw"
                  className="h-auto w-full object-cover mix-blend-multiply"
                />
              </div>
            </div>
          </div>

          <Link
            href={`/projects/${encodeURIComponent(heroProject.project_id)}`}
            className="hero-drive-card group mt-4 flex flex-col gap-3 rounded-[2px] border border-prussian/45 border-l-4 border-l-whale-red bg-elevated p-5 transition-[border-color,background-color,transform] duration-[180ms] ease-[var(--ease-out)] hover:border-prussian hover:bg-card active:scale-[0.99] sm:flex-row sm:items-center sm:justify-between sm:gap-6"
          >
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusStamp tone="neutral">{heroProject.cause}</StatusStamp>
                <StatusStamp tone={slotStamp.tone === "low" ? "red" : "blue"}>
                  {slotStamp.label}
                </StatusStamp>
              </div>
              <h2 className="font-serif text-[23px] font-normal leading-tight tracking-[-0.015em] text-prussian transition-colors duration-[150ms] group-hover:text-whale-red-text">
                {heroProject.title}
              </h2>
            </div>

            <div className="flex shrink-0 flex-col gap-1.5 border-t border-hairline pt-3 text-sm text-ink-secondary sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
              <p className="flex items-center gap-2">
                <MapPin
                  size={15}
                  weight="regular"
                  className="shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
                <span>
                  {heroProject.city}, {heroProject.state}
                </span>
              </p>
              <span className="inline-flex items-center gap-2 tabular-nums">
                <CalendarBlank
                  size={15}
                  weight="regular"
                  className="shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
                {formatIndianDate(heroProject.date_iso)}
              </span>
              <span className="inline-flex items-center gap-2 font-mono text-[11px] tabular-nums text-ink-muted">
                <Clock
                  size={14}
                  weight="regular"
                  className="shrink-0"
                  aria-hidden="true"
                />
                {heroProject.time_window}
              </span>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
