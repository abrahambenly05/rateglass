import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { LogoMark } from "../Logo";
import { AccountMenu } from "./AccountMenu";
import { ThemeToggle } from "./ThemeToggle";

const NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/converter", label: "Converter", end: false },
  { to: "/currencies", label: "Currencies", end: false },
  { to: "/compare", label: "Compare", end: false },
  { to: "/about", label: "About", end: false },
];

function navLinkClass({ isActive }: { isActive: boolean }) {
  return `rounded-lg px-3.5 py-2.5 text-[15px] transition-colors ${
    isActive
      ? "bg-soft font-semibold text-primary-dark"
      : "text-muted hover:bg-soft/60 hover:text-ink"
  }`;
}

export function Navbar() {
  const location = useLocation();
  // The menu remembers the page it was opened on, so it closes by itself after navigating.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const isOpen = openedAt === location.pathname;

  function toggleMenu() {
    setOpenedAt(isOpen ? null : location.pathname);
  }

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
        <Link to="/" className="flex items-center gap-2.5 text-ink">
          <LogoMark />
          <span className="text-xl font-bold">RateGlass</span>
        </Link>

        <nav aria-label="Main" className="hidden gap-1 xl:flex">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <AccountMenu className="hidden items-center gap-3 xl:flex" />

          <button
            type="button"
            onClick={toggleMenu}
            aria-expanded={isOpen}
            aria-controls="mobile-menu"
            aria-label={isOpen ? "Close menu" : "Open menu"}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-soft hover:text-ink xl:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              {isOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {isOpen && (
        <div id="mobile-menu" className="border-t border-line px-6 py-4 xl:hidden">
          <nav aria-label="Main" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <AccountMenu className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4" />
        </div>
      )}
    </header>
  );
}
