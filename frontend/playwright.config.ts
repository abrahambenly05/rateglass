import { defineConfig, devices } from "@playwright/test";

// The app runs against a fake API address. Every request to it is answered by the mocks
// in e2e/mockApi.ts, so the tests never call a real backend and always see the same data.
export const MOCK_API_URL = "http://api.test";
const PORT = 5174;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    env: { VITE_API_URL: MOCK_API_URL },
    reuseExistingServer: !process.env.CI,
  },
});
