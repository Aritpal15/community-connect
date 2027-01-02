"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight, CalendarBlank, Clock, MapPin } from "@phosphor-icons/react";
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
  const fillPercent =
    heroProject.total_slots > 0
      ? Math.min(100, Math.round((heroProject.filled_slots / heroProject.total_slots) * 100))
      : 0;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.to(".hero-artwork-parallax", {
          yPercent: 3.5,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.5,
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
      className="relative scroll-mt-16 overflow-hidden bg-cream"
    >
      {/* Full-bleed atmospheric gradient canvas: Mineral Cream sky into soft Prussian horizon mist */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #E6E2D9 0%, #EDEAE2 32%, rgba(230,226,217,0.92) 60%, rgba(18,50,74,0.08) 88%, rgba(18,50,74,0.16) 100%)",
        }}
        aria-hidden="true"
      />

      {/* Desktop full-bleed artwork anchored from the bottom and height-capped so figures always stay clear of the upper sky copy across 1280x720 to 1920x1080+ */}
      <div
        className="hero-artwork-parallax pointer-events-none absolute inset-0 hidden overflow-hidden lg:block"
        aria-hidden="true"
      >
        <Image
          src="/images/cubbon-park-hero.jpg"
          alt=""
          width={1248}
          height={832}
          priority
          sizes="100vw"
          className="absolute bottom-0 left-1/2 w-auto max-w-none -translate-x-1/2 translate-y-[7%] object-bottom mix-blend-multiply opacity-[0.95]"
          style={{
            height: "min(66.67vw, calc((100% - 278px) / 0.52))",
            maskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.4) 16%, black 34%, black 100%), linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.4) 16%, black 34%, black 100%), linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
            maskComposite: "intersect",
            WebkitMaskComposite: "source-in",
          }}
        />
      </div>

      {/* Subtle top scrim guaranteeing crisp AA contrast for centered headline typography */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 hidden h-[48%] lg:block"
        style={{
          background:
            "linear-gradient(180deg, rgba(230,226,217,0.98) 0%, rgba(230,226,217,0.94) 60%, rgba(230,226,217,0.5) 84%, rgba(230,226,217,0) 100%)",
        }}
        aria-hidden="true"
      />

      {/* Subtle bottom horizon edge gradient behind anchored card */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[108px] lg:block"
        style={{
          background:
            "linear-gradient(180deg, rgba(18,50,74,0) 0%, rgba(18,50,74,0.10) 65%, rgba(18,50,74,0.22) 100%)",
        }}
        aria-hidden="true"
      />

      {/* Desktop viewport-adaptive staged hero + Mobile stacked full-bleed layout */}
      <div className="relative z-10 flex flex-col lg:h-[clamp(620px,calc(100svh-196px),800px)] lg:justify-between">
        {/* Upper open sky: badge, headline, subtitle, and CTAs */}
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center px-6 pt-8 pb-6 text-center sm:pt-10 lg:px-8 lg:pt-5 lg:pb-2">
          <StatusStamp tone="red" className="bg-cream/90">
            Across India
          </StatusStamp>

          <EditorialTextReveal
            as="h1"
            text="Local volunteer drives worth showing up for"
            textAlign="center"
            className="mt-2.5 max-w-[660px] text-balance text-[34px] leading-[1.04] sm:text-[44px] lg:text-[46px] xl:text-[50px]"
            delay={28}
            duration={0.58}
          />

          <p className="mt-2.5 max-w-[540px] text-balance text-[15px] leading-[1.45] text-ink-secondary sm:text-[16px]">
            Weekend cleanups, tutoring circles, food prep, and first aid desks
            across India — reserve a real seat in one step.
          </p>

          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3">
            <MagneticActionButton href="/projects" variant="primary">
              Browse projects
            </MagneticActionButton>
            <MagneticActionButton href="/organize" variant="secondary">
              List a drive
            </MagneticActionButton>
          </div>
        </div>

        {/* Mobile/tablet full-bleed illustration band (zero overlap on people) */}
        <div className="relative w-full overflow-hidden lg:hidden">
          <Image
            src="/images/cubbon-park-hero.jpg"
            alt="Volunteers in Bengaluru planting and watering young native saplings beneath bamboo and rain-tree branches"
            width={1248}
            height={832}
            priority
            sizes="100vw"
            className="h-auto w-full object-cover mix-blend-multiply"
          />
        </div>

        {/* Featured Cubbon Park Drive card anchored cleanly along bottom-left edge (clear of all figures) */}
        <div className="relative z-20 mx-auto w-full max-w-6xl px-4 pb-6 pt-2 sm:px-6 lg:mx-0 lg:max-w-none lg:px-6 lg:pb-5 lg:pt-0 xl:px-8">
          <Link
            href={`/projects/${encodeURIComponent(heroProject.project_id)}`}
            className="tactile-lift group flex w-full flex-col gap-3 rounded-[2px] border-[1.5px] border-prussian border-l-4 border-l-whale-red bg-[#EDEAE2]/96 p-4 shadow-[4px_4px_0_rgba(18,50,74,0.22)] backdrop-blur-[2px] hover:bg-card lg:max-w-[316px] xl:max-w-[336px]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusStamp tone="neutral">{heroProject.cause}</StatusStamp>
                <StatusStamp tone={slotStamp.tone === "low" ? "red" : "blue"}>
                  {slotStamp.label}
                </StatusStamp>
              </div>
              <ArrowRight
                size={15}
                weight="regular"
                className="shrink-0 text-prussian transition-transform duration-[150ms] group-hover:translate-x-0.5 group-hover:text-whale-red-text"
                aria-hidden="true"
              />
            </div>

            <div>
              <h2 className="font-serif text-[22px] font-normal leading-tight tracking-[-0.015em] text-prussian transition-colors duration-[150ms] group-hover:text-whale-red-text">
                {heroProject.title}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] text-ink-secondary">
                <span className="inline-flex items-center gap-1">
                  <MapPin
                    size={13}
                    weight="regular"
                    className="shrink-0 text-ink-muted"
                    aria-hidden="true"
                  />
                  {heroProject.city}, {heroProject.state}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <CalendarBlank
                    size={13}
                    weight="regular"
                    className="shrink-0 text-ink-muted"
                    aria-hidden="true"
                  />
                  {formatIndianDate(heroProject.date_iso)}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.05em] text-ink-muted tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} weight="regular" aria-hidden="true" />
                  {heroProject.time_window}
                </span>
                <span>
                  {heroProject.filled_slots}/{heroProject.total_slots} filled
                </span>
              </div>
              <div
                className="mt-2 h-[4px] w-full overflow-hidden rounded-[1px] bg-recessed"
                aria-hidden="true"
              >
                <div
                  className="h-full bg-whale-red"
                  style={{ width: `${fillPercent}%` }}
                />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
