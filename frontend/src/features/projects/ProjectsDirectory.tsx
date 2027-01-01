"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowsClockwise, MagnifyingGlass, X } from "@phosphor-icons/react";
import { ProjectCardSkeletonGrid } from "@/components/EditorialSkeleton";
import { HairlineInput, HairlineSelect } from "@/components/HairlineInput";
import { MagneticActionButton } from "@/components/MagneticActionButton";
import { NoticeBanner } from "@/components/NoticeBanner";
import { StatusStamp } from "@/components/StatusStamp";
import { ProjectCard } from "@/features/projects/ProjectCard";
import { ApiError, apiFetch } from "@/lib/api-client";
import { CAUSES, INDIAN_STATES } from "@/lib/constants";
import type { Project, ProjectListResponse } from "@/lib/types";

export function ProjectsDirectory() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [queryInput, setQueryInput] = useState(searchParams.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(
    searchParams.get("q") ?? ""
  );
  const [city, setCity] = useState(searchParams.get("city") ?? "");
  const [stateFilter, setStateFilter] = useState(
    searchParams.get("state") ?? ""
  );
  const [cause, setCause] = useState(searchParams.get("cause") ?? "");

  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [cityOptions, setCityOptions] = useState<string[]>([]);
  const [stateOptions, setStateOptions] = useState<string[]>([
    ...INDIAN_STATES,
  ]);
  const [causeOptions, setCauseOptions] = useState<string[]>([...CAUSES]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Sync URL query params into local state only when changed externally
  useEffect(() => {
    const urlQ = searchParams.get("q") ?? "";
    const urlCity = searchParams.get("city") ?? "";
    const urlState = searchParams.get("state") ?? "";
    const urlCause = searchParams.get("cause") ?? "";
    setDebouncedQuery((prev) => {
      if (prev !== urlQ) {
        setQueryInput(urlQ);
        return urlQ;
      }
      return prev;
    });
    setCity((prev) => (prev !== urlCity ? urlCity : prev));
    setStateFilter((prev) => (prev !== urlState ? urlState : prev));
    setCause((prev) => (prev !== urlCause ? urlCause : prev));
  }, [searchParams]);

  // Debounce text search before hitting API / updating URL
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(queryInput.trim());
    }, 260);
    return () => window.clearTimeout(timer);
  }, [queryInput]);

  // Push active filter state to URL for shareable deep links
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (city) params.set("city", city);
    if (stateFilter) params.set("state", stateFilter);
    if (cause) params.set("cause", cause);

    const nextQs = params.toString();
    const currentQs = searchParams.toString();
    if (nextQs !== currentQs) {
      router.replace(nextQs ? `/projects?${nextQs}` : "/projects", {
        scroll: false,
      });
    }
  }, [debouncedQuery, city, stateFilter, cause, router, searchParams]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (debouncedQuery) params.set("q", debouncedQuery);
      if (city) params.set("city", city);
      if (stateFilter) params.set("state", stateFilter);
      if (cause) params.set("cause", cause);
      params.set("limit", "50");

      try {
        const data = await apiFetch<ProjectListResponse>(
          `/api/projects?${params.toString()}`,
          { signal: controller.signal, cache: "no-store" }
        );
        if (!active) return;
        setProjects(data.items);
        setTotal(data.total);
        if (data.cities.length > 0) {
          setCityOptions((prev) =>
            Array.from(new Set([...prev, ...data.cities])).sort()
          );
        }
        if (data.states.length > 0) {
          setStateOptions(data.states);
        }
        if (data.causes.length > 0) {
          setCauseOptions(data.causes);
        }
      } catch (err) {
        if (!active || (err instanceof DOMException && err.name === "AbortError")) {
          return;
        }
        if (err instanceof ApiError) {
          setError(err.detail);
        } else {
          setError(
            "Unable to load volunteer drives right now. Confirm the backend server is running on port 8001."
          );
        }
        setProjects([]);
        setTotal(0);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedQuery, city, stateFilter, cause, reloadKey]);

  const hasFilters = Boolean(queryInput.trim() || city || stateFilter || cause);

  const clearFilters = useCallback(() => {
    setQueryInput("");
    setDebouncedQuery("");
    setCity("");
    setStateFilter("");
    setCause("");
  }, []);

  const allCityChoices = city && !cityOptions.includes(city)
    ? [...cityOptions, city].sort()
    : cityOptions;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:px-8 md:py-16">
      <header className="mb-10 flex flex-col gap-5 border-b border-hairline pb-8 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl space-y-3">
          <StatusStamp tone="neutral">Open Directory</StatusStamp>
          <h1 className="font-serif text-[40px] font-normal leading-[1.08] tracking-[-0.025em] text-prussian md:text-[50px]">
            Local volunteer drives
          </h1>
          <p className="text-[16px] leading-relaxed text-ink-secondary">
            Filter scheduled community projects by city, state, or cause. Seat
            counts update directly from verified organizer rosters.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start md:self-end">
          <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-ink-muted tabular-nums">
            {loading ? "Loading..." : `${total} ${total === 1 ? "drive" : "drives"}`}
          </span>
        </div>
      </header>

      <section
        aria-label="Filter volunteer drives"
        className="mb-10 rounded-[4px] border border-hairline bg-paper p-5 md:p-6"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12 lg:items-end">
          <div className="relative lg:col-span-4">
            <HairlineInput
              label="Search"
              name="q"
              type="search"
              placeholder="Title, venue, or skill"
              value={queryInput}
              onChange={(event) => setQueryInput(event.target.value)}
              className="pl-10"
            />
            <MagnifyingGlass
              size={18}
              weight="regular"
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-[36px] text-ink-muted"
            />
          </div>

          <div className="lg:col-span-3">
            <HairlineSelect
              label="City"
              name="city"
              value={city}
              onChange={(event) => setCity(event.target.value)}
            >
              <option value="">All cities</option>
              {allCityChoices.map((cityName) => (
                <option key={cityName} value={cityName}>
                  {cityName}
                </option>
              ))}
            </HairlineSelect>
          </div>

          <div className="lg:col-span-2">
            <HairlineSelect
              label="State"
              name="state"
              value={stateFilter}
              onChange={(event) => setStateFilter(event.target.value)}
            >
              <option value="">All states</option>
              {stateOptions.map((stateName) => (
                <option key={stateName} value={stateName}>
                  {stateName}
                </option>
              ))}
            </HairlineSelect>
          </div>

          <div className="lg:col-span-2">
            <HairlineSelect
              label="Cause"
              name="cause"
              value={cause}
              onChange={(event) => setCause(event.target.value)}
            >
              <option value="">All causes</option>
              {causeOptions.map((causeName) => (
                <option key={causeName} value={causeName}>
                  {causeName}
                </option>
              ))}
            </HairlineSelect>
          </div>

          <div className="lg:col-span-1">
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters}
              aria-label="Clear filters"
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border border-hairline bg-card px-3 text-sm text-prussian transition-[border-color,background-color,transform] duration-[150ms] ease-[var(--ease-out)] hover:border-prussian hover:bg-cream-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <X size={16} weight="regular" aria-hidden="true" />
              <span className="lg:hidden">Clear filters</span>
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="mb-8 space-y-4">
          <NoticeBanner tone="error" message={error} />
          <MagneticActionButton
            variant="secondary"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <ArrowsClockwise size={18} weight="regular" aria-hidden="true" />
            <span>Retry</span>
          </MagneticActionButton>
        </div>
      )}

      {loading ? (
        <ProjectCardSkeletonGrid count={6} />
      ) : !error && projects.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-[4px] border border-hairline bg-paper p-8 md:p-10">
          <h2 className="font-serif text-[26px] font-normal text-prussian">
            No matching drives found
          </h2>
          <p className="max-w-lg text-[15px] leading-relaxed text-ink-secondary">
            {hasFilters
              ? "Try removing a filter or broadening your search term to see open volunteer drives."
              : "There are no published volunteer drives listed right now."}
          </p>
          {hasFilters && (
            <MagneticActionButton variant="secondary" onClick={clearFilters}>
              Clear all filters
            </MagneticActionButton>
          )}
        </div>
      ) : (
        <section aria-labelledby="projects-results-heading">
          <h2 id="projects-results-heading" className="sr-only">
            Matching volunteer drives
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard key={project.project_id} project={project} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
