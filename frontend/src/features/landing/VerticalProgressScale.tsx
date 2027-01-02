"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useLenis } from "@/features/landing/LandingScrollShell";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const INDEX_SECTIONS = [
  { id: "section-hero", tick: "01", label: "Hero" },
  { id: "section-featured", tick: "02", label: "Featured" },
  { id: "section-how", tick: "03", label: "How it works" },
  { id: "site-footer", tick: "04", label: "Footer" },
] as const;

export function VerticalProgressScale() {
  const scaleRef = useRef<HTMLElement>(null);
  const lenis = useLenis();
  const [activeId, setActiveId] = useState<string>(INDEX_SECTIONS[0].id);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".progress-fill-bar",
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: document.documentElement,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.25,
            },
          }
        );
      });
    },
    { scope: scaleRef }
  );

  useEffect(() => {
    const updateActive = () => {
      const scrollBottom = window.innerHeight + window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      if (scrollBottom >= docHeight - 60) {
        setActiveId("site-footer");
        return;
      }

      const threshold = window.innerHeight * 0.35;
      let current: string = INDEX_SECTIONS[0].id;
      for (const section of INDEX_SECTIONS) {
        const el = document.getElementById(section.id);
        if (el && el.getBoundingClientRect().top <= threshold) {
          current = section.id;
        }
      }
      setActiveId(current);
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  function scrollToSection(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    setActiveId(id);

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (lenis && !prefersReduced) {
      lenis.scrollTo(el, { offset: id === "site-footer" ? 0 : -64, duration: 0.9 });
      return;
    }

    el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  }

  return (
    <aside
      ref={scaleRef}
      aria-label="Page section index"
      className="fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-3 rounded-[2px] border border-prussian/25 bg-cream/92 px-2 py-3 backdrop-blur-sm xl:flex"
    >
      <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">
        Index
      </span>
      <div className="relative h-32 w-[1.5px] bg-prussian/20" aria-hidden="true">
        <div
          className="progress-fill-bar absolute inset-x-0 top-0 h-full origin-top bg-whale-red"
          style={{ transform: "scaleY(0)" }}
        />
      </div>
      <nav aria-label="Jump to section" className="flex flex-col items-center gap-1">
        {INDEX_SECTIONS.map((section) => {
          const isActive = activeId === section.id;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => scrollToSection(section.id)}
              aria-current={isActive ? "true" : undefined}
              aria-label={`Jump to ${section.label}`}
              className={`group relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] font-mono text-[10px] tabular-nums transition-[background-color,color,border-color,transform] duration-[150ms] ease-[var(--ease-out)] active:scale-[0.95] ${
                isActive
                  ? "border border-whale-red bg-whale-red font-medium text-on-accent"
                  : "border border-transparent text-ink-secondary hover:border-prussian/35 hover:bg-recessed hover:text-prussian"
              }`}
            >
              <span>{section.tick}</span>
              <span
                role="tooltip"
                className="pointer-events-none absolute right-full mr-2.5 whitespace-nowrap rounded-[2px] border border-prussian/30 bg-prussian px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-on-dark opacity-0 transition-[opacity,transform] duration-[150ms] ease-[var(--ease-out)] translate-x-1 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
              >
                {section.tick} {section.label}
              </span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
