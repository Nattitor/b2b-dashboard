"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  LayoutDashboard,
  Search,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { Brand } from "@/components/brand/Brand";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const navItems = [
  { name: "Overview", href: "/", icon: LayoutDashboard },
  { name: "Transactions", href: "/transactions", icon: ArrowLeftRight },
  { name: "Collections", href: "/collections", icon: AlertCircle },
];

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function Topbar() {
  const pathname = usePathname();
  const isTransactions = pathname === "/transactions";
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isTransactions) return;
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key === "/" &&
        !event.isComposing &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        // Never pull focus out of an open modal dialog (e.g. the transaction
        // inspector opened from Recent transactions on this route).
        !document.querySelector(
          "dialog[open], [role='dialog'][aria-modal='true']",
        ) &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isTransactions]);

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link
          href="/"
          aria-label="Nattitor Operations overview"
          className="brand-link"
        >
          <Brand className="hidden sm:flex" />
          <Brand compact className="flex sm:hidden" />
        </Link>

        <nav aria-label="Primary navigation" className="topbar-nav">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className="nav-pill"
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="topbar-actions">
          {!isTransactions && (
            <form
              className="global-search-form"
              action="/transactions"
              method="GET"
              role="search"
            >
              <label htmlFor="global-search" className="sr-only">
                Search transactions
              </label>
              <Search
                className="global-search-icon size-4"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                id="global-search"
                className="global-search-input"
                placeholder="Search transactions"
                type="search"
                name="q"
                maxLength={100}
              />
              <kbd className="kbd-hint" aria-hidden="true">
                /
              </kbd>
            </form>
          )}
          <ThemeToggle />
        </div>
      </div>

      <nav aria-label="Mobile navigation" className="mobile-nav">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.name}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className="nav-pill"
            >
              {item.name}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
