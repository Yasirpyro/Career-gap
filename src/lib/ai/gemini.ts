import { z } from "zod";
import { RouteError } from "./errors";

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const envelopeSchema = z.object({
  candidates: z
    .array(
      z.object({
        finishReason: z.string().optional(),
        content: z
          .object({
            parts: z.array(
              z.object({
                text: z.string().optional(),
                thought: z.boolean().optional(),
              }),
            ),
          })
          .optional(),
      }),
    )
    .optional(),
});

export async function generateStructured<T>(options: {
  system: string;
  input: string;
  schema: z.ZodType<T>;
  jsonSchema: Record<string, unknown>;
  validate?: (value: T) => void;
}): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  if (!key || !/^gemini-[a-z0-9.-]+$/.test(model)) {
    throw new RouteError(
      "SERVICE_UNAVAILABLE",
      "The analysis service is not configured.",
      503,
    );
  }
  const deadline = Date.now() + 48_000;
  let failure: RouteError = new RouteError(
    "INVALID_OUTPUT",
    "The service returned an invalid result. Please try again.",
    502,
  );
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const remaining = deadline - Date.now();
    if (remaining <= 0)
      throw new RouteError(
        "TIMEOUT",
        "The analysis timed out. Please try again.",
        504,
      );
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      Math.min(24_000, remaining),
    );
    let readingOutput = false;
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key,
          },
          signal: controller.signal,
          cache: "no-store",
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: options.system }] },
            contents: [{ role: "user", parts: [{ text: options.input }] }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 8192,
              responseFormat: {
                text: {
                  mimeType: "APPLICATION_JSON",
                  schema: options.jsonSchema,
                },
              },
            },
          }),
        },
      );
      if (!response.ok) {
        failure =
          response.status === 504 || response.status === 408
            ? new RouteError(
                "TIMEOUT",
                "The analysis timed out. Please try again.",
                504,
              )
            : response.status === 429
              ? new RouteError(
                  "RATE_LIMITED",
                  "The analysis service is busy. Please try again shortly.",
                  429,
                )
              : new RouteError(
                  "SERVICE_UNAVAILABLE",
                  "The analysis service is unavailable. Please try again.",
                  503,
                );
        if (response.status !== 429 && response.status < 500) throw failure;
        continue;
      }
      readingOutput = true;
      const envelope = envelopeSchema.parse(await response.json());
      const candidate = envelope.candidates?.[0];
      if (candidate?.finishReason !== "STOP")
        throw new Error("Incomplete output");
      const text = candidate?.content?.parts
        .filter((part) => !part.thought)
        .map((part) => part.text || "")
        .join("");
      if (!text) throw new Error("Empty output");
      const value = options.schema.parse(JSON.parse(text));
      options.validate?.(value);
      return value;
    } catch (error) {
      if (error instanceof RouteError) {
        if (
          error.code === "NO_REQUIREMENTS" ||
          error.code === "SERVICE_UNAVAILABLE"
        )
          throw error;
        failure = error;
      } else if (controller.signal.aborted) {
        failure = new RouteError(
          "TIMEOUT",
          "The analysis timed out. Please try again.",
          504,
        );
      } else if (!readingOutput) {
        failure = new RouteError(
          "SERVICE_UNAVAILABLE",
          "The analysis service is unavailable. Please try again.",
          503,
        );
      } else {
        failure = new RouteError(
          "INVALID_OUTPUT",
          "The service returned an invalid result. Please try again.",
          502,
        );
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw failure;
}
