"use client";

import { motion } from "framer-motion";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface LedgerTabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
}

interface LedgerTabsProps<T extends string> {
  tabs: LedgerTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  layoutId?: string;
  ariaLabel?: string;
  variant?: "underline" | "segmented";
  surface?: "light" | "dark";
}

const TAB_INDICATOR_SPRING = {
  type: "spring" as const,
  stiffness: 460,
  damping: 36,
  mass: 0.7,
};

export function LedgerTabs<T extends string>({
  tabs,
  activeId,
  onChange,
  layoutId = "ledger-tab-indicator",
  ariaLabel = "Section tabs",
  variant = "underline",
  surface = "light",
}: LedgerTabsProps<T>) {
  const isDark = surface === "dark";

  return (
    <Tabs
      value={activeId}
      onValueChange={(next) => onChange(next as T)}
      className="w-full"
    >
      <TabsList
        variant={
          variant === "segmented"
            ? "default"
            : isDark
              ? "line-dark"
              : "line"
        }
        aria-label={ariaLabel}
        className={
          !isDark && variant === "underline"
            ? "border-b-[1.5px] border-prussian/25 gap-2 sm:gap-6"
            : undefined
        }
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className={
                !isDark && variant === "underline"
                  ? "rounded-[2px] rounded-b-none px-1.5 pb-3 pt-2 hover:bg-[#DAD4C7]/55"
                  : undefined
              }
            >
              {variant === "segmented" && isActive && (
                <motion.span
                  layoutId={layoutId}
                  transition={TAB_INDICATOR_SPRING}
                  className="absolute inset-0 rounded-[2px] bg-prussian"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-2">
                {tab.label}
                {typeof tab.count === "number" && (
                  <span
                    className={
                      variant === "segmented"
                        ? "font-mono text-[11px] tabular-nums opacity-80"
                        : isDark
                          ? `rounded-[2px] border px-1.5 py-0.5 font-mono text-[11px] leading-none tabular-nums ${
                              isActive
                                ? "border-whale-red bg-whale-red text-on-accent"
                                : "border-on-dark/30 bg-[#E6E2D9]/10 text-cream"
                            }`
                          : `rounded-[2px] border px-1.5 py-0.5 font-mono text-[11px] leading-none tabular-nums ${
                              isActive
                                ? "border-prussian bg-prussian text-cream"
                                : "border-prussian/25 bg-elevated text-ink-secondary"
                            }`
                    }
                  >
                    {tab.count}
                  </span>
                )}
              </span>
              {variant === "underline" && isActive && (
                <motion.span
                  layoutId={layoutId}
                  transition={TAB_INDICATOR_SPRING}
                  className={`absolute inset-x-0 bottom-0 ${
                    isDark ? "h-[3px]" : "h-[2.5px]"
                  } bg-whale-red`}
                  aria-hidden="true"
                />
              )}
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}
