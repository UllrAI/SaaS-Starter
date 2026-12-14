import { expect, test } from "@playwright/test";

const email = process.env.MOCKATOO_TEST_EMAIL;
const password = process.env.MOCKATOO_TEST_PASSWORD;

test("redirects GitHub sign-in to Mockatoo", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue with GitHub" }).click();

  await expect(page).toHaveURL(
    /https:\/\/app\.mockatoo\.globalunderdog\.com\/login\?/,
  );
  await expect(page.locator("#email")).toBeVisible();
});

test("signs in with GitHub through Mockatoo", async ({ page }) => {
  test.skip(!email || !password, "Mockatoo credentials are not configured");

  await page.goto("/login");
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await expect(page.locator("#email")).toBeVisible({ timeout: 30000 });
  await page.locator("#email").fill(email as string);
  await page.locator("#password").fill(password as string);
  await page.getByRole("button", { name: "Log in with password" }).click();
  const authorize = page.getByRole("button", { name: "Authorize" });
  if (await authorize.isVisible({ timeout: 5000 }).catch(() => false)) {
    await authorize.click();
  }

  await expect(page).toHaveURL(/\/(?:en\/)?dashboard\/?$/);
  await expect(
    page
      .locator('[data-slot="card-title"]')
      .filter({ hasText: "Account overview" })
      .first(),
  ).toBeVisible();
});
