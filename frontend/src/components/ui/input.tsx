// Official shadcn/ui primitive: https://ui.shadcn.com/r/styles/new-york-v4/input.json
// Restyled to Mineral Cream editorial palette (2px radius, hairline borders, zero dark/shadow defaults).
import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "min-h-[44px] w-full min-w-0 rounded-[2px] border border-prussian/30 bg-card px-3 py-2 text-[15px] text-prussian transition-[border-color,background-color] duration-[160ms] ease-[var(--ease-out)] selection:bg-prussian selection:text-cream file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-prussian placeholder:text-ink-muted/75 hover:border-prussian/55 focus-visible:border-prussian focus-visible:bg-paper disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-whale-red aria-invalid:focus-visible:border-whale-red",
        className
      )}
      {...props}
    />
  )
}

export { Input }
