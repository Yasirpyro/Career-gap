import { beforeEach, describe, expect, it, vi } from "vitest";
import { importJob, selectRequirementText } from "../../src/lib/jobs/import";

const mocks = vi.hoisted(() => ({ page: vi.fn(), generate: vi.fn() }));
vi.mock("../../src/lib/jobs/fetch", () => ({ fetchJobPage: mocks.page }));
vi.mock("../../src/lib/ai/gemini", () => ({
  generateStructured: mocks.generate,
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.page.mockResolvedValue({
    html: "<main><h1>Developer</h1><p>Python required.</p></main>",
    sourceUrl: "https://example.com/job",
  });
});

describe("deterministic job import", () => {
  it("imports requirements without generating AI content", async () => {
    await expect(importJob("https://example.com/job")).resolves.toEqual({
      jobDescription: "Python required.",
      sourceUrl: "https://example.com/job",
      jobTitle: "Developer",
      company: null,
    });
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it("preserves requirements under headings and excludes benefits", () => {
    expect(
      selectRequirementText(
        "Requirements\nReact\nTwo years of experience required.\nBenefits\nFree lunch",
      ),
    ).toBe("Requirements\n\nReact\n\nTwo years of experience required.");
  });

  it("retains preferred qualifiers and eligibility thresholds", () => {
    expect(
      selectRequirementText("Bachelor degree required.\nSQL preferred."),
    ).toBe("Bachelor degree required.\n\nSQL preferred.");
  });

  it("rejects pages without clear requirements", async () => {
    mocks.page.mockResolvedValueOnce({
      html: "<main><p>Welcome to our company.</p></main>",
      sourceUrl: "https://example.com/job",
    });
    await expect(importJob("https://example.com/job")).rejects.toThrow(
      /No clear job requirements/,
    );
  });

  it("rejects multiple structured jobs and oversized text", async () => {
    mocks.page.mockResolvedValueOnce({
      html: '<script type="application/ld+json">[{"@type":"JobPosting"},{"@type":"JobPosting"}]</script>',
      sourceUrl: "https://example.com/job",
    });
    await expect(importJob("https://example.com/job")).rejects.toThrow(
      /multiple jobs/,
    );
    mocks.page.mockResolvedValueOnce({
      html: "<main>" + "x".repeat(60001) + "</main>",
      sourceUrl: "https://example.com/job",
    });
    await expect(importJob("https://example.com/job")).rejects.toThrow(
      /could not be read reliably/,
    );
    expect(mocks.generate).not.toHaveBeenCalled();
  });
});
