import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Critical two-player journey against a real (local) Supabase stack:
 * onboarding → group invite → partner joins → attempt + XP dedupe → shared visibility → access control.
 */
const STATE_DIR = path.resolve(__dirname, "../../test-results/auth");
const as = async (browser: Browser, who: string): Promise<Page> =>
  (await browser.newContext({ storageState: path.join(STATE_DIR, `${who}.json`) })).newPage();

test.describe.configure({ mode: "serial" });

let inviteUrl = "";

async function onboard(page: Page, name: string, character: RegExp) {
  await page.goto("/onboarding");
  await page.getByLabel("Display name").fill(name);
  await page.getByText("Python", { exact: true }).click();
  await page.getByRole("button", { name: /Continue/ }).click();
  await page.getByRole("radio", { name: character }).first().click();
  await page.getByRole("button", { name: "Choose & continue" }).click();
}

test("Ana onboards, creates a group and gets an invite link", async ({ browser }) => {
  const page = await as(browser, "ana");
  await onboard(page, "Ana", /Bunny/);
  await page.getByLabel("Group name").fill("Ana & Ben");
  await page.getByRole("button", { name: "Create group" }).click();
  const link = page.getByLabel("Invite link");
  await expect(link).toHaveValue(/\/join\/[0-9a-f]{64}$/);
  inviteUrl = await link.inputValue();
  await page.getByRole("button", { name: /Go to my dashboard/ }).click();
  await expect(page.getByRole("button", { name: /Continue learning|Continue/ }).or(page.getByRole("link", { name: /Continue learning/ }))).toBeVisible();
});

test("Ben joins through the invite; Cy cannot reuse it", async ({ browser }) => {
  const ben = await as(browser, "ben");
  await onboard(ben, "Ben", /Brown Hamster/);
  await ben.goto(new URL(inviteUrl).pathname);
  await ben.getByRole("button", { name: "Join study group" }).click();
  await expect(ben).toHaveURL(/\/dashboard\?joined=1/);
  await expect(ben.getByText("Ana", { exact: true })).toBeVisible();

  const cy = await as(browser, "cy");
  await onboard(cy, "Cy", /Cat/);
  await cy.goto(new URL(inviteUrl).pathname);
  await expect(cy.getByText(/already been used/)).toBeVisible();
});

test("an independent solve awards XP once and the partner sees it", async ({ browser }) => {
  const ana = await as(browser, "ana");
  await ana.goto("/problems/two-sum");
  await ana.getByRole("button", { name: "Log attempt" }).click();
  await expect(ana.getByText("+10 XP")).toBeVisible();
  await ana.getByRole("button", { name: "Log attempt" }).click();
  await expect(ana.getByText("Independent solve logged")).toBeVisible();
  await ana.goto("/leaderboard");
  // 10 for the solve + first_solve (5) + first_independent (10) achievements.
  await expect(ana.getByText("25").first()).toBeVisible();

  const ben = await as(browser, "ben");
  await ben.goto("/compare?track=dsa");
  await expect(ben.getByRole("row", { name: /Hash Maps/ })).toContainText("Practicing");
});

test("a non-member cannot see the group", async ({ browser }) => {
  const cy = await as(browser, "cy");
  await cy.goto("/leaderboard");
  await expect(cy.getByText("Ana", { exact: true })).toHaveCount(0);
});
