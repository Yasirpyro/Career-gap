import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const schema = z.object({ evidence: z.string() });
const requests: (string | number)[][] = [];
const values = new Map<string, string>();
const upstream = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  vi.stubEnv("CACHE_ENCRYPTION_KEY", "");
  vi.stubGlobal("fetch", upstream.mockReset());
  requests.length = 0;
  values.clear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function configureRedis() {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://cache.example");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "private-token");
  vi.stubEnv("CACHE_ENCRYPTION_KEY", Buffer.alloc(32, 7).toString("base64"));
  upstream.mockImplementation(async (_url, init) => {
    const args = JSON.parse(String(init?.body)) as (string | number)[];
    requests.push(args);
    let result: unknown = null;
    const key = String(args[1]);
    if (args[0] === "GET") result = values.get(key) ?? null;
    if (args[0] === "SET" && !values.has(key)) {
      values.set(key, String(args[2]));
      result = "OK";
    }
    if (args[0] === "EVAL" && args[2] === 2) {
      values.set(String(args[3]), String(args[5]));
      result = 1;
    }
    if (args[0] === "EVAL" && args[2] === 1) {
      const lease = String(args[3]);
      if (values.get(lease) === args[4]) values.delete(lease);
      result = 1;
    }
    return Response.json({ result });
  });
}

describe("generation result cache", () => {
  it("deduplicates concurrent local requests and validates cached results", async () => {
    const { withCachedGeneration } =
      await import("../../src/lib/cache/generation");
    const generate = vi.fn(async () => ({ evidence: "Exact CV snippet" }));
    const options = { key: "same", schema, generate };
    await Promise.all([
      withCachedGeneration(options),
      withCachedGeneration(options),
    ]);
    expect(await withCachedGeneration(options)).toEqual({
      evidence: "Exact CV snippet",
    });
    expect(generate).toHaveBeenCalledTimes(1);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("expires local results after fifteen minutes", async () => {
    vi.useFakeTimers();
    const { withCachedGeneration } =
      await import("../../src/lib/cache/generation");
    const generate = vi.fn(async () => ({ evidence: "Text" }));
    await withCachedGeneration({ key: "expires", schema, generate });
    vi.advanceTimersByTime(900_001);
    await withCachedGeneration({ key: "expires", schema, generate });
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("encrypts shared payloads, hides raw input keys, and sets bounded TTL storage", async () => {
    configureRedis();
    const { withCachedGeneration } =
      await import("../../src/lib/cache/generation");
    await withCachedGeneration({
      key: "Private CV input",
      schema,
      generate: async () => ({ evidence: "Private snippet" }),
    });
    const stored = requests.find(
      (args) => args[0] === "EVAL" && args[2] === 2,
    )!;
    expect(JSON.stringify(requests)).not.toContain("Private CV input");
    expect(JSON.stringify(requests)).not.toContain("Private snippet");
    expect(stored[8]).toBe(900);
    expect(stored[9]).toBe(100);
    expect(String(stored[5])).toMatch(/^v1\./);
    expect(requests.find((args) => args[0] === "SET")?.slice(3)).toEqual([
      "NX",
      "EX",
      70,
    ]);
    vi.resetModules();
    const second = await import("../../src/lib/cache/generation");
    const generate = vi.fn(async () => ({ evidence: "New" }));
    expect(
      await second.withCachedGeneration({
        key: "Private CV input",
        schema,
        generate,
      }),
    ).toEqual({ evidence: "Private snippet" });
    expect(generate).not.toHaveBeenCalled();
  });

  it("regenerates corrupted shared ciphertext and checks release ownership", async () => {
    configureRedis();
    const { withCachedGeneration } =
      await import("../../src/lib/cache/generation");
    await withCachedGeneration({
      key: "corrupt",
      schema,
      generate: async () => ({ evidence: "First" }),
    });
    const key = [...values.keys()][0];
    values.set(key, "v1.invalid.ciphertext.value");
    vi.resetModules();
    const second = await import("../../src/lib/cache/generation");
    const generate = vi.fn(async () => ({ evidence: "Restored" }));
    expect(
      await second.withCachedGeneration({ key: "corrupt", schema, generate }),
    ).toEqual({ evidence: "Restored" });
    const releases = requests.filter(
      (args) => args[0] === "EVAL" && args[2] === 1,
    );
    expect(String(releases[0][1])).toContain("== ARGV[1]");
    expect(releases[0][4]).toBe(
      requests.find((args) => args[0] === "SET")?.[2],
    );
  });

  it("returns a valid analysis if Redis is unavailable before acquiring a lease", async () => {
    configureRedis();
    upstream.mockRejectedValue(new Error("offline"));
    const { withCachedGeneration } =
      await import("../../src/lib/cache/generation");
    const generate = vi.fn(async () => ({ evidence: "Valid" }));
    expect(
      await withCachedGeneration({ key: "offline", schema, generate }),
    ).toEqual({ evidence: "Valid" });
    expect(generate).toHaveBeenCalledOnce();
  });

  it("avoids duplicate generation when another owner's lease disappears without a result", async () => {
    configureRedis();
    vi.useFakeTimers();
    let reads = 0;
    const original = upstream.getMockImplementation()!;
    upstream.mockImplementation(async (url, init) => {
      const args = JSON.parse(String(init?.body)) as string[];
      if (args[0] === "SET") return Response.json({ result: null });
      if (args[0] === "GET" && !args[1].endsWith(":lease")) {
        reads += 1;
        if (reads > 1) return Response.json({ result: null });
      }
      if (args[0] === "GET" && args[1].endsWith(":lease"))
        return Response.json({ result: null });
      return original(url, init);
    });
    const { withCachedGeneration } =
      await import("../../src/lib/cache/generation");
    const generate = vi.fn(async () => ({ evidence: "Must not generate" }));
    const promise = withCachedGeneration({
      key: "another-owner",
      schema,
      generate,
    });
    const assertion = expect(promise).rejects.toMatchObject({ status: 429 });
    await vi.advanceTimersByTimeAsync(1500);
    await assertion;
    expect(generate).not.toHaveBeenCalled();
  });

  it("returns rate limited after a bounded wait for an active owner", async () => {
    configureRedis();
    vi.useFakeTimers();
    upstream.mockImplementation(async (_url, init) => {
      const args = JSON.parse(String(init?.body)) as string[];
      const result =
        args[0] === "GET" && args[1].endsWith(":lease") ? "other-owner" : null;
      return Response.json({ result });
    });
    const { withCachedGeneration } =
      await import("../../src/lib/cache/generation");
    const generate = vi.fn(async () => ({ evidence: "Unused" }));
    const assertion = expect(
      withCachedGeneration({ key: "active", schema, generate }),
    ).rejects.toMatchObject({ status: 429 });
    await vi.advanceTimersByTimeAsync(51_000);
    await assertion;
    expect(generate).not.toHaveBeenCalled();
  });

  it("enforces the shared active and start budgets before calling a provider", async () => {
    configureRedis();
    upstream.mockImplementation(async (_url, init) => {
      const args = JSON.parse(String(init?.body)) as (string | number)[];
      requests.push(args);
      return Response.json({ result: 0 });
    });
    const { withSharedGenerationSlot } =
      await import("../../src/lib/cache/generation");
    const generate = vi.fn(async () => "unused");
    await expect(withSharedGenerationSlot(generate)).rejects.toMatchObject({
      status: 429,
    });
    expect(generate).not.toHaveBeenCalled();
    const script = String(requests[0][1]);
    expect(script).toContain(">= 8");
    expect(script).toContain(">= 60");
    expect(script).toContain("ZREMRANGEBYSCORE");
  });

  it("releases only its own shared slot after a failed generation", async () => {
    configureRedis();
    upstream.mockImplementation(async (_url, init) => {
      const args = JSON.parse(String(init?.body)) as (string | number)[];
      requests.push(args);
      return Response.json({ result: 1 });
    });
    const { withSharedGenerationSlot } =
      await import("../../src/lib/cache/generation");
    await expect(
      withSharedGenerationSlot(async () => {
        throw new Error("Provider failed");
      }),
    ).rejects.toThrow("Provider failed");
    expect(requests[1]).toEqual(["ZREM", requests[0][3], requests[0][7]]);
    expect(Number(requests[0][6]) - Number(requests[0][5])).toBe(70_000);
  });

  it("retains provider availability when shared budget Redis is offline", async () => {
    configureRedis();
    upstream.mockRejectedValue(new Error("offline"));
    const { withSharedGenerationSlot } =
      await import("../../src/lib/cache/generation");
    expect(await withSharedGenerationSlot(async () => "available")).toBe(
      "available",
    );
  });
});
