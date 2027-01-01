"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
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
import { EDITORIAL_EASE_OUT, NAV_LINKS, SITE_NAME } from "@/lib/constants";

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

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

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

  return (
    <header className="sticky top-0 z-40 border-b-[1.5px] border-prussian/25 bg-cream/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-6 md:px-8">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2.5 text-prussian transition-[opacity,transform] duration-[150ms] ease-[var(--ease-out)] hover:opacity-80 active:scale-[0.98]"
        >
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] border border-whale-red bg-whale-red font-mono text-[11px] font-medium leading-none text-on-accent"
            aria-hidden="true"
          >
            CC
          </span>
          <span className="font-serif text-[20px] font-medium tracking-[-0.02em] leading-none">
            {SITE_NAME}
          </span>
        </Link>

        <div className="hidden items-center gap-6 md:flex">
          <NavigationMenu viewport={false} aria-label="Primary navigation">
            <NavigationMenuList>
              {NAV_LINKS.map((link) => {
                const isActive =
                  pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <NavigationMenuItem key={link.href}>
                    <NavigationMenuLink asChild active={isActive}>
                      <Link href={link.href}>
                        {link.label}
                        {isActive && (
                          <motion.span
                            layoutId="nav-active-rule"
                            transition={{
                              duration: 0.22,
                              ease: EDITORIAL_EASE_OUT,
                            }}
                            className="absolute inset-x-0 bottom-0 h-[2px] bg-whale-red"
                            aria-hidden="true"
                          />
                        )}
                      </Link>
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                );
              })}
              {user?.role === "admin" && (
                <NavigationMenuItem>
                  <NavigationMenuLink
                    asChild
                    active={
                      pathname === "/admin" || pathname.startsWith("/admin/")
                    }
                  >
                    <Link href="/admin">
                      Admin
                      {(pathname === "/admin" ||
                        pathname.startsWith("/admin/")) && (
                        <motion.span
                          layoutId="nav-active-rule"
                          transition={{
                            duration: 0.22,
                            ease: EDITORIAL_EASE_OUT,
                          }}
                          className="absolute inset-x-0 bottom-0 h-[2px] bg-whale-red"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              )}
            </NavigationMenuList>
          </NavigationMenu>

          <div className="flex shrink-0 items-center justify-end gap-2.5 border-l border-hairline pl-5">
            {loading ? (
              <div
                className="editorial-skeleton h-9 w-[180px] rounded-[2px]"
                aria-hidden="true"
              />
            ) : user ? (
              <>
                <span
                  className="inline-flex min-h-[40px] items-center gap-2 pr-1 text-[14px] text-ink-secondary"
                  title={user.full_name}
                >
                  <span
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-prussian/35 bg-paper font-mono text-[10px] font-medium uppercase leading-none text-prussian"
                    aria-hidden="true"
                  >
                    {getInitials(user.full_name)}
                  </span>
                  <span className="max-w-[96px] truncate">
                    {user.full_name.split(" ")[0]}
                  </span>
                </span>
                <Link
                  href="/settings"
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[2px] border px-3 py-1.5 text-[14px] whitespace-nowrap transition-[color,background-color,border-color,transform] duration-[150ms] ease-[var(--ease-out)] active:scale-[0.97] ${
                    pathname === "/settings"
                      ? "border-whale-red bg-prussian/[0.08] font-medium text-prussian"
                      : "border-prussian/30 bg-paper text-prussian hover:border-prussian hover:bg-recessed/70"
                  }`}
                >
                  <Gear size={16} weight="regular" aria-hidden="true" />
                  <span>Settings</span>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[2px] border border-prussian/35 px-3 py-1.5 text-[14px] whitespace-nowrap text-prussian transition-[background-color,border-color,transform] duration-[150ms] ease-[var(--ease-out)] hover:border-prussian hover:bg-cream-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <SignOut size={16} weight="regular" aria-hidden="true" />
                  <span>{signingOut ? "Signing out" : "Sign out"}</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex min-h-[44px] items-center text-[15px] text-ink-secondary transition-[color,transform] duration-[150ms] ease-[var(--ease-out)] hover:text-prussian active:scale-[0.97]"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex min-h-[40px] items-center rounded-[2px] border border-prussian bg-prussian px-4 py-1.5 text-[14px] font-medium text-cream transition-[background-color,border-color,transform] duration-[150ms] ease-[var(--ease-out)] hover:border-ink-secondary hover:bg-ink-secondary active:scale-[0.97]"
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
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] border border-hairline text-prussian transition-[background-color,border-color,transform] duration-[150ms] ease-[var(--ease-out)] hover:border-prussian hover:bg-cream-hover active:scale-[0.97] md:hidden"
            >
              <List size={20} weight="regular" />
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="max-w-xs md:hidden">
            <SheetHeader>
              <SheetTitle>{SITE_NAME}</SheetTitle>
              <SheetDescription className="sr-only">
                Site navigation links and account controls.
              </SheetDescription>
            </SheetHeader>
            <nav
              aria-label="Mobile navigation"
              className="flex flex-1 flex-col divide-y divide-hairline px-6 py-2"
            >
              {NAV_LINKS.map((link) => {
                const isActive =
                  pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex min-h-[44px] items-center py-2 text-[15px] transition-[color,transform] duration-[150ms] active:scale-[0.98] ${
                      isActive
                        ? "font-medium text-whale-red-text"
                        : "text-prussian"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
              {user?.role === "admin" && (
                <Link
                  href="/admin"
                  className={`flex min-h-[44px] items-center py-2 text-[15px] transition-[color,transform] duration-[150ms] active:scale-[0.98] ${
                    pathname === "/admin" || pathname.startsWith("/admin/")
                      ? "font-medium text-whale-red-text"
                      : "text-prussian"
                  }`}
                >
                  Admin
                </Link>
              )}
              {user ? (
                <div className="flex flex-col gap-3 pt-6">
                  <div className="flex min-h-[44px] items-center gap-2 rounded-[2px] border border-hairline bg-paper px-4 text-[15px] font-medium text-prussian">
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
                    className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] border px-4 text-[15px] font-medium transition-[background-color,border-color,transform] duration-[150ms] active:scale-[0.97] ${
                      pathname === "/settings"
                        ? "border-whale-red bg-prussian/[0.08] text-prussian"
                        : "border-prussian/35 bg-paper text-prussian hover:border-prussian hover:bg-recessed/70"
                    }`}
                  >
                    <Gear size={18} weight="regular" aria-hidden="true" />
                    <span>Settings</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-prussian/40 px-4 text-[15px] font-medium text-prussian transition-[background-color,transform] duration-[150ms] hover:bg-cream-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <SignOut size={18} weight="regular" aria-hidden="true" />
                    <span>{signingOut ? "Signing out" : "Sign out"}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3 pt-6">
                  <Link
                    href="/login"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] border border-prussian/40 px-4 text-[15px] font-medium text-prussian transition-[background-color,transform] duration-[150ms] hover:bg-cream-hover active:scale-[0.97]"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] border border-whale-red bg-whale-red px-4 text-[15px] font-medium text-on-accent transition-[background-color,transform] duration-[150ms] hover:bg-whale-red-hover active:scale-[0.97]"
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
