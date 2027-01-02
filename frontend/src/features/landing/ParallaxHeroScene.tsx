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

      {/* Desktop full-bleed edge-to-edge hero illustration anchored below upper open sky */}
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
          className="absolute left-1/2 bottom-[-16%] h-auto w-full min-w-[1180px] max-w-[1680px] -translate-x-1/2 mix-blend-multiply opacity-[0.95] xl:bottom-[-19%]"
          style={{
            maskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 14%, black 32%, black 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 14%, black 32%, black 100%)",
          }}
        />
      </div>

      {/* Subtle top scrim guaranteeing crisp AA contrast for centered headline typography */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 hidden h-[56%] lg:block"
        style={{
          background:
            "linear-gradient(180deg, rgba(230,226,217,0.98) 0%, rgba(230,226,217,0.94) 56%, rgba(230,226,217,0.56) 80%, rgba(230,226,217,0) 100%)",
        }}
        aria-hidden="true"
      />

      {/* Subtle bottom horizon edge gradient behind anchored card */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[112px] lg:block"
        style={{
          background:
            "linear-gradient(180deg, rgba(18,50,74,0) 0%, rgba(18,50,74,0.10) 65%, rgba(18,50,74,0.22) 100%)",
        }}
        aria-hidden="true"
      />

      {/* Desktop staged hero canvas + Mobile stacked full-bleed layout */}
      <div className="relative z-10 flex flex-col lg:min-h-[676px] lg:justify-between xl:min-h-[684px]">
        {/* Upper open sky: headline, subtitle, and CTAs */}
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center px-6 pt-10 pb-8 text-center sm:pt-12 lg:px-8 lg:pt-6 lg:pb-0">
          <StatusStamp tone="red" className="bg-cream/90">
            Six Indian Cities
          </StatusStamp>

          <EditorialTextReveal
            as="h1"
            text="Local volunteer drives worth showing up for"
            textAlign="center"
            className="mt-3 max-w-[660px] text-balance text-[36px] leading-[1.04] sm:text-[46px] lg:text-[50px]"
            delay={28}
            duration={0.58}
          />

          <p className="mt-3 max-w-[540px] text-balance text-[15.5px] leading-[1.48] text-ink-secondary sm:text-[16.5px]">
            Weekend cleanups, tutoring circles, food prep, and first aid desks
            across India — reserve a real seat in one step.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3.5">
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
        <div className="relative z-20 mx-auto w-full max-w-6xl px-4 pb-6 pt-2 sm:px-6 lg:mx-0 lg:max-w-none lg:px-8 lg:pb-5 lg:pt-0">
          <Link
            href={`/projects/${encodeURIComponent(heroProject.project_id)}`}
            className="tactile-lift group flex w-full flex-col gap-3 rounded-[2px] border-[1.5px] border-prussian border-l-4 border-l-whale-red bg-[#EDEAE2]/96 p-4 shadow-[4px_4px_0_rgba(18,50,74,0.22)] backdrop-blur-[2px] hover:bg-card lg:max-w-[336px]"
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
