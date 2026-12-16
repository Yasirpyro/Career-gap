import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { generateStructured } from "../../src/lib/ai/gemini";
const schema = z.object({ result: z.string() });
const options = {
  system: "Extract",
  input: "fictional",
  schema,
  jsonSchema: z.toJSONSchema(schema),
  maxOutputTokens: 1024,
};
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("provider fallback", () => {
  it("uses Groq after Gemini overload within two calls", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    vi.stubEnv("GROQ_API_KEY", "fallback-test");
    const upstream = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 429 }))
      .mockResolvedValueOnce(
        Response.json({
          choices: [
            {
              finish_reason: "stop",
              message: { content: JSON.stringify({ result: "ok" }) },
            },
          ],
        }),
      );
    vi.stubGlobal("fetch", upstream);
    expect(await generateStructured(options)).toEqual({ result: "ok" });
    expect(upstream).toHaveBeenCalledTimes(2);
    expect(upstream.mock.calls[1][0]).toContain("api.groq.com");
    const body = JSON.parse(upstream.mock.calls[1][1].body);
    expect(body.max_completion_tokens).toBe(1024);
    expect(body.response_format.json_schema.strict).toBe(true);
    expect(body.response_format.json_schema.schema.additionalProperties).toBe(
      false,
    );
  });
  it("does not fallback for permanent Gemini input failures", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    vi.stubEnv("GROQ_API_KEY", "fallback-test");
    const upstream = vi
      .fn()
      .mockResolvedValue(new Response("", { status: 400 }));
    vi.stubGlobal("fetch", upstream);
    await expect(generateStructured(options)).rejects.toMatchObject({
      code: "SERVICE_UNAVAILABLE",
    });
    expect(upstream).toHaveBeenCalledTimes(1);
  });
  it("rejects invalid fallback output without a third request", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    vi.stubEnv("GROQ_API_KEY", "fallback-test");
    const upstream = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(
        Response.json({
          choices: [{ finish_reason: "stop", message: { content: "{}" } }],
        }),
      );
    vi.stubGlobal("fetch", upstream);
    await expect(generateStructured(options)).rejects.toMatchObject({
      code: "INVALID_OUTPUT",
    });
    expect(upstream).toHaveBeenCalledTimes(2);
  });
});
