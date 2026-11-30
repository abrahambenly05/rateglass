import type { LatestRate } from "./types";

export const HOME_CURRENCY = "IDR";

export type RateMap = Record<string, number>;

export function buildRateMap(rates: LatestRate[]): RateMap {
  const map: RateMap = { [HOME_CURRENCY]: 1 };
  for (const rate of rates) {
    map[rate.base] = rate.rate;
  }
  return map;
}

/** Every rate is stored as "1 X = n IDR", so any pair is converted through IDR. */
export function convert(amount: number, from: string, to: string, map: RateMap): number | null {
  const fromRate = map[from];
  const toRate = map[to];
  if (fromRate === undefined || toRate === undefined) {
    return null;
  }
  return (amount * fromRate) / toRate;
}
