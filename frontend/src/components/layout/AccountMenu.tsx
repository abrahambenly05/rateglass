import { Link, NavLink } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { getInitials } from "../../lib/user";
import { NotificationBell } from "./NotificationBell";

type AccountMenuProps = {
  className?: string;
};

export function AccountMenu({ className = "flex items-center gap-3" }: AccountMenuProps) {
  const { user, isLoading, logout } = useAuth();

  if (isLoading) {
    return <div className={`h-10 w-40 ${className}`} aria-hidden="true" />;
  }

  if (!user) {
    return (
      <div className={className}>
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
    <div className={className}>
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
      {user.is_admin && (
        <NavLink
          to="/admin"
          className={({ isActive }) =>
            `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              isActive ? "bg-soft text-primary-dark" : "text-muted hover:bg-soft hover:text-ink"
            }`
          }
        >
          Admin
        </NavLink>
      )}
      <NotificationBell />
      <NavLink
        to="/settings"
        aria-label="Profile and settings"
        title="Profile and settings"
        className={({ isActive }) =>
          `flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
            isActive ? "bg-soft text-primary-dark" : "text-muted hover:bg-soft hover:text-ink"
          }`
        }
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </NavLink>
      <NavLink
        to="/dashboard"
        className={({ isActive }) =>
          `flex items-center gap-2.5 rounded-lg py-1 pr-3 pl-1 transition-colors ${
            isActive ? "bg-soft" : "hover:bg-soft"
          }`
        }
      >
        {({ isActive }) => (
          <>
            {/* The initials work like a profile picture, so the link takes its name from its text. */}
            <span
              aria-hidden="true"
              className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-primary-dark ${
                isActive ? "bg-surface" : "bg-soft"
              }`}
            >
              {getInitials(user.full_name)}
            </span>
            <span className="hidden text-sm font-semibold sm:inline xl:hidden">
              {user.full_name}
            </span>{" "}
            <span className="sr-only">My dashboard</span>
          </>
        )}
      </NavLink>
      <button
        type="button"
        onClick={logout}
        className="rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap text-muted hover:bg-soft hover:text-ink"
      >
        Sign out
      </button>
    </div>
  );
}
