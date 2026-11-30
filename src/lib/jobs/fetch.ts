import { lookup } from "node:dns/promises";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { RouteError } from "@/lib/ai/errors";

const fallback = "This page cannot be imported. Paste the job description or use the employer’s original listing.";
export function isPublicAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const [a, b] = address.split(".").map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && [0, 168].includes(b)) ||
      (a === 198 && [18, 19, 51].includes(b)) || (a === 203 && b === 0));
  }
  // Accept only ordinary global unicast IPv6. Reject transition and special ranges.
  const lower = address.toLowerCase();
  return isIP(address) === 6 && /^[23][0-9a-f]{3}:/.test(lower) &&
    !lower.startsWith("2001:") && !lower.startsWith("2002:");
}

export function validateJobUrl(value: string): URL {
  const url = new URL(value);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
    (url.port && !["80", "443"].includes(url.port)) ||
    host === "localhost" || host.endsWith(".localhost") ||
    /(^|\.)linkedin\.com$/i.test(host) || (isIP(host) && !isPublicAddress(host))) {
    throw new RouteError("INVALID_INPUT", fallback, 400);
  }
  url.hash = "";
  return url;
}

export async function fetchJobPage(value: string): Promise<{ html: string; sourceUrl: string }> {
  const deadline = Date.now() + 9000;
  let url = validateJobUrl(value);
  for (let hop = 0; hop <= 3; hop++) {
    const remaining = deadline - Date.now();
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
    const pinned = addresses[0];
    const result = await new Promise<{ html?: string; redirect?: string }>((resolve, reject) => {
      const request = (url.protocol === "https:" ? httpsRequest : httpRequest)(url, {
        agent: false,
        family: pinned.family,
        headers: { "User-Agent": "CareerGap/1.0 job-import", Accept: "text/html,application/xhtml+xml", "Accept-Encoding": "identity" },
        lookup: (_hostname, _options, callback) => callback(null, pinned.address, pinned.family),
      }, (response) => {
        if ([301, 302, 303, 307, 308].includes(response.statusCode ?? 0) && response.headers.location) {
          response.destroy(); resolve({ redirect: response.headers.location }); return;
        }
        if (response.statusCode !== 200 || !/^(text\/html|application\/xhtml\+xml)/i.test(response.headers["content-type"] ?? "") ||
          (response.headers["content-encoding"] && response.headers["content-encoding"] !== "identity")) {
          response.destroy(); reject(new RouteError("INVALID_INPUT", fallback, 422)); return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > 2_000_000) request.destroy(new RouteError("INVALID_INPUT", fallback, 422));
          else chunks.push(chunk);
        });
        response.on("end", () => resolve({ html: Buffer.concat(chunks).toString("utf8") }));
        response.on("error", reject);
      });
      const timeout = setTimeout(() => request.destroy(new RouteError("TIMEOUT", fallback, 504)), Math.max(1, deadline - Date.now()));
      request.on("close", () => clearTimeout(timeout));
      request.on("error", reject);
      request.end();
    });
    if (result.html !== undefined) return { html: result.html, sourceUrl: url.href };
    url = validateJobUrl(new URL(result.redirect!, url).href);
  }
  throw new RouteError("INVALID_INPUT", fallback, 422);
}
