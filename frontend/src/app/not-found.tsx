import Link from "next/link";
import { MagneticActionButton } from "@/components/MagneticActionButton";
import { StatusStamp } from "@/components/StatusStamp";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[68vh] max-w-3xl flex-col items-start justify-center gap-6 px-6 py-20 md:px-8">
      <StatusStamp tone="red">Error 404</StatusStamp>
      <h1 className="font-serif text-5xl font-normal tracking-[-0.025em] text-prussian md:text-6xl">
        Page not found
      </h1>
      <p className="max-w-md text-[17px] leading-relaxed text-ink-secondary">
        That link does not match a current page or volunteer drive. Check the
        address, or head back to the directory.
      </p>
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <MagneticActionButton href="/projects" variant="primary">
          Browse projects
        </MagneticActionButton>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center px-2 text-[15px] font-medium text-prussian underline decoration-prussian/40 underline-offset-4 hover:text-whale-red-text hover:decoration-whale-red-text"
        >
          Return home
        </Link>
      </div>
    </section>
  );
}
