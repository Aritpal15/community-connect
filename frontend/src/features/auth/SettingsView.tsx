"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LedgerRowSkeleton } from "@/components/EditorialSkeleton";
import { HairlineInput, HairlineSelect } from "@/components/HairlineInput";
import { MagneticActionButton } from "@/components/MagneticActionButton";
import { NoticeBanner } from "@/components/NoticeBanner";
import { StatusStamp, type StampTone } from "@/components/StatusStamp";
import { useAuth } from "@/features/auth/AuthProvider";
import { ApiError, apiFetch } from "@/lib/api-client";
import { INDIAN_STATES, formatIndianDate } from "@/lib/constants";
import type { OrganizerStatus, User } from "@/lib/types";

interface FieldErrors {
  fullName?: string;
  city?: string;
  state?: string;
  organizationName?: string;
}

const ORGANIZER_STATUS_META: Record<
  OrganizerStatus,
  { label: string; tone: StampTone; summary: string }
> = {
  not_applicable: {
    label: "Not applicable",
    tone: "neutral",
    summary: "",
  },
  pending: {
    label: "Pending review",
    tone: "neutral",
    summary:
      "An administrator will verify your organization before you can publish drives.",
  },
  verified: {
    label: "Verified",
    tone: "solid-blue",
    summary:
      "Your organization is verified. You can publish and manage volunteer drives.",
  },
  rejected: {
    label: "Declined",
    tone: "red",
    summary:
      "Your organizer verification request was declined. Update your details or contact support.",
  },
};

export function SettingsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, authError, setUser, refreshUser, logout } =
    useAuth();
  const isWelcomeOrganizer = searchParams.get("welcome") === "organizer";

  const [fullName, setFullName] = useState("");
  const [city, setCity] = useState("");
  const [stateValue, setStateValue] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const saveLockRef = useRef(false);
  const signOutLockRef = useRef(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setCity(user.city);
      setStateValue(user.state);
      setOrganizationName(user.organization_name);
    }
  }, [user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || saveLockRef.current) return;
    setError(null);
    setSuccess(null);

    const errors: FieldErrors = {
      fullName:
        fullName.trim().length < 2
          ? "Enter your full name (at least 2 characters)."
          : undefined,
      city:
        city.trim().length < 2
          ? "Enter your city (at least 2 characters)."
          : undefined,
      state: !stateValue ? "Choose a state or union territory." : undefined,
      organizationName:
        user.role === "organizer" && organizationName.trim().length < 2
          ? "Organization name cannot be blank."
          : undefined,
    };

    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      return;
    }

    const payload: Record<string, string> = {
      full_name: fullName.trim(),
      city: city.trim(),
      state: stateValue,
    };
    if (user.role === "organizer") {
      payload.organization_name = organizationName.trim();
    }

    saveLockRef.current = true;
    setSaving(true);
    try {
      const updated = await apiFetch<User>("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setUser(updated);
      setSuccess("Profile changes saved.");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Could not save changes. Please try again.");
      }
    } finally {
      saveLockRef.current = false;
      setSaving(false);
    }
  }

  async function handleSignOut() {
    if (signOutLockRef.current) return;
    signOutLockRef.current = true;
    setSigningOut(true);
    try {
      await logout();
      router.push("/");
      router.refresh();
    } finally {
      signOutLockRef.current = false;
      setSigningOut(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-12 md:px-8 md:py-16">
      <header className="mb-10 space-y-3 border-b border-hairline pb-8">
        <StatusStamp tone="neutral">Account</StatusStamp>
        <h1 className="font-serif text-[40px] font-normal leading-[1.08] tracking-[-0.025em] text-prussian md:text-[48px]">
          Settings
        </h1>
        <p className="max-w-2xl text-[16px] leading-relaxed text-ink-secondary">
          Manage your profile details and check your account role and
          verification status.
        </p>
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
            Sign in to manage your account
          </h2>
          <p className="max-w-lg text-[16px] leading-relaxed text-ink-secondary">
            Profile settings and verification status are available after signing
            in.
          </p>
          <MagneticActionButton href="/login?next=/settings" variant="primary">
            Sign in
          </MagneticActionButton>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <aside className="space-y-6 rounded-[4px] border border-hairline bg-paper p-6 lg:col-span-4">
            <div className="space-y-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                  Email
                </p>
                <p className="mt-1 break-all text-[15px] text-prussian">
                  {user.email}
                </p>
              </div>

              <div className="border-t border-hairline pt-4">
                <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                  Role
                </p>
                <StatusStamp tone={user.role === "admin" ? "solid-blue" : "blue"}>
                  {user.role}
                </StatusStamp>
              </div>

              {user.role === "organizer" && (
                <div className="space-y-2 border-t border-hairline pt-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                    Verification status
                  </p>
                  <StatusStamp
                    tone={ORGANIZER_STATUS_META[user.organizer_status].tone}
                  >
                    {ORGANIZER_STATUS_META[user.organizer_status].label}
                  </StatusStamp>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {ORGANIZER_STATUS_META[user.organizer_status].summary}
                  </p>
                </div>
              )}

              <div className="border-t border-hairline pt-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                  Member since
                </p>
                <p className="mt-1 text-sm text-ink-secondary tabular-nums">
                  {formatIndianDate(user.created_at.slice(0, 10))}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-hairline pt-5">
              <Link
                href="/applications"
                className="inline-flex min-h-[40px] items-center text-sm font-medium text-prussian underline decoration-prussian/40 underline-offset-4 hover:decoration-whale-red"
              >
                View applications
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[2px] border border-prussian/35 px-4 text-sm font-medium text-prussian transition-[background-color,border-color,transform] duration-[150ms] hover:border-prussian hover:bg-cream-hover active:scale-[0.97] disabled:opacity-60"
              >
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </aside>

          <section
            aria-label="Edit profile"
            className="rounded-[4px] border border-hairline bg-paper p-6 md:p-8 lg:col-span-8"
          >
            <h2 className="mb-6 font-serif text-[26px] font-normal text-prussian">
              Profile details
            </h2>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {isWelcomeOrganizer && user.organizer_status === "pending" && (
                <NoticeBanner
                  tone="info"
                  message="Organizer account created. Your request is queued for administrator review before you can publish drives."
                />
              )}
              {error && <NoticeBanner tone="error" message={error} />}
              {success && <NoticeBanner tone="success" message={success} />}

              <HairlineInput
                label="Full name"
                name="full_name"
                type="text"
                autoComplete="name"
                maxLength={100}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                error={fieldErrors.fullName}
                required
              />

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <HairlineInput
                  label="City"
                  name="city"
                  type="text"
                  autoComplete="address-level2"
                  maxLength={80}
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  error={fieldErrors.city}
                  required
                />

                <HairlineSelect
                  label="State or union territory"
                  name="state"
                  value={stateValue}
                  onChange={(event) => setStateValue(event.target.value)}
                  error={fieldErrors.state}
                  required
                >
                  <option value="">Select state</option>
                  {INDIAN_STATES.map((stateName) => (
                    <option key={stateName} value={stateName}>
                      {stateName}
                    </option>
                  ))}
                </HairlineSelect>
              </div>

              {user.role === "organizer" && (
                <HairlineInput
                  label="Organization name"
                  name="organization_name"
                  type="text"
                  autoComplete="organization"
                  maxLength={120}
                  value={organizationName}
                  onChange={(event) => setOrganizationName(event.target.value)}
                  error={fieldErrors.organizationName}
                  required
                />
              )}

              <div className="pt-2">
                <MagneticActionButton
                  type="submit"
                  variant="primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save changes"}
                </MagneticActionButton>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
