import { defineConfig, devices } from "@playwright/test";

/**
 * E2E tests.
 *  - "public" runs anywhere (no Supabase needed).
 *  - "two-users" needs a local Supabase stack (`npx supabase start`) and E2E_SUPABASE_SERVICE_ROLE_KEY;
 *    global-setup creates two throwaway users and signs them in. See docs/TESTING.md.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const authed = Boolean(process.env.E2E_SUPABASE_SERVICE_ROLE_KEY);

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  globalSetup: authed ? "./tests/e2e/global-setup.ts" : undefined,
  use: { baseURL, trace: "retain-on-failure" },
  webServer: process.env.E2E_BASE_URL ? undefined : {
    command: "npm run start",
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    { name: "public", testMatch: /public\.spec\.ts/, use: { ...devices["Desktop Chrome"] } },
    { name: "public-mobile", testMatch: /public\.spec\.ts/, use: { ...devices["Pixel 7"] } },
    ...(authed ? [{ name: "two-users", testMatch: /two-users\.spec\.ts/, use: { ...devices["Desktop Chrome"] } }] : []),
  ],
});
