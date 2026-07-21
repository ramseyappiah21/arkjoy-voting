import { expect, test } from "@playwright/test";
import { DEMO_EVENT_CODE, DEMO_EVENT_PIN } from "../src/lib/demo-credentials";

test("public voting happy path with mock Paystack", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Vote for your favourites/i }),
  ).toBeVisible();

  await page.getByRole("link", { name: /Scholars Excellence Awards/i }).click();
  await expect(
    page.getByRole("heading", { name: /Scholars Excellence Awards/i }),
  ).toBeVisible();

  await page.getByRole("link", { name: /Best Artist/i }).click();
  await page.getByRole("link", { name: "Vote Now" }).first().click();

  const quantity = page.getByLabel(/Number of votes/i);
  await quantity.fill("2");
  await expect(quantity).toHaveValue("2");

  await Promise.all([
    page.waitForURL(/\/receipt\//),
    page.getByRole("button", { name: /^Pay / }).click(),
  ]);

  await expect(page.getByText(/Payment successful/i)).toBeVisible();
  await expect(page.getByText(/2 votes recorded/i)).toBeVisible();
});

test("organizer signs in with Event ID and PIN", async ({ page }) => {
  await page.goto("/dashboard/login");
  await page.getByLabel(/Event ID/i).fill(DEMO_EVENT_CODE);
  await page.getByLabel(/^PIN$/i).fill(DEMO_EVENT_PIN);
  await Promise.all([
    page.waitForURL(/\/dashboard\/?$/),
    page.getByRole("button", { name: /Open dashboard/i }).click(),
  ]);
  await expect(
    page.getByRole("heading", { level: 1, name: /Scholars Excellence Awards/i }),
  ).toBeVisible();
  await expect(page.getByText(DEMO_EVENT_CODE)).toBeVisible();
});
