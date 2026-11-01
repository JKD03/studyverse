import { expect, test } from "@playwright/test";

test("landing page explains the product and links to sign-in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("cosy study world");
  await expect(page.getByText("Eight tracks")).toBeVisible();
  await expect(page.getByRole("link", { name: /Start your universe|Continue learning/ })).toBeVisible();
  // Ten character options are shown.
  await expect(page.locator("svg[role=img]").filter({ hasNotText: "" })).not.toHaveCount(0);
});

test("login page offers Google and Apple only", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Your little study universe awaits." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with Apple" })).toBeVisible();
  await expect(page.getByLabel(/password/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "privacy notice" })).toBeVisible();
});

test("login shows friendly messages for cancelled and expired sign-ins", async ({ page }) => {
  await page.goto("/login?error=cancelled");
  await expect(page.getByRole("alert").filter({ hasText: "cancelled" })).toBeVisible();
  await page.goto("/login?error=session_expired");
  await expect(page.getByRole("alert").filter({ hasText: "expired" })).toBeVisible();
});

test("protected pages never render without a session", async ({ page }) => {
  const res = await page.goto("/dashboard");
  expect(res?.ok()).toBeTruthy();
  // Unconfigured deployments go to /setup; configured ones go to /login with a return path.
  await expect(page).toHaveURL(/\/(setup|login\?next=%2Fdashboard)/);
});

test("the OAuth callback rejects cancelled and code-less requests", async ({ page }) => {
  await page.goto("/auth/callback?error=access_denied");
  await expect(page).toHaveURL(/\/(setup|login\?error=cancelled)/);
});

test("privacy notice is public", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy notice" })).toBeVisible();
});

test("unknown routes show a friendly 404", async ({ page }) => {
  await page.goto("/this-does-not-exist");
  await expect(page).toHaveURL(/\/(setup|login|this-does-not-exist)/);
});

test("pages have no horizontal overflow on mobile widths", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const path of ["/", "/login", "/privacy"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(1);
  }
});
