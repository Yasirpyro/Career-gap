import { createHash } from "node:crypto";
import { RouteError } from "./errors";

const LIMIT = 10;
const WINDOW_MS = 60_000;
const MAX_BUCKETS = 2_000;
const buckets = new Map<string, { count: number; expires: number }>();
const cache = new Map<string, { value: unknown; expires: number }>();
const CACHE_MAX = 100;
const CACHE_TTL = 15 * 60_000;

export function hashInput(stage: string, input: unknown): string {
  return createHash("sha256")
    .update(JSON.stringify([stage, input]))
    .digest("hex");
}

export function rateLimit(request: Request, stage: string): void {
  const now = Date.now();
  for (const [key, bucket] of buckets)
    if (bucket.expires <= now) buckets.delete(key);
  const address =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  const key = hashInput(stage, address);
  const bucket = buckets.get(key);
  if (bucket && bucket.count >= LIMIT) {
    throw new RouteError(
      "RATE_LIMITED",
      "Too many requests. Please wait one minute.",
      429,
    );
  }
  if (bucket) bucket.count += 1;
  else {
    if (buckets.size >= MAX_BUCKETS) {
      throw new RouteError(
        "RATE_LIMITED",
        "The service is busy. Please wait one minute.",
        429,
      );
    }
    buckets.set(key, { count: 1, expires: now + WINDOW_MS });
  }
}

export function cachedInput(key: string): unknown {
  const item = cache.get(key);
  if (!item) return undefined;
  if (item.expires <= Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return item.value;
}

export function cacheOutput(key: string, value: unknown): void {
  for (const [entry, item] of cache)
    if (item.expires <= Date.now()) cache.delete(entry);
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
  cache.set(key, { value, expires: Date.now() + CACHE_TTL });
}

export async function readJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > 80_000) {
    throw new RouteError("INVALID_INPUT", "The request is too large.", 400);
  }
  const reader = request.body?.getReader();
  if (!reader)
    throw new RouteError("INVALID_INPUT", "Send a JSON request body.", 400);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 80_000) {
        await reader.cancel();
        throw new RouteError("INVALID_INPUT", "The request is too large.", 400);
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch (error) {
    if (error instanceof RouteError) throw error;
    throw new RouteError(
      "INVALID_INPUT",
      "Send a valid JSON request body.",
      400,
    );
  } finally {
    reader.releaseLock();
  }
}
