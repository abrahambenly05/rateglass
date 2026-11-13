import { Link, NavLink } from "react-router-dom";

import { LogoMark } from "../Logo";
import { AccountMenu } from "./AccountMenu";

const NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/converter", label: "Converter", end: false },
  { to: "/currencies", label: "Currencies", end: false },
  { to: "/compare", label: "Compare", end: false },
  { to: "/about", label: "About", end: false },
];

export function Navbar() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3">
        <Link to="/" className="flex items-center gap-2.5 text-ink">
          <LogoMark />
          <span className="text-xl font-bold">RateGlass</span>
        </Link>

        <nav aria-label="Main" className="flex flex-wrap gap-1">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2.5 text-[15px] transition-colors ${
                  isActive
                    ? "bg-soft font-semibold text-primary-dark"
                    : "text-muted hover:bg-soft hover:text-ink"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <AccountMenu />
      </div>
    </header>
  );
}
