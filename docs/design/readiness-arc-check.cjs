const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const path = require("node:path");
const sample = require("../../src/data/sample-analysis.json");
const base = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3122";
const close = (value, expected) =>
  assert(Math.abs(value - expected) < 0.001, value + " != " + expected);
async function verify(root, values) {
  const fills = await root.locator("[data-fill]").evaluateAll((paths) =>
    paths.map((p) => ({
      length: p.getAttribute("pathLength"),
      value: parseFloat(p.getAttribute("stroke-dasharray")),
      width: parseFloat(getComputedStyle(p).strokeWidth),
      hidden: p.getAttribute("visibility") === "hidden",
      fill: getComputedStyle(p).fill,
    })),
  );
  assert.equal(fills.length, 3);
  fills.forEach((p, i) => {
    assert.equal(p.length, "100");
    close(p.width, 22);
    close(p.value, values[i]);
    assert.equal(p.fill, "none");
    if (values[i] === 0) assert(p.hidden);
  });
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  });
  try {
    for (const width of [360, 1280]) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(base);
      const hero = page.locator("[data-readiness-arc]").first();
      await hero.locator("svg").waitFor();
      await page.waitForTimeout(100);
      await verify(hero, [49, 600 / 7, 300 / 7]);
      assert.equal(
        await hero.locator("svg").getAttribute("aria-label"),
        "Readiness 49 percent. 6 of 7 requirements assessed. 3 matched.",
      );
      assert.equal(
        await page.getByText("Sample data", { exact: true }).count(),
        1,
      );
      await hero.locator("[data-legend=readiness]").focus();
      await page.waitForTimeout(200);
      close(
        await hero
          .locator("[data-ring=assessed]")
          .evaluate((e) => Number(getComputedStyle(e).opacity)),
        0.4,
      );
      await hero.locator("[data-legend=matched]").hover();
      await page.getByRole("heading", { level: 1 }).click();
      await page.mouse.move(0, 0);
      await page.screenshot({
        path: path.join(__dirname, "screenshots", "arc-hero-" + width + ".png"),
        fullPage: true,
      });
      await page.route("**/api/extract", (r) =>
        r.fulfill({
          json: {
            jobTitle: sample.jobTitle,
            company: sample.company,
            requirements: sample.requirements,
          },
        }),
      );
      await page.route("**/api/match", (r) =>
        r.fulfill({
          json: {
            matches: sample.requirements.map((q) => ({
              requirementId: q.id,
              status: "missing",
              source: "cv",
              evidence: null,
              evidenceRejected: false,
              explanation: "No supporting CV evidence.",
              confidence: 1,
            })),
            effortEstimates: sample.requirements.map((q) => ({
              requirementId: q.id,
              estimatedHours: 4,
              provableByProject: !q.mandatory,
            })),
          },
        }),
      );
      await page.goto(base + "/analyze");
      await page
        .getByRole("button", { name: "Fill example", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Extract job requirements", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Review CV evidence", exact: true })
        .click();
      const report = page.locator("[data-readiness-arc]");
      await report.locator("svg").waitFor();
      await page.waitForTimeout(100);
      await verify(report, [0, 100, 0]);
      await report.locator("..").screenshot({
        path: path.join(
          __dirname,
          "screenshots",
          "arc-report-zero-" + width + ".png",
        ),
      });
      for (const q of sample.requirements)
        await page
          .getByLabel("Your assessment for " + q.name, { exact: true })
          .selectOption("matched");
      await page.waitForTimeout(100);
      await verify(report, [100, 100, 100]);
      assert.equal(
        await page.getByText("Sample data", { exact: true }).count(),
        0,
      );
      await report.locator("..").screenshot({
        path: path.join(
          __dirname,
          "screenshots",
          "arc-report-full-" + width + ".png",
        ),
      });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.deepEqual(errors, []);
      await page.close();
      console.log(
        width +
          "px: 0/49/100 lengths, ARIA, focus isolation, reduced motion, report corrections passed",
      );
    }
    const motion = await browser.newPage({ reducedMotion: "no-preference" });
    await motion.clock.install();
    await motion.clock.pauseAt(new Date());
    await motion.goto(base);
    const root = motion.locator("[data-readiness-arc]").first();
    await root.locator("svg").waitFor();
    await motion.clock.runFor(400);
    const half = await root
      .locator("[data-fill]")
      .first()
      .getAttribute("stroke-dasharray");
    assert(
      parseFloat(half) > 24.5 && parseFloat(half) < 49,
      "animation must be in progress at400ms",
    );
    await motion.clock.runFor(500);
    await verify(root, [49, 600 / 7, 300 / 7]);
    await motion.close();
    console.log("800ms ease-out animation verified");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
