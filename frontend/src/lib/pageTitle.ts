import type { Params } from "react-router-dom";

const APP_NAME = "RateGlass";
const HOME_TITLE = `${APP_NAME} · Exchange rates, crystal clear`;

/** Builds the browser tab title, for example "Currency converter · RateGlass". */
export function formatPageTitle(title?: string): string {
  return title ? `${title} · ${APP_NAME}` : HOME_TITLE;
}

/** Title of a rate detail page, built from its URL, for example /rates/usd -> "USD to IDR". */
export function rateDetailTitle(params: Params): string {
  return `${(params.base ?? "").toUpperCase()} to IDR`;
}
