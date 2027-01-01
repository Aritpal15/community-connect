"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CalendarBlank, Clock, MapPin } from "@phosphor-icons/react";
import { LedgerRowSkeleton } from "@/components/EditorialSkeleton";
import { LedgerTabs, type LedgerTabItem } from "@/components/LedgerTabs";
import { MagneticActionButton } from "@/components/MagneticActionButton";
import { NoticeBanner } from "@/components/NoticeBanner";
import { StatusStamp, type StampTone } from "@/components/StatusStamp";
import { useAuth } from "@/features/auth/AuthProvider";
import { ApiError, apiFetch } from "@/lib/api-client";
import { formatIndianDate } from "@/lib/constants";
import type { Application, ApplicationStatus } from "@/lib/types";

type TabFilter = "all" | "active" | "withdrawn" | "declined";

const STATUS_META: Record<
  ApplicationStatus,
  { label: string; tone: StampTone }
> = {
  applied: { label: "Applied", tone: "blue" },
  accepted: { label: "Accepted", tone: "solid-blue" },
  waitlisted: { label: "Waitlisted", tone: "neutral" },
  declined: { label: "Declined", tone: "red" },
  withdrawn: { label: "Withdrawn", tone: "neutral" },
};

function isActiveStatus(status: ApplicationStatus): boolean {
  return (
    status === "applied" || status === "accepted" || status === "waitlisted"
  );
}

export function ApplicationsLedger() {
  const { user, loading: authLoading, authError, refreshUser } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabFilter>("all");
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const busyLockRef = useRef(false);

  const loadApplications = useCallback(
    async (signal?: AbortSignal) => {
      if (!user) {
        setApplications([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const items = await apiFetch<Application[]>("/api/applications/me", {
          cache: "no-store",
          signal,
        });
        if (signal?.aborted) return;
        setApplications(items);
      } catch (err) {
        if (
          signal?.aborted ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        if (err instanceof ApiError && err.status === 401) {
          await refreshUser();
          return;
        }
        if (err instanceof ApiError) {
          setError(err.detail);
        } else {
          setError("Could not load your applications. Please try again.");
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [user, refreshUser]
  );

  useEffect(() => {
    if (authLoading) return;
    const controller = new AbortController();
    void loadApplications(controller.signal);
    return () => {
      controller.abort();
    };
  }, [authLoading, loadApplications]);

  async function handleWithdraw(application: Application) {
    if (busyLockRef.current) return;
    busyLockRef.current = true;
    setBusyId(application.project_id);
    setError(null);
    setSuccess(null);
    try {
      const updated = await apiFetch<Application>(
        `/api/applications/${encodeURIComponent(application.project_id)}/withdraw`,
        { method: "POST" }
      );
      setApplications((prev) =>
        prev.map((item) =>
          item.project_id === application.project_id ? updated : item
        )
      );
      setConfirmingId(null);
      setSuccess(
        `Withdrew from ${application.project_title}. Your seat is now open for another volunteer.`
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Could not withdraw this application. Please try again.");
      }
    } finally {
      busyLockRef.current = false;
      setBusyId(null);
    }
  }

  const counts = useMemo(() => {
    return {
      all: applications.length,
      active: applications.filter((a) => isActiveStatus(a.status)).length,
      withdrawn: applications.filter((a) => a.status === "withdrawn").length,
      declined: applications.filter((a) => a.status === "declined").length,
    };
  }, [applications]);

  const tabs: LedgerTabItem<TabFilter>[] = [
    { id: "all", label: "All", count: counts.all },
    { id: "active", label: "Active", count: counts.active },
    { id: "withdrawn", label: "Withdrawn", count: counts.withdrawn },
    { id: "declined", label: "Declined", count: counts.declined },
  ];

  const filtered = useMemo(() => {
    switch (activeTab) {
      case "active":
        return applications.filter((a) => isActiveStatus(a.status));
      case "withdrawn":
        return applications.filter((a) => a.status === "withdrawn");
      case "declined":
        return applications.filter((a) => a.status === "declined");
      default:
        return applications;
    }
  }, [applications, activeTab]);

  return (
    <div className="mx-auto max-w-5xl px-6 py-12 md:px-8 md:py-16">
      <header className="mb-10 flex flex-col gap-5 border-b border-hairline pb-8 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl space-y-3">
          <StatusStamp tone="neutral">Volunteer Ledger</StatusStamp>
          <h1 className="font-serif text-[40px] font-normal leading-[1.08] tracking-[-0.025em] text-prussian md:text-[48px]">
            Your applications
          </h1>
          <p className="text-[16px] leading-relaxed text-ink-secondary">
            Review drive schedules, organizer decisions, and seats you have
            reserved or withdrawn.
          </p>
        </div>
        {user && (
          <MagneticActionButton href="/projects" variant="secondary">
            Browse drives
          </MagneticActionButton>
        )}
      </header>

      {authLoading ? (
        <LedgerRowSkeleton rows={4} />
      ) : !user && authError ? (
        <section className="space-y-5 rounded-[4px] border border-hairline bg-paper p-8 md:p-10">
          <NoticeBanner tone="error" message={authError} />
          <MagneticActionButton
            variant="secondary"
            onClick={() => void refreshUser()}
          >
            Retry
          </MagneticActionButton>
        </section>
      ) : !user ? (
        <section className="space-y-5 rounded-[4px] border border-hairline bg-paper p-8 md:p-10">
          <h2 className="font-serif text-[28px] font-normal text-prussian">
            Sign in to view your applications
          </h2>
          <p className="max-w-lg text-[16px] leading-relaxed text-ink-secondary">
            Your drive sign-ups and organizer status updates are tied to your
            Community Connect account.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <MagneticActionButton
              href="/login?next=/applications"
              variant="primary"
            >
              Sign in
            </MagneticActionButton>
            <MagneticActionButton
              href="/signup?next=/applications"
              variant="secondary"
            >
              Create account
            </MagneticActionButton>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {error && <NoticeBanner tone="error" message={error} />}
          {success && <NoticeBanner tone="success" message={success} />}

          <LedgerTabs<TabFilter>
            tabs={tabs}
            activeId={activeTab}
            onChange={setActiveTab}
            layoutId="applications-tab-rule"
            ariaLabel="Filter applications by status"
            variant="underline"
          />

          {loading ? (
            <LedgerRowSkeleton rows={4} />
          ) : filtered.length === 0 ? (
            <div className="space-y-4 rounded-[4px] border border-hairline bg-paper p-8">
              <h2 className="font-serif text-[24px] font-normal text-prussian">
                {applications.length === 0
                  ? "No applications yet"
                  : "No entries in this view"}
              </h2>
              <p className="max-w-lg text-[15px] leading-relaxed text-ink-secondary">
                {applications.length === 0
                  ? "Browse open volunteer drives across India to reserve a seat."
                  : "Switch tabs to view applications in other statuses."}
              </p>
              {applications.length === 0 && (
                <MagneticActionButton href="/projects" variant="primary">
                  Explore projects
                </MagneticActionButton>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-hairline border-b border-hairline">
              {filtered.map((app) => {
                const meta = STATUS_META[app.status];
                const canWithdraw = isActiveStatus(app.status);
                const isConfirming = confirmingId === app.project_id;
                const isBusy = busyId === app.project_id;

                return (
                  <li
                    key={app.application_id}
                    className="flex flex-col gap-5 py-6 md:flex-row md:items-start md:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <StatusStamp tone={meta.tone}>{meta.label}</StatusStamp>
                        <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted tabular-nums">
                          Applied {formatIndianDate(app.created_at.slice(0, 10))}
                        </span>
                      </div>

                      <h2 className="font-serif text-[24px] font-normal leading-[1.2] text-prussian">
                        <Link
                          href={`/projects/${encodeURIComponent(app.project_id)}`}
                          className="transition-colors duration-[150ms] hover:text-whale-red-text"
                        >
                          {app.project_title}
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
                          {app.project_city}, {app.project_state}
                        </span>
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <CalendarBlank
                            size={15}
                            weight="regular"
                            className="text-ink-muted"
                            aria-hidden="true"
                          />
                          {formatIndianDate(app.project_date_iso)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Clock
                            size={15}
                            weight="regular"
                            className="text-ink-muted"
                            aria-hidden="true"
                          />
                          {app.project_time_window}
                        </span>
                      </div>

                      {app.note && (
                        <p className="max-w-2xl border-l-2 border-hairline-strong pl-3 text-sm leading-relaxed text-ink-secondary">
                          {app.note}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 md:justify-end">
                      <Link
                        href={`/projects/${encodeURIComponent(app.project_id)}`}
                        className="inline-flex min-h-[40px] items-center rounded-[2px] border border-hairline bg-card px-3.5 text-sm text-prussian transition-[border-color,background-color] duration-[150ms] hover:border-prussian hover:bg-cream-hover"
                      >
                        View drive
                      </Link>

                      {canWithdraw && (
                        isConfirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleWithdraw(app)}
                              disabled={isBusy}
                              className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-whale-red bg-whale-red px-3.5 text-sm font-medium text-on-accent transition-[background-color,transform] duration-[150ms] hover:bg-whale-red-hover active:scale-[0.97] disabled:opacity-60"
                            >
                              {isBusy ? "Withdrawing..." : "Confirm withdraw"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmingId(null)}
                              disabled={isBusy}
                              className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-hairline px-3 text-sm text-ink-secondary hover:border-prussian hover:text-prussian"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmingId(app.project_id)}
                            className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-prussian/35 px-3.5 text-sm text-prussian transition-[border-color,color,transform] duration-[150ms] hover:border-whale-red hover:text-whale-red-text active:scale-[0.97]"
                          >
                            Withdraw
                          </button>
                        )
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
  );
}
