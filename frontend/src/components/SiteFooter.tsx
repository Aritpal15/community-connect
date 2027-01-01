import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer
      id="site-footer"
      className="border-t-[1.5px] border-whale-red bg-prussian text-on-dark"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-14 md:flex-row md:items-end md:justify-between md:px-8">
        <div className="max-w-sm space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-on-dark transition-opacity duration-[150ms] hover:opacity-85"
          >
            <span
              className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] bg-whale-red font-mono text-[10px] font-medium leading-none text-on-accent"
              aria-hidden="true"
            >
              CC
            </span>
            <span className="font-serif text-xl font-medium tracking-[-0.02em]">
              {SITE_NAME}
            </span>
          </Link>
          <p className="text-sm leading-relaxed text-on-dark-muted">
            A local directory for finding and organizing volunteer drives across
            six Indian cities.
          </p>
        </div>

        <div className="flex flex-wrap gap-x-10 gap-y-6 text-sm">
          <div className="flex flex-col gap-1 md:gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-on-dark-muted">
              Directory
            </span>
            <Link
              href="/projects"
              className="inline-flex min-h-[40px] items-center text-on-dark transition-colors duration-[150ms] hover:text-whale-red md:min-h-0"
            >
              Projects
            </Link>
            <Link
              href="/applications"
              className="inline-flex min-h-[40px] items-center text-on-dark transition-colors duration-[150ms] hover:text-whale-red md:min-h-0"
            >
              Applications
            </Link>
            <Link
              href="/organize"
              className="inline-flex min-h-[40px] items-center text-on-dark transition-colors duration-[150ms] hover:text-whale-red md:min-h-0"
            >
              Organize
            </Link>
          </div>
          <div className="flex flex-col gap-1 md:gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-on-dark-muted">
              Account
            </span>
            <Link
              href="/login"
              className="inline-flex min-h-[40px] items-center text-on-dark transition-colors duration-[150ms] hover:text-whale-red md:min-h-0"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex min-h-[40px] items-center text-on-dark transition-colors duration-[150ms] hover:text-whale-red md:min-h-0"
            >
              Sign up
            </Link>
            <Link
              href="/settings"
              className="inline-flex min-h-[40px] items-center text-on-dark transition-colors duration-[150ms] hover:text-whale-red md:min-h-0"
            >
              Settings
            </Link>
          </div>
          <div className="flex flex-col gap-1 md:gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-on-dark-muted">
              Legal
            </span>
            <Link
              href="/privacy"
              className="inline-flex min-h-[40px] items-center text-on-dark transition-colors duration-[150ms] hover:text-whale-red md:min-h-0"
            >
              Privacy policy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-[40px] items-center text-on-dark transition-colors duration-[150ms] hover:text-whale-red md:min-h-0"
            >
              Terms of use
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-hairline-on-dark">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-4 text-xs text-on-dark-muted md:px-8">
          <span className="font-mono uppercase tracking-[0.08em]">
            Community Connect India
          </span>
          <span className="font-mono tabular-nums">2026</span>
        </div>
      </div>
    </footer>
  );
}
