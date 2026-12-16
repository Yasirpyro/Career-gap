import type { Page } from "@playwright/test";

export async function openMainNavigation(page: Page) {
  const menu = page.locator("header details:not([open]) > summary");
  if (await menu.isVisible()) await menu.click();
  return page.getByRole("navigation", { name: "Main navigation" });
}
