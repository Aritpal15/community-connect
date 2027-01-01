// Official shadcn/ui primitive: https://ui.shadcn.com/r/styles/new-york-v4/sheet.json
// Restyled to Mineral Cream editorial palette (0px-2px radius, Phosphor X icon, zero shadows/dark defaults).
"use client"

import * as React from "react"
import { cn } from "cn"
import { X } from "@phosphor-icons/react"
import { Dialog as SheetPrimitive } from "radix-ui"

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-prussian/40 transition-opacity duration-[200ms] ease-[var(--ease-out)]",
        className
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
}) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          "fixed z-50 flex flex-col bg-cream text-prussian transition-[transform,opacity] duration-[320ms] ease-[var(--ease-drawer)]",
          side === "right" &&
            "inset-y-0 right-0 h-full w-full max-w-xl border-l border-prussian/25",
          side === "left" &&
            "inset-y-0 left-0 h-full w-full max-w-sm border-r border-prussian/25",
          side === "top" &&
            "inset-x-0 top-0 h-auto border-b border-prussian/25",
          side === "bottom" &&
            "inset-x-0 bottom-0 h-auto border-t border-prussian/25",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            aria-label="Close drawer"
            className="absolute top-5 right-6 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] border border-hairline text-prussian transition-[background-color,border-color,transform] duration-[150ms] ease-[var(--ease-out)] hover:border-prussian hover:bg-cream-hover active:scale-[0.97] disabled:pointer-events-none"
          >
            <X size={18} weight="regular" />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn(
        "flex flex-col gap-1 border-b border-hairline px-6 py-5 pr-20",
        className
      )}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        "mt-auto flex flex-col gap-2 border-t border-hairline px-6 py-4",
        className
      )}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "font-serif text-2xl font-normal tracking-[-0.02em] text-prussian",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-ink-secondary", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
