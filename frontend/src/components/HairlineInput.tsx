import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { Input } from "@/components/ui/input";

interface FieldShellProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

function FieldShell({ label, htmlFor, error, hint, children }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={htmlFor}
        className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-secondary"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm text-whale-red-text">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-sm text-ink-muted tabular-nums">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const CONTROL_BASE =
  "w-full min-h-[44px] rounded-[2px] border border-prussian/30 bg-card px-3 py-2 text-[15px] text-prussian placeholder:text-ink-muted transition-[border-color,background-color] duration-[160ms] ease-[var(--ease-out)] hover:border-prussian/55 focus-visible:border-prussian focus-visible:bg-paper";

export interface HairlineInputProps
  extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function HairlineInput({
  label,
  id,
  name,
  error,
  hint,
  className = "",
  ...rest
}: HairlineInputProps) {
  const fieldId = id ?? name ?? label.toLowerCase().replace(/\s+/g, "-");
  const describedBy = error
    ? `${fieldId}-error`
    : hint
      ? `${fieldId}-hint`
      : undefined;

  return (
    <FieldShell label={label} htmlFor={fieldId} error={error} hint={hint}>
      <Input
        id={fieldId}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`${error ? "border-whale-red focus-visible:border-whale-red" : ""} ${className}`}
        {...rest}
      />
    </FieldShell>
  );
}

export interface HairlineSelectProps
  extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

export function HairlineSelect({
  label,
  id,
  name,
  error,
  hint,
  className = "",
  children,
  ...rest
}: HairlineSelectProps) {
  const fieldId = id ?? name ?? label.toLowerCase().replace(/\s+/g, "-");
  const describedBy = error
    ? `${fieldId}-error`
    : hint
      ? `${fieldId}-hint`
      : undefined;

  return (
    <FieldShell label={label} htmlFor={fieldId} error={error} hint={hint}>
      <select
        id={fieldId}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`${CONTROL_BASE} ${error ? "border-whale-red focus-visible:border-whale-red" : ""} ${className}`}
        {...rest}
      >
        {children}
      </select>
    </FieldShell>
  );
}

export interface HairlineTextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function HairlineTextarea({
  label,
  id,
  name,
  error,
  hint,
  className = "",
  rows = 4,
  ...rest
}: HairlineTextareaProps) {
  const fieldId = id ?? name ?? label.toLowerCase().replace(/\s+/g, "-");
  const describedBy = error
    ? `${fieldId}-error`
    : hint
      ? `${fieldId}-hint`
      : undefined;

  return (
    <FieldShell label={label} htmlFor={fieldId} error={error} hint={hint}>
      <textarea
        id={fieldId}
        name={name}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`${CONTROL_BASE} min-h-[104px] resize-y ${error ? "border-whale-red focus-visible:border-whale-red" : ""} ${className}`}
        {...rest}
      />
    </FieldShell>
  );
}
