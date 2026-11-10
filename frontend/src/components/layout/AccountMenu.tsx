import { Link, NavLink } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { NotificationBell } from "./NotificationBell";

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function AccountMenu() {
  const { user, isLoading, logout } = useAuth();

  if (isLoading) {
    return <div className="h-10 w-40" aria-hidden="true" />;
  }

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          to="/login"
          className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-primary-dark hover:bg-soft"
        >
          Sign in
        </Link>
        <Link
          to="/login?mode=register"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          Get started
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <NavLink
        to="/alerts"
        className={({ isActive }) => 
          `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            isActive ? "bg-soft text-primary-dark" : "text-muted hover:bg-soft hover:text-ink"
          }`
        } 
      >
        Alerts
      </NavLink>
      <NotificationBell />
      <NavLink
        to="/dashboard"
        aria-label="My dashboard"
        className={({ isActive }) =>
          `flex items-center gap-2.5 rounded-lg py-1 pr-3 pl-1 transition-colors ${
            isActive ? "bg-soft" : "hover:bg-soft"
          }`
        }
      >
        {({ isActive }) => (
          <>
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-primary-dark ${
                isActive ? "bg-surface" : "bg-soft"
              }`}
            >
              {getInitials(user.full_name)}
            </span>
            <span className="hidden text-sm font-semibold sm:inline">{user.full_name}</span>
          </>
        )}
      </NavLink>
      <button
        type="button"
        onClick={logout}
        className="rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:bg-soft hover:text-ink"
      >
        Sign out
      </button>
    </div>
  );
}