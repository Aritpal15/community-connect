"use client";

import { useId } from "react";
import {
  BookOpen,
  BowlFood,
  FirstAid,
  HandHeart,
  PawPrint,
  Tree,
} from "@phosphor-icons/react";

interface CauseBannerProps {
  cause: string;
  slotLabel: string;
  slotTone: "open" | "low" | "full";
}

interface CauseTheme {
  bg: string;
  accent: string;
  ink: string;
  stripeColor: string;
  pattern: "canopy" | "ledger" | "crosshatch" | "diagonal" | "trail" | "grid";
  code: string;
  Icon: typeof Tree;
}

const CAUSE_THEMES: Record<string, CauseTheme> = {
  "Tree Planting": {
    bg: "bg-prussian",
    accent: "bg-whale-red",
    ink: "text-cream",
    stripeColor: "rgba(230, 226, 217, 0.14)",
    pattern: "canopy",
    code: "ECO",
    Icon: Tree,
  },
  Teaching: {
    bg: "bg-[#DAD4C7]",
    accent: "bg-prussian",
    ink: "text-prussian",
    stripeColor: "rgba(18, 50, 74, 0.14)",
    pattern: "ledger",
    code: "EDU",
    Icon: BookOpen,
  },
  "First Aid": {
    bg: "bg-[#12324A]",
    accent: "bg-whale-red",
    ink: "text-cream",
    stripeColor: "rgba(214, 58, 47, 0.28)",
    pattern: "crosshatch",
    code: "AID",
    Icon: FirstAid,
  },
  "Food Distribution": {
    bg: "bg-[#DAD4C7]",
    accent: "bg-whale-red",
    ink: "text-prussian",
    stripeColor: "rgba(18, 50, 74, 0.12)",
    pattern: "diagonal",
    code: "FOD",
    Icon: BowlFood,
  },
  "Animal Welfare": {
    bg: "bg-[#2B5270]",
    accent: "bg-[#E6E2D9]",
    ink: "text-cream",
    stripeColor: "rgba(230, 226, 217, 0.16)",
    pattern: "trail",
    code: "ANM",
    Icon: PawPrint,
  },
};

const DEFAULT_THEME: CauseTheme = {
  bg: "bg-prussian",
  accent: "bg-whale-red",
  ink: "text-cream",
  stripeColor: "rgba(230, 226, 217, 0.12)",
  pattern: "grid",
  code: "CIV",
  Icon: HandHeart,
};

function CausePatternSvg({
  pattern,
  stroke,
  uid,
}: {
  pattern: CauseTheme["pattern"];
  stroke: string;
  uid: string;
}) {
  const aidPatternId = `aid-hatch-${uid}`;
  const foodPatternId = `food-diag-${uid}`;

  switch (pattern) {
    case "canopy":
      return (
        <svg
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
          viewBox="0 0 320 64"
          aria-hidden="true"
        >
          <path
            d="M0 54 C48 26, 92 60, 140 30 S232 58, 280 28 L320 40"
            fill="none"
            stroke={stroke}
            strokeWidth="1.5"
          />
          <path
            d="M0 40 C56 14, 108 48, 160 18 S248 44, 320 14"
            fill="none"
            stroke={stroke}
            strokeWidth="1.25"
          />
          <path
            d="M0 24 C64 2, 128 32, 192 8 S272 28, 320 4"
            fill="none"
            stroke={stroke}
            strokeWidth="1"
          />
        </svg>
      );
    case "ledger":
      return (
        <svg
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
          viewBox="0 0 320 64"
          aria-hidden="true"
        >
          {[16, 32, 48].map((y) => (
            <line
              key={y}
              x1="0"
              y1={y}
              x2="320"
              y2={y}
              stroke={stroke}
              strokeWidth="1"
            />
          ))}
          {[64, 128, 192, 256].map((x) => (
            <line
              key={x}
              x1={x}
              y1="0"
              x2={x}
              y2="64"
              stroke={stroke}
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          ))}
        </svg>
      );
    case "crosshatch":
      return (
        <svg
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
          viewBox="0 0 320 64"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={aidPatternId}
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M10 4 V16 M4 10 H16"
                stroke={stroke}
                strokeWidth="1.5"
              />
            </pattern>
          </defs>
          <rect width="320" height="64" fill={`url(#${aidPatternId})`} />
        </svg>
      );
    case "diagonal":
      return (
        <svg
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
          viewBox="0 0 320 64"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={foodPatternId}
              width="14"
              height="14"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(35)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="14"
                stroke={stroke}
                strokeWidth="2.5"
              />
            </pattern>
          </defs>
          <rect width="320" height="64" fill={`url(#${foodPatternId})`} />
        </svg>
      );
    case "trail":
      return (
        <svg
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
          viewBox="0 0 320 64"
          aria-hidden="true"
        >
          <path
            d="M0 44 Q80 12 160 36 T320 20"
            fill="none"
            stroke={stroke}
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <path
            d="M0 24 Q80 54 160 20 T320 46"
            fill="none"
            stroke={stroke}
            strokeWidth="1.25"
            strokeDasharray="3 5"
          />
        </svg>
      );
    default:
      return (
        <svg
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
          viewBox="0 0 320 64"
          aria-hidden="true"
        >
          {[32, 96, 160, 224, 288].map((x) => (
            <line
              key={x}
              x1={x}
              y1="0"
              x2={x}
              y2="64"
              stroke={stroke}
              strokeWidth="1"
            />
          ))}
        </svg>
      );
  }
}

export function CauseBanner({ cause, slotLabel, slotTone }: CauseBannerProps) {
  const uid = useId().replace(/[^\w-]/g, "");
  const theme = CAUSE_THEMES[cause] ?? DEFAULT_THEME;
  const Icon = theme.Icon;
  const isLightBg = theme.bg === "bg-[#DAD4C7]";

  const slotBadgeClasses =
    slotTone === "low"
      ? "border-whale-red bg-whale-red text-on-accent"
      : slotTone === "full"
        ? isLightBg
          ? "border-prussian/45 bg-elevated text-prussian"
          : "border-cream/40 bg-prussian/80 text-cream"
        : isLightBg
          ? "border-prussian bg-prussian text-cream"
          : "border-cream/45 bg-cream/95 text-prussian";

  return (
    <div
      className={`relative flex h-[56px] w-full items-center justify-between overflow-hidden border-b-[1.5px] border-prussian px-4 ${theme.bg} ${theme.ink}`}
    >
      <CausePatternSvg
        pattern={theme.pattern}
        stroke={theme.stripeColor}
        uid={uid}
      />
      <span
        className={`absolute inset-y-0 left-0 w-1.5 ${theme.accent}`}
        aria-hidden="true"
      />

      <div className="relative z-10 flex min-w-0 items-center gap-2.5 pl-1">
        <span
          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border ${
            isLightBg
              ? "border-prussian/45 bg-elevated text-prussian"
              : "border-cream/35 bg-cream/12 text-cream"
          }`}
          aria-hidden="true"
        >
          <Icon size={15} weight="regular" />
        </span>
        <span className="truncate font-mono text-[11px] font-medium uppercase tracking-[0.07em]">
          {cause}
        </span>
      </div>

      <span
        className={`relative z-10 shrink-0 rounded-[2px] border px-2 py-1 font-mono text-[10px] font-medium uppercase leading-none tracking-[0.06em] tabular-nums ${slotBadgeClasses}`}
      >
        {slotLabel}
      </span>
    </div>
  );
}
