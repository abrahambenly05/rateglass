import { Link } from "react-router-dom";

import { ErrorState } from "../components/ui/ErrorState";
import { Skeleton } from "../components/ui/Skeleton";
import { useMarkAllAsRead, useMarkAsRead, useNotifications } from "../hooks/useNotifications";
import type { AppNotification } from "../lib/types";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatTimestamp(value: string): string {
  const date = new Date(value);
  return `${dateFormat.format(date)} · ${timeFormat.format(date)}`;
}

type NotificationItemProps = {
  notification: AppNotification;
  onRead: (notification: AppNotification) => void;
};

function NotificationItem({ notification, onRead }: NotificationItemProps) {
  const isUnread = !notification.is_read;
  const className = `flex w-full items-start gap-3 rounded-2xl px-4 py-4 text-left transition-colors hover:bg-soft ${
    isUnread ? "bg-soft/60" : ""
  }`;

  function handleClick() {
    if (isUnread) {
      onRead(notification);
    }
  }

  const content = (
    <>
      <span
        aria-hidden="true"
        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${isUnread ? "bg-primary" : "bg-line"}`}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <strong className={isUnread ? "font-bold" : "font-semibold"}>{notification.title}</strong>
        <span className="text-sm text-muted">{notification.body}</span>
        <span className="text-xs text-muted">{formatTimestamp(notification.created_at)}</span>
      </span>
      {isUnread && <span className="sr-only">Unread</span>}
    </>
  );

  return (
    <li>
      {notification.link ? (
        <Link to={notification.link} onClick={handleClick} className={className}>
          {content}
        </Link>
      ) : (
        <button type="button" onClick={handleClick} className={className}>
          {content}
        </button>
      )}
    </li>
  );
}

export function NotificationsPage() {
  const notificationsQuery = useNotifications();
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();

  const notifications = notificationsQuery.data ?? [];
  const unread = notifications.filter((notification) => !notification.is_read).length;

  const todayKey = localDateKey(new Date());
  const groups = [
    {
      id: "today",
      title: "Today",
      items: notifications.filter(
        (notification) => localDateKey(new Date(notification.created_at)) === todayKey,
      ),
    },
    {
      id: "earlier",
      title: "Earlier",
      items: notifications.filter(
        (notification) => localDateKey(new Date(notification.created_at)) !== todayKey,
      ),
    },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted">
            {notificationsQuery.isPending
              ? "Loading notifications..."
              : unread > 0
                ? `${unread} unread`
                : "You're all caught up"}
          </p>
        </div>
        <button
          type="button"
          disabled={unread === 0 || markAllAsRead.isPending}
          onClick={() => markAllAsRead.mutate()}
          className="rounded-xl border border-line bg-surface px-4 py-2.5 font-semibold text-primary-dark hover:bg-soft disabled:opacity-50"
        >
          Mark all as read
        </button>
      </div>

      {notificationsQuery.isPending && <Skeleton className="h-64 w-full rounded-3xl" />}

      {notificationsQuery.isError && (
        <ErrorState onRetry={() => void notificationsQuery.refetch()} />
      )}

      {notificationsQuery.isSuccess && notifications.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-line bg-surface p-10 text-center">
          <p className="font-semibold">No notifications yet</p>
          <p className="text-sm text-muted">
            Alerts you create and alerts that trigger will show up here.
          </p>
        </div>
      )}

      {groups.map((group) => (
        <section
          key={group.id}
          aria-labelledby={`notifications-${group.id}`}
          className="flex flex-col gap-2 rounded-3xl border border-line bg-surface p-3"
        >
          <h2
            id={`notifications-${group.id}`}
            className="px-4 pt-3 text-sm font-semibold tracking-wide text-muted uppercase"
          >
            {group.title}
          </h2>
          <ul className="flex flex-col gap-1">
            {group.items.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onRead={(item) => markAsRead.mutate(item.id)}
              />
            ))}
          </ul>
        </section>
      ))}

      {notifications.length > 0 && (
        <p className="text-sm text-muted">
          Showing your latest {notifications.length} notifications.
        </p>
      )}
    </div>
  );
}
