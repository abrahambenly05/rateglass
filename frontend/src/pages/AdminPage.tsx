import { useState, type ReactNode } from "react";

import { ErrorState } from "../components/ui/ErrorState";
import { Select } from "../components/ui/Select";
import { Skeleton } from "../components/ui/Skeleton";
import {
  useAdminCurrencies,
  useAdminOverview,
  useStartSync,
  useSyncLogs,
  useUpdateCurrency,
} from "../hooks/useAdmin";
import { HOME_CURRENCY } from "../lib/convert";
import { getErrorMessage } from "../lib/errors";
import { formatDateTime, formatNumber } from "../lib/format";
import type { SyncLog, SyncStatus } from "../lib/types";

const STATUS_LABELS: Record<SyncStatus, string> = {
  running: "Running",
  success: "Success",
  partial: "Partial",
  failed: "Failed",
};

const STATUS_STYLES: Record<SyncStatus, string> = {
  running: "bg-accent/15 text-primary-dark",
  success: "bg-up/10 text-up",
  partial: "bg-soft text-primary-dark",
  failed: "bg-down/10 text-down",
};

const durationFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

// "Partial" means some currencies were skipped, e.g. a provider that never publishes INR.
// A provider that is syncing right now keeps counting as healthy until the run finishes.
function isHealthy(status: SyncStatus | null): boolean {
  return status === "success" || status === "partial" || status === "running";
}

function formatDuration(log: SyncLog): string {
  if (log.finished_at === null) return "–";
  const seconds = (Date.parse(log.finished_at) - Date.parse(log.started_at)) / 1000;
  return `${durationFormat.format(seconds)} s`;
}

function StatusBadge({ status }: { status: SyncStatus }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

type StatCardProps = {
  label: string;
  value: string;
  detail: ReactNode;
};

function StatCard({ label, value, detail }: StatCardProps) {
  return (
    <div className="flex flex-col gap-2 rounded-3xl border border-line bg-surface p-5">
      <span className="text-sm font-semibold text-muted">{label}</span>
      <span className="text-2xl font-bold tracking-tight">{value}</span>
      <span className="text-sm text-muted">{detail}</span>
    </div>
  );
}

function CurrencySection() {
  const currenciesQuery = useAdminCurrencies();
  const updateCurrency = useUpdateCurrency();
  const [error, setError] = useState<string | null>(null);

  const updatingCode = updateCurrency.isPending ? updateCurrency.variables?.code : null;

  async function toggle(code: string, isActive: boolean) {
    setError(null);
    try {
      await updateCurrency.mutateAsync({ code, isActive: !isActive });
    } catch (error) {
      setError(getErrorMessage(error));
    }
  }

  return (
    <section
      aria-labelledby="currencies-heading"
      className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="currencies-heading" className="text-xl font-bold">
          Tracked currencies
        </h2>
        <p className="text-sm text-muted">
          Paused currencies are skipped by the sync and can't be used for new favorites or alerts.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-down/10 px-4 py-3 text-sm text-down">
          {error}
        </p>
      )}

      {currenciesQuery.isPending && <Skeleton className="h-64 w-full rounded-2xl" />}

      {currenciesQuery.isError && <ErrorState onRetry={() => void currenciesQuery.refetch()} />}

      {currenciesQuery.data && (
        <ul className="flex flex-col">
          {currenciesQuery.data.map((currency) => (
            <li
              key={currency.code}
              className="flex flex-wrap items-center gap-3 border-t border-line py-3 first:border-t-0"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <strong>{currency.code}</strong>
                <span className="text-sm text-muted">
                  {currency.name}
                  {currency.providers.length > 0 && ` · ${currency.providers.join(", ")}`}
                </span>
              </span>
              {currency.code === HOME_CURRENCY ? (
                <span className="text-sm text-muted">Home currency</span>
              ) : (
                <button
                  type="button"
                  disabled={updatingCode === currency.code}
                  onClick={() => void toggle(currency.code, currency.is_active)}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${
                    currency.is_active
                      ? "bg-up/10 text-up hover:bg-up/20"
                      : "border border-line text-muted hover:bg-soft hover:text-ink"
                  }`}
                >
                  {currency.is_active ? "Tracked" : "Paused"}
                  {/* The name starts with the visible text, so voice control users can say it. */}
                  <span className="sr-only">
                    {` ${currency.code}, click to ${currency.is_active ? "pause" : "track"}`}
                  </span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AdminPage() {
  const [provider, setProvider] = useState<string | null>(null);
  const [isWatching, setIsWatching] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const overviewQuery = useAdminOverview();
  const logsQuery = useSyncLogs(provider, isWatching);
  const startSync = useStartSync();

  const overview = overviewQuery.data;
  const logs = logsQuery.data ?? [];
  const providerNames = new Map((overview?.providers ?? []).map((item) => [item.code, item.name]));
  const healthyCount = (overview?.providers ?? []).filter((item) =>
    isHealthy(item.last_status),
  ).length;

  async function handleStartSync() {
    setSyncError(null);
    // The server answers when the sync is done; poll the logs meanwhile to show progress.
    setIsWatching(true);
    try {
      await startSync.mutateAsync();
    } catch (error) {
      setSyncError(getErrorMessage(error));
    } finally {
      setIsWatching(false);
    }
  }

  const isSyncing = startSync.isPending;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-tight">Admin panel</h1>
          <p className="text-muted">Data pipeline health and app activity.</p>
        </div>
        <button
          type="button"
          disabled={isSyncing}
          onClick={() => void handleStartSync()}
          className="rounded-xl bg-primary px-5 py-3 font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-60"
        >
          {isSyncing ? "Syncing..." : "Run sync now"}
        </button>
      </div>

      {syncError && (
        <p role="alert" className="rounded-xl bg-down/10 px-4 py-3 text-sm text-down">
          {syncError}
        </p>
      )}

      {overviewQuery.isPending && <Skeleton className="h-32 w-full rounded-3xl" />}

      {overviewQuery.isError && <ErrorState onRetry={() => void overviewQuery.refetch()} />}

      {overview && (
        <section aria-label="Overview" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Last sync"
            value={overview.last_sync ? formatDateTime(overview.last_sync.started_at) : "Never"}
            detail={
              overview.last_sync ? (
                <StatusBadge status={overview.last_sync.status} />
              ) : (
                "No runs yet"
              )
            }
          />
          <StatCard
            label="Providers"
            value={`${healthyCount} of ${overview.providers.length} healthy`}
            detail={overview.providers.map((item) => item.name).join(", ")}
          />
          <StatCard
            label="Rates stored"
            value={formatNumber(overview.rates_stored)}
            detail="exchange_rates table"
          />
          <StatCard
            label="Active alerts"
            value={formatNumber(overview.active_alerts)}
            detail={`Across ${formatNumber(overview.users)} users`}
          />
        </section>
      )}

      <section
        aria-labelledby="logs-heading"
        className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="logs-heading" className="text-xl font-bold">
            Sync logs
          </h2>
          <label className="flex items-center gap-2 text-sm text-muted">
            Provider
            <Select
              value={provider ?? ""}
              onChange={(event) => setProvider(event.target.value || null)}
              className="h-10 rounded-lg border border-line bg-background pl-3 text-ink outline-none focus:border-primary"
            >
              <option value="">All providers</option>
              {(overview?.providers ?? []).map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </Select>
          </label>
        </div>

        {logsQuery.isPending && <Skeleton className="h-64 w-full rounded-2xl" />}

        {logsQuery.isError && <ErrorState onRetry={() => void logsQuery.refetch()} />}

        {logsQuery.data && logs.length === 0 && (
          <p className="py-10 text-center text-muted">No sync runs yet.</p>
        )}

        {logs.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-180 border-collapse text-sm">
              <thead>
                <tr className="text-xs text-muted">
                  <th scope="col" className="py-3 text-left font-semibold">
                    Started
                  </th>
                  <th scope="col" className="py-3 text-left font-semibold">
                    Provider
                  </th>
                  <th scope="col" className="py-3 text-left font-semibold">
                    Status
                  </th>
                  <th scope="col" className="py-3 text-right font-semibold">
                    Rows
                  </th>
                  <th scope="col" className="py-3 text-right font-semibold">
                    Duration
                  </th>
                  <th scope="col" className="py-3 pl-6 text-left font-semibold">
                    Message
                  </th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-t border-line">
                    <td className="py-3">{formatDateTime(log.started_at)}</td>
                    <td className="py-3">
                      {providerNames.get(log.provider_code) ?? log.provider_code}
                    </td>
                    <td className="py-3">
                      <StatusBadge status={log.status} />
                    </td>
                    <td className="py-3 text-right">{formatNumber(log.rows_saved)}</td>
                    <td className="py-3 text-right">{formatDuration(log)}</td>
                    <td className="py-3 pl-6 text-muted">
                      {log.message ?? (log.status === "running" ? "In progress" : "OK")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <CurrencySection />

      <p className="text-sm text-muted">Admin only. Changes here affect every user.</p>
    </div>
  );
}
