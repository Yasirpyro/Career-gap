import { expect, test } from "@playwright/test";

test("renders each guest screen without runtime errors or horizontal overflow", async ({
  page,
}, info) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  for (const [name, path] of [
    ["landing", "/"],
    ["analyze", "/analyze"],
    ["report", "/report"],
    ["reports", "/reports"],
    ["profile", "/profile"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    if (name === "landing") {
      await expect(
        page.locator('[data-ring="readiness"] [data-fill]'),
      ).toHaveAttribute("stroke-dasharray", "49 100");
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      `${name} must fit the viewport`,
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath(`${name}.png`),
      fullPage: true,
    });
  }

  expect(errors).toEqual([]);
});
