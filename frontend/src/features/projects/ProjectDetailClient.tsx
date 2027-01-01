"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarBlank,
  Clock,
  MapPin,
  Users,
} from "@phosphor-icons/react";
import { HairlineTextarea } from "@/components/HairlineInput";
import { MagneticActionButton } from "@/components/MagneticActionButton";
import { NoticeBanner } from "@/components/NoticeBanner";
import { StatusStamp, type StampTone } from "@/components/StatusStamp";
import { useAuth } from "@/features/auth/AuthProvider";
import { ApiError, apiFetch } from "@/lib/api-client";
import { formatIndianDate, getSlotStamp } from "@/lib/constants";
import type { Application, ApplicationStatus, Project } from "@/lib/types";

const APPLICATION_STAMP_MAP: Record<
  ApplicationStatus,
  { label: string; tone: StampTone }
> = {
  applied: { label: "Applied", tone: "blue" },
  accepted: { label: "Accepted", tone: "solid-blue" },
  waitlisted: { label: "Waitlisted", tone: "neutral" },
  declined: { label: "Declined", tone: "red" },
  withdrawn: { label: "Withdrawn", tone: "neutral" },
};

const VALID_ID_RE = /^[a-zA-Z0-9_-]{4,64}$/;

export function ProjectDetailClient({ projectId }: { projectId: string }) {
  const { user, loading: authLoading, refreshUser } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [application, setApplication] = useState<Application | null>(null);
  const [applicationCheckError, setApplicationCheckError] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const submitLockRef = useRef(false);

  const loadProject = useCallback(
    async (signal?: AbortSignal) => {
      if (!VALID_ID_RE.test(projectId)) {
        setProject(null);
        setNotFoundError(true);
        setLoading(false);
        return;
      }

      setLoadError(null);
      setNotFoundError(false);
      try {
        const data = await apiFetch<Project>(
          `/api/projects/${encodeURIComponent(projectId)}`,
          { cache: "no-store", signal }
        );
        if (signal?.aborted) return;
        setProject(data);
      } catch (error) {
        if (
          signal?.aborted ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          setProject(null);
          setNotFoundError(true);
        } else if (error instanceof ApiError) {
          setLoadError(error.detail);
        } else {
          setLoadError(
            "Could not load this drive. Check that the backend server is running."
          );
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [projectId]
  );

  const loadMyApplication = useCallback(
    async (signal?: AbortSignal) => {
      if (!user) {
        setApplication(null);
        setApplicationCheckError(null);
        return;
      }
      setApplicationCheckError(null);
      try {
        const items = await apiFetch<Application[]>("/api/applications/me", {
          cache: "no-store",
          signal,
        });
        if (signal?.aborted) return;
        const match = items.find((item) => item.project_id === projectId) ?? null;
        setApplication(match);
      } catch (error) {
        if (
          signal?.aborted ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          setApplication(null);
          await refreshUser();
          return;
        }
        setApplicationCheckError(
          error instanceof ApiError
            ? `Could not confirm your existing application status: ${error.detail}`
            : "Could not confirm your existing application status."
        );
      }
    },
    [projectId, user, refreshUser]
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setProject(null);
    setApplication(null);
    setApplicationCheckError(null);
    setActionError(null);
    setActionSuccess(null);
    setConfirmWithdraw(false);
    setNote("");
    void loadProject(controller.signal);
    return () => {
      controller.abort();
    };
  }, [loadProject]);

  useEffect(() => {
    if (authLoading) return;
    const controller = new AbortController();
    void loadMyApplication(controller.signal);
    return () => {
      controller.abort();
    };
  }, [authLoading, loadMyApplication]);

  async function handleApply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!project || submitLockRef.current) return;

    setActionError(null);
    setActionSuccess(null);
    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const created = await apiFetch<Application>("/api/applications", {
        method: "POST",
        body: JSON.stringify({
          project_id: project.project_id,
          note: note.trim(),
          website,
        }),
      });
      setApplication(created);
      setApplicationCheckError(null);
      setNote("");
      setActionSuccess(
        "Your application is recorded. You can review or withdraw it anytime."
      );
      await loadProject();
    } catch (error) {
      if (error instanceof ApiError) {
        setActionError(error.detail);
      } else {
        setActionError("Could not submit your application. Please try again.");
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleWithdraw() {
    if (!project || submitLockRef.current) return;
    setActionError(null);
    setActionSuccess(null);
    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const updated = await apiFetch<Application>(
        `/api/applications/${encodeURIComponent(project.project_id)}/withdraw`,
        { method: "POST" }
      );
      setApplication(updated);
      setConfirmWithdraw(false);
      setActionSuccess(
        "Application withdrawn. Your seat has been returned to the open roster."
      );
      await loadProject();
    } catch (error) {
      if (error instanceof ApiError) {
        setActionError(error.detail);
      } else {
        setActionError("Could not withdraw your application. Please try again.");
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-12 md:px-8 md:py-16">
        <div className="space-y-6">
          <div className="editorial-skeleton h-5 w-32 rounded-[2px]" />
          <div className="editorial-skeleton h-14 w-3/4 rounded-[2px]" />
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="editorial-skeleton h-80 rounded-[4px] lg:col-span-8" />
            <div className="editorial-skeleton h-64 rounded-[4px] lg:col-span-4" />
          </div>
        </div>
      </div>
    );
  }

  if (notFoundError || (!project && !loadError)) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 md:px-8">
        <div className="space-y-5 rounded-[4px] border border-hairline bg-paper p-8">
          <StatusStamp tone="neutral">404</StatusStamp>
          <h1 className="font-serif text-[34px] font-normal leading-[1.12] text-prussian">
            Drive not found
          </h1>
          <p className="text-[16px] leading-relaxed text-ink-secondary">
            This volunteer drive may have been archived or the link may be
            incorrect.
          </p>
          <MagneticActionButton href="/projects" variant="secondary">
            <ArrowLeft size={16} weight="regular" aria-hidden="true" />
            <span>Back to projects</span>
          </MagneticActionButton>
        </div>
      </div>
    );
  }

  if (loadError || !project) {
    return (
      <div className="mx-auto max-w-3xl space-y-5 px-6 py-20 md:px-8">
        <NoticeBanner tone="error" message={loadError ?? "Drive unavailable."} />
        <MagneticActionButton href="/projects" variant="secondary">
          <ArrowLeft size={16} weight="regular" aria-hidden="true" />
          <span>Back to projects</span>
        </MagneticActionButton>
      </div>
    );
  }

  const slotStamp = getSlotStamp(project.open_slots, project.total_slots);
  const slotTone: StampTone =
    slotStamp.tone === "full"
      ? "neutral"
      : slotStamp.tone === "low"
        ? "red"
        : "blue";
  const fillPercent =
    project.total_slots > 0
      ? Math.min(100, Math.round((project.filled_slots / project.total_slots) * 100))
      : 0;
  const isArchived = project.status === "archived";
  const isFull = project.open_slots <= 0;
  const hasActiveApplication =
    application &&
    (application.status === "applied" ||
      application.status === "accepted" ||
      application.status === "waitlisted");
  const isDeclined = application?.status === "declined";
  const isWithdrawn = application?.status === "withdrawn";
  const loginHref = `/login?next=${encodeURIComponent(`/projects/${project.project_id}`)}`;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 md:px-8 md:py-14">
      <Link
        href="/projects"
        className="mb-8 inline-flex min-h-[44px] items-center gap-2 font-mono text-[12px] uppercase tracking-[0.06em] text-ink-secondary transition-colors duration-[150ms] hover:text-prussian"
      >
        <ArrowLeft size={16} weight="regular" aria-hidden="true" />
        <span>All projects</span>
      </Link>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        <article className="space-y-8 lg:col-span-8">
          <header className="space-y-5 border-b border-hairline pb-8">
            <div className="flex flex-wrap items-center gap-2">
              <StatusStamp tone="neutral">{project.cause}</StatusStamp>
              {isArchived ? (
                <StatusStamp tone="red">Archived</StatusStamp>
              ) : (
                <StatusStamp tone={slotTone}>{slotStamp.label}</StatusStamp>
              )}
              {project.featured && (
                <StatusStamp tone="blue">Featured</StatusStamp>
              )}
            </div>

            <h1 className="font-serif text-[36px] font-normal leading-[1.1] tracking-[-0.025em] text-prussian md:text-[48px]">
              {project.title}
            </h1>

            <p className="max-w-2xl text-[18px] leading-relaxed text-ink-secondary">
              {project.summary}
            </p>
          </header>

          <dl className="grid grid-cols-1 gap-5 border-b border-hairline pb-8 sm:grid-cols-2">
            <div className="space-y-1">
              <dt className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                <CalendarBlank size={15} weight="regular" aria-hidden="true" />
                <span>Date</span>
              </dt>
              <dd className="text-[16px] text-prussian tabular-nums">
                {formatIndianDate(project.date_iso)}
              </dd>
            </div>

            <div className="space-y-1">
              <dt className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                <Clock size={15} weight="regular" aria-hidden="true" />
                <span>Schedule</span>
              </dt>
              <dd className="text-[16px] text-prussian tabular-nums">
                {project.time_window}
              </dd>
            </div>

            <div className="space-y-1">
              <dt className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                <MapPin size={15} weight="regular" aria-hidden="true" />
                <span>Venue</span>
              </dt>
              <dd className="text-[16px] text-prussian">
                {project.venue}
                <span className="block text-sm text-ink-secondary">
                  {project.city}, {project.state}
                </span>
              </dd>
            </div>

            <div className="space-y-1">
              <dt className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                <Users size={15} weight="regular" aria-hidden="true" />
                <span>Organizer</span>
              </dt>
              <dd className="text-[16px] text-prussian">
                {project.organizer_name}
              </dd>
            </div>
          </dl>

          <section className="space-y-4">
            <h2 className="font-serif text-[26px] font-normal tracking-[-0.015em] text-prussian">
              About this drive
            </h2>
            <p className="whitespace-pre-line text-[16px] leading-[1.7] text-ink-secondary">
              {project.description}
            </p>
          </section>

          {project.skills.length > 0 && (
            <section className="space-y-3 border-t border-hairline pt-6">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                Helpful skills
              </h2>
              <div className="flex flex-wrap gap-2">
                {project.skills.map((skill) => (
                  <StatusStamp key={skill} tone="neutral">
                    {skill}
                  </StatusStamp>
                ))}
              </div>
            </section>
          )}
        </article>

        <aside className="rounded-[4px] border border-hairline bg-paper p-6 lg:sticky lg:top-24 lg:col-span-4">
          <div className="space-y-5">
            <div className="space-y-2 border-b border-hairline pb-5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                  Capacity
                </span>
                <span className="font-mono text-[13px] text-prussian tabular-nums">
                  {project.filled_slots} / {project.total_slots} filled
                </span>
              </div>
              <div
                className="h-2 w-full rounded-[0px] border border-prussian/25 bg-card"
                role="progressbar"
                aria-valuenow={project.filled_slots}
                aria-valuemin={0}
                aria-valuemax={project.total_slots}
                aria-label="Drive seat capacity"
              >
                <div
                  className={`h-full transition-[width] duration-[260ms] ease-[var(--ease-out)] ${
                    slotStamp.tone === "low" || isFull
                      ? "bg-whale-red"
                      : "bg-prussian"
                  }`}
                  style={{ width: `${fillPercent}%` }}
                />
              </div>
              <p className="text-sm text-ink-secondary tabular-nums">
                {isFull
                  ? "All seats are currently filled."
                  : `${project.open_slots} ${project.open_slots === 1 ? "seat" : "seats"} available.`}
              </p>
            </div>

            {applicationCheckError && (
              <NoticeBanner tone="info" message={applicationCheckError} />
            )}
            {actionError && <NoticeBanner tone="error" message={actionError} />}
            {actionSuccess && (
              <NoticeBanner tone="success" message={actionSuccess} />
            )}

            {authLoading ? (
              <div className="editorial-skeleton h-28 w-full rounded-[2px]" />
            ) : !user ? (
              <div className="space-y-4">
                <p className="text-sm leading-relaxed text-ink-secondary">
                  Sign in with a volunteer or organizer account to apply for
                  this drive and track your seat status.
                </p>
                <MagneticActionButton
                  href={loginHref}
                  variant="primary"
                  fullWidth
                >
                  Sign in to apply
                </MagneticActionButton>
                <Link
                  href={`/signup?next=${encodeURIComponent(`/projects/${project.project_id}`)}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[2px] border border-prussian/35 px-4 text-sm font-medium text-prussian transition-[background-color,border-color,transform] duration-[150ms] hover:border-prussian hover:bg-cream-hover active:scale-[0.97]"
                >
                  Create an account
                </Link>
              </div>
            ) : hasActiveApplication && application ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                    Your status
                  </span>
                  <StatusStamp
                    tone={APPLICATION_STAMP_MAP[application.status].tone}
                  >
                    {APPLICATION_STAMP_MAP[application.status].label}
                  </StatusStamp>
                </div>

                {application.note && (
                  <div className="rounded-[2px] border border-hairline bg-card p-3">
                    <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted">
                      Your note
                    </p>
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {application.note}
                    </p>
                  </div>
                )}

                <Link
                  href="/applications"
                  className="inline-flex min-h-[40px] items-center text-sm font-medium text-prussian underline decoration-prussian/40 underline-offset-4 hover:decoration-whale-red"
                >
                  View all applications
                </Link>

                <div className="border-t border-hairline pt-4">
                  {confirmWithdraw ? (
                    <div className="space-y-3">
                      <p className="text-sm text-ink-secondary">
                        Withdraw your application and release this seat?
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleWithdraw}
                          disabled={submitting}
                          className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-[2px] border border-whale-red bg-whale-red px-3 text-sm font-medium text-on-accent transition-[background-color,transform] duration-[150ms] hover:bg-whale-red-hover active:scale-[0.97] disabled:opacity-60"
                        >
                          {submitting ? "Withdrawing..." : "Confirm withdraw"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmWithdraw(false)}
                          disabled={submitting}
                          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[2px] border border-hairline bg-card px-4 text-sm text-prussian hover:border-prussian"
                        >
                          Keep
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmWithdraw(true)}
                      className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[2px] border border-prussian/35 px-4 text-sm font-medium text-prussian transition-[background-color,border-color,transform] duration-[150ms] hover:border-whale-red hover:text-whale-red-text active:scale-[0.97]"
                    >
                      Withdraw application
                    </button>
                  )}
                </div>
              </div>
            ) : isDeclined ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                    Your status
                  </span>
                  <StatusStamp tone="red">Declined</StatusStamp>
                </div>
                <p className="text-sm leading-relaxed text-ink-secondary">
                  The organizer declined your previous application for this
                  drive. Browse other open projects in your city.
                </p>
                <MagneticActionButton href="/projects" variant="secondary" fullWidth>
                  Browse drives
                </MagneticActionButton>
              </div>
            ) : isArchived ? (
              <NoticeBanner
                tone="info"
                message="This drive has been archived and is no longer accepting applications."
              />
            ) : (
              <form onSubmit={handleApply} className="space-y-4">
                {isWithdrawn && (
                  <NoticeBanner
                    tone="info"
                    message="You previously withdrew from this drive. Submit below to apply again."
                  />
                )}

                <HairlineTextarea
                  label="Note for organizer (optional)"
                  name="note"
                  rows={3}
                  maxLength={400}
                  placeholder="Share relevant experience or when you can arrive."
                  hint={`${note.length} / 400 characters`}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  disabled={isFull}
                />

                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="apply-website">Website</label>
                  <input
                    id="apply-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(event) => setWebsite(event.target.value)}
                  />
                </div>

                <MagneticActionButton
                  type="submit"
                  variant="primary"
                  fullWidth
                  disabled={submitting || isFull}
                >
                  {isFull
                    ? "Drive is full"
                    : submitting
                      ? "Submitting..."
                      : "Apply for this drive"}
                </MagneticActionButton>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
