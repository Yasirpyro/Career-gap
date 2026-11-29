import { expect, test } from "@playwright/test";
import path from "node:path";
const fixture = path.resolve("tests/fixtures/pdf/cv.pdf");
test("remembers a PDF and reuses confirmed text after reload", async ({
  page,
}) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) requests.push(r.url());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/analyze");
  await page.locator("#cv-pdf").setInputFiles(fixture);
  const preview = page.getByRole("textbox", {
    name: "Extracted CV text",
    exact: true,
  });
  await expect(preview).toHaveValue(/Ali Khan/);
  const confirmed = (await preview.inputValue()) + " Saved CV revision.";
  await preview.fill(confirmed);
  await page
    .getByRole("button", { name: "Use extracted text", exact: true })
    .click();
  const picker = page.getByLabel("Previous PDF CV", { exact: true });
  await expect(
    picker.locator("option").filter({ hasText: "cv.pdf" }),
  ).toHaveCount(1);
  const savedBlob = await page.evaluate(
    () =>
      new Promise<{ size: number; blob: boolean }[]>((resolve, reject) => {
        const request = indexedDB.open("careergap-cv-library", 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const read = db
            .transaction("pdfs", "readonly")
            .objectStore("pdfs")
            .getAll();
          read.onsuccess = () => {
            resolve(
              read.result.map((r) => ({
                size: r.file.size,
                blob: r.file instanceof Blob,
              })),
            );
            db.close();
          };
          read.onerror = () => {
            reject(read.error);
            db.close();
          };
        };
      }),
  );
  expect(savedBlob).toHaveLength(1);
  expect(savedBlob[0].blob).toBe(true);
  expect(savedBlob[0].size).toBeGreaterThan(100);
  await page.reload();
  await expect(
    picker.locator("option").filter({ hasText: "cv.pdf" }),
  ).toHaveCount(1);
  const cv = page.getByRole("textbox", { name: "Your CV", exact: true });
  await cv.fill("Keep this existing text");
  const value = await picker
    .locator("option")
    .filter({ hasText: "cv.pdf" })
    .getAttribute("value");
  await picker.selectOption(value!);
  await page
    .getByRole("button", { name: "Load selected CV", exact: true })
    .click();
  await expect(preview).toHaveValue(confirmed);
  await expect(cv).toHaveValue("Keep this existing text");
  await page.screenshot({
    path: `docs/design/screenshots/saved-cv-${page.viewportSize()?.width}.png`,
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Use extracted text", exact: true })
    .click();
  await expect(cv).toHaveValue(confirmed);
  await expect(
    picker.locator("option").filter({ hasText: "cv.pdf" }),
  ).toHaveCount(1);
  await page.evaluate(() => localStorage.setItem("other-app", "keep"));
  await picker.selectOption(value!);
  await page
    .getByRole("button", { name: "Remove saved CV", exact: true })
    .click();
  await expect(
    picker.locator("option").filter({ hasText: "cv.pdf" }),
  ).toHaveCount(0);
  await expect(cv).toHaveValue(confirmed);
  await page.reload();
  await expect(
    picker.locator("option").filter({ hasText: "cv.pdf" }),
  ).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("other-app"))).toBe(
    "keep",
  );
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});
test("still uses PDF text if local saving fails", async ({ page }) => {
  await page.goto("/analyze");
  await page.locator("#cv-pdf").setInputFiles(fixture);
  const preview = page.getByRole("textbox", {
    name: "Extracted CV text",
    exact: true,
  });
  await expect(preview).toHaveValue(/Ali Khan/);
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = function () {
      throw new DOMException("Storage full", "QuotaExceededError");
    };
  });
  await page
    .getByRole("button", { name: "Use extracted text", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Your CV", exact: true }),
  ).toHaveValue(/Ali Khan/);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    /sav|storage/i,
  );
});

test("loads the selected CV when several PDFs are saved", async ({ page }) => {
  await page.goto("/analyze");
  const upload = page.locator("#cv-pdf");
  const preview = page.getByRole("textbox", {
    name: "Extracted CV text",
    exact: true,
  });
  const bytes = (await import("node:fs/promises")).readFile;
  const original = await bytes(fixture);
  for (const [name, suffix, marker] of [
    ["first.pdf", "%first", "First version"],
    ["second.pdf", "%second", "Second version"],
  ]) {
    await upload.setInputFiles({
      name,
      mimeType: "application/pdf",
      buffer: Buffer.concat([original, Buffer.from("\n" + suffix)]),
    });
    await expect(preview).toHaveValue(/Ali Khan/);
    await preview.fill(
      marker + " " + "CV experience and education. ".repeat(10),
    );
    await page
      .getByRole("button", { name: "Use extracted text", exact: true })
      .click();
    await expect(
      page
        .getByLabel("Previous PDF CV", { exact: true })
        .locator("option")
        .filter({ hasText: name }),
    ).toHaveCount(1);
  }
  await page.reload();
  const picker = page.getByLabel("Previous PDF CV", { exact: true });
  const first = await picker
    .locator("option")
    .filter({ hasText: "first.pdf" })
    .getAttribute("value");
  await picker.selectOption(first!);
  await page
    .getByRole("button", { name: "Load selected CV", exact: true })
    .click();
  await expect(preview).toHaveValue(/^First version/);
  const second = await picker
    .locator("option")
    .filter({ hasText: "second.pdf" })
    .getAttribute("value");
  await picker.selectOption(second!);
  await page
    .getByRole("button", { name: "Load selected CV", exact: true })
    .click();
  await expect(preview).toHaveValue(/^Second version/);
});
