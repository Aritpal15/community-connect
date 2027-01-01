"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import Magnet from "@/components/react-bits/Magnet";

interface BaseProps {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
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
    "bg-whale-red text-on-accent border border-whale-red hover:bg-whale-red-hover hover:border-whale-red-hover",
  secondary:
    "bg-transparent text-prussian border border-prussian/45 hover:border-prussian hover:bg-cream-hover",
  ghost:
    "bg-transparent text-prussian border border-transparent hover:bg-cream-hover",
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
    "transition-[background-color,border-color,color,transform] duration-[160ms] ease-[var(--ease-out)] active:scale-[0.97]",
    "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100",
    VARIANT_CLASSES[variant],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const inner =
    props.href !== undefined ? (
      <Link
        href={props.href}
        onClick={props.onClick}
        aria-label={ariaLabel}
        className={sharedClasses}
      >
        {children}
      </Link>
    ) : (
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

  return (
    <Magnet
      padding={36}
      magnetStrength={4.5}
      maxOffset={7}
      tilt={0}
      scale={1}
      disabled={disabled}
      wrapperClassName={fullWidth ? "w-full" : "inline-block"}
      innerClassName={fullWidth ? "w-full" : "inline-block"}
    >
      {inner}
    </Magnet>
  );
}
