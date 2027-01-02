"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

export type StampTone = "neutral" | "blue" | "red" | "solid-red" | "solid-blue";

interface StatusStampProps {
  children: ReactNode;
  tone?: StampTone;
  className?: string;
  /** Pass a changing value (e.g. status) to trigger a crisp 0.94 -> 1.0 spring pop. */
  popKey?: string;
}

const VARIANT_MAP: Record<
  StampTone,
  "default" | "secondary" | "destructive" | "solid-red" | "solid-blue"
> = {
  neutral: "default",
  blue: "secondary",
  red: "destructive",
  "solid-red": "solid-red",
  "solid-blue": "solid-blue",
};

export function StatusStamp({
  children,
  tone = "neutral",
  className = "",
  popKey,
}: StatusStampProps) {
  if (popKey !== undefined) {
    return (
      <motion.span
        key={popKey}
        initial={{ scale: 0.94, opacity: 0.82 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          type: "spring",
          stiffness: 520,
          damping: 26,
          mass: 0.6,
        }}
        className="inline-flex shrink-0 origin-center"
      >
        <Badge variant={VARIANT_MAP[tone]} className={className}>
          {children}
        </Badge>
      </motion.span>
    );
  }

  return (
    <Badge variant={VARIANT_MAP[tone]} className={className}>
      {children}
    </Badge>
  );
}
