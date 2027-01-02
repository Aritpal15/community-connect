"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CalendarBlank, MapPin, Plus, Users } from "@phosphor-icons/react";
import { LedgerRowSkeleton } from "@/components/EditorialSkeleton";
import { LedgerTabs, type LedgerTabItem } from "@/components/LedgerTabs";
import { MagneticActionButton } from "@/components/MagneticActionButton";
import { NoticeBanner } from "@/components/NoticeBanner";
import { StatusStamp } from "@/components/StatusStamp";
import { useAuth } from "@/features/auth/AuthProvider";
import { ApplicantsDrawer } from "@/features/organize/ApplicantsDrawer";
import { ProjectEditorDrawer } from "@/features/organize/ProjectEditorDrawer";
import { ApiError, apiFetch } from "@/lib/api-client";
import { formatIndianDate } from "@/lib/constants";
import type { Project } from "@/lib/types";

type StatusTab = "all" | "published" | "archived";

export function OrganizeConsole() {
  const { user, loading: authLoading, authError, refreshUser } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<StatusTab>("all");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [applicantsProject, setApplicantsProject] = useState<Project | null>(
    null
  );
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const busyLockRef = useRef(false);
  const loadSeqRef = useRef(0);
  const loadAbortRef = useRef<AbortController | null>(null);

  const canOrganize =
    user?.role === "admin" ||
    (user?.role === "organizer" && user.organizer_status === "verified");

  const loadMyProjects = useCallback(async () => {
    const seq = (loadSeqRef.current += 1);
    loadAbortRef.current?.abort();
    const controller = new AbortController();
    loadAbortRef.current = controller;

    if (!canOrganize) {
      setProjects([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const items = await apiFetch<Project[]>("/api/projects/mine", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (controller.signal.aborted || loadSeqRef.current !== seq) return;
      setProjects(items);
      setApplicantsProject((current) =>
        current
          ? (items.find((item) => item.project_id === current.project_id) ??
            current)
          : null
      );
    } catch (err) {
      if (
        controller.signal.aborted ||
        loadSeqRef.current !== seq ||
        (err instanceof DOMException && err.name === "AbortError")
      ) {
        return;
      }
      if (err instanceof ApiError && err.status === 401) {
        await refreshUser();
        return;
      }
      setError(
        err instanceof ApiError
          ? err.detail
          : "Could not load your volunteer drives."
      );
    } finally {
      if (loadSeqRef.current === seq) {
        setLoading(false);
      }
    }
  }, [canOrganize, refreshUser]);

  useEffect(() => {
    if (authLoading) return;
    void loadMyProjects();
    return () => {
      loadAbortRef.current?.abort();
    };
  }, [authLoading, loadMyProjects]);

  function openCreate() {
    setEditingProject(null);
    setEditorOpen(true);
  }

  function openEdit(project: Project) {
    setEditingProject(project);
    setEditorOpen(true);
  }

  function handleSaved(saved: Project, mode: "create" | "edit") {
    setNotice(
      mode === "create"
        ? `Published "${saved.title}".`
        : `Saved changes to "${saved.title}".`
    );
    setProjects((prev) =>
      mode === "create"
        ? [saved, ...prev]
        : prev.map((item) =>
            item.project_id === saved.project_id ? saved : item
          )
    );
  }

  async function handleToggleStatus(
    project: Project,
    nextStatus: "published" | "archived"
  ) {
    if (busyLockRef.current) return;
    busyLockRef.current = true;
    setBusyId(project.project_id);
    setError(null);
    setNotice(null);
    try {
      const updated =
        nextStatus === "archived"
          ? await apiFetch<Project>(
              `/api/projects/${encodeURIComponent(project.project_id)}`,
              { method: "DELETE" }
            )
          : await apiFetch<Project>(
              `/api/projects/${encodeURIComponent(project.project_id)}`,
              {
                method: "PATCH",
                body: JSON.stringify({ status: "published" }),
              }
            );
      setProjects((prev) =>
        prev.map((item) =>
          item.project_id === project.project_id ? updated : item
        )
      );
      setConfirmArchiveId(null);
      setNotice(
        nextStatus === "archived"
          ? `Archived "${project.title}".`
          : `Republished "${project.title}".`
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.detail
          : "Could not update drive status."
      );
    } finally {
      busyLockRef.current = false;
      setBusyId(null);
    }
  }

  const counts = useMemo(() => {
    const published = projects.filter((p) => p.status === "published").length;
    const archived = projects.filter((p) => p.status === "archived").length;
    const filledSeats = projects.reduce((acc, p) => acc + p.filled_slots, 0);
    return { all: projects.length, published, archived, filledSeats };
  }, [projects]);

  const tabs: LedgerTabItem<StatusTab>[] = [
    { id: "all", label: "All drives", count: counts.all },
    { id: "published", label: "Published", count: counts.published },
    { id: "archived", label: "Archived", count: counts.archived },
  ];

  const filtered = useMemo(() => {
    if (activeTab === "all") return projects;
    return projects.filter((p) => p.status === activeTab);
  }, [projects, activeTab]);

  return (
    <div className="bg-cream">
      {/* Full-bleed Prussian Blue masthead wrapping console title and stat cards */}
      <header className="masthead-ledger-grid border-b-[2px] border-whale-red bg-prussian text-on-dark">
        <div className="mx-auto max-w-6xl px-6 pt-10 pb-8 md:px-8 md:pt-12 md:pb-10">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex w-fit items-center rounded-[2px] border border-on-dark/30 bg-[#E6E2D9]/10 px-2.5 py-1 font-mono text-[11px] uppercase leading-none tracking-[0.08em] text-cream">
                Organizer Console
              </span>
              <h1 className="font-serif text-[38px] font-normal leading-[1.06] tracking-[-0.025em] text-cream md:text-[48px]">
                Manage drives
              </h1>
              <p className="text-[16px] leading-relaxed text-on-dark-muted">
                Publish volunteer drives, adjust schedules or seat capacity, and
                review incoming applicant rosters.
              </p>
            </div>
            {canOrganize && (
              <MagneticActionButton variant="on-dark" onClick={openCreate}>
                <Plus size={18} weight="regular" aria-hidden="true" />
                <span>New drive</span>
              </MagneticActionButton>
            )}
          </div>

          {canOrganize && !authLoading && (
            <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
              {[
                { label: "Total drives", value: counts.all },
                { label: "Published", value: counts.published },
                { label: "Archived", value: counts.archived },
                { label: "Seats filled", value: counts.filledSeats },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-[2px] border border-on-dark/25 border-t-[2px] border-t-whale-red bg-[#E6E2D9]/[0.07] px-4 py-3.5"
                >
                  <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-on-dark-muted">
                    {stat.label}
                  </p>
                  <p className="mt-1.5 font-serif text-[34px] leading-none text-cream tabular-nums">
                    {loading ? "—" : stat.value}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-10 md:px-8 md:py-12">
        {authLoading ? (
          <LedgerRowSkeleton rows={4} />
        ) : !user && authError ? (
          <section className="space-y-5 rounded-[2px] border-[1.5px] border-prussian/40 bg-elevated p-8">
            <NoticeBanner tone="error" message={authError} />
            <MagneticActionButton
              variant="secondary"
              onClick={() => void refreshUser()}
            >
              Retry
            </MagneticActionButton>
          </section>
        ) : !user ? (
          <section className="space-y-5 rounded-[2px] border-[1.5px] border-prussian/40 bg-elevated p-8 md:p-10">
            <h2 className="font-serif text-[28px] font-normal text-prussian">
              Sign in with an organizer account
            </h2>
            <p className="max-w-lg text-[16px] leading-relaxed text-ink-secondary">
              Verified organizers can publish drives and review volunteer
              applications from this console.
            </p>
            <div className="flex flex-wrap gap-3">
              <MagneticActionButton
                href="/login?next=/organize"
                variant="primary"
              >
                Sign in
              </MagneticActionButton>
              <MagneticActionButton
                href="/signup?role=organizer"
                variant="secondary"
              >
                Register as organizer
              </MagneticActionButton>
            </div>
          </section>
        ) : user.role === "volunteer" ? (
          <section className="space-y-5 rounded-[2px] border-[1.5px] border-prussian/40 bg-elevated p-8 md:p-10">
            <StatusStamp tone="neutral">Volunteer Account</StatusStamp>
            <h2 className="font-serif text-[28px] font-normal text-prussian">
              Organizer access required
            </h2>
            <p className="max-w-lg text-[16px] leading-relaxed text-ink-secondary">
              Your current account is registered as a volunteer. To list community
              drives, create an organizer account for verification.
            </p>
            <MagneticActionButton href="/projects" variant="secondary">
              Browse open drives
            </MagneticActionButton>
          </section>
        ) : !canOrganize ? (
          <section className="space-y-5 rounded-[2px] border-[1.5px] border-prussian/40 bg-elevated p-8 md:p-10">
            <StatusStamp
              tone={user.organizer_status === "rejected" ? "red" : "neutral"}
            >
              {user.organizer_status === "rejected"
                ? "Verification declined"
                : "Pending review"}
            </StatusStamp>
            <h2 className="font-serif text-[28px] font-normal text-prussian">
              {user.organizer_status === "rejected"
                ? "Your organizer request was declined"
                : "Verification is still pending"}
            </h2>
            <p className="max-w-lg text-[16px] leading-relaxed text-ink-secondary">
              {user.organizer_status === "rejected"
                ? "You can still browse and join drives as a volunteer, or review your organization details in Settings."
                : "An administrator reviews each new organizer account before publishing opens. Check Settings for status updates."}
            </p>
            <MagneticActionButton href="/settings" variant="secondary">
              Open settings
            </MagneticActionButton>
          </section>
        ) : (
          <div className="space-y-6">
            {error && <NoticeBanner tone="error" message={error} />}
            {notice && <NoticeBanner tone="success" message={notice} />}

            <LedgerTabs<StatusTab>
              tabs={tabs}
              activeId={activeTab}
              onChange={setActiveTab}
              layoutId="organize-tab-rule"
              ariaLabel="Filter drives by status"
              variant="underline"
            />

            {loading ? (
              <LedgerRowSkeleton rows={4} />
            ) : filtered.length === 0 ? (
              <div className="space-y-4 rounded-[2px] border-[1.5px] border-prussian/40 bg-elevated p-8">
                <h2 className="font-serif text-[24px] font-normal text-prussian">
                  {projects.length === 0
                    ? "No drives published yet"
                    : "No drives in this status"}
                </h2>
                <p className="max-w-lg text-[15px] text-ink-secondary">
                  {projects.length === 0
                    ? "Create your first drive listing so volunteers in your city can sign up."
                    : "Switch tabs to inspect other drives."}
                </p>
                {projects.length === 0 && (
                  <MagneticActionButton variant="primary" onClick={openCreate}>
                    Publish first drive
                  </MagneticActionButton>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-prussian/25 overflow-hidden rounded-[2px] border-[1.5px] border-prussian/45">
                {filtered.map((project) => {
                  const isArchived = project.status === "archived";
                  const isModerated = Boolean(project.moderated_by_admin);
                  const isBusy = busyId === project.project_id;
                  const isConfirming = confirmArchiveId === project.project_id;

                  return (
                    <li
                      key={project.project_id}
                      className="flex flex-col gap-5 px-5 py-5 odd:bg-elevated even:bg-cream sm:px-6 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusStamp tone="neutral">{project.cause}</StatusStamp>
                          <StatusStamp
                            tone={isArchived ? "neutral" : "blue"}
                            popKey={project.status}
                          >
                            {isArchived ? "Archived" : "Published"}
                          </StatusStamp>
                          {isModerated && (
                            <StatusStamp tone="red">
                              Moderated by admin
                            </StatusStamp>
                          )}
                        </div>

                        <h2 className="font-serif text-[24px] font-normal leading-[1.2] text-prussian">
                          <Link
                            href={`/projects/${encodeURIComponent(project.project_id)}`}
                            className="transition-colors duration-[150ms] hover:text-whale-red-text"
                          >
                            {project.title}
                          </Link>
                        </h2>

                        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-secondary">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin
                              size={15}
                              weight="regular"
                              className="text-ink-muted"
                              aria-hidden="true"
                            />
                            {project.city}, {project.state}
                          </span>
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <CalendarBlank
                              size={15}
                              weight="regular"
                              className="text-ink-muted"
                              aria-hidden="true"
                            />
                            {formatIndianDate(project.date_iso)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-mono text-[12px] tabular-nums">
                            <Users
                              size={15}
                              weight="regular"
                              className="text-ink-muted"
                              aria-hidden="true"
                            />
                            {project.filled_slots} / {project.total_slots} filled
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setApplicantsProject(project)}
                          className="tactile-lift inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border-[1.5px] border-prussian bg-prussian px-3.5 text-sm font-medium text-cream hover:bg-ink-secondary"
                        >
                          Applicants
                        </button>

                        <button
                          type="button"
                          onClick={() => openEdit(project)}
                          disabled={isBusy}
                          className="tactile-lift inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border-[1.5px] border-prussian/40 bg-card px-3.5 text-sm text-prussian hover:border-prussian hover:bg-[#DAD4C7]/65 disabled:opacity-55"
                        >
                          Edit
                        </button>

                        {isArchived ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleStatus(project, "published")
                            }
                            disabled={
                              isBusy || (isModerated && user.role !== "admin")
                            }
                            title={
                              isModerated && user.role !== "admin"
                                ? "Archived by an administrator"
                                : undefined
                            }
                            className="tactile-lift inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border-[1.5px] border-prussian/45 bg-card px-3.5 text-sm text-prussian hover:border-prussian hover:bg-[#DAD4C7]/65 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Publish
                          </button>
                        ) : isConfirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleStatus(project, "archived")
                              }
                              disabled={isBusy}
                              className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border-[1.5px] border-prussian bg-whale-red px-3.5 text-sm font-medium text-on-accent hover:bg-whale-red-hover disabled:opacity-60"
                            >
                              {isBusy ? "Archiving..." : "Confirm archive"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmArchiveId(null)}
                              disabled={isBusy}
                              className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-prussian/35 bg-card px-3 text-sm text-ink-secondary hover:border-prussian"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmArchiveId(project.project_id)}
                            disabled={isBusy}
                            className="tactile-lift inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border-[1.5px] border-prussian/40 bg-card px-3.5 text-sm text-prussian hover:border-whale-red hover:text-whale-red-text disabled:opacity-55"
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      <ProjectEditorDrawer
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        project={editingProject}
        defaultCity={user?.city ?? ""}
        defaultState={user?.state ?? ""}
        onSaved={handleSaved}
      />

      <ApplicantsDrawer
        project={applicantsProject}
        open={Boolean(applicantsProject)}
        onClose={() => setApplicantsProject(null)}
        onRosterChanged={() => void loadMyProjects()}
      />
    </div>
  );
}
