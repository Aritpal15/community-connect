import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";

export type StampTone = "neutral" | "blue" | "red" | "solid-red" | "solid-blue";

interface StatusStampProps {
  children: ReactNode;
  tone?: StampTone;
  className?: string;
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
}: StatusStampProps) {
  return (
    <Badge variant={VARIANT_MAP[tone]} className={className}>
      {children}
    </Badge>
  );
}
