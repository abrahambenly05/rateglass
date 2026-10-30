export type LatestRate = {
  provider: string;
  base: string;
  quote: string;
  rate: number;
  rate_date: string;
  previous_rate: number | null;
  change: number | null;
  change_percent: number | null;
};

export type LatestRatesResponse = {
  provider: string;
  quote: string;
  rates: LatestRate[];
};

export type HistoryPoint = {
  rate_date: string;
  rate: number;
};

export type HistoryStats = {
  high: number;
  low: number;
  average: number;
  change: number;
  change_percent: number | null;
};

export type RateHistoryResponse = {
  provider: string;
  base: string;
  quote: string;
  start: string;
  end: string;
  points: HistoryPoint[];
  stats: HistoryStats;
};

export type Currency = {
  code: string;
  name: string;
  symbol: string | null;
};