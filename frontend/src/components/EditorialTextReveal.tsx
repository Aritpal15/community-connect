"use client";

import SplitText from "@/components/react-bits/SplitText";

interface EditorialTextRevealProps {
  text: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
  delay?: number;
  duration?: number;
  trigger?: "load" | "view";
  textAlign?: "left" | "center" | "right";
}

export function EditorialTextReveal({
  text,
  as = "h1",
  className = "",
  delay = 36,
  duration = 0.65,
  trigger = "load",
  textAlign = "left",
}: EditorialTextRevealProps) {
  return (
    <SplitText
      text={text}
      tag={as}
      splitType="words"
      effect="rise"
      trigger={trigger}
      textAlign={textAlign}
      delay={delay}
      duration={duration}
      ease="power3.out"
      from={{ opacity: 0, y: 18 }}
      to={{ opacity: 1, y: 0 }}
      threshold={0.15}
      rootMargin="-40px"
      className={`font-serif font-normal tracking-[-0.025em] leading-[1.06] text-prussian ${className}`}
    />
  );
}
