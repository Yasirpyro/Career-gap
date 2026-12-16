import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../../src/app/api/import-job/route";
import { RouteError } from "../../src/lib/ai/errors";
const mocks = vi.hoisted(() => ({ importJob: vi.fn(), rateLimit: vi.fn(), cacheOutput: vi.fn(), cachedInput: vi.fn() }));
vi.mock("../../src/lib/jobs/import", () => ({ importJob: mocks.importJob }));
vi.mock("../../src/lib/ai/guards", async (original) => ({ ...await original<typeof import("../../src/lib/ai/guards")>(), ...mocks }));
const request = (body: unknown) => new Request("http://localhost/api/import-job", { method: "POST", body: JSON.stringify(body) });
beforeEach(() => vi.resetAllMocks());
describe("job import route", () => {
  it("validates URL input before fetching", async () => {
    const response = await POST(request({ url: "invalid" }));
    expect(response.status).toBe(400);
    expect(mocks.importJob).not.toHaveBeenCalled();
  });
  it("returns supported text and caches successful results", async () => {
    const output = { jobDescription: "Python required.", sourceUrl: "https://example.com/job", jobTitle: null, company: null };
    mocks.importJob.mockResolvedValue(output);
    const response = await POST(request({ url: "https://example.com/job" }));
    expect(await response.json()).toEqual(output);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(mocks.cacheOutput).toHaveBeenCalled();
  });
  it("uses the same cache key for fragments on the same listing", async () => {
    const output = { jobDescription: "Python required.", sourceUrl: "https://example.com/job", jobTitle: null, company: null };
    mocks.importJob.mockResolvedValue(output);
    await POST(request({ url: "https://example.com/job#requirements" }));
    mocks.cachedInput.mockReturnValue(output);
    const response = await POST(request({ url: "https://example.com/job#apply" }));
    expect(response.status).toBe(200);
    expect(mocks.cachedInput.mock.calls[0][0]).toBe(mocks.cachedInput.mock.calls[1][0]);
    expect(mocks.importJob).toHaveBeenCalledExactlyOnceWith("https://example.com/job");
  });
  it("returns rate limit and retry guidance without fetching", async () => {
    mocks.rateLimit.mockImplementation(() => { throw new RouteError("RATE_LIMITED", "Wait and retry.", 429); });
    const response = await POST(request({ url: "https://example.com/job" }));
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("60");
    expect(mocks.importJob).not.toHaveBeenCalled();
  });
  it("converts network failures to safe paste fallback", async () => {
    mocks.importJob.mockRejectedValue(new Error("private network details"));
    const response = await POST(request({ url: "https://example.com/job" }));
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.message).toContain("Paste the job description");
    expect(body.message).not.toContain("private network details");
  });
});
