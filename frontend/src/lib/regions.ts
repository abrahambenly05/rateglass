export type Region = "Asia Pacific" | "Europe" | "Americas" | "Middle East";

export const REGIONS: Region[] = ["Asia Pacific", "Europe", "Americas", "Middle East"];

export const CURRENCY_REGIONS: Record<string, Region> = {
  AUD: "Asia Pacific",
  CNY: "Asia Pacific",
  HKD: "Asia Pacific",
  INR: "Asia Pacific",
  JPY: "Asia Pacific",
  KRW: "Asia Pacific",
  MYR: "Asia Pacific",
  NZD: "Asia Pacific",
  PHP: "Asia Pacific",
  SGD: "Asia Pacific",
  THB: "Asia Pacific",
  CHF: "Europe",
  DKK: "Europe",
  EUR: "Europe",
  GBP: "Europe",
  NOK: "Europe",
  SEK: "Europe",
  CAD: "Americas",
  USD: "Americas",
  SAR: "Middle East",
};
