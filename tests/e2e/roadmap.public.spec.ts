import { expect, test } from "@playwright/test";

/** The roadmap's plan and A2Z tabs with SAMPLE progress (src/app/e2e). Needs E2E_FIXTURES=1; skips otherwise. */
test.beforeEach(async ({ page }) => {
  const res = await page.request.get("/e2e/roadmap", { maxRedirects: 0 });
  test.skip(res.status() !== 200, "Fixtures disabled: start the server with E2E_FIXTURES=1");
});

test("plan shows progress, both pets and the chosen week", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/e2e/roadmap");
  await expect(page.getByTestId("plan-count")).toContainText("11 of 57 tasks done");
  const trail = page.getByTestId("trail");
  await expect(trail.getByRole("img", { name: "You are here" })).toBeVisible();
  await expect(trail.getByRole("img", { name: "Sample partner is here" })).toBeVisible();
  const week = page.getByTestId("plan-week");
  await expect(week.getByRole("heading", { name: "Week 3: Lists, heaps, trees" })).toBeVisible();
  await expect(week).toContainText("6 of 10 solved. Needs 3 easy, 6 medium and 1 hard.");
  // Problem tasks can't be ticked by hand; the others can.
  await expect(week.getByRole("checkbox")).toHaveCount(2);
  await trail.getByRole("button", { name: /^Week 7/ }).click();
  await expect(week.getByRole("heading", { name: /^Week 7/ })).toBeVisible();
});

test("study tracker follows the day and shows both people", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/e2e/roadmap");
  const tracker = page.getByTestId("study-tracker");
  await expect(tracker.getByRole("button", { name: "Start studying" })).toBeVisible();
  await expect(tracker).toContainText("Sample partner has done 0h 55m today.");
  const saturday = tracker.getByRole("button", { name: /^Saturday/ });
  // The server-rendered page is visible before it responds to clicks, so try until the day is chosen.
  await expect(async () => {
    await saturday.click();
    await expect(saturday).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass();
  await expect(tracker).toContainText("3–4 h");
  await expect(tracker).toContainText("Design block");
});

test("someone new is asked for a start date", async ({ page }) => {
  await page.goto("/e2e/roadmap?state=new");
  await expect(page.getByRole("button", { name: "Start today" })).toBeVisible();
  await expect(page.getByTestId("plan-count")).toContainText("0 of 57");
  await expect(page.getByText("Sample partner")).toHaveCount(0);
});

test("sheet explains what completes a section, and searches, filters and jumps", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/e2e/a2z");
  await expect(page.getByTestId("sheet-got")).toHaveText("43 of 140 needed");
  await expect(page.getByTestId("section-goal")).toContainText("solve any 3 easy, 6 medium and 1 hard");
  const panel = page.getByTestId("sheet-panel");
  await page.getByRole("navigation", { name: "Sheet sections" }).getByRole("button", { name: /^Arrays/ }).click();
  await expect(page.getByTestId("section-goal")).toContainText("Section complete");
  await page.getByLabel("Search the sheet").fill("trapping");
  await expect(panel.getByRole("heading", { name: "Search results" })).toBeVisible();
  await expect(panel.getByRole("listitem")).toHaveCount(1);
  await page.getByLabel("Search the sheet").fill("");
  await page.getByRole("button", { name: "Keep going" }).click();
  await expect(panel.getByRole("heading", { name: "Linked List", exact: true })).toBeVisible();
  await expect(page.locator("li:focus")).toBeInViewport();
});

test("Surprise me keeps the selected difficulty across repeated jumps", async ({ page }) => {
  await page.goto("/e2e/a2z");
  for (const level of ["Easy", "Medium", "Hard", "All"]) {
    const filter = page.getByRole("radio", { name: level, exact: true });
    await expect(async () => {
      await filter.click();
      await expect(filter).toBeChecked({ timeout: 500 });
    }).toPass();
    for (let i = 0; i < 2; i++) {
      await page.getByRole("button", { name: "Surprise me" }).click();
      const picked = page.locator("li:focus");
      await expect(picked).toBeInViewport();
      await expect(picked).toContainText(level === "All" ? /easy|medium|hard/i : new RegExp(level, "i"));
      await expect(filter).toBeChecked();
    }
  }
});

test("problems are logged from their tick box; lessons are plain checkboxes", async ({ page }) => {
  await page.goto("/e2e/a2z?section=linked-list");
  const panel = page.getByTestId("sheet-panel");
  await expect(panel.getByRole("checkbox", { name: "Introduction to Singly LinkedList" })).toBeVisible();
  const log = panel.getByRole("button", { name: "Log Insertion at the head of Linked List as solved" });
  await expect(async () => {
    if ((await log.getAttribute("aria-expanded")) !== "true") await log.click();
    await expect(log).toHaveAttribute("aria-expanded", "true", { timeout: 500 });
  }).toPass();
  await expect(page.getByRole("button", { name: /Solved solo/ }).filter({ visible: true })).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Solved solo/ }).filter({ visible: true })).toHaveCount(0);
});

for (const [name, width, height] of [["mobile", 390, 844], ["tablet", 768, 1024], ["laptop", 1366, 768], ["ultrawide", 2560, 1080]] as const) {
  test(`no sideways scrolling at ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of ["/e2e/roadmap", "/e2e/a2z"]) {
      await page.goto(path);
      await page.waitForTimeout(400);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
      await page.screenshot({ path: `test-results/screens/${path.split("/").pop()}-${name}.png`, fullPage: true });
    }
  });
}
