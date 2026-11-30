import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { Skeleton } from "../ui/Skeleton";

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <Skeleton className="h-96 w-full rounded-3xl" />;
  }

  if (!user) {
    return (
      <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />
    );
  }

  if (!user.is_admin) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
        <h1 className="text-2xl font-bold">Admins only</h1>
        <p className="text-muted">You need an admin account to open this page.</p>
        <Link to="/" className="font-semibold text-primary-dark hover:underline">
          Back to home
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
