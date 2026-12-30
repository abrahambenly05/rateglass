import type { Page, Route } from "@playwright/test";

import { MOCK_API_URL } from "../playwright.config";
import type {
  AccountDeleteInput,
  AdminCurrency,
  AdminOverview,
  AlertChanges,
  AlertInput,
  AppNotification,
  Currency,
  Favorite,
  FavoriteInput,
  LatestRate,
  LatestRatesResponse,
  LoginInput,
  PasswordChangeInput,
  ProfileUpdateInput,
  RateAlert,
  RateHistoryResponse,
  RateProvider,
  ReadAllResult,
  RegisterInput,
  SyncLog,
  SyncStarted,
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

const PROVIDERS = [
  { code: "BI", name: "Bank Indonesia" },
  { code: "ECB", name: "European Central Bank" },
];

// Dummy sync history for the admin panel, newest first.
const SYNC_LOGS: SyncLog[] = [
  {
    id: 2,
    provider_code: "ECB",
    started_at: "2026-11-30T16:33:00Z",
    finished_at: "2026-11-30T16:33:09Z",
    status: "success",
    rows_saved: 95,
    message: "Not published: SAR",
  },
  {
    id: 1,
    provider_code: "BI",
    started_at: "2026-11-30T16:33:00Z",
    finished_at: "2026-11-30T16:33:11Z",
    status: "success",
    rows_saved: 114,
    message: "Not published: INR",
  },
];

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
};

function percent(rate: number, previous: number): number {
  return Number((((rate - previous) / previous) * 100).toFixed(4));
}

function latestRates(
  provider: string,
  rateDates: Record<string, string> = {},
): LatestRatesResponse {
  const rates: LatestRate[] = Object.entries(RATES[provider] ?? {}).map(
    ([base, [rate, previous]]) => ({
      provider,
      base,
      quote: "IDR",
      rate,
      rate_date: rateDates[base] ?? LATEST_DATE,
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

function adminOverview(logs: SyncLog[], ratesStored: number): AdminOverview {
  return {
    last_sync: logs[0],
    providers: PROVIDERS.map((provider) => {
      const log = logs.find((item) => item.provider_code === provider.code);
      return {
        ...provider,
        last_status: log?.status ?? null,
        last_finished_at: log?.finished_at ?? null,
      };
    }),
    rates_stored: ratesStored,
    active_alerts: 0,
    users: 2,
  };
}

function adminCurrencies(): AdminCurrency[] {
  return CURRENCIES.map((currency) => ({
    code: currency.code,
    name: currency.name,
    is_active: true,
    providers: currency.code === "IDR" ? [] : PROVIDERS.map((provider) => provider.code),
  }));
}

function reply(route: Route, json: unknown, status = 200) {
  return route.fulfill({ status, json, headers: CORS_HEADERS });
}

type MockOptions = {
  /** Make the signed-in user an admin */
  admin?: boolean;
  /** The signed-in user's default rate source (Bank Indonesia if not set) */
  defaultProvider?: RateProvider;
  /** Alerts the signed-in user already has when the test starts */
  alerts?: RateAlert[];
  /** Favorites the signed-in user already has when the test starts */
  favorites?: Favorite[];
  /** Notifications the signed-in user already has when the test starts */
  notifications?: AppNotification[];
  /** Older publication dates for some currencies, e.g. { JPY: "2026-11-27" } */
  rateDates?: Record<string, string>;
  /** Another sync is still going when the test starts */
  syncRunning?: boolean;
};

/** Answers every request to the fake API with dummy data. Unknown paths get a 404. */
export async function mockApi(page: Page, options: MockOptions = {}): Promise<void> {
  // Each test gets its own copies, so tests never see each other's data.
  const user: User = {
    ...DEMO_USER,
    is_admin: options.admin ?? false,
    default_provider: options.defaultProvider ?? DEMO_USER.default_provider,
  };
  let password = DEMO_PASSWORD;
  let deleted = false;
  // Copies, because editing or re-arming an alert changes it.
  const alerts: RateAlert[] = (options.alerts ?? []).map((item) => ({ ...item }));
  let nextAlertId = alerts.length + 1;
  const favorites: Favorite[] = [...(options.favorites ?? [])];
  let nextFavoriteId = favorites.length + 1;
  // Copies, because marking a notification as read changes it.
  const notifications: AppNotification[] = (options.notifications ?? []).map((item) => ({
    ...item,
  }));
  const trackedCurrencies = adminCurrencies();
  let ratesStored = 12345;
  const syncLogs: SyncLog[] = [...SYNC_LOGS];
  let nextSyncLogId = syncLogs.length + 1;
  if (options.syncRunning) {
    syncLogs.unshift({
      id: nextSyncLogId++,
      provider_code: "BI",
      started_at: new Date().toISOString(),
      finished_at: null,
      status: "running",
      rows_saved: 0,
      message: null,
    });
  }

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
      const provider = url.searchParams.get("provider") ?? "BI";
      return reply(route, latestRates(provider, options.rateDates));
    }
    if (method === "GET" && path === "/rates/history") {
      return reply(route, rateHistory(url.searchParams));
    }
    if (method === "POST" && path === "/auth/login") {
      const input = request.postDataJSON() as LoginInput;
      if (!deleted && input.email === user.email && input.password === password) {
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
      if (!deleted && input.email.toLowerCase() === user.email) {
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
      password = input.password;
      deleted = false;
      const session: TokenResponse = { access_token: DEMO_TOKEN, token_type: "bearer", user };
      return reply(route, session, 201);
    }

    // Like the real API, everything below needs a signed-in user whose account still exists.
    const headers = await request.allHeaders();
    if (deleted || headers.authorization !== `Bearer ${DEMO_TOKEN}`) {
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
    if (method === "POST" && path === "/auth/me/password") {
      const input = request.postDataJSON() as PasswordChangeInput;
      if (input.current_password !== password) {
        return reply(route, { detail: "Current password is incorrect." }, 400);
      }
      password = input.new_password;
      return route.fulfill({ status: 204, headers: CORS_HEADERS });
    }
    if (method === "DELETE" && path === "/auth/me") {
      const input = request.postDataJSON() as AccountDeleteInput;
      if (input.password !== password) {
        return reply(route, { detail: "Password is incorrect." }, 400);
      }
      deleted = true;
      return route.fulfill({ status: 204, headers: CORS_HEADERS });
    }

    // Like the real API, the admin endpoints need an admin account.
    if (path.startsWith("/admin/")) {
      if (!user.is_admin) {
        return reply(route, { detail: "Admin access required." }, 403);
      }
      if (method === "GET" && path === "/admin/overview") {
        return reply(route, adminOverview(syncLogs, ratesStored));
      }
      if (method === "GET" && path === "/admin/sync-logs") {
        const provider = url.searchParams.get("provider");
        const limit = Number(url.searchParams.get("limit") ?? 50);
        const logs = syncLogs.filter((log) => !provider || log.provider_code === provider);
        return reply(route, logs.slice(0, limit));
      }
      if (method === "GET" && path === "/admin/currencies") {
        return reply(route, trackedCurrencies);
      }
      if (method === "POST" && path === "/admin/sync") {
        if (syncLogs.some((log) => log.status === "running")) {
          return reply(route, { detail: "A sync is already running." }, 409);
        }
        // Like the real API, a sync adds one log per provider. Here each one saves a new day.
        for (const provider of PROVIDERS) {
          const now = new Date().toISOString();
          syncLogs.unshift({
            id: nextSyncLogId++,
            provider_code: provider.code,
            started_at: now,
            finished_at: now,
            status: "success",
            rows_saved: 19,
            message: null,
          });
          ratesStored += 19;
        }
        const result: SyncStarted = { detail: "Sync finished." };
        return reply(route, result);
      }

      const currencyPath = path.match(/^\/admin\/currencies\/([A-Z]{3})$/);
      if (method === "PATCH" && currencyPath) {
        const currency = trackedCurrencies.find((item) => item.code === currencyPath[1]);
        if (!currency) {
          return reply(route, { detail: "Currency not found." }, 404);
        }
        const changes = request.postDataJSON() as Pick<AdminCurrency, "is_active">;
        currency.is_active = changes.is_active;
        return reply(route, currency);
      }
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
    if (method === "PATCH" && alertPath) {
      const alert = alerts.find((item) => item.id === Number(alertPath[1]));
      if (!alert) {
        return reply(route, { detail: "Alert not found." }, 404);
      }
      const changes = request.postDataJSON() as AlertChanges;
      // Like the real API, saving an alert also re-arms it, so it can trigger again.
      Object.assign(alert, changes, { triggered_at: null, triggered_rate: null });
      return reply(route, alert);
    }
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
