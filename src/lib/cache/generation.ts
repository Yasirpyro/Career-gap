import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  randomUUID,
} from "node:crypto";
import type { z } from "zod";
import { RouteError } from "../ai/errors";

const TTL_SECONDS = 900;
const MAX_RESULTS = 100;
const LEASE_SECONDS = 70;
const WAIT_MS = 50_000;
const MAX_PAYLOAD_BYTES = 256_000;
const localResults = new Map<string, { value: unknown; expires: number }>();
const pending = new Map<string, Promise<unknown>>();

type Options<T> = {
  key: string;
  schema: z.ZodType<T>;
  generate: () => Promise<T>;
};
type Configuration = { url: string; token: string; encryptionKey: Buffer };
class RedisUnavailable extends Error {}

const RELEASE = `if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0`;
const STORE = `redis.call('ZREMRANGEBYSCORE', KEYS[2], '-inf', ARGV[3])
redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[4])
redis.call('ZADD', KEYS[2], ARGV[2], KEYS[1])
local extra = redis.call('ZCARD', KEYS[2]) - tonumber(ARGV[5])
if extra > 0 then
  local old = redis.call('ZRANGE', KEYS[2], 0, extra - 1)
  for _, key in ipairs(old) do
    redis.call('DEL', key)
    redis.call('ZREM', KEYS[2], key)
  end
end
redis.call('EXPIRE', KEYS[2], ARGV[4])
return 1`;
const ACQUIRE_SLOT = `redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
if redis.call('ZCARD', KEYS[1]) >= 8 then return 0 end
if tonumber(redis.call('GET', KEYS[2]) or '0') >= 60 then return 0 end
redis.call('ZADD', KEYS[1], ARGV[2], ARGV[3])
redis.call('EXPIRE', KEYS[1], 70)
redis.call('INCR', KEYS[2])
redis.call('EXPIRE', KEYS[2], 120)
return 1`;

function configuration(): Configuration | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const encodedKey = process.env.CACHE_ENCRYPTION_KEY;
  if (!url || !token || !encodedKey) return null;
  const encryptionKey = Buffer.from(encodedKey, "base64");
  if (encryptionKey.length !== 32 || new URL(url).protocol !== "https:") {
    throw new RedisUnavailable("Invalid shared cache configuration.");
  }
  return { url, token, encryptionKey };
}

async function command(config: Configuration, args: (string | number)[]) {
  try {
    const response = await fetch(config.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });
    if (!response.ok) throw new RedisUnavailable();
    const body: unknown = await response.json();
    if (
      !body ||
      typeof body !== "object" ||
      "error" in body ||
      !("result" in body)
    ) {
      throw new RedisUnavailable();
    }
    return body.result;
  } catch {
    throw new RedisUnavailable("Shared cache is unavailable.");
  }
}

function cacheKey(key: string, config: Configuration) {
  const digest = createHmac("sha256", config.encryptionKey)
    .update(key)
    .digest("hex");
  return `careergap:ai:v2:${digest}`;
}

function encrypt(value: unknown, key: Buffer): string | null {
  const input = JSON.stringify(value);
  if (Buffer.byteLength(input) > MAX_PAYLOAD_BYTES) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(input, "utf8"), cipher.final()]);
  return [
    "v1",
    iv.toString("base64"),
    cipher.getAuthTag().toString("base64"),
    data.toString("base64"),
  ].join(".");
}

async function readShared<T>(
  config: Configuration,
  key: string,
  schema: z.ZodType<T>,
) {
  const payload = await command(config, ["GET", key]);
  if (typeof payload !== "string" || payload.length > MAX_PAYLOAD_BYTES * 2)
    return undefined;
  try {
    const [version, iv, tag, data, extra] = payload.split(".");
    if (version !== "v1" || extra || !iv || !tag || !data) return undefined;
    const decipher = createDecipheriv(
      "aes-256-gcm",
      config.encryptionKey,
      Buffer.from(iv, "base64"),
    );
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(data, "base64")),
      decipher.final(),
    ]);
    const parsed = schema.safeParse(JSON.parse(plain.toString("utf8")));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

function remember(key: string, value: unknown) {
  const now = Date.now();
  for (const [id, entry] of localResults)
    if (entry.expires <= now) localResults.delete(id);
  if (localResults.size >= MAX_RESULTS)
    localResults.delete(localResults.keys().next().value!);
  localResults.set(key, { value, expires: now + TTL_SECONDS * 1000 });
}

function busy(): RouteError {
  return new RouteError(
    "RATE_LIMITED",
    "This analysis is already processing. Please retry shortly.",
    429,
  );
}

async function sharedGeneration<T>(
  options: Options<T>,
  config: Configuration,
): Promise<T> {
  const key = cacheKey(options.key, config);
  const lease = `${key}:lease`;
  const owner = randomUUID();
  try {
    const cached = await readShared(config, key, options.schema);
    if (cached !== undefined) return cached;
  } catch (error) {
    if (!(error instanceof RedisUnavailable)) throw error;
    return options.schema.parse(await options.generate());
  }
  let acquired: unknown;
  try {
    acquired = await command(config, [
      "SET",
      lease,
      owner,
      "NX",
      "EX",
      LEASE_SECONDS,
    ]);
  } catch {
    return options.schema.parse(await options.generate());
  }
  if (acquired !== "OK") {
    const deadline = Date.now() + WAIT_MS;
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      try {
        const value = await readShared(config, key, options.schema);
        if (value !== undefined) return value;
        if ((await command(config, ["GET", lease])) === null) throw busy();
      } catch (error) {
        if (error instanceof RouteError) throw error;
        throw busy();
      }
    }
    throw busy();
  }
  try {
    // A prior owner may have published between our initial read and lease acquisition.
    let cached: T | undefined;
    try {
      cached = await readShared(config, key, options.schema);
    } catch {
      /* Continue under our lease. */
    }
    if (cached !== undefined) return cached;
    const value = options.schema.parse(await options.generate());
    const payload = encrypt(value, config.encryptionKey);
    if (payload) {
      const now = Date.now();
      try {
        await command(config, [
          "EVAL",
          STORE,
          2,
          key,
          "careergap:ai:v2:index",
          payload,
          now,
          now - TTL_SECONDS * 1000,
          TTL_SECONDS,
          MAX_RESULTS,
        ]);
      } catch {
        /* Successful analysis remains usable during cache outages. */
      }
    }
    return value;
  } finally {
    try {
      await command(config, ["EVAL", RELEASE, 1, lease, owner]);
    } catch {
      /* The lease also expires. */
    }
  }
}

export async function withCachedGeneration<T>(options: Options<T>): Promise<T> {
  const cached = localResults.get(options.key);
  if (cached && cached.expires > Date.now()) {
    const parsed = options.schema.safeParse(cached.value);
    if (parsed.success) return parsed.data;
  }
  const existing = pending.get(options.key);
  if (existing) return options.schema.parse(await existing);
  if (pending.size >= MAX_RESULTS) throw busy();
  const generation = (async () => {
    let config: Configuration | null;
    try {
      config = configuration();
    } catch {
      config = null;
    }
    const value = config
      ? await sharedGeneration(options, config)
      : options.schema.parse(await options.generate());
    remember(options.key, value);
    return value;
  })();
  pending.set(options.key, generation);
  try {
    return await generation;
  } finally {
    pending.delete(options.key);
  }
}

export async function withSharedGenerationSlot<T>(
  generate: () => Promise<T>,
): Promise<T> {
  let config: Configuration | null;
  try {
    config = configuration();
  } catch {
    config = null;
  }
  if (!config) return generate();
  const owner = randomUUID();
  const now = Date.now();
  const slots = "careergap:ai:v2:active";
  const budget = `careergap:ai:v2:starts:${Math.floor(now / 60_000)}`;
  let acquired: unknown;
  try {
    acquired = await command(config, [
      "EVAL",
      ACQUIRE_SLOT,
      2,
      slots,
      budget,
      now,
      now + LEASE_SECONDS * 1000,
      owner,
    ]);
  } catch {
    // Local generation guards remain active if the shared service is unavailable.
    return generate();
  }
  if (acquired !== 1) {
    throw new RouteError(
      "RATE_LIMITED",
      "The analysis service is busy. Please try again shortly.",
      429,
    );
  }
  try {
    return await generate();
  } finally {
    try {
      await command(config, ["ZREM", slots, owner]);
    } catch {
      /* Expired owners are removed on acquisition. */
    }
  }
}
