import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { api, isApiError, type ApiError } from "./api";
import { getErrorMessage } from "./errors";
import { clearToken, setToken } from "./token";

const fetchMock = vi.fn<typeof fetch>();

function fakeResponse(status: number, body = ""): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(body),
  } as Response;
}

function firstCall() {
  const [url, init] = fetchMock.mock.calls[0];
  return { url: String(url), init: init ?? {} };
}

async function failure(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.catch((caught: unknown) => caught);
  expect(isApiError(error)).toBe(true);
  return error as ApiError;
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  clearToken();
});

describe("api", () => {
  it("adds the query parameters it is given and leaves out empty ones", async () => {
    fetchMock.mockResolvedValue(fakeResponse(200, "[]"));

    await api.get("/rates/history", {
      params: { base: "USD", start: "2026-11-10", end: undefined, provider: "BI" },
    });

    expect(firstCall().url).toMatch(/\/rates\/history\?base=USD&start=2026-11-10&provider=BI$/);
  });

  it("sends the saved token and a JSON body, and returns the parsed response", async () => {
    setToken("dummy-token");
    fetchMock.mockResolvedValue(fakeResponse(201, '{"id":1}'));

    const { data } = await api.post<{ id: number }>("/alerts", { base: "USD" });

    const { init } = firstCall();
    expect(init.method).toBe("POST");
    expect(init.body).toBe('{"base":"USD"}');
    expect(init.headers).toMatchObject({
      Authorization: "Bearer dummy-token",
      "Content-Type": "application/json",
    });
    expect(data).toEqual({ id: 1 });
  });

  it("returns no data for an empty response", async () => {
    fetchMock.mockResolvedValue(fakeResponse(204));

    const { data } = await api.delete("/alerts/1");

    expect(data).toBeUndefined();
  });

  it("turns an error response into an ApiError with its status and message", async () => {
    fetchMock.mockResolvedValue(fakeResponse(401, '{"detail":"Incorrect email or password."}'));

    const error = await failure(api.post("/auth/login", {}));

    expect(error.response?.status).toBe(401);
    expect(getErrorMessage(error)).toBe("Incorrect email or password.");
  });

  it("shows the first message of a validation error", async () => {
    fetchMock.mockResolvedValue(
      fakeResponse(422, '{"detail":[{"msg":"Value error, Password is too short"}]}'),
    );

    const error = await failure(api.post("/auth/register", {}));

    expect(getErrorMessage(error)).toBe("Password is too short");
  });

  it("treats a failed connection as an ApiError without a response", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    const error = await failure(api.get("/currencies"));

    expect(error.response).toBeUndefined();
    expect(getErrorMessage(error)).toBe("Can't reach the server. Please try again later.");
  });
});
