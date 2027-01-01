"use client";

import { motion } from "framer-motion";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EDITORIAL_EASE_OUT } from "@/lib/constants";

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
}

export function LedgerTabs<T extends string>({
  tabs,
  activeId,
  onChange,
  layoutId = "ledger-tab-indicator",
  ariaLabel = "Section tabs",
  variant = "underline",
}: LedgerTabsProps<T>) {
  return (
    <Tabs
      value={activeId}
      onValueChange={(next) => onChange(next as T)}
      className="w-full"
    >
      <TabsList
        variant={variant === "segmented" ? "default" : "line"}
        aria-label={ariaLabel}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <TabsTrigger key={tab.id} value={tab.id}>
              {variant === "segmented" && isActive && (
                <motion.span
                  layoutId={layoutId}
                  transition={{ duration: 0.24, ease: EDITORIAL_EASE_OUT }}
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
                        : "rounded-[2px] border border-prussian/20 px-1.5 py-0.5 font-mono text-[11px] leading-none tabular-nums text-ink-secondary"
                    }
                  >
                    {tab.count}
                  </span>
                )}
              </span>
              {variant === "underline" && isActive && (
                <motion.span
                  layoutId={layoutId}
                  transition={{ duration: 0.22, ease: EDITORIAL_EASE_OUT }}
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-whale-red"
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
