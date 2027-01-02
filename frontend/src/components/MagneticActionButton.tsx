"use client";

import Link from "next/link";
import type { ReactNode } from "react";

interface BaseProps {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "on-dark";
  className?: string;
  disabled?: boolean;
  fullWidth?: boolean;
}

interface ButtonProps extends BaseProps {
  href?: undefined;
  type?: "button" | "submit" | "reset";
  onClick?: () => void;
  ariaLabel?: string;
}

interface LinkProps extends BaseProps {
  href: string;
  onClick?: () => void;
  ariaLabel?: string;
}

export type MagneticActionButtonProps = ButtonProps | LinkProps;

const VARIANT_CLASSES: Record<NonNullable<BaseProps["variant"]>, string> = {
  primary:
    "tactile-lift bg-whale-red text-on-accent border-[1.5px] border-prussian hover:bg-whale-red-hover",
  secondary:
    "tactile-lift bg-elevated text-prussian border-[1.5px] border-prussian/70 hover:border-prussian hover:bg-card",
  ghost:
    "bg-transparent text-prussian border border-transparent hover:bg-[#DAD4C7]/65 active:bg-[#DAD4C7]",
  "on-dark":
    "tactile-lift-on-dark bg-whale-red text-on-accent border-[1.5px] border-cream hover:bg-whale-red-hover",
};

export function MagneticActionButton(props: MagneticActionButtonProps) {
  const {
    children,
    variant = "primary",
    className = "",
    disabled = false,
    fullWidth = false,
    ariaLabel,
  } = props;

  const sharedClasses = [
    "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] px-5 py-2.5 text-[15px] font-medium whitespace-nowrap select-none cursor-pointer",
    "disabled:opacity-60 disabled:cursor-not-allowed",
    VARIANT_CLASSES[variant],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (props.href !== undefined) {
    return (
      <Link
        href={props.href}
        onClick={props.onClick}
        aria-label={ariaLabel}
        className={sharedClasses}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      type={props.type ?? "button"}
      onClick={props.onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={sharedClasses}
    >
      {children}
    </button>
  );
}
