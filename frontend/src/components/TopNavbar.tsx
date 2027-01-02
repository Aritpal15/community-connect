"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutGroup, motion } from "framer-motion";
import { Gear, List, SignOut, UserSquare } from "@phosphor-icons/react";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/features/auth/AuthProvider";
import { NAV_LINKS, SITE_NAME } from "@/lib/constants";

const MAGNETIC_UNDERLINE_SPRING = {
  type: "spring" as const,
  stiffness: 460,
  damping: 36,
  mass: 0.7,
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function TopNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
    setHoveredHref(null);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
      setMenuOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const navItems =
    user?.role === "admin"
      ? [...NAV_LINKS, { href: "/admin", label: "Admin" as const }]
      : [...NAV_LINKS];

  const activeHref =
    navItems.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    )?.href ?? null;

  const underlineHref = hoveredHref ?? activeHref;

  return (
    <header
      className={`sticky top-0 z-40 border-b-[1.5px] border-prussian transition-[background-color,box-shadow] duration-[200ms] ease-[var(--ease-out)] ${
        scrolled
          ? "bg-[#EDEAE2] shadow-[0_4px_14px_rgba(18,50,74,0.12)]"
          : "bg-cream/95 backdrop-blur-sm"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 md:gap-6 md:px-8">
        <Link
          href="/"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 text-prussian transition-[opacity,transform] duration-[150ms] ease-[var(--ease-out)] hover:opacity-85 active:scale-[0.98]"
        >
          <span
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-whale-red bg-whale-red font-mono text-[11px] font-medium leading-none text-on-accent"
            aria-hidden="true"
          >
            CC
          </span>
          <span className="font-serif text-[20px] font-medium tracking-[-0.02em] leading-none whitespace-nowrap">
            {SITE_NAME}
          </span>
        </Link>

        <div className="hidden items-center gap-6 md:flex">
          <LayoutGroup id="top-nav-magnetic">
            <NavigationMenu viewport={false} aria-label="Primary navigation">
              <NavigationMenuList
                onMouseLeave={() => setHoveredHref(null)}
                className="gap-1"
              >
                {navItems.map((link) => {
                  const isActive = activeHref === link.href;
                  const showUnderline = underlineHref === link.href;
                  return (
                    <NavigationMenuItem key={link.href}>
                      <NavigationMenuLink asChild active={isActive}>
                        <Link
                          href={link.href}
                          onMouseEnter={() => setHoveredHref(link.href)}
                          onFocus={() => setHoveredHref(link.href)}
                          onBlur={() => setHoveredHref(null)}
                        >
                          <span className="relative z-10">{link.label}</span>
                          {showUnderline && (
                            <motion.span
                              layoutId="nav-magnetic-underline"
                              transition={MAGNETIC_UNDERLINE_SPRING}
                              className="pointer-events-none absolute inset-x-2 bottom-0.5 h-[2.5px] bg-whale-red"
                              aria-hidden="true"
                            />
                          )}
                        </Link>
                      </NavigationMenuLink>
                    </NavigationMenuItem>
                  );
                })}
              </NavigationMenuList>
            </NavigationMenu>
          </LayoutGroup>

          <div className="flex shrink-0 items-center justify-end gap-2 border-l border-prussian/25 pl-5">
            {loading ? (
              <div
                className="editorial-skeleton h-9 w-[196px] rounded-[2px]"
                aria-hidden="true"
              />
            ) : user ? (
              <>
                <span
                  className="inline-flex min-h-[40px] items-center gap-2 text-[14px] font-medium text-prussian"
                  title={user.full_name}
                >
                  <span
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-prussian/45 bg-elevated font-mono text-[10px] font-medium uppercase leading-none text-prussian"
                    aria-hidden="true"
                  >
                    {getInitials(user.full_name)}
                  </span>
                  <span className="max-w-[112px] truncate">
                    {user.full_name.split(" ")[0]}
                  </span>
                </span>
                <span
                  className="select-none text-prussian/35"
                  aria-hidden="true"
                >
                  ·
                </span>
                <Link
                  href="/settings"
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-[2px] border px-2.5 py-1.5 text-[14px] whitespace-nowrap transition-[color,background-color,border-color,transform] duration-[150ms] ease-[var(--ease-out)] active:translate-y-0 ${
                    pathname === "/settings"
                      ? "border-whale-red bg-[#DAD4C7]/60 font-medium text-prussian"
                      : "border-transparent text-ink-secondary hover:border-prussian/35 hover:bg-[#DAD4C7]/60 hover:text-prussian"
                  }`}
                >
                  <Gear size={16} weight="regular" aria-hidden="true" />
                  <span>Settings</span>
                </Link>
                <span
                  className="select-none text-prussian/35"
                  aria-hidden="true"
                >
                  ·
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[2px] border border-prussian/40 bg-elevated px-2.5 py-1.5 text-[14px] whitespace-nowrap text-prussian transition-[background-color,border-color,transform,box-shadow] duration-[150ms] ease-[var(--ease-out)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:border-prussian hover:bg-[#DAD4C7]/70 hover:shadow-[2px_2px_0_#12324A] active:translate-x-0 active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <SignOut size={16} weight="regular" aria-hidden="true" />
                  <span>{signingOut ? "Signing out" : "Sign out"}</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex min-h-[40px] items-center rounded-[2px] px-3 text-[15px] text-ink-secondary transition-[color,background-color] duration-[150ms] ease-[var(--ease-out)] hover:bg-[#DAD4C7]/60 hover:text-prussian"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="tactile-lift inline-flex min-h-[40px] items-center rounded-[2px] border-[1.5px] border-prussian bg-prussian px-4 py-1.5 text-[14px] font-medium text-cream hover:bg-ink-secondary"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Open menu"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border-[1.5px] border-prussian/40 bg-elevated text-prussian transition-[background-color,border-color,transform] duration-[150ms] ease-[var(--ease-out)] hover:border-prussian hover:bg-[#DAD4C7]/70 active:scale-[0.97] md:hidden"
            >
              <List size={20} weight="regular" />
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="max-w-[300px] sm:max-w-xs md:hidden">
            <SheetHeader>
              <SheetTitle>{SITE_NAME}</SheetTitle>
              <SheetDescription className="sr-only">
                Site navigation links and account controls.
              </SheetDescription>
            </SheetHeader>
            <nav
              aria-label="Mobile navigation"
              className="flex flex-1 flex-col divide-y divide-prussian/20 px-6 py-2"
            >
              {navItems.map((link) => {
                const isActive = activeHref === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex min-h-[48px] items-center justify-between py-2 text-[15px] transition-[color,background-color] duration-[150ms] hover:bg-[#DAD4C7]/50 ${
                      isActive
                        ? "border-l-[3px] border-l-whale-red pl-3 font-medium text-prussian"
                        : "pl-1 text-prussian"
                    }`}
                  >
                    <span>{link.label}</span>
                  </Link>
                );
              })}
              {user ? (
                <div className="flex flex-col gap-3 pt-6">
                  <div className="flex min-h-[44px] items-center gap-2.5 rounded-[2px] border-[1.5px] border-prussian/35 bg-elevated px-3.5 text-[15px] font-medium text-prussian">
                    <UserSquare
                      size={18}
                      weight="regular"
                      className="shrink-0 text-ink-muted"
                      aria-hidden="true"
                    />
                    <span className="truncate">{user.full_name}</span>
                  </div>
                  <Link
                    href="/settings"
                    className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] border-[1.5px] px-4 text-[15px] font-medium transition-[background-color,border-color] duration-[150ms] ${
                      pathname === "/settings"
                        ? "border-whale-red bg-[#DAD4C7]/60 text-prussian"
                        : "border-prussian/35 bg-elevated text-prussian hover:border-prussian hover:bg-[#DAD4C7]/70"
                    }`}
                  >
                    <Gear size={18} weight="regular" aria-hidden="true" />
                    <span>Settings</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[2px] border-[1.5px] border-prussian bg-prussian px-4 text-[15px] font-medium text-cream transition-[background-color] duration-[150ms] hover:bg-ink-secondary disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <SignOut size={18} weight="regular" aria-hidden="true" />
                    <span>{signingOut ? "Signing out" : "Sign out"}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3 pt-6">
                  <Link
                    href="/login"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] border-[1.5px] border-prussian/45 bg-elevated px-4 text-[15px] font-medium text-prussian transition-[background-color] duration-[150ms] hover:bg-[#DAD4C7]/70"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] border-[1.5px] border-whale-red bg-whale-red px-4 text-[15px] font-medium text-on-accent transition-[background-color] duration-[150ms] hover:bg-whale-red-hover"
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
