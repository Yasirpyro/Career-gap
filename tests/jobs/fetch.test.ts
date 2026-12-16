import { EventEmitter } from "node:events";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchJobPage } from "../../src/lib/jobs/fetch";

const mocks = vi.hoisted(() => ({ lookup: vi.fn(), request: vi.fn() }));
vi.mock("node:dns/promises", () => ({ lookup: mocks.lookup }));
vi.mock("node:http", () => ({ request: mocks.request }));
vi.mock("node:https", () => ({ request: mocks.request }));
type Reply = EventEmitter & { statusCode: number; headers: Record<string, string>; destroy: () => void };
function reply(status = 200, headers: Record<string, string> = { "content-type": "text/html" }, body = "<main>Python required.</main>") {
  mocks.request.mockImplementationOnce((_url: URL, _options: unknown, callback: (response: Reply) => void) => {
    const request = new EventEmitter() as EventEmitter & { end: () => void; destroy: (error: Error) => void };
    request.destroy = (error) => { request.emit("error", error); request.emit("close"); };
    request.end = () => {
      queueMicrotask(() => {
        const response = Object.assign(new EventEmitter(), { statusCode: status, headers, destroy: () => {} });
        callback(response);
        if (status === 200) { response.emit("data", Buffer.from(body)); response.emit("end"); }
        request.emit("close");
      });
    };
    return request;
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.lookup.mockResolvedValue([{ address: "8.8.8.8", family: 4 }]);
});
afterEach(() => vi.useRealTimers());
describe("safe job fetching", () => {
  it("pins the validated DNS address and family", async () => {
    reply();
    await expect(fetchJobPage("https://example.com/job")).resolves.toMatchObject({ sourceUrl: "https://example.com/job" });
    const options = mocks.request.mock.calls[0][1];
    expect(options.family).toBe(4);
    expect(options.agent).toBe(false);
    const callback = vi.fn();
    options.lookup("example.com", {}, callback);
    expect(callback).toHaveBeenCalledWith(null, "8.8.8.8", 4);
    expect(mocks.lookup).toHaveBeenCalledTimes(1);
  });
  it("rejects mixed public and private DNS answers before connecting", async () => {
    mocks.lookup.mockResolvedValue([{ address: "8.8.8.8", family: 4 }, { address: "127.0.0.1", family: 4 }]);
    await expect(fetchJobPage("https://example.com/job")).rejects.toMatchObject({ code: "INVALID_INPUT" });
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("rejects a redirect to private infrastructure", async () => {
    reply(302, { "content-type": "text/html", location: "http://169.254.169.254/latest/meta-data" });
    await expect(fetchJobPage("https://example.com/job")).rejects.toMatchObject({ code: "INVALID_INPUT" });
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
  it("resolves and validates every redirected hostname", async () => {
    reply(302, { "content-type": "text/html", location: "https://other.example/job" });
    mocks.lookup.mockResolvedValueOnce([{ address: "8.8.8.8", family: 4 }]).mockResolvedValueOnce([{ address: "10.0.0.1", family: 4 }]);
    await expect(fetchJobPage("https://example.com/job")).rejects.toMatchObject({ code: "INVALID_INPUT" });
    expect(mocks.lookup).toHaveBeenNthCalledWith(2, "other.example", { all: true });
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
  it("follows a relative redirect and returns its canonical source URL", async () => {
    reply(302, { location: "/new-job#apply" });
    reply(200, { "content-type": "text/html; charset=utf-8" });
    await expect(fetchJobPage("https://example.com/job")).resolves.toMatchObject({
      sourceUrl: "https://example.com/new-job",
      html: "<main>Python required.</main>",
    });
  });
  it("bounds DNS resolution time", async () => {
    vi.useFakeTimers();
    mocks.lookup.mockImplementation(() => new Promise(() => {}));
    const pending = expect(fetchJobPage("https://example.com/job")).rejects.toMatchObject({ code: "TIMEOUT" });
    await vi.advanceTimersByTimeAsync(9001);
    await pending;
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("rejects oversized HTML and non-HTML responses", async () => {
    reply(200, { "content-type": "text/html" }, "x".repeat(2_000_001));
    await expect(fetchJobPage("https://example.com/job")).rejects.toMatchObject({ code: "INVALID_INPUT" });
    reply(200, { "content-type": "application/pdf" });
    await expect(fetchJobPage("https://example.com/job")).rejects.toMatchObject({ code: "INVALID_INPUT" });
    reply(200, { "content-type": "text/html", "content-length": "2000001" });
    await expect(fetchJobPage("https://example.com/job")).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });
});
