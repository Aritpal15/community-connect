"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LedgerRowSkeleton } from "@/components/EditorialSkeleton";
import { NoticeBanner } from "@/components/NoticeBanner";
import { SlideOverDrawer } from "@/components/SlideOverDrawer";
import { StatusStamp, type StampTone } from "@/components/StatusStamp";
import { ApiError, apiFetch } from "@/lib/api-client";
import { formatIndianDate } from "@/lib/constants";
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
    >
      <div className="space-y-5">
        {error && <NoticeBanner tone="error" message={error} />}

        {loading ? (
          <LedgerRowSkeleton rows={4} />
        ) : applicants.length === 0 ? (
          <div className="rounded-[4px] border border-hairline bg-paper p-6">
            <p className="text-[15px] leading-relaxed text-ink-secondary">
              No volunteers have applied to this drive yet.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-hairline border-y border-hairline">
            {applicants.map((applicant) => {
              const stamp = STAMP_MAP[applicant.status];
              const isWithdrawn = applicant.status === "withdrawn";
              const isBusy = busyUserId === applicant.user_id;

              return (
                <li key={applicant.application_id} className="space-y-3 py-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[16px] font-medium text-prussian">
                        {applicant.user_name}
                      </p>
                      <p className="break-all text-sm text-ink-secondary">
                        {applicant.user_email} · {applicant.user_city}
                      </p>
                    </div>
                    <StatusStamp tone={stamp.tone}>{stamp.label}</StatusStamp>
                  </div>

                  {applicant.note && (
                    <p className="border-l-2 border-hairline-strong pl-3 text-sm leading-relaxed text-ink-secondary">
                      {applicant.note}
                    </p>
                  )}

                  {!isWithdrawn && (
                    <div className="flex flex-wrap gap-2 pt-1">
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
                            className={`inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border px-3 text-xs font-mono uppercase tracking-[0.05em] transition-[background-color,border-color,color,transform] duration-[150ms] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-55 ${
                              isCurrent
                                ? "border-prussian bg-prussian text-cream"
                                : option.id === "declined"
                                  ? "border-prussian/30 bg-card text-prussian hover:border-whale-red hover:text-whale-red-text"
                                  : "border-prussian/30 bg-card text-prussian hover:border-prussian hover:bg-cream-hover"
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
        )}
      </div>
    </SlideOverDrawer>
  );
}
