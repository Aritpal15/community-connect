import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { MagneticActionButton } from "@/components/MagneticActionButton";
import { HorizontalProjectStrip } from "@/features/landing/HorizontalProjectStrip";
import { LandingScrollShell } from "@/features/landing/LandingScrollShell";
import { ParallaxHeroScene } from "@/features/landing/ParallaxHeroScene";
import { VerticalProgressScale } from "@/features/landing/VerticalProgressScale";
import { SEEDED_CITIES, type LandingSummaryData } from "@/features/landing/landing-data";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Pick a drive near you",
    body: "Filter by city, state, or cause to see the exact venue, reporting time, and open seat count.",
  },
  {
    step: "02",
    title: "Reserve one seat",
    body: "Submit your note directly to the organizer. Each application locks a real seat so groups never overbook.",
  },
  {
    step: "03",
    title: "Track updates in one ledger",
    body: "Check whether you are applied, accepted, or waitlisted, or withdraw early to free the spot for someone else.",
  },
] as const;

export function LandingPage({ data }: { data: LandingSummaryData }) {
  return (
    <LandingScrollShell>
      <VerticalProgressScale />

      <ParallaxHeroScene heroProject={data.heroProject} />

      <section
        id="section-stats"
        aria-label="Directory summary"
        className="relative z-20 border-t-2 border-prussian border-b-[2px] border-b-whale-red bg-prussian text-on-dark shadow-[0_-6px_22px_rgba(18,50,74,0.16)]"
      >
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-hairline-on-dark px-6 md:grid-cols-3 md:divide-x md:divide-y-0 md:px-8">
          <div className="flex flex-col gap-1 py-5 md:py-5 md:pr-8">
            <span className="h-[2px] w-9 bg-whale-red" aria-hidden="true" />
            <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-on-dark-muted">
              Active drives
            </span>
            <AnimatedCounter
              to={data.totalProjects}
              duration={0.6}
              className="font-serif text-[42px] font-normal leading-none text-on-dark md:text-[46px]"
            />
            <span className="text-[13px] text-on-dark-muted">
              Published across open schedules
            </span>
          </div>
          <div className="flex flex-col gap-1 py-5 md:px-8 md:py-5">
            <span className="h-[2px] w-9 bg-whale-red" aria-hidden="true" />
            <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-on-dark-muted">
              Cities covered
            </span>
            <AnimatedCounter
              to={data.cityCount}
              duration={0.6}
              className="font-serif text-[42px] font-normal leading-none text-on-dark md:text-[46px]"
            />
            <span className="text-[13px] text-on-dark-muted">
              Local schedules open for sign-up
            </span>
          </div>
          <div className="flex flex-col gap-1 py-5 md:py-5 md:pl-8">
            <span className="h-[2px] w-9 bg-whale-red" aria-hidden="true" />
            <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-on-dark-muted">
              Volunteer causes
            </span>
            <AnimatedCounter
              to={data.causeCount}
              duration={0.6}
              className="font-serif text-[42px] font-normal leading-none text-on-dark md:text-[46px]"
            />
            <span className="text-[13px] text-on-dark-muted">
              Teaching, trees, food, animals, first aid
            </span>
          </div>
        </div>
      </section>

      <HorizontalProjectStrip projects={data.featuredProjects} />

      <section
        aria-labelledby="cities-heading"
        className="border-b-[1.5px] border-prussian/25 bg-cream py-16 md:py-20"
      >
        <div className="mx-auto max-w-6xl px-6 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2
              id="cities-heading"
              className="font-serif text-[32px] font-normal tracking-[-0.02em] text-prussian md:text-[38px]"
            >
              Browse by city
            </h2>
            <p className="max-w-sm text-[15px] text-ink-secondary">
              Start with your home city to see upcoming morning and weekend
              sessions.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 border-l-[1.5px] border-t-[1.5px] border-prussian/45 sm:grid-cols-2 lg:grid-cols-3">
            {SEEDED_CITIES.map(({ city, state }) => (
              <Link
                key={city}
                href={`/projects?city=${encodeURIComponent(city)}`}
                className="group flex min-h-[92px] items-center justify-between border-b-[1.5px] border-r-[1.5px] border-prussian/45 bg-elevated px-6 py-5 transition-[background-color] duration-[150ms] ease-[var(--ease-out)] hover:bg-card"
              >
                <div>
                  <span className="block font-serif text-2xl font-normal text-prussian transition-colors duration-[150ms] group-hover:text-whale-red-text">
                    {city}
                  </span>
                  <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                    {state}
                  </span>
                </div>
                <ArrowRight
                  size={18}
                  weight="regular"
                  className="text-ink-muted transition-transform duration-[150ms] ease-[var(--ease-out)] group-hover:translate-x-1 group-hover:text-whale-red-text"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section
        id="section-how"
        aria-labelledby="how-heading"
        className="scroll-mt-16 border-b-[1.5px] border-prussian/25 bg-elevated py-16 md:py-20"
      >
        <div className="mx-auto max-w-6xl px-6 md:px-8">
          <h2
            id="how-heading"
            className="font-serif text-[32px] font-normal tracking-[-0.02em] text-prussian md:text-[38px]"
          >
            How joining works
          </h2>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col gap-3 border-t-[1.5px] border-prussian pt-5"
              >
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-whale-red-text tabular-nums">
                  Step {item.step}
                </span>
                <h3 className="font-serif text-2xl font-normal text-prussian">
                  {item.title}
                </h3>
                <p className="text-[15px] leading-relaxed text-ink-secondary">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Organizer call to action" className="bg-cream py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-6 md:px-8">
          <div className="flex flex-col items-start justify-between gap-6 rounded-[2px] border-[1.5px] border-prussian border-l-4 border-l-whale-red bg-recessed p-8 shadow-[4px_4px_0_rgba(18,50,74,0.14)] md:flex-row md:items-center md:p-10">
            <div className="max-w-xl space-y-2">
              <h2 className="font-serif text-[30px] font-normal leading-tight tracking-[-0.02em] text-prussian">
                Running a neighbourhood drive soon?
              </h2>
              <p className="text-[16px] leading-relaxed text-ink-secondary">
                Create an organizer account. Once verified, you can publish dates,
                cap headcount, and review volunteer sign-ups in one ledger.
              </p>
            </div>
            <MagneticActionButton href="/signup?role=organizer" variant="primary">
              Create organizer account
            </MagneticActionButton>
          </div>
        </div>
      </section>
    </LandingScrollShell>
  );
}
