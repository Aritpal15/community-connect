"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeSlash } from "@phosphor-icons/react";
import {
  HairlineInput,
  HairlineSelect,
} from "@/components/HairlineInput";
import { LedgerTabs } from "@/components/LedgerTabs";
import { MagneticActionButton } from "@/components/MagneticActionButton";
import { NoticeBanner } from "@/components/NoticeBanner";
import { StatusStamp } from "@/components/StatusStamp";
import { useAuth } from "@/features/auth/AuthProvider";
import {
  sanitizeNextPath,
  validateEmail,
  validateSignupPassword,
} from "@/features/auth/auth-validation";
import { ApiError, apiFetch } from "@/lib/api-client";
import { INDIAN_STATES } from "@/lib/constants";
import type { User } from "@/lib/types";

type SignupRole = "volunteer" | "organizer";

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  city?: string;
  state?: string;
  organizationName?: string;
}

export function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, setUser } = useAuth();
  const initialRoleParam = searchParams.get("role");
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/projects");

  const [role, setRole] = useState<SignupRole>(
    initialRoleParam === "organizer" ? "organizer" : "volunteer"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("");
  const [stateValue, setStateValue] = useState<string>("");
  const [organizationName, setOrganizationName] = useState("");
  const [website, setWebsite] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const justSignedUpRef = useRef(false);

  useEffect(() => {
    if (!authLoading && user && !justSignedUpRef.current) {
      router.replace(nextPath);
    }
  }, [authLoading, user, nextPath, router]);

  function handleRoleChange(nextRole: SignupRole) {
    setRole(nextRole);
    setFieldErrors((prev) => ({ ...prev, organizationName: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLockRef.current) return;
    setFormError(null);

    const errors: FieldErrors = {
      fullName:
        fullName.trim().length < 2
          ? "Enter your full name (at least 2 characters)."
          : undefined,
      email: validateEmail(email),
      password: validateSignupPassword(password),
      city:
        city.trim().length < 2 ? "Enter your city (at least 2 characters)." : undefined,
      state: !stateValue ? "Choose a state or union territory." : undefined,
      organizationName:
        role === "organizer" && organizationName.trim().length < 2
          ? "Enter your organization name."
          : undefined,
    };

    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const createdUser = await apiFetch<User>("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
          city: city.trim(),
          state: stateValue,
          organization_name:
            role === "organizer" ? organizationName.trim() : "",
          website,
        }),
      });
      justSignedUpRef.current = true;
      setUser(createdUser);
      if (createdUser.role === "organizer") {
        router.replace("/settings?welcome=organizer");
      } else {
        router.replace(nextPath);
      }
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.detail);
      } else {
        setFormError(
          "Could not reach the server. Check that the backend is running and try again."
        );
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-6 py-14 md:px-8 md:py-20 lg:grid-cols-12 lg:items-start">
      <div className="space-y-6 lg:col-span-5">
        <StatusStamp tone="neutral">Registration</StatusStamp>
        <h1 className="font-serif text-[40px] font-normal leading-[1.08] tracking-[-0.025em] text-prussian md:text-[48px]">
          Join Community Connect
        </h1>
        <p className="max-w-md text-[16px] leading-relaxed text-ink-secondary">
          Volunteers can apply to open drives immediately. Organizer accounts go
          through a quick manual verification check before listings appear
          publicly.
        </p>
        <div className="space-y-3 border-t border-hairline pt-6 text-sm text-ink-muted">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em]">
              Volunteer access
            </span>
            <span className="text-ink-secondary">Immediate</span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em]">
              Organizer access
            </span>
            <span className="text-ink-secondary">Admin review required</span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em]">
              Already registered
            </span>
            <Link
              href={
                nextPath !== "/projects"
                  ? `/login?next=${encodeURIComponent(nextPath)}`
                  : "/login"
              }
              className="text-prussian underline decoration-prussian/40 underline-offset-4 hover:decoration-whale-red"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>

      <section
        aria-label="Create account form"
        className="rounded-[4px] border border-hairline bg-paper p-6 md:p-8 lg:col-span-7"
      >
        <div className="mb-6 space-y-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-secondary">
            Account type
          </span>
          <LedgerTabs<SignupRole>
            tabs={[
              { id: "volunteer", label: "Volunteer" },
              { id: "organizer", label: "Organizer" },
            ]}
            activeId={role}
            onChange={handleRoleChange}
            layoutId="signup-role-tab"
            ariaLabel="Account type"
            variant="segmented"
          />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {role === "organizer" && (
            <NoticeBanner
              tone="info"
              message="Organizer accounts start in pending review. You can sign in and edit your profile right away while an administrator verifies your organization."
            />
          )}

          {formError && <NoticeBanner tone="error" message={formError} />}

          <HairlineInput
            label="Full name"
            name="full_name"
            type="text"
            autoComplete="name"
            maxLength={100}
            placeholder="Ananya Rao"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            error={fieldErrors.fullName}
            required
          />

          <HairlineInput
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@example.in"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={fieldErrors.email}
            required
          />

          <div className="relative">
            <HairlineInput
              label="Password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              hint="At least 8 characters with one letter and one number (max 72 bytes)."
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={fieldErrors.password}
              className="pr-12"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-0 top-[22px] inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center text-ink-muted transition-colors duration-[150ms] hover:text-prussian"
            >
              {showPassword ? (
                <EyeSlash size={18} weight="regular" aria-hidden="true" />
              ) : (
                <Eye size={18} weight="regular" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <HairlineInput
              label="City"
              name="city"
              type="text"
              autoComplete="address-level2"
              maxLength={80}
              placeholder="Bengaluru"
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

          {role === "organizer" && (
            <HairlineInput
              label="Organization name"
              name="organization_name"
              type="text"
              autoComplete="organization"
              maxLength={120}
              placeholder="Cubbon Green Volunteers"
              value={organizationName}
              onChange={(event) => setOrganizationName(event.target.value)}
              error={fieldErrors.organizationName}
              required
            />
          )}

          <div className="sr-only" aria-hidden="true">
            <label htmlFor="signup-website">Website</label>
            <input
              id="signup-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </div>

          <p className="text-xs leading-relaxed text-ink-muted">
            By registering, you agree to our{" "}
            <Link
              href="/terms"
              className="underline decoration-prussian/35 underline-offset-2 hover:text-prussian"
            >
              Terms
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="underline decoration-prussian/35 underline-offset-2 hover:text-prussian"
            >
              Privacy Policy
            </Link>
            .
          </p>

          <div className="pt-1">
            <MagneticActionButton
              type="submit"
              variant="primary"
              fullWidth
              disabled={submitting}
            >
              {submitting
                ? "Creating account..."
                : role === "organizer"
                  ? "Create organizer account"
                  : "Create volunteer account"}
            </MagneticActionButton>
          </div>
        </form>
      </section>
    </div>
  );
}
