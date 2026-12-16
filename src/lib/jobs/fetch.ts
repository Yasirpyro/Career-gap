import { lookup } from "node:dns/promises";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { RouteError } from "@/lib/ai/errors";
import { MAX_JOB_URL_LENGTH } from "./contracts";

const fallback = "This page cannot be imported. Paste the job description or use the employer’s original listing.";
const MAX_PAGE_BYTES = 2_000_000;
const FETCH_TIMEOUT_MS = 9_000;

export function isPublicAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const [a, b, c] = address.split(".").map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
      (a === 192 && b === 0 && (c === 0 || c === 2)) || (a === 192 && b === 88 && c === 99) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113));
  }
  // Accept only ordinary global unicast IPv6. Reject transition and special ranges.
  if (isIP(address) !== 6 || address.includes("%") || !/^[23][0-9a-f]{3}:/i.test(address)) return false;
  const [first, second] = address.split(":").slice(0, 2).map((part) => Number.parseInt(part || "0", 16));
  return !(
    (first === 0x2001 && (second < 0x0200 || second === 0x0db8)) ||
    first === 0x2002 || first === 0x3ffe || (first === 0x3fff && second < 0x1000)
  );
}

export function validateJobUrl(value: string, base?: URL): URL {
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    throw new RouteError("INVALID_INPUT", fallback, 400);
  }
  url.hash = "";
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const name = host.replace(/\.$/, "");
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
    (url.port && !["80", "443"].includes(url.port)) ||
    url.href.length > MAX_JOB_URL_LENGTH ||
    name === "localhost" || name.endsWith(".localhost") ||
    /(^|\.)linkedin\.com$/i.test(name) || (isIP(host) && !isPublicAddress(host))) {
    throw new RouteError("INVALID_INPUT", fallback, 400);
  }
  return url;
}

export async function fetchJobPage(value: string): Promise<{ html: string; sourceUrl: string }> {
  const deadline = performance.now() + FETCH_TIMEOUT_MS;
  let url = validateJobUrl(value);
  for (let hop = 0; hop <= 3; hop++) {
    const remaining = deadline - performance.now();
    if (remaining <= 0) throw new RouteError("TIMEOUT", fallback, 504);
    const hostname = url.hostname.replace(/^\[|\]$/g, "");
    let timer: ReturnType<typeof setTimeout> | undefined;
    const addresses = await Promise.race([
      lookup(hostname, { all: true }),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new RouteError("TIMEOUT", fallback, 504)), remaining); }),
    ]).finally(() => clearTimeout(timer));
    if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
      throw new RouteError("INVALID_INPUT", fallback, 400);
    }
    if (performance.now() >= deadline) throw new RouteError("TIMEOUT", fallback, 504);
    const pinned = addresses[0];
    const result = await new Promise<{ html: string } | { redirect: string }>((resolve, reject) => {
      const invalidPage = () => new RouteError("INVALID_INPUT", fallback, 422);
      const rejectRequest = (error: RouteError) => {
        reject(error);
        request.destroy(error);
      };
      const request = (url.protocol === "https:" ? httpsRequest : httpRequest)(url, {
        agent: false,
        family: pinned.family,
        headers: { "User-Agent": "GapLoom/1.0 job-import", Accept: "text/html,application/xhtml+xml", "Accept-Encoding": "identity" },
        lookup: (_hostname, _options, callback) => callback(null, pinned.address, pinned.family),
      }, (response) => {
        response.on("error", reject);
        if ([301, 302, 303, 307, 308].includes(response.statusCode ?? 0) && response.headers.location) {
          response.destroy(); resolve({ redirect: response.headers.location }); return;
        }
        const contentType = response.headers["content-type"]?.split(";")[0].trim().toLowerCase();
        const contentEncoding = response.headers["content-encoding"]?.trim().toLowerCase();
        if (response.statusCode !== 200 || (contentType !== "text/html" && contentType !== "application/xhtml+xml") ||
          (contentEncoding && contentEncoding !== "identity") || Number(response.headers["content-length"]) > MAX_PAGE_BYTES) {
          reject(invalidPage());
          response.destroy();
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_PAGE_BYTES) rejectRequest(invalidPage());
          else chunks.push(chunk);
        });
        response.on("end", () => resolve({ html: Buffer.concat(chunks).toString("utf8") }));
        response.on("close", () => reject(invalidPage()));
      });
      const timeout = setTimeout(() => rejectRequest(new RouteError("TIMEOUT", fallback, 504)), Math.max(1, deadline - performance.now()));
      request.on("close", () => clearTimeout(timeout));
      request.on("error", reject);
      request.end();
    });
    if ("html" in result) return { html: result.html, sourceUrl: url.href };
    url = validateJobUrl(result.redirect, url);
  }
  throw new RouteError("INVALID_INPUT", fallback, 422);
}
