"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { LedgerRowSkeleton } from "@/components/EditorialSkeleton";
import { HairlineInput } from "@/components/HairlineInput";
import { LedgerTabs, type LedgerTabItem } from "@/components/LedgerTabs";
import { MagneticActionButton } from "@/components/MagneticActionButton";
import { NoticeBanner } from "@/components/NoticeBanner";
import { StatusStamp } from "@/components/StatusStamp";
import { useAuth } from "@/features/auth/AuthProvider";
import { ApiError, apiFetch } from "@/lib/api-client";
import { formatIndianDate } from "@/lib/constants";
import type { PendingOrganizer, Project, User } from "@/lib/types";

type AdminTab = "pending" | "users" | "projects";

export function AdminConsole() {
  const { user, loading: authLoading, authError, refreshUser } = useAuth();
  const isAdmin = user?.role === "admin";

  const [activeTab, setActiveTab] = useState<AdminTab>("pending");
  const [pending, setPending] = useState<PendingOrganizer[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [userQuery, setUserQuery] = useState("");
  const [projectQuery, setProjectQuery] = useState("");
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const busyLockRef = useRef(false);

  const loadAll = useCallback(
    async (signal?: AbortSignal) => {
      if (!isAdmin) {
        setPending([]);
        setUsers([]);
        setProjects([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const [pendingRes, usersRes, projectsRes] = await Promise.all([
          apiFetch<PendingOrganizer[]>("/api/admin/pending-organizers", {
            cache: "no-store",
            signal,
          }),
          apiFetch<User[]>("/api/admin/users", {
            cache: "no-store",
            signal,
          }),
          apiFetch<Project[]>("/api/admin/projects", {
            cache: "no-store",
            signal,
          }),
        ]);
        if (signal?.aborted) return;
        setPending(pendingRes);
        setUsers(usersRes);
        setProjects(projectsRes);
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
        setError(
          err instanceof ApiError
            ? err.detail
            : "Could not load admin data."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [isAdmin, refreshUser]
  );

  useEffect(() => {
    if (authLoading) return;
    const controller = new AbortController();
    void loadAll(controller.signal);
    return () => {
      controller.abort();
    };
  }, [authLoading, loadAll]);

  async function handleOrganizerDecision(
    organizer: PendingOrganizer,
    decision: "verified" | "rejected"
  ) {
    if (busyLockRef.current) return;
    busyLockRef.current = true;
    const key = `org:${organizer.user_id}`;
    setBusyKey(key);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiFetch<User>(
        `/api/admin/organizers/${encodeURIComponent(organizer.user_id)}/decision`,
        {
          method: "POST",
          body: JSON.stringify({ decision }),
        }
      );
      setPending((prev) =>
        prev.filter((item) => item.user_id !== organizer.user_id)
      );
      setUsers((prev) =>
        prev.map((item) =>
          item.user_id === updated.user_id ? updated : item
        )
      );
      setConfirmKey(null);
      setNotice(
        decision === "verified"
          ? `Approved organizer "${organizer.organization_name || organizer.full_name}".`
          : `Declined organizer "${organizer.organization_name || organizer.full_name}".`
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.detail
          : "Could not submit organizer decision."
      );
    } finally {
      busyLockRef.current = false;
      setBusyKey(null);
    }
  }

  async function handleUserStatus(target: User, isActive: boolean) {
    if (busyLockRef.current) return;
    busyLockRef.current = true;
    const key = `usr:${target.user_id}`;
    setBusyKey(key);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiFetch<User>(
        `/api/admin/users/${encodeURIComponent(target.user_id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ is_active: isActive }),
        }
      );
      setUsers((prev) =>
        prev.map((item) =>
          item.user_id === updated.user_id ? updated : item
        )
      );
      setConfirmKey(null);
      setNotice(
        isActive
          ? `Re-enabled account ${target.email}.`
          : `Disabled account ${target.email}.`
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.detail
          : "Could not update user status."
      );
    } finally {
      busyLockRef.current = false;
      setBusyKey(null);
    }
  }

  async function handleProjectModeration(
    project: Project,
    payload: { status?: "published" | "archived"; featured?: boolean },
    label: string
  ) {
    if (busyLockRef.current) return;
    busyLockRef.current = true;
    const key = `prj:${project.project_id}`;
    setBusyKey(key);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiFetch<Project>(
        `/api/admin/projects/${encodeURIComponent(project.project_id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      );
      setProjects((prev) =>
        prev.map((item) =>
          item.project_id === updated.project_id ? updated : item
        )
      );
      setConfirmKey(null);
      setNotice(`${label}: "${project.title}".`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.detail
          : "Could not update project moderation status."
      );
    } finally {
      busyLockRef.current = false;
      setBusyKey(null);
    }
  }

  const tabs: LedgerTabItem<AdminTab>[] = [
    { id: "pending", label: "Pending organizers", count: pending.length },
    { id: "users", label: "Users", count: users.length },
    { id: "projects", label: "Projects", count: projects.length },
  ];

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.organization_name.toLowerCase().includes(q)
    );
  }, [users, userQuery]);

  const filteredProjects = useMemo(() => {
    const q = projectQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.organizer_name.toLowerCase().includes(q) ||
        p.cause.toLowerCase().includes(q)
    );
  }, [projects, projectQuery]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:px-8 md:py-16">
      <header className="mb-10 space-y-3 border-b border-hairline pb-8">
        <StatusStamp tone="neutral">Admin Ledger</StatusStamp>
        <h1 className="font-serif text-[40px] font-normal leading-[1.08] tracking-[-0.025em] text-prussian md:text-[48px]">
          Verification & moderation
        </h1>
        <p className="max-w-2xl text-[16px] leading-relaxed text-ink-secondary">
          Review pending organizer applications, manage account access, and
          moderate published drives across cities.
        </p>
      </header>

      {authLoading ? (
        <LedgerRowSkeleton rows={4} />
      ) : !user && authError ? (
        <section className="space-y-5 rounded-[4px] border border-hairline bg-paper p-8">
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
            Administrator sign-in required
          </h2>
          <p className="max-w-lg text-[16px] text-ink-secondary">
            Sign in with an administrator account to inspect verification queues
            and moderation controls.
          </p>
          <MagneticActionButton href="/login?next=/admin" variant="primary">
            Sign in
          </MagneticActionButton>
        </section>
      ) : !isAdmin ? (
        <section className="space-y-5 rounded-[4px] border border-hairline bg-paper p-8 md:p-10">
          <StatusStamp tone="red">403</StatusStamp>
          <h2 className="font-serif text-[28px] font-normal text-prussian">
            Admin access required
          </h2>
          <p className="max-w-lg text-[16px] text-ink-secondary">
            This console is restricted to administrator accounts.
          </p>
          <MagneticActionButton href="/projects" variant="secondary">
            Return to projects
          </MagneticActionButton>
        </section>
      ) : (
        <div className="space-y-8">
          {error && <NoticeBanner tone="error" message={error} />}
          {notice && <NoticeBanner tone="success" message={notice} />}

          <LedgerTabs<AdminTab>
            tabs={tabs}
            activeId={activeTab}
            onChange={(next) => {
              setActiveTab(next);
              setConfirmKey(null);
            }}
            layoutId="admin-tab-rule"
            ariaLabel="Admin console sections"
            variant="underline"
          />

          {loading ? (
            <LedgerRowSkeleton rows={5} />
          ) : activeTab === "pending" ? (
            pending.length === 0 ? (
              <div className="rounded-[4px] border border-hairline bg-paper p-8">
                <h2 className="font-serif text-[24px] font-normal text-prussian">
                  Queue is clear
                </h2>
                <p className="mt-2 text-[15px] text-ink-secondary">
                  No organizer accounts are currently waiting for verification.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-hairline border-b border-hairline">
                {pending.map((org) => {
                  const key = `org:${org.user_id}`;
                  const isBusy = busyKey === key;
                  const isConfirmingReject = confirmKey === `${key}:reject`;

                  return (
                    <li
                      key={org.user_id}
                      className="flex flex-col gap-5 py-6 md:flex-row md:items-start md:justify-between"
                    >
                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusStamp tone="neutral">Pending</StatusStamp>
                          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted tabular-nums">
                            Submitted {formatIndianDate(org.created_at.slice(0, 10))}
                          </span>
                        </div>
                        <h2 className="font-serif text-[24px] font-normal text-prussian">
                          {org.organization_name || org.full_name}
                        </h2>
                        <p className="break-all text-sm text-ink-secondary">
                          {org.full_name} · {org.email} · {org.city}, {org.state}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleOrganizerDecision(org, "verified")
                          }
                          className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-prussian bg-prussian px-4 text-sm font-medium text-cream hover:bg-ink-secondary disabled:opacity-60"
                        >
                          Approve
                        </button>
                        {isConfirmingReject ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleOrganizerDecision(org, "rejected")
                              }
                              className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-whale-red bg-whale-red px-4 text-sm font-medium text-on-accent hover:bg-whale-red-hover disabled:opacity-60"
                            >
                              Confirm decline
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmKey(null)}
                              className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-hairline px-3 text-sm text-ink-secondary hover:border-prussian"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmKey(`${key}:reject`)}
                            className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-prussian/35 px-4 text-sm text-prussian hover:border-whale-red hover:text-whale-red-text disabled:opacity-60"
                          >
                            Decline
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          ) : activeTab === "users" ? (
            <div className="space-y-6">
              <div className="relative max-w-md">
                <HairlineInput
                  label="Filter users"
                  name="user_query"
                  type="search"
                  placeholder="Name, email, city, or organization"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  className="pl-10"
                />
                <MagnifyingGlass
                  size={18}
                  weight="regular"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-[36px] text-ink-muted"
                />
              </div>

              <ul className="divide-y divide-hairline border-y border-hairline">
                {filteredUsers.map((account) => {
                  const isSelf = account.user_id === user.user_id;
                  const key = `usr:${account.user_id}`;
                  const isBusy = busyKey === key;
                  const isConfirmingDisable = confirmKey === `${key}:disable`;

                  return (
                    <li
                      key={account.user_id}
                      className="flex flex-col gap-4 py-5 md:flex-row md:items-center md:justify-between"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusStamp
                            tone={
                              account.role === "admin"
                                ? "solid-blue"
                                : account.role === "organizer"
                                  ? "blue"
                                  : "neutral"
                            }
                          >
                            {account.role}
                          </StatusStamp>
                          {account.role === "organizer" && (
                            <StatusStamp
                              tone={
                                account.organizer_status === "verified"
                                  ? "blue"
                                  : account.organizer_status === "rejected"
                                    ? "red"
                                    : "neutral"
                              }
                            >
                              {account.organizer_status}
                            </StatusStamp>
                          )}
                          {!account.is_active && (
                            <StatusStamp tone="red">Disabled</StatusStamp>
                          )}
                        </div>
                        <p className="text-[16px] font-medium text-prussian">
                          {account.full_name}
                          {account.organization_name
                            ? ` — ${account.organization_name}`
                            : ""}
                        </p>
                        <p className="break-all text-sm text-ink-secondary">
                          {account.email} · {account.city}, {account.state}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {account.is_active ? (
                          isSelf ? (
                            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                              Current admin
                            </span>
                          ) : isConfirmingDisable ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleUserStatus(account, false)}
                                className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-whale-red bg-whale-red px-3.5 text-sm font-medium text-on-accent hover:bg-whale-red-hover disabled:opacity-60"
                              >
                                Confirm disable
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmKey(null)}
                                className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-hairline px-3 text-sm text-ink-secondary hover:border-prussian"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmKey(`${key}:disable`)}
                              className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-prussian/35 px-3.5 text-sm text-prussian hover:border-whale-red hover:text-whale-red-text disabled:opacity-60"
                            >
                              Disable
                            </button>
                          )
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUserStatus(account, true)}
                            className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-prussian bg-prussian px-3.5 text-sm font-medium text-cream hover:bg-ink-secondary disabled:opacity-60"
                          >
                            Enable
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="relative max-w-md">
                <HairlineInput
                  label="Filter projects"
                  name="project_query"
                  type="search"
                  placeholder="Title, city, cause, or organizer"
                  value={projectQuery}
                  onChange={(e) => setProjectQuery(e.target.value)}
                  className="pl-10"
                />
                <MagnifyingGlass
                  size={18}
                  weight="regular"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-[36px] text-ink-muted"
                />
              </div>

              <ul className="divide-y divide-hairline border-y border-hairline">
                {filteredProjects.map((project) => {
                  const key = `prj:${project.project_id}`;
                  const isBusy = busyKey === key;
                  const isArchived = project.status === "archived";
                  const isConfirmingArchive = confirmKey === `${key}:archive`;

                  return (
                    <li
                      key={project.project_id}
                      className="flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusStamp tone="neutral">
                            {project.cause}
                          </StatusStamp>
                          <StatusStamp tone={isArchived ? "neutral" : "blue"}>
                            {isArchived ? "Archived" : "Published"}
                          </StatusStamp>
                          {project.featured && (
                            <StatusStamp tone="solid-blue">
                              Featured
                            </StatusStamp>
                          )}
                          {project.moderated_by_admin && (
                            <StatusStamp tone="red">Moderated</StatusStamp>
                          )}
                        </div>
                        <p className="font-serif text-[21px] font-normal text-prussian">
                          <Link
                            href={`/projects/${encodeURIComponent(project.project_id)}`}
                            className="hover:text-whale-red-text"
                          >
                            {project.title}
                          </Link>
                        </p>
                        <p className="text-sm text-ink-secondary tabular-nums">
                          {project.organizer_name} · {project.city} ·{" "}
                          {formatIndianDate(project.date_iso)} ·{" "}
                          {project.filled_slots} / {project.total_slots} filled
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                              handleProjectModeration(
                                project,
                                { featured: !project.featured },
                                project.featured
                                  ? "Removed featured flag"
                                  : "Marked as featured"
                              )
                          }
                          className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-hairline bg-card px-3.5 text-sm text-prussian hover:border-prussian disabled:opacity-60"
                        >
                          {project.featured ? "Unfeature" : "Feature"}
                        </button>

                        {isArchived ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleProjectModeration(
                                project,
                                { status: "published" },
                                "Republished drive"
                              )
                            }
                            className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-prussian bg-prussian px-3.5 text-sm font-medium text-cream hover:bg-ink-secondary disabled:opacity-60"
                          >
                            Publish
                          </button>
                        ) : isConfirmingArchive ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleProjectModeration(
                                  project,
                                  { status: "archived" },
                                  "Archived drive"
                                )
                              }
                              className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-whale-red bg-whale-red px-3.5 text-sm font-medium text-on-accent hover:bg-whale-red-hover disabled:opacity-60"
                            >
                              Confirm archive
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmKey(null)}
                              className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-hairline px-3 text-sm text-ink-secondary hover:border-prussian"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmKey(`${key}:archive`)}
                            className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] border border-prussian/35 px-3.5 text-sm text-prussian hover:border-whale-red hover:text-whale-red-text disabled:opacity-60"
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
