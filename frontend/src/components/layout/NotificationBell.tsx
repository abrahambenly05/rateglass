import { NavLink } from "react-router-dom";

import { useUnreadCount } from "../../hooks/useNotifications";

export function NotificationBell() {
  const unreadQuery = useUnreadCount();
  const unread = unreadQuery.data?.unread ?? 0;

  return (
    <NavLink
      to="/notifications"
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
      className={({ isActive }) =>
        `relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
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
        <path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4l2-2zM10 21h4" />
      </svg>
      {unread > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-down px-1 text-[11px] font-bold text-white">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </NavLink>
  );
}