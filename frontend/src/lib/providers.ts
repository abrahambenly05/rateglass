import type { RateProvider } from "./types";

export const PROVIDERS: { code: RateProvider; name: string }[] = [
  { code: "BI", name: "Bank Indonesia" },
  { code: "ECB", name: "ECB" },
];

export function getProviderName(code: string): string {
  return code === "ECB" ? "ECB" : "Bank Indonesia";
}
