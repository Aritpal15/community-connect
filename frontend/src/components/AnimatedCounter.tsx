"use client";

import CountUp from "@/components/react-bits/CountUp";

interface AnimatedCounterProps {
  to: number;
  suffix?: string;
  prefix?: string;
  className?: string;
  duration?: number;
}

export function AnimatedCounter({
  to,
  suffix = "",
  prefix = "",
  className = "",
  duration = 1.15,
}: AnimatedCounterProps) {
  return (
    <CountUp
      to={to}
      from={0}
      prefix={prefix}
      suffix={suffix}
      duration={duration}
      easing="easeOut"
      trigger="view"
      className={`tabular-nums ${className}`}
    />
  );
}
