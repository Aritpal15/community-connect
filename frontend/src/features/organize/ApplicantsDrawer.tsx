"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { LedgerRowSkeleton } from "@/components/EditorialSkeleton";
import { NoticeBanner } from "@/components/NoticeBanner";
import { SlideOverDrawer } from "@/components/SlideOverDrawer";
import { StatusStamp, type StampTone } from "@/components/StatusStamp";
import { ApiError, apiFetch } from "@/lib/api-client";
import { EDITORIAL_EASE_OUT, formatIndianDate } from "@/lib/constants";
import type { Application, ApplicationStatus, Project } from "@/lib/types";

interface ApplicantsDrawerProps {
  project: Project | null;
  open: boolean;
  onClose: () => void;
  onRosterChanged: () => void;
}

const STAMP_MAP: Record<
  ApplicationStatus,
  { label: string; tone: StampTone }
> = {
  applied: { label: "Applied", tone: "blue" },
  accepted: { label: "Accepted", tone: "solid-blue" },
  waitlisted: { label: "Waitlisted", tone: "neutral" },
  declined: { label: "Declined", tone: "red" },
  withdrawn: { label: "Withdrawn", tone: "neutral" },
};

type Decision = "accepted" | "waitlisted" | "declined";

export function ApplicantsDrawer({
  project,
  open,
  onClose,
  onRosterChanged,
}: ApplicantsDrawerProps) {
  const [applicants, setApplicants] = useState<Application[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const busyLockRef = useRef(false);
  const activeProjectIdRef = useRef<string | null>(null);

  const loadApplicants = useCallback(
    async (projectId: string, signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const items = await apiFetch<Application[]>(
          `/api/applications/project/${encodeURIComponent(projectId)}`,
          { cache: "no-store", signal }
        );
        if (signal?.aborted) return;
        setApplicants(items);
      } catch (err) {
        if (
          signal?.aborted ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        setError(
          err instanceof ApiError
            ? err.detail
            : "Could not load applicants right now."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    activeProjectIdRef.current = open && project ? project.project_id : null;
    if (!open || !project) {
      setApplicants([]);
      setError(null);
      return;
    }
    const controller = new AbortController();
    void loadApplicants(project.project_id, controller.signal);
    return () => {
      controller.abort();
    };
  }, [open, project, loadApplicants]);

  async function handleDecision(applicant: Application, decision: Decision) {
    if (!project || busyLockRef.current) return;
    const targetProjectId = project.project_id;
    busyLockRef.current = true;
    setBusyUserId(applicant.user_id);
    setError(null);
    try {
      const updated = await apiFetch<Application>(
        `/api/applications/project/${encodeURIComponent(targetProjectId)}/${encodeURIComponent(applicant.user_id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: decision }),
        }
      );
      if (activeProjectIdRef.current === targetProjectId) {
        setApplicants((prev) =>
          prev.map((item) =>
            item.user_id === applicant.user_id ? updated : item
          )
        );
      }
      onRosterChanged();
    } catch (err) {
      if (activeProjectIdRef.current === targetProjectId) {
        setError(
          err instanceof ApiError
            ? err.detail
            : "Could not update applicant status."
        );
      }
    } finally {
      busyLockRef.current = false;
      setBusyUserId(null);
    }
  }

  const summary = useMemo(() => {
    const counts = {
      applied: 0,
      accepted: 0,
      waitlisted: 0,
      declined: 0,
    };
    for (const item of applicants) {
      if (item.status === "applied") counts.applied += 1;
      else if (item.status === "accepted") counts.accepted += 1;
      else if (item.status === "waitlisted") counts.waitlisted += 1;
      else if (item.status === "declined") counts.declined += 1;
    }
    return counts;
  }, [applicants]);

  const fillRatio =
    project && project.total_slots > 0
      ? Math.min(1, Math.max(0, project.filled_slots / project.total_slots))
      : 0;

  return (
    <SlideOverDrawer
      open={open}
      onClose={onClose}
      title={project ? `Applicants — ${project.title}` : "Applicants"}
      subtitle={
        project
          ? `${project.filled_slots} / ${project.total_slots} seats filled · ${formatIndianDate(project.date_iso)}`
          : undefined
      }
      headerExtra={
        project ? (
          <div className="mt-2 h-[5px] w-full overflow-hidden rounded-[1px] bg-recessed">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: fillRatio }}
              transition={{ duration: 0.45, ease: EDITORIAL_EASE_OUT }}
              style={{ transformOrigin: "left center" }}
              className="h-full w-full bg-whale-red"
            />
          </div>
        ) : undefined
      }
    >
      <div className="space-y-4">
        {/* Compact summary counter bar: Applied / Accepted / Waitlisted / Declined */}
        <div
          aria-label="Applicant status summary"
          className="grid grid-cols-2 divide-y divide-prussian/25 overflow-hidden rounded-[2px] border-[1.5px] border-prussian bg-elevated sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          {(
            [
              { label: "Applied", value: summary.applied, tone: "border-t-support-blue" },
              { label: "Accepted", value: summary.accepted, tone: "border-t-prussian" },
              { label: "Waitlisted", value: summary.waitlisted, tone: "border-t-prussian/35" },
              { label: "Declined", value: summary.declined, tone: "border-t-whale-red" },
            ] as const
          ).map((item) => (
            <div
              key={item.label}
              className={`border-t-[3px] px-3 py-2.5 ${item.tone}`}
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted">
                {item.label}
              </p>
              <p className="mt-0.5 font-serif text-[26px] leading-none text-prussian tabular-nums">
                {loading ? "—" : item.value}
              </p>
            </div>
          ))}
        </div>

        {error && <NoticeBanner tone="error" message={error} />}

        {loading ? (
          <LedgerRowSkeleton rows={4} />
        ) : applicants.length === 0 ? (
          <div className="rounded-[2px] border-[1.5px] border-prussian/35 bg-elevated p-6">
            <p className="font-serif text-[20px] text-prussian">
              No applicants yet
            </p>
            <p className="mt-1 text-[14px] leading-relaxed text-ink-secondary">
              Volunteer sign-ups will appear in this roster as soon as seats are
              requested.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[2px] border-[1.5px] border-prussian/45">
            <div className="flex items-center justify-between border-b-[1.5px] border-prussian/30 bg-recessed px-4 py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-secondary">
              <span>Roster</span>
              <span className="tabular-nums">
                {applicants.length}{" "}
                {applicants.length === 1 ? "entry" : "entries"}
              </span>
            </div>

            <ul className="divide-y divide-prussian/25">
              {applicants.map((applicant) => {
                const stamp = STAMP_MAP[applicant.status];
                const isWithdrawn = applicant.status === "withdrawn";
                const isBusy = busyUserId === applicant.user_id;

                return (
                  <li
                    key={applicant.application_id}
                    className="space-y-2.5 px-4 py-3.5 odd:bg-elevated even:bg-cream"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-prussian">
                          {applicant.user_name}
                        </p>
                        <p className="break-all font-mono text-[11px] text-ink-secondary">
                          {applicant.user_email} · {applicant.user_city}
                        </p>
                      </div>
                      <StatusStamp tone={stamp.tone} popKey={applicant.status}>
                        {stamp.label}
                      </StatusStamp>
                    </div>

                    {applicant.note && (
                      <p className="border-l-2 border-prussian/45 bg-cream/60 py-1.5 pl-3 pr-2 text-[13.5px] leading-snug text-ink-secondary">
                        {applicant.note}
                      </p>
                    )}

                    {!isWithdrawn && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {(
                          [
                            { id: "accepted", label: "Accept" },
                            { id: "waitlisted", label: "Waitlist" },
                            { id: "declined", label: "Decline" },
                          ] as const
                        ).map((option) => {
                          const isCurrent = applicant.status === option.id;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              disabled={isBusy || isCurrent}
                              onClick={() =>
                                handleDecision(applicant, option.id)
                              }
                              className={`inline-flex min-h-[34px] cursor-pointer items-center rounded-[2px] border-[1.5px] px-2.5 font-mono text-[11px] uppercase tracking-[0.05em] transition-[background-color,border-color,color,transform] duration-[150ms] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 ${
                                isCurrent
                                  ? "border-prussian bg-prussian text-cream"
                                  : option.id === "declined"
                                    ? "border-prussian/35 bg-card text-prussian hover:border-whale-red hover:text-whale-red-text"
                                    : "border-prussian/35 bg-card text-prussian hover:border-prussian hover:bg-[#DAD4C7]/70"
                              }`}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </SlideOverDrawer>
  );
}
