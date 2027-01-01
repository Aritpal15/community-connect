"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeSlash } from "@phosphor-icons/react";
import { HairlineInput } from "@/components/HairlineInput";
import { MagneticActionButton } from "@/components/MagneticActionButton";
import { NoticeBanner } from "@/components/NoticeBanner";
import { StatusStamp } from "@/components/StatusStamp";
import { useAuth } from "@/features/auth/AuthProvider";
import {
  sanitizeNextPath,
  validateEmail,
  validateLoginPassword,
} from "@/features/auth/auth-validation";
import { ApiError, apiFetch } from "@/lib/api-client";
import type { User } from "@/lib/types";

interface FieldErrors {
  email?: string;
  password?: string;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, setUser } = useAuth();
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/projects");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [website, setWebsite] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(nextPath);
    }
  }, [authLoading, user, nextPath, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLockRef.current) return;
    setFormError(null);

    const errors: FieldErrors = {
      email: validateEmail(email),
      password: validateLoginPassword(password),
    };
    setFieldErrors(errors);
    if (errors.email || errors.password) {
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const signedInUser = await apiFetch<User>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          website,
        }),
      });
      setUser(signedInUser);
      router.replace(nextPath);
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
        <StatusStamp tone="neutral">Member Access</StatusStamp>
        <h1 className="font-serif text-[40px] font-normal leading-[1.08] tracking-[-0.025em] text-prussian md:text-[48px]">
          Sign in to your account
        </h1>
        <p className="max-w-md text-[16px] leading-relaxed text-ink-secondary">
          Track the drives you have applied for, update your city details, or
          manage listings once your organizer account is verified.
        </p>
        <div className="space-y-3 border-t border-hairline pt-6 text-sm text-ink-muted">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em]">
              Session storage
            </span>
            <span className="text-ink-secondary">HttpOnly cookie</span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em]">
              Need an account
            </span>
            <Link
              href={
                nextPath !== "/projects"
                  ? `/signup?next=${encodeURIComponent(nextPath)}`
                  : "/signup"
              }
              className="text-prussian underline decoration-prussian/40 underline-offset-4 hover:decoration-whale-red"
            >
              Create one
            </Link>
          </div>
        </div>
      </div>

      <section
        aria-label="Sign in form"
        className="rounded-[4px] border border-hairline bg-paper p-6 md:p-8 lg:col-span-7"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError && <NoticeBanner tone="error" message={formError} />}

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
              autoComplete="current-password"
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

          <div className="sr-only" aria-hidden="true">
            <label htmlFor="login-website">Website</label>
            <input
              id="login-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </div>

          <div className="pt-2">
            <MagneticActionButton
              type="submit"
              variant="primary"
              fullWidth
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Sign in"}
            </MagneticActionButton>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-4 text-sm text-ink-secondary">
            <span>New to Community Connect</span>
            <Link
              href={
                nextPath !== "/projects"
                  ? `/signup?next=${encodeURIComponent(nextPath)}`
                  : "/signup"
              }
              className="font-medium text-prussian underline decoration-prussian/40 underline-offset-4 hover:decoration-whale-red"
            >
              Register as volunteer or organizer
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}
