import type { Page, Route } from "@playwright/test";

import { MOCK_API_URL } from "../playwright.config";
import type {
  AlertInput,
  AppNotification,
  Currency,
  Favorite,
  FavoriteInput,
  LatestRate,
  LatestRatesResponse,
  LoginInput,
  ProfileUpdateInput,
  RateAlert,
  RateHistoryResponse,
  ReadAllResult,
  RegisterInput,
  TokenResponse,
  UnreadCount,
  User,
} from "../src/lib/types";

// Dummy reference rates, not real market data. Round numbers keep the expected results
// in the tests easy to check by hand.
export const LATEST_DATE = "2026-11-30";

// A dummy account that exists only in these tests.
export const DEMO_USER: User = {
  id: 1,
  email: "demo@example.com",
  full_name: "Demo User",
  is_admin: false,
  default_provider: "BI",
  created_at: "2026-11-01T00:00:00Z",
};
export const DEMO_PASSWORD = "dummy-password";
const DEMO_TOKEN = "dummy-token";

const CURRENCIES: Currency[] = [
  { code: "IDR", name: "Indonesian Rupiah", symbol: "Rp" },
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
];

/** IDR per 1 unit of each currency: [latest rate, previous rate]. */
const RATES: Record<string, Record<string, [number, number]>> = {
  BI: {
    USD: [16000, 15920],
    EUR: [17500, 17600],
    SGD: [12000, 11950],
    JPY: [105, 106],
    CNY: [2250, 2240],
  },
  ECB: {
    USD: [16100, 16050],
    EUR: [17600, 17650],
    SGD: [12100, 12080],
    JPY: [106, 106],
    CNY: [2260, 2255],
  },
};

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
};

function percent(rate: number, previous: number): number {
  return Number((((rate - previous) / previous) * 100).toFixed(4));
}

function latestRates(provider: string): LatestRatesResponse {
  const rates: LatestRate[] = Object.entries(RATES[provider] ?? {}).map(
    ([base, [rate, previous]]) => ({
      provider,
      base,
      quote: "IDR",
      rate,
      rate_date: LATEST_DATE,
      previous_rate: previous,
      change: rate - previous,
      change_percent: percent(rate, previous),
    }),
  );
  return { provider, quote: "IDR", rates };
}

function rateHistory(params: URLSearchParams): RateHistoryResponse {
  const provider = params.get("provider") ?? "BI";
  const base = (params.get("base") ?? "USD").toUpperCase();
  const start = params.get("start") ?? "2026-11-01";
  const end = params.get("end") ?? LATEST_DATE;
  const [rate, previous] = RATES[provider]?.[base] ?? [1, 1];

  return {
    provider,
    base,
    quote: "IDR",
    start,
    end,
    points: [
      { rate_date: start, rate: previous },
      { rate_date: end, rate },
    ],
    stats: {
      high: Math.max(rate, previous),
      low: Math.min(rate, previous),
      average: (rate + previous) / 2,
      change: rate - previous,
      change_percent: percent(rate, previous),
    },
  };
}

function reply(route: Route, json: unknown, status = 200) {
  return route.fulfill({ status, json, headers: CORS_HEADERS });
}

type MockOptions = {
  /** Alerts the signed-in user already has when the test starts */
  alerts?: RateAlert[];
  /** Favorites the signed-in user already has when the test starts */
  favorites?: Favorite[];
  /** Notifications the signed-in user already has when the test starts */
  notifications?: AppNotification[];
};

/** Answers every request to the fake API with dummy data. Unknown paths get a 404. */
export async function mockApi(page: Page, options: MockOptions = {}): Promise<void> {
  // Each test gets its own copies, so tests never see each other's data.
  const user: User = { ...DEMO_USER };
  const alerts: RateAlert[] = [...(options.alerts ?? [])];
  let nextAlertId = alerts.length + 1;
  const favorites: Favorite[] = [...(options.favorites ?? [])];
  let nextFavoriteId = favorites.length + 1;
  // Copies, because marking a notification as read changes it.
  const notifications: AppNotification[] = (options.notifications ?? []).map((item) => ({
    ...item,
  }));

  await page.route(`${MOCK_API_URL}/**`, async (route) => {
    const request = route.request();
    const method = request.method();
    if (method === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url());
    const path = url.pathname;

    // Public endpoints
    if (method === "GET" && path === "/currencies") {
      return reply(route, CURRENCIES);
    }
    if (method === "GET" && path === "/rates/latest") {
      return reply(route, latestRates(url.searchParams.get("provider") ?? "BI"));
    }
    if (method === "GET" && path === "/rates/history") {
      return reply(route, rateHistory(url.searchParams));
    }
    if (method === "POST" && path === "/auth/login") {
      const input = request.postDataJSON() as LoginInput;
      if (input.email === user.email && input.password === DEMO_PASSWORD) {
        const session: TokenResponse = {
          access_token: DEMO_TOKEN,
          token_type: "bearer",
          user,
        };
        return reply(route, session);
      }
      return reply(route, { detail: "Incorrect email or password." }, 401);
    }
    if (method === "POST" && path === "/auth/register") {
      const input = request.postDataJSON() as RegisterInput;
      if (input.email.toLowerCase() === user.email) {
        return reply(route, { detail: "Email is already registered." }, 409);
      }
      // The mock keeps one account per test, so the new account takes the demo user's place.
      Object.assign(user, {
        id: 2,
        email: input.email.toLowerCase(),
        full_name: input.full_name,
        default_provider: "BI",
        created_at: new Date().toISOString(),
      });
      const session: TokenResponse = { access_token: DEMO_TOKEN, token_type: "bearer", user };
      return reply(route, session, 201);
    }

    // Like the real API, everything below needs a signed-in user.
    const headers = await request.allHeaders();
    if (headers.authorization !== `Bearer ${DEMO_TOKEN}`) {
      return reply(route, { detail: "Not authenticated." }, 401);
    }

    if (method === "GET" && path === "/auth/me") {
      return reply(route, user);
    }
    if (method === "PATCH" && path === "/auth/me") {
      const changes = request.postDataJSON() as ProfileUpdateInput;
      Object.assign(user, changes);
      return reply(route, user);
    }

    if (method === "GET" && path === "/favorites") {
      return reply(route, favorites);
    }
    if (method === "POST" && path === "/favorites") {
      const input = request.postDataJSON() as FavoriteInput;
      const quote = input.quote ?? "IDR";
      if (favorites.some((item) => item.base === input.base && item.quote === quote)) {
        return reply(route, { detail: "This pair is already in your favorites." }, 409);
      }
      const favorite: Favorite = {
        id: nextFavoriteId++,
        base: input.base,
        quote,
        created_at: new Date().toISOString(),
      };
      favorites.push(favorite);
      return reply(route, favorite, 201);
    }

    const favoritePath = path.match(/^\/favorites\/(\d+)$/);
    if (method === "DELETE" && favoritePath) {
      const index = favorites.findIndex((item) => item.id === Number(favoritePath[1]));
      if (index === -1) {
        return reply(route, { detail: "Favorite not found." }, 404);
      }
      favorites.splice(index, 1);
      return route.fulfill({ status: 204, headers: CORS_HEADERS });
    }

    if (method === "GET" && path === "/notifications") {
      return reply(route, notifications);
    }
    if (method === "GET" && path === "/notifications/unread-count") {
      const count: UnreadCount = { unread: notifications.filter((item) => !item.is_read).length };
      return reply(route, count);
    }
    if (method === "POST" && path === "/notifications/read-all") {
      const unread = notifications.filter((item) => !item.is_read);
      unread.forEach((item) => (item.is_read = true));
      const result: ReadAllResult = { updated: unread.length };
      return reply(route, result);
    }

    const readPath = path.match(/^\/notifications\/(\d+)\/read$/);
    if (method === "POST" && readPath) {
      const notification = notifications.find((item) => item.id === Number(readPath[1]));
      if (!notification) {
        return reply(route, { detail: "Notification not found." }, 404);
      }
      notification.is_read = true;
      return reply(route, notification);
    }

    if (method === "GET" && path === "/alerts") {
      return reply(route, alerts);
    }
    if (method === "POST" && path === "/alerts") {
      const input = request.postDataJSON() as AlertInput;
      const alert: RateAlert = {
        id: nextAlertId++,
        base: input.base,
        quote: input.quote ?? "IDR",
        provider: input.provider ?? "BI",
        direction: input.direction,
        target_rate: input.target_rate,
        triggered_at: null,
        triggered_rate: null,
        created_at: new Date().toISOString(),
      };
      alerts.push(alert);
      return reply(route, alert, 201);
    }

    const alertPath = path.match(/^\/alerts\/(\d+)$/);
    if (method === "DELETE" && alertPath) {
      const index = alerts.findIndex((alert) => alert.id === Number(alertPath[1]));
      if (index === -1) {
        return reply(route, { detail: "Alert not found." }, 404);
      }
      alerts.splice(index, 1);
      return route.fulfill({ status: 204, headers: CORS_HEADERS });
    }

    // Shows up in the terminal, so a missing mock is easy to spot.
    console.warn(`No mock for ${method} ${path}`);
    return reply(route, { detail: "Not mocked." }, 404);
  });
}

/** Starts the test signed in as the demo user, without going through the login form. */
export async function signIn(page: Page): Promise<void> {
  await page.addInitScript((token) => {
    localStorage.setItem("rateglass_token", token);
  }, DEMO_TOKEN);
}
