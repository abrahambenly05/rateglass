import { Link } from "react-router-dom";

import { ChangeBadge } from "../components/ui/ChangeBadge";
import { ErrorState } from "../components/ui/ErrorState";
import { Skeleton } from "../components/ui/Skeleton";
import { useAuth } from "../hooks/useAuth";
import { useFavorites } from "../hooks/useFavorites";
import { useLatestRates } from "../hooks/useRates";
import { HOME_CURRENCY } from "../lib/convert";
import { formatDate, formatNumber } from "../lib/format";
import { getPairRate } from "../lib/pairs";
import { getProviderName } from "../lib/providers";
import type { Favorite, LatestRate } from "../lib/types";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function getPairLink(favorite: Favorite): string {
  return favorite.quote === HOME_CURRENCY
    ? `/rates/${favorite.base.toLowerCase()}`
    : `/converter?from=${favorite.base}&to=${favorite.quote}`;
}

type FavoriteCardProps = {
  favorite: Favorite;
  rates: LatestRate[];
  providerName: string;
};

function FavoriteCard({ favorite, rates, providerName }: FavoriteCardProps) {
  const pair = getPairRate(favorite.base, favorite.quote, rates);

  return (
    <Link
      to={getPairLink(favorite)}
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-primary"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">
          {favorite.base} / {favorite.quote}
        </span>
        {pair && <ChangeBadge value={pair.changePercent} />}
      </div>
      {pair ? (
        <span className="text-2xl font-bold tracking-tight">{formatNumber(pair.rate)}</span>
      ) : (
        <span className="text-sm text-muted">Not published by {providerName}</span>
      )}
      <span className="text-xs text-muted">
        1 {favorite.base} in {favorite.quote}
      </span>
    </Link>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const favoritesQuery = useFavorites();
  const provider = user?.default_provider ?? "BI";
  const providerName = getProviderName(provider);
  const ratesQuery = useLatestRates(provider);

  const favorites = favoritesQuery.data ?? [];
  const rates = ratesQuery.data?.rates ?? [];
  const latestDate = rates.reduce<string | null>(
    (max, rate) => (max === null || rate.rate_date > max ? rate.rate_date : max),
    null,
  );
  const firstName = user?.full_name.split(" ")[0] ?? "";

  const isLoading = favoritesQuery.isPending || ratesQuery.isPending;
  const isError = favoritesQuery.isError || ratesQuery.isError;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-tight">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-muted">
            {latestDate
              ? `${providerName} reference rates, ${formatDate(latestDate)}`
              : "Your saved currency pairs"}
          </p>
        </div>
        <Link
          to="/currencies"
          className="rounded-xl bg-primary px-4 py-3 font-semibold text-white hover:bg-primary-dark"
        >
          + Add favorite
        </Link>
      </div>

      <section aria-labelledby="favorites-heading" className="flex flex-col gap-4">
        <h2 id="favorites-heading" className="text-xl font-bold">
          Your favorites{favoritesQuery.data ? ` (${favorites.length})` : ""}
        </h2>

        {isLoading && <Skeleton className="h-36 w-full rounded-2xl" />}

        {!isLoading && isError && (
          <ErrorState
            onRetry={() => {
              void favoritesQuery.refetch();
              void ratesQuery.refetch();
            }}
          />
        )}

        {!isLoading && !isError && favorites.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
            <p className="font-semibold">No favorites yet</p>
            <p className="text-sm text-muted">
              Open a currency and select Save to follow its rate here.
            </p>
            <Link to="/currencies" className="mt-2 font-semibold text-primary-dark hover:underline">
              Browse currencies
            </Link>
          </div>
        )}

        {!isLoading && !isError && favorites.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {favorites.map((favorite) => (
              <FavoriteCard
                key={favorite.id}
                favorite={favorite}
                rates={rates}
                providerName={providerName}
              />
            ))}
          </div>
        )}
      </section>

      <p className="text-sm text-muted">
        Rates shown are {providerName} reference rates, for information only. You can change the
        source in{" "}
        <Link to="/settings" className="font-semibold text-primary-dark hover:underline">
          Settings
        </Link>
        .
      </p>
    </div>
  );
}
