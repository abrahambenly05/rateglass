import { useState } from "react";
import { Link } from "react-router-dom";

import { CurrencySelect } from "../components/converter/CurrencySelect";
import { ErrorState } from "../components/ui/ErrorState";
import { Skeleton } from "../components/ui/Skeleton";
import { useAlerts, useCreateAlert, useDeleteAlert, useUpdateAlert } from "../hooks/useAlerts";
import { useAuth } from "../hooks/useAuth";
import { useCurrencies } from "../hooks/useCurrencies";
import { useLatestRates } from "../hooks/useRates";
import { HOME_CURRENCY } from "../lib/convert";
import { getErrorMessage } from "../lib/errors";
import { formatDate, formatNumber, parseDecimal, toDecimalInput } from "../lib/format";
import { getPairRate } from "../lib/pairs";
import { getProviderName } from "../lib/providers";
import type { AlertDirection, LatestRate, RateAlert } from "../lib/types";

type Filter = "all" | "watching" | "triggered";

const DIRECTIONS: AlertDirection[] = ["above", "below"];

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "watching", label: "Watching" },
  { value: "triggered", label: "Triggered" },
];

function isTargetReached(alert: RateAlert, rate: number): boolean {
  return alert.direction === "above" ? rate >= alert.target_rate : rate <= alert.target_rate;
}

function describeAlert(alert: RateAlert, rates: LatestRate[]): string {
  const source = alert.provider === "ECB" ? " · ECB" : "";

  if (alert.triggered_at !== null && alert.triggered_rate !== null) {
    return `Triggered ${formatDate(alert.triggered_at.slice(0, 10))} at ${formatNumber(
      alert.triggered_rate,
    )}${source}`;
  }

  const pair = getPairRate(alert.base, alert.quote, rates);
  if (!pair) {
    return `Not published by ${getProviderName(alert.provider)}`;
  }
  if (isTargetReached(alert, pair.rate)) {
    return `Now ${formatNumber(pair.rate)} · target reached, triggers after the next sync${source}`;
  }
  const distance = Math.abs(pair.rate - alert.target_rate);
  const distanceText = distance.toLocaleString("id-ID", { maximumFractionDigits: 2 });
  return `Now ${formatNumber(pair.rate)} · ${distanceText} away${source}`;
}

type AlertRowProps = {
  alert: RateAlert;
  rates: LatestRate[];
  busy: boolean;
  onEdit: (alert: RateAlert) => void;
  onRearm: (alert: RateAlert) => void;
  onDelete: (alert: RateAlert) => void;
};

function AlertRow({ alert, rates, busy, onEdit, onRearm, onDelete }: AlertRowProps) {
  const isTriggered = alert.triggered_at !== null;

  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-line py-4 first:border-t-0">
      <span
        aria-hidden="true"
        className={`h-2.5 w-2.5 shrink-0 rounded-full ${isTriggered ? "bg-up" : "bg-primary"}`}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <strong>
          {alert.base} / {alert.quote} {alert.direction} {formatNumber(alert.target_rate)}
        </strong>
        <span className="text-sm text-muted">{describeAlert(alert, rates)}</span>
      </span>
      <span
        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
          isTriggered ? "bg-up/10 text-up" : "bg-soft text-primary-dark"
        }`}
      >
        {isTriggered ? "Triggered" : "Watching"}
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={() => (isTriggered ? onRearm(alert) : onEdit(alert))}
        className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-primary-dark hover:bg-soft disabled:opacity-50"
      >
        {isTriggered ? "Re-arm" : "Edit"}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => onDelete(alert)}
        aria-label={`Delete ${alert.base}/${alert.quote} alert`}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-down/10 hover:text-down disabled:opacity-50"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
        </svg>
      </button>
    </li>
  );
}

export function AlertsPage() {
  const { user } = useAuth();
  const defaultProvider = user?.default_provider ?? "BI";
  const alertsQuery = useAlerts();
  const currenciesQuery = useCurrencies();
  const biRatesQuery = useLatestRates("BI");
  const ecbRatesQuery = useLatestRates("ECB");
  const createAlert = useCreateAlert();
  const updateAlert = useUpdateAlert();
  const deleteAlert = useDeleteAlert();

  const [base, setBase] = useState("USD");
  const [direction, setDirection] = useState<AlertDirection>("above");
  const [target, setTarget] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const alerts = alertsQuery.data ?? [];
  const biRates = biRatesQuery.data?.rates ?? [];
  const ecbRates = ecbRatesQuery.data?.rates ?? [];
  const ratesFor = (provider: string) => (provider === "ECB" ? ecbRates : biRates);

  const editingAlert = alerts.find((alert) => alert.id === editingId) ?? null;
  const formQuote = editingAlert?.quote ?? HOME_CURRENCY;
  const formProvider = editingAlert?.provider ?? defaultProvider;
  const formRates = ratesFor(formProvider);
  const currentRate = getPairRate(base, formQuote, formRates)?.rate;
  const baseCurrencies = (currenciesQuery.data ?? []).filter(
    (currency) => currency.code !== HOME_CURRENCY,
  );

  const counts: Record<Filter, number> = {
    all: alerts.length,
    watching: alerts.filter((alert) => alert.triggered_at === null).length,
    triggered: alerts.filter((alert) => alert.triggered_at !== null).length,
  };
  const visibleAlerts = alerts.filter(
    (alert) => filter === "all" || (filter === "watching") === (alert.triggered_at === null),
  );

  const isSaving = createAlert.isPending || updateAlert.isPending;
  const isBusy = isSaving || deleteAlert.isPending;

  function resetForm() {
    setEditingId(null);
    setDirection("above");
    setTarget("");
    setFormError(null);
  }

  function startEdit(alert: RateAlert) {
    setEditingId(alert.id);
    setBase(alert.base);
    setDirection(alert.direction);
    setTarget(toDecimalInput(alert.target_rate));
    setFormError(null);
  }

  async function handleSubmit() {
    setFormError(null);
    const value = parseDecimal(target);
    if (value === null || value <= 0) {
      setFormError("Enter a target rate above 0.");
      return;
    }

    try {
      if (editingId !== null) {
        await updateAlert.mutateAsync({
          id: editingId,
          changes: { direction, target_rate: value },
        });
      } else {
        await createAlert.mutateAsync({
          base,
          provider: defaultProvider,
          direction,
          target_rate: value,
        });
      }
      resetForm();
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  }

  async function runAction(action: () => Promise<unknown>) {
    setActionError(null);
    try {
      await action();
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  }

  function handleRearm(alert: RateAlert) {
    void runAction(() => updateAlert.mutateAsync({ id: alert.id, changes: {} }));
  }

  function handleDelete(alert: RateAlert) {
    if (alert.id === editingId) {
      resetForm();
    }
    void runAction(() => deleteAlert.mutateAsync(alert.id));
  }

  const isLoading =
    alertsQuery.isPending ||
    currenciesQuery.isPending ||
    biRatesQuery.isPending ||
    ecbRatesQuery.isPending;
  const isError =
    alertsQuery.isError || currenciesQuery.isError || biRatesQuery.isError || ecbRatesQuery.isError;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-tight">Rate alerts</h1>
        <p className="text-muted">
          Alerts are checked twice every weekday, right after the latest reference rates are saved.
        </p>
      </div>

      {isLoading && <Skeleton className="h-96 w-full rounded-3xl" />}

      {!isLoading && isError && (
        <ErrorState
          onRetry={() => {
            void alertsQuery.refetch();
            void currenciesQuery.refetch();
            void biRatesQuery.refetch();
            void ecbRatesQuery.refetch();
          }}
        />
      )}

      {!isLoading && !isError && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          <section
            aria-labelledby="alert-form-heading"
            className="flex flex-col gap-5 rounded-3xl border border-line bg-surface p-6"
          >
            <h2 id="alert-form-heading" className="text-xl font-bold">
              {editingAlert
                ? `Edit ${editingAlert.base} / ${editingAlert.quote} alert`
                : "New alert"}
            </h2>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleSubmit();
              }}
              className="flex flex-col gap-5"
            >
              <div className="flex flex-col gap-2">
                {editingAlert ? (
                  <>
                    <span className="text-sm font-semibold text-muted">Currency pair</span>
                    <span className="flex h-12 items-center rounded-xl border border-line bg-background px-4 font-semibold">
                      {editingAlert.base} / {editingAlert.quote}
                    </span>
                  </>
                ) : (
                  <CurrencySelect
                    id="alert-base"
                    label="Currency"
                    value={base}
                    currencies={baseCurrencies}
                    onChange={setBase}
                  />
                )}
                <span className="text-sm text-muted">
                  {currentRate !== undefined
                    ? `Current rate ${formatNumber(currentRate)} ${formQuote} · ${getProviderName(
                        formProvider,
                      )}`
                    : `Not published by ${getProviderName(formProvider)}`}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <span id="alert-direction-label" className="text-sm font-semibold text-muted">
                  Notify me when the rate goes
                </span>
                <div
                  role="group"
                  aria-labelledby="alert-direction-label"
                  className="flex gap-1 rounded-xl bg-soft p-1"
                >
                  {DIRECTIONS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={direction === option}
                      onClick={() => setDirection(option)}
                      className={`h-10 flex-1 rounded-lg text-sm font-semibold capitalize transition-colors ${
                        direction === option
                          ? "bg-surface text-primary-dark"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="alert-target" className="text-sm font-semibold text-muted">
                  Target rate ({formQuote})
                </label>
                <input
                  id="alert-target"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  required
                  placeholder={currentRate !== undefined ? formatNumber(currentRate) : "0"}
                  value={target}
                  onChange={(event) => setTarget(event.target.value)}
                  className="h-12 rounded-xl border border-line bg-background px-4 text-lg font-semibold outline-none focus:border-primary"
                />
              </div>

              {formError && (
                <p role="alert" className="rounded-xl bg-down/10 px-4 py-3 text-sm text-down">
                  {formError}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-12 flex-1 rounded-xl bg-primary font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : editingAlert ? "Save changes" : "Create alert"}
                </button>
                {editingAlert && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="h-12 rounded-xl border border-line px-4 font-semibold text-muted hover:bg-soft hover:text-ink"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <p className="text-xs text-muted">
                New alerts use {getProviderName(defaultProvider)} reference rates, which you can
                change in{" "}
                <Link to="/settings" className="font-semibold text-primary-dark hover:underline">
                  Settings
                </Link>
                . You'll get a notification when one is triggered.
              </p>
            </form>
          </section>

          <section
            aria-labelledby="alert-list-heading"
            className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="alert-list-heading" className="text-xl font-bold">
                Your alerts
              </h2>
              <div
                role="group"
                aria-label="Filter alerts"
                className="flex gap-1 rounded-xl bg-soft p-1"
              >
                {FILTERS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={filter === option.value}
                    onClick={() => setFilter(option.value)}
                    className={`h-9 rounded-lg px-3 text-sm font-semibold transition-colors ${
                      filter === option.value
                        ? "bg-surface text-primary-dark"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {option.label} {counts[option.value]}
                  </button>
                ))}
              </div>
            </div>

            {actionError && (
              <p role="alert" className="rounded-xl bg-down/10 px-4 py-3 text-sm text-down">
                {actionError}
              </p>
            )}

            {visibleAlerts.length === 0 ? (
              <p className="py-10 text-center text-muted">
                {alerts.length === 0
                  ? "No alerts yet. Create one to get notified when a rate reaches your target."
                  : "No alerts in this view."}
              </p>
            ) : (
              <ul className="flex flex-col">
                {visibleAlerts.map((alert) => (
                  <AlertRow
                    key={alert.id}
                    alert={alert}
                    rates={ratesFor(alert.provider)}
                    busy={isBusy}
                    onEdit={startEdit}
                    onRearm={handleRearm}
                    onDelete={handleDelete}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
