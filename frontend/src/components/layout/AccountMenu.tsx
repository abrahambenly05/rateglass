import { Link } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";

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
      <span className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-soft text-xs font-bold text-primary-dark">
          {getInitials(user.full_name)}
        </span>
        <span className="hidden text-sm font-semibold sm:inline">{user.full_name}</span>
      </span>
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