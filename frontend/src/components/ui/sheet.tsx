// Official shadcn/ui primitive: https://ui.shadcn.com/r/styles/new-york-v4/sheet.json
// Restyled to Mineral Cream editorial palette (0px-2px radius, Phosphor X icon, compositor-only Framer Motion slide/backdrop).
"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "cn";
import { X } from "@phosphor-icons/react";
import { Dialog as SheetPrimitive } from "radix-ui";

const SheetOpenContext = React.createContext<boolean>(false);

const DRAWER_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

function Sheet({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Root>) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  return (
    <SheetOpenContext.Provider value={open}>
      <SheetPrimitive.Root
        data-slot="sheet"
        open={open}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </SheetOpenContext.Provider>
  );
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

const SLIDE_OFFSETS = {
  right: { initial: { x: "100%" }, animate: { x: 0 }, exit: { x: "100%" } },
  left: { initial: { x: "-100%" }, animate: { x: 0 }, exit: { x: "-100%" } },
  top: { initial: { y: "-100%" }, animate: { y: 0 }, exit: { y: "-100%" } },
  bottom: { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%" } },
} as const;

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left";
  showCloseButton?: boolean;
}) {
  const open = React.useContext(SheetOpenContext);
  const offset = SLIDE_OFFSETS[side];

  return (
    <AnimatePresence>
      {open && (
        <SheetPortal forceMount>
          <SheetPrimitive.Overlay asChild forceMount>
            <motion.div
              data-slot="sheet-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: DRAWER_EASE }}
              className="fixed inset-0 z-50 bg-prussian/45 backdrop-blur-[1px]"
            />
          </SheetPrimitive.Overlay>
          <SheetPrimitive.Content
            asChild
            forceMount
            data-slot="sheet-content"
            {...props}
          >
            <motion.div
              initial={offset.initial}
              animate={offset.animate}
              exit={offset.exit}
              transition={{ duration: 0.3, ease: DRAWER_EASE }}
              className={cn(
                "fixed z-50 flex flex-col bg-cream text-prussian shadow-[-6px_0_24px_rgba(18,50,74,0.18)]",
                side === "right" &&
                  "inset-y-0 right-0 h-full w-full max-w-xl border-l-[1.5px] border-prussian",
                side === "left" &&
                  "inset-y-0 left-0 h-full w-full max-w-sm border-r-[1.5px] border-prussian",
                side === "top" &&
                  "inset-x-0 top-0 h-auto border-b-[1.5px] border-prussian",
                side === "bottom" &&
                  "inset-x-0 bottom-0 h-auto border-t-[1.5px] border-prussian",
                className
              )}
            >
              {children}
              {showCloseButton && (
                <SheetPrimitive.Close
                  aria-label="Close drawer"
                  className="tactile-lift absolute top-4 right-5 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] border-[1.5px] border-prussian/40 bg-elevated text-prussian hover:border-prussian hover:bg-[#DAD4C7]/70 disabled:pointer-events-none"
                >
                  <X size={18} weight="regular" />
                  <span className="sr-only">Close</span>
                </SheetPrimitive.Close>
              )}
            </motion.div>
          </SheetPrimitive.Content>
        </SheetPortal>
      )}
    </AnimatePresence>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn(
        "flex flex-col gap-1 border-b-[1.5px] border-prussian/25 bg-elevated px-6 py-4 pr-20",
        className
      )}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        "mt-auto flex flex-col gap-2 border-t-[1.5px] border-prussian/25 bg-elevated px-6 py-4",
        className
      )}
      {...props}
    />
  );
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "font-serif text-[23px] font-normal leading-tight tracking-[-0.02em] text-prussian",
        className
      )}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("font-mono text-[11px] uppercase tracking-[0.06em] text-ink-secondary tabular-nums", className)}
      {...props}
    />
  );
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
};
