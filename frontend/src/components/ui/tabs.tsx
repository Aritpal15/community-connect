// Official shadcn/ui primitive: https://ui.shadcn.com/r/styles/new-york-v4/tabs.json
// Restyled to Mineral Cream editorial palette (0px-2px radius, zero transition-all, zero dark/shadow defaults).
"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Tabs as TabsPrimitive } from "radix-ui"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        "group/tabs flex gap-2 data-[orientation=horizontal]:flex-col",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex items-center text-ink-muted group-data-[orientation=vertical]/tabs:flex-col",
  {
    variants: {
      variant: {
        default:
          "w-full rounded-[2px] border border-prussian/35 bg-paper p-0.5",
        line: "w-full justify-start gap-6 overflow-x-auto rounded-none border-b border-hairline bg-transparent p-0",
        "line-dark":
          "w-full justify-start gap-2 overflow-x-auto rounded-none border-b-0 bg-transparent p-0 text-on-dark-muted",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function TabsList({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> &
  VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-transparent text-sm font-medium whitespace-nowrap transition-[color,background-color,transform] duration-[160ms] ease-[var(--ease-out)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "group-data-[variant=default]/tabs-list:min-h-[40px] group-data-[variant=default]/tabs-list:flex-1 group-data-[variant=default]/tabs-list:px-4 group-data-[variant=default]/tabs-list:py-2 group-data-[variant=default]/tabs-list:text-prussian group-data-[variant=default]/tabs-list:hover:text-ink-secondary group-data-[variant=default]/tabs-list:data-[state=active]:text-cream",
        "group-data-[variant=line]/tabs-list:min-h-[44px] group-data-[variant=line]/tabs-list:px-0 group-data-[variant=line]/tabs-list:pb-3 group-data-[variant=line]/tabs-list:pt-2 group-data-[variant=line]/tabs-list:text-[15px] group-data-[variant=line]/tabs-list:text-ink-muted group-data-[variant=line]/tabs-list:hover:text-prussian group-data-[variant=line]/tabs-list:data-[state=active]:text-prussian",
        "group-data-[variant=line-dark]/tabs-list:min-h-[44px] group-data-[variant=line-dark]/tabs-list:rounded-none group-data-[variant=line-dark]/tabs-list:px-3.5 group-data-[variant=line-dark]/tabs-list:pb-3.5 group-data-[variant=line-dark]/tabs-list:pt-2.5 group-data-[variant=line-dark]/tabs-list:text-[15px] group-data-[variant=line-dark]/tabs-list:text-on-dark-muted group-data-[variant=line-dark]/tabs-list:hover:bg-[#E6E2D9]/10 group-data-[variant=line-dark]/tabs-list:hover:text-cream group-data-[variant=line-dark]/tabs-list:data-[state=active]:bg-[#E6E2D9]/[0.1] group-data-[variant=line-dark]/tabs-list:data-[state=active]:font-medium group-data-[variant=line-dark]/tabs-list:data-[state=active]:text-cream",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
