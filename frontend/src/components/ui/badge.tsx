// Official shadcn/ui primitive: https://ui.shadcn.com/r/styles/new-york-v4/badge.json
// Restyled to Mineral Cream editorial palette (0px-2px radius, zero pills, zero dark defaults).
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-[2px] border px-2 py-1 font-mono text-[11px] uppercase leading-none tracking-[0.06em] whitespace-nowrap transition-[color,background-color,border-color] duration-[150ms] ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prussian [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-prussian/30 bg-transparent text-ink-secondary",
        secondary: "border-support-blue/60 bg-paper text-ink-secondary",
        destructive: "border-whale-red bg-transparent text-whale-red-text",
        "solid-red": "border-whale-red bg-whale-red text-on-accent",
        "solid-blue": "border-prussian bg-prussian text-cream",
        outline: "border-hairline text-prussian bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
