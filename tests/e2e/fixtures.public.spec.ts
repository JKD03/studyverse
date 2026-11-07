import { expect, test, type Page } from "@playwright/test";

/**
 * Signed-in screens rendered with SAMPLE data through the real components and the real competition
 * builder (src/app/e2e). Needs a server started with E2E_FIXTURES=1; every test skips otherwise.
 * Screenshots go to test-results/screens for visual review.
 */
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "large-mobile", width: 430, height: 932 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "laptop", width: 1366, height: 768 },
  { name: "desktop", width: 1920, height: 1080 },
  { name: "ultrawide-2560", width: 2560, height: 1080 },
  { name: "ultrawide-3440", width: 3440, height: 1440 },
];

test.beforeEach(async ({ page }) => {
  const res = await page.request.get("/e2e/dashboard", { maxRedirects: 0 });
  test.skip(res.status() !== 200, "Fixtures disabled: start the server with E2E_FIXTURES=1");
});

const points = async (page: Page, side: "you" | "rival") =>
  Number((await page.getByTestId(`points-${side}`).innerText()).replace(/[^\d]/g, ""));

test("dashboard opens on the battle with both players and a consistent gap", async ({ page }) => {
  await page.goto("/e2e/dashboard");
  const battle = page.getByTestId("battle");
  await expect(battle.getByRole("heading", { name: "Your study battle" })).toBeVisible();
  await expect(page.getByTestId("player-you")).toContainText("You");
  await expect(page.getByTestId("player-rival")).toContainText("Sample partner");
  // Let the count-up settle, then check the gap is exactly the difference of the two scores.
  await page.waitForTimeout(900);
  const a = await points(page, "you"), b = await points(page, "rival");
  const diff = page.getByTestId("battle-diff");
  if (a === b) await expect(diff).toContainText("Tied");
  else await expect(diff).toContainText(`${Math.abs(a - b)}`);
  await expect(page.getByTestId(a >= b ? "rank-you" : "rank-rival")).toHaveText("#1");
  await expect(page.getByTestId("performance-chart")).toBeVisible();
});

test("weekly and all-time views show different periods", async ({ page }) => {
  await page.goto("/e2e/dashboard");
  await expect(page.getByTestId("battle-range")).toContainText("This week");
  await page.waitForTimeout(900);
  const weekly = await points(page, "you");
  await page.getByRole("radio", { name: "All-time" }).click();
  await expect(page.getByTestId("battle-range")).toContainText("All time");
  await page.waitForTimeout(900);
  // Lifetime points include this week's, so they can never be lower.
  expect(await points(page, "you")).toBeGreaterThanOrEqual(weekly);
  await page.getByRole("radio", { name: "Weekly" }).click();
  await expect(page.getByTestId("battle-range")).toContainText("This week");
});

test("empty and solo competitions say so instead of inventing numbers", async ({ page }) => {
  await page.goto("/e2e/dashboard?state=empty");
  await expect(page.getByTestId("battle-status")).toHaveText("No points yet this week");
  await expect(page.getByTestId("battle-diff")).toContainText("Tied");
  await expect(page.getByTestId("skills")).toContainText("Nothing to compare yet");
  await page.goto("/e2e/dashboard?state=solo");
  await expect(page.getByTestId("battle")).toContainText("No one to battle yet");
  await expect(page.getByTestId("player-rival")).toHaveCount(0);
});

test("theme switches instantly and persists across reloads", async ({ page }) => {
  await page.goto("/e2e/settings");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "ocean");
  await page.getByTestId("theme-rose").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "rose");
  await expect(page.getByTestId("theme-rose")).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("theme-midnight").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "midnight");
  const bg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--sv-bg").trim());
  expect(bg).toBe("#090a0f");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "midnight");
  await page.goto("/e2e/dashboard");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "midnight");
  await page.screenshot({ path: "test-results/screens/theme-midnight.png" });
  // Keyboard: arrows move between themes.
  await page.goto("/e2e/settings");
  await page.getByTestId("theme-midnight").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "ocean");
});

test("the companion does a random action and opens its card", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/e2e/dashboard");
  await page.getByTestId("pet-button").click();
  const card = page.getByTestId("pet-card");
  await expect(card).toBeVisible();
  const first = await page.getByTestId("pet-action").innerText();
  expect(first).not.toBe("Hanging out");
  await page.getByTestId("pet-random").click();
  await expect(page.getByTestId("pet-action")).not.toHaveText(first);
  // Pressing inside never closes it; Escape does.
  await card.click({ position: { x: 10, y: 10 } });
  await expect(card).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
});

test("companion preferences hide it", async ({ page }) => {
  await page.goto("/e2e/dashboard?pet=hidden");
  await expect(page.getByTestId("pet")).toHaveCount(0);
  await page.goto("/e2e/dashboard");
  await expect(page.getByTestId("pet")).toBeVisible();
});

test("navigation adapts: tab bar on phones, rail on tablets, sidebar on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/e2e/dashboard");
  const tabBar = page.locator("nav[aria-label=Main]").filter({ hasText: "More" });
  await expect(tabBar).toBeVisible();
  await expect(page.locator("aside").filter({ has: page.locator("nav[aria-label=Main]") })).toBeHidden();

  await page.setViewportSize({ width: 768, height: 1024 });
  const sidebar = page.locator("aside").filter({ has: page.locator("nav[aria-label=Main]") });
  await expect(sidebar).toBeVisible();
  expect((await sidebar.boundingBox())!.width).toBeLessThan(100);

  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(sidebar).toBeVisible();
  expect((await sidebar.boundingBox())!.width).toBeGreaterThan(200);
  for (const href of ["/dashboard", "/roadmap", "/problems", "/assess", "/revision", "/videos", "/study-room", "/compare", "/leaderboard", "/challenges",
    "/mock-interview", "/readiness", "/analytics", "/achievements", "/history", "/characters", "/settings"]) {
    await expect(sidebar.locator(`nav[aria-label=Main] a[href="${href}"]`)).toHaveCount(1);
  }
  // Collapsing the sidebar is remembered.
  const toggle = page.getByRole("button", { name: "Collapse sidebar" });
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-nav", "rail");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-nav", "rail");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  expect((await sidebar.boundingBox())!.width).toBeLessThan(100);
  await toggle.click();
  await expect(page.locator("html")).not.toHaveAttribute("data-nav", "rail");
});

test("ultrawide puts insights in a right rail beside the main column", async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1080 });
  await page.goto("/e2e/dashboard");
  const battle = (await page.getByTestId("battle").boundingBox())!;
  const insights = (await page.getByRole("complementary", { name: "Insights" }).boundingBox())!;
  expect(insights.x).toBeGreaterThan(battle.x + battle.width);
  expect(insights.y).toBeLessThan(battle.y + battle.height);
});

for (const vp of VIEWPORTS) {
  test(`dashboard at ${vp.name} (${vp.width}×${vp.height}) has no horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/e2e/dashboard");
    await page.waitForTimeout(1000);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    // The pet never covers the phone tab bar.
    if (vp.width < 768) {
      const pet = (await page.getByTestId("pet-button").boundingBox())!;
      const bar = (await page.locator("nav[aria-label=Main]").filter({ hasText: "More" }).boundingBox())!;
      expect(pet.y + pet.height).toBeLessThanOrEqual(bar.y + 1);
    }
    await page.screenshot({ path: `test-results/screens/dashboard-${vp.name}.png` });
  });
}
