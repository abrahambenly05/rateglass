import { getToken } from "./token";

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const DEFAULT_TIMEOUT_MS = 10_000;

type Params = Record<string, string | number | boolean | null | undefined>;

type RequestConfig = {
  /** Query parameters. Empty values (undefined or null) are left out of the URL. */
  params?: Params;
  /** Milliseconds before the request is given up. Defaults to 10 seconds. */
  timeout?: number;
};

type ApiResponse<T> = {
  data: T;
  status: number;
};

/**
 * A failed API request. `response` holds the status and parsed body of an error response,
 * and is missing when no response arrived (offline, blocked, or timed out).
 */
export class ApiError extends Error {
  readonly response?: { status: number; data: unknown };

  constructor(message: string, response?: { status: number; data: unknown }, cause?: unknown) {
    super(message, { cause });
    this.name = "ApiError";
    this.response = response;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function buildUrl(path: string, params?: Params): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null) search.append(key, String(value));
  }
  const query = search.toString();
  return query ? `${BASE_URL}${path}?${query}` : `${BASE_URL}${path}`;
}

// An empty body (such as a 204 response) has no data. A body that is not JSON is kept as text.
function parseBody(text: string): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function request<T>(
  method: string,
  path: string,
  body: unknown,
  config: RequestConfig = {},
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload: string | undefined;
  if (body !== undefined && body !== null) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let status: number;
  let ok: boolean;
  let data: unknown;
  try {
    const response = await fetch(buildUrl(path, config.params), {
      method,
      headers,
      body: payload,
      signal: AbortSignal.timeout(config.timeout ?? DEFAULT_TIMEOUT_MS),
    });
    status = response.status;
    ok = response.ok;
    data = parseBody(await response.text());
  } catch (error) {
    // Offline, blocked, or timed out: there is no response to read.
    throw new ApiError("Network error", undefined, error);
  }

  if (!ok) {
    throw new ApiError(`Request failed with status code ${status}`, { status, data });
  }
  return { data: data as T, status };
}

/** A small client for the RateGlass API, built on the browser's fetch. */
export const api = {
  get: <T>(path: string, config?: RequestConfig) => request<T>("GET", path, undefined, config),
  post: <T>(path: string, body?: unknown, config?: RequestConfig) =>
    request<T>("POST", path, body, config),
  patch: <T>(path: string, body?: unknown, config?: RequestConfig) =>
    request<T>("PATCH", path, body, config),
  delete: <T>(path: string, config?: RequestConfig & { data?: unknown }) =>
    request<T>("DELETE", path, config?.data, config),
};
