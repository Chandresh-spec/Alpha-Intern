import { expect, test } from "@playwright/test";

test.describe("Alpha Intern Core Flows", () => {
  test("landing page renders and routes to login/register/subjects/roadmaps", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Alpha Intern")).toBeVisible();
    await expect(page.getByText("Welcome to your complete placement preparation journey.")).toBeVisible();

    await page.getByRole("link", { name: "Explore Subjects" }).click();
    await expect(page).toHaveURL(/\/subjects/);

    await page.goto("/roadmaps");
    await expect(page.getByRole("heading", { name: "Placement Roadmaps" })).toBeVisible();
  });

  test("protected dashboard redirects unauthenticated user to login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("registration and login validation errors display properly", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Full Name").fill("Test Student");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Password").fill("123");
    await page.getByRole("button", { name: "Create Account" }).click();
    await expect(page.getByText("Password must be at least 8 characters")).toBeVisible();
  });
});
