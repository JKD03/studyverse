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

test("weekly leaders can preview and skip all five pranks", async ({ page }) => {
  await page.goto("/e2e/dashboard?state=empty");
  const picker = page.getByRole("button", { name: "Send a prank" });
  await expect(picker).toHaveCount(0);
  await page.goto("/e2e/dashboard?state=leading");
  await expect(async () => {
    await picker.click();
    await expect(page.getByRole("button", { name: "Preview" })).toBeVisible({ timeout: 600 });
  }).toPass();
  for (const name of ["Duck flyby", "Paw takeover", "Pond splash", "Slow clap", "Carrot cannon"]) {
    await page.getByRole("dialog").locator("button[aria-pressed]").filter({ hasText: name }).click();
    await page.getByRole("button", { name: "Preview" }).click();
    const scene = page.locator("dialog[open]");
    await expect(scene).toHaveAttribute("data-ready", "true", { timeout: 12000 });
    await expect(scene).toHaveText("");
    await expect(scene.locator("canvas")).toHaveCount(2);
    await expect(scene).toHaveCSS("width", `${page.viewportSize()!.width}px`);
    await expect(scene).toHaveCSS("height", `${page.viewportSize()!.height}px`);
    await expect(scene).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await scene.getByRole("button", { name: "Skip" }).click();
    await expect(scene).toHaveCount(0);
  }
});

test("wiping the glass leaves the dashboard in place and the scene cleans itself up", async ({ page }) => {
  await page.goto("/e2e/dashboard?state=leading&pet=hidden");
  const allTime = page.getByRole("radio", { name: "All-time" });
  await allTime.click();
  await page.getByRole("button", { name: "Send a prank" }).click();
  await page.getByRole("button", { name: "Preview" }).click();
  const scene = page.locator("dialog[open]");
  await expect(scene).toHaveAttribute("data-ready", "true", { timeout: 12000 });
  const film = scene.locator("canvas").last();
  const opacity = () => film.evaluate((c: HTMLCanvasElement) =>
    c.getContext("2d")!.getImageData(c.width / 2, c.height / 2, 1, 1).data[3]);
  const scroll = await page.evaluate(() => window.scrollY);
  await expect.poll(opacity, { timeout: 14000 }).toBeGreaterThan(220);
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width * .45, height / 2);
  await page.mouse.down();
  await page.mouse.move(width * .55, height / 2, { steps: 3 });
  await page.mouse.up();
  await expect.poll(opacity).toBe(0);
  await page.mouse.wheel(0, 280);
  await expect(page.locator("dialog.prank-stage")).toHaveCount(0, { timeout: 14000 });
  await expect(page.getByRole("button", { name: "Preview" })).toBeVisible();
  await expect(allTime).toBeChecked();
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
});

test("skipping during pond refraction restores the dashboard filter", async ({ page }) => {
  await page.goto("/e2e/dashboard?state=leading&pet=hidden");
  const main = page.locator("#main");
  const previous = await main.evaluate(el => el.style.filter);
  await page.getByRole("button", { name: "Send a prank" }).click();
  await page.getByRole("button", { name: /Pond splash/ }).click();
  await page.getByRole("button", { name: "Preview" }).click();
  await expect.poll(() => main.evaluate(el => el.style.filter), { timeout: 15000 }).toContain("sv-pond-refraction");
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.prank-stage")).toHaveCount(0);
  expect(await main.evaluate(el => el.style.filter)).toBe(previous);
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

test("tapping the companion shows what it's doing, and offers no way to choose its actions", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/e2e/dashboard");
  await page.getByTestId("pet-button").click();
  const card = page.getByTestId("pet-card");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("pet-action")).not.toBeEmpty();
  await expect(page.getByTestId("pet-random")).toHaveCount(0);
  await expect(card.getByRole("button", { name: /random|study|walk|play|rest|celebrate/i })).toHaveCount(0);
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
  for (const href of ["/dashboard", "/roadmap", "/problems", "/assess", "/revision", "/videos", "/notebook", "/study-room", "/compare", "/leaderboard", "/challenges",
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

test("the companion wanders and acts on its own, without being tapped", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/e2e/dashboard");
  const pet = page.getByTestId("pet");
  const start = await pet.evaluate((el) => getComputedStyle(el).transform);
  // Within a few of its idle cycles it should have strolled somewhere else.
  await expect.poll(async () => pet.evaluate((el) => getComputedStyle(el).transform), { timeout: 45_000, intervals: [1000] }).not.toBe(start);
  await expect(page.getByTestId("pet-button")).toHaveAttribute("aria-label", /your companion: (?!Hanging out)/, { timeout: 30_000 });
});

test("gaining XP makes the companion celebrate with a floating +XP", async ({ page }) => {
  await page.goto("/e2e/dashboard");
  // Rewards arrive after the page is interactive; resend until the companion has hydrated and listens.
  await expect.poll(async () => {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("studyverse:avatar", { detail: { type: "xp", amount: 25 } })));
    return page.getByTestId("pet").innerText();
  }, { timeout: 15_000, intervals: [500] }).toContain("+25 XP");
  await expect(page.getByTestId("pet-button")).toHaveAttribute("aria-label", /Celebrating your XP/);
});

const CELEBRATIONS = /^celebrate$/;

test("the companion plays its own actions, and its celebration only for milestones", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/e2e/dashboard");
  const figure = page.getByTestId("pet-figure");
  await expect(figure.locator("image")).toHaveAttribute("href", /^\/pets\/[a-z]+(-small|-still)?\.webp$/);
  // Left alone it does several different things (walks, looks around, wiggles, naps), never a celebration.
  const seen = new Set<string>();
  await expect.poll(async () => {
    for (const attr of ["data-action", "data-activity"]) {
      const v = await figure.getAttribute(attr);
      if (v) seen.add(v);
    }
    return seen.size;
  }, { timeout: 40_000, intervals: [250] }).toBeGreaterThanOrEqual(2);
  expect([...seen].some((v) => CELEBRATIONS.test(v))).toBe(false);
  // A milestone plays its celebration.
  await expect.poll(async () => {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("studyverse:avatar", { detail: { type: "achievement" } })));
    return (await figure.getAttribute("data-action")) ?? "";
  }, { timeout: 15_000, intervals: [700] }).toMatch(CELEBRATIONS);
});

test("with reduced motion the companion stays still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/e2e/dashboard");
  const figure = page.getByTestId("pet-figure");
  await expect(figure.locator("image")).toBeVisible();
  const pet = page.getByTestId("pet");
  const start = await pet.evaluate((el) => getComputedStyle(el).transform);
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(500);
    expect(await figure.getAttribute("data-action")).toBeNull();
    expect(await figure.getAttribute("data-activity")).toBeNull();
  }
  expect(await pet.evaluate((el) => getComputedStyle(el).transform)).toBe(start);
});

test("header search shows live results and opens them", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/e2e/dashboard");
  const box = page.getByRole("combobox", { name: /Search topics/ });
  await box.fill("two pointers");
  const results = page.getByRole("listbox", { name: "Search results" });
  await expect(results.getByRole("option").first()).toBeVisible({ timeout: 10_000 });
  await expect(results).toContainText(/Two pointers/i);
  await box.press("ArrowDown");
  await expect(results.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
  await box.press("Escape");
  await expect(results).toBeHidden();
});

test("reader paints saved highlights and offers a toolbar for new ones", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/e2e/reader");
  const list = page.getByTestId("highlight-list");
  await expect(list).toContainText("sorted array");
  await expect(list).toContainText("Only works when sorted");
  await expect(list).not.toContainText("Not in the current text");
  const painted = await page.evaluate(() => ("highlights" in CSS ? (CSS.highlights.get("sv-hl-yellow")?.size ?? 0) + (CSS.highlights.get("sv-hl-green")?.size ?? 0) : -1));
  expect(painted, browserName).toBe(2);
  // Select a phrase in the notes: the highlight toolbar appears with colours and "Add note".
  await page.evaluate(() => {
    const p = [...document.querySelectorAll("[data-testid=highlight-area] p")].find((x) => x.textContent?.includes("Two pointers walk"))!;
    const t = p.firstChild as Text;
    const r = document.createRange();
    r.setStart(t, 0); r.setEnd(t, 12);
    getSelection()!.removeAllRanges(); getSelection()!.addRange(r);
    document.dispatchEvent(new PointerEvent("pointerup"));
  });
  const toolbar = page.getByTestId("highlight-toolbar");
  await expect(toolbar).toBeVisible();
  await expect(toolbar.getByRole("button", { name: "Highlight pink" })).toBeVisible();
  await expect(toolbar.getByRole("button", { name: "Add note" })).toBeVisible();
  await page.screenshot({ path: "test-results/screens/reader-toolbar.png" });
});

test("practice: hovering Log attempt offers one-click outcomes, and the problem opens its detailed page", async ({ page }) => {
  await page.goto("/e2e/practice");
  const row = page.getByTestId("quick-log-valid-palindrome");
  const solo = row.getByRole("button", { name: /Solved solo/ });
  const hints = row.getByRole("button", { name: /Solved with hints/ });
  await expect(solo).toBeHidden();
  const trigger = row.getByRole("button", { name: "Log attempt" });
  // Hover on a mouse; a tap opens it on touch screens.
  if (await page.evaluate(() => matchMedia("(pointer: coarse)").matches)) await trigger.click();
  else await trigger.hover();
  await expect(solo).toBeVisible();
  await expect(hints).toBeVisible();
  // The options stay on screen, phones included.
  const box = (await solo.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await expect(row.getByRole("link", { name: "Log with details" })).toHaveAttribute("href", "/problems/valid-palindrome");
  await expect(page.getByRole("link", { name: /^Valid Palindrome/ })).toHaveAttribute("href", "/problems/valid-palindrome");
  // Other rows stay closed.
  await expect(page.getByTestId("quick-log-3sum").getByRole("button", { name: /Solved solo/ })).toBeHidden();
  await page.waitForTimeout(300);
  await page.screenshot({ path: "test-results/screens/practice-quick-log.png" });
});
