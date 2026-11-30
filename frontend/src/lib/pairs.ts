import { HOME_CURRENCY } from "./convert";
import type { LatestRate } from "./types";

export type PairRate = {
  rate: number;
  changePercent: number | null;
};

type RatePoint = {
  current: number;
  previous: number | null;
};

function findRate(code: string, rates: LatestRate[]): RatePoint | null {
  if (code === HOME_CURRENCY) {
    return { current: 1, previous: 1 };
  }
  const latest = rates.find((rate) => rate.base === code);
  return latest ? { current: latest.rate, previous: latest.previous_rate } : null;
}

export function getPairRate(base: string, quote: string, rates: LatestRate[]): PairRate | null {
  const baseRate = findRate(base, rates);
  const quoteRate = findRate(quote, rates);
  if (!baseRate || !quoteRate) {
    return null;
  }

  const rate = baseRate.current / quoteRate.current;
  const previous =
    baseRate.previous !== null && quoteRate.previous !== null
      ? baseRate.previous / quoteRate.previous
      : null;
  const changePercent = previous ? ((rate - previous) / previous) * 100 : null;

  return { rate, changePercent };
}
