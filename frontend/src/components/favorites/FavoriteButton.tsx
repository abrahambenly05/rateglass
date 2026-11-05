import { Link, useLocation } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { useAddFavorite, useFavorites, useRemoveFavorite } from "../../hooks/useFavorites";
import { HOME_CURRENCY } from "../../lib/convert";

type FavoriteButtonProps = {
  base: string;
  quote?: string;
};

const buttonClass =
  "inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors disabled:opacity-50";

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z" />
    </svg>
  );
}

export function FavoriteButton({ base, quote = HOME_CURRENCY }: FavoriteButtonProps) {
  const location = useLocation();
  const { user } = useAuth();
  const favoritesQuery = useFavorites();
  const addFavorite = useAddFavorite();
  const removeFavorite = useRemoveFavorite();

  if (!user) {
    return (
      <Link
        to="/login"
        state={{ from: `${location.pathname}${location.search}` }}
        className={`${buttonClass} border-line bg-surface text-primary-dark hover:bg-soft`}
      >
        <StarIcon filled={false} />
        Save
      </Link>
    );
  }

  const favorite = favoritesQuery.data?.find(
    (item) => item.base === base && item.quote === quote,
  );
  const isSaved = favorite !== undefined;
  const isBusy = favoritesQuery.isPending || addFavorite.isPending || removeFavorite.isPending;

  function handleClick() {
    if (favorite) {
      removeFavorite.mutate(favorite.id);
    } else {
      addFavorite.mutate({ base, quote });
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isBusy}
      aria-pressed={isSaved}
      aria-label={
        isSaved ? `Remove ${base}/${quote} from favorites` : `Save ${base}/${quote} to favorites`
      }
      className={`${buttonClass} ${
        isSaved
          ? "border-primary bg-soft text-primary-dark"
          : "border-line bg-surface text-primary-dark hover:bg-soft"
      }`}
    >
      <StarIcon filled={isSaved} />
      {isSaved ? "Saved" : "Save"}
    </button>
  );
}