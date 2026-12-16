import { z } from "zod";
import { RouteError } from "./errors";
import { acquireGeneration } from "./guards";
import { withSharedGenerationSlot } from "@/lib/cache/generation";

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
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

type GenerationOptions<T> = {
  system: string;
  input: string;
  schema: z.ZodType<T>;
  jsonSchema: Record<string, unknown>;
  validate?: (value: T) => void;
  stage?: "extract" | "match";
  maxOutputTokens?: number;
};

export async function generateStructured<T>(
  options: GenerationOptions<T>,
): Promise<T> {
  const release = acquireGeneration();
  try {
    return await withSharedGenerationSlot(() => generateWithRetry(options));
  } finally {
    release();
  }
}

async function generateWithRetry<T>(options: GenerationOptions<T>): Promise<T> {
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
    const groq = attempt === 1 && Boolean(process.env.GROQ_API_KEY);
    try {
      const response = await fetch(
        groq
          ? "https://api.groq.com/openai/v1/chat/completions"
          : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(groq
              ? { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }
              : { "x-goog-api-key": key }),
          },
          signal: controller.signal,
          cache: "no-store",
          body: JSON.stringify(
            groq
              ? {
                  model: process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL,
                  messages: [
                    { role: "system", content: options.system },
                    { role: "user", content: options.input },
                  ],
                  temperature: 0.1,
                  reasoning_effort: "low",
                  max_completion_tokens: options.maxOutputTokens ?? 8192,
                  response_format: {
                    type: "json_schema",
                    json_schema: {
                      name: "analysis",
                      strict: true,
                      schema: strictSchema(options.jsonSchema),
                    },
                  },
                }
              : {
                  systemInstruction: { parts: [{ text: options.system }] },
                  contents: [
                    { role: "user", parts: [{ text: options.input }] },
                  ],
                  generationConfig: {
                    temperature: 0.1,
                    maxOutputTokens: options.maxOutputTokens ?? 8192,
                    responseFormat: {
                      text: {
                        mimeType: "APPLICATION_JSON",
                        schema: options.jsonSchema,
                      },
                    },
                  },
                },
          ),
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
      const body: unknown = await response.json();
      recordUsage(body, groq ? "groq" : "gemini", options.stage);
      if (groq) {
        const envelope = z
          .object({
            choices: z
              .array(
                z.object({
                  finish_reason: z.literal("stop"),
                  message: z.object({ content: z.string() }),
                }),
              )
              .min(1),
          })
          .parse(body);
        const value = options.schema.parse(
          JSON.parse(envelope.choices[0].message.content),
        );
        options.validate?.(value);
        return value;
      }
      const envelope = envelopeSchema.parse(body);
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

function strictSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(strictSchema);
  if (!value || typeof value !== "object") return value;
  const record = value as Record<string, unknown>;
  const result = Object.fromEntries(
    Object.entries(record)
      .filter(([key]) => key !== "$schema")
      .map(([key, entry]) => [key, strictSchema(entry)]),
  );
  if (
    record.type === "object" &&
    record.properties &&
    typeof record.properties === "object"
  ) {
    result.additionalProperties = false;
    result.required = Object.keys(record.properties);
  }
  return result;
}

function recordUsage(
  body: unknown,
  provider: "gemini" | "groq",
  stage?: "extract" | "match",
) {
  if (
    process.env.AI_USAGE_LOGGING !== "true" ||
    !body ||
    typeof body !== "object"
  )
    return;
  const response = body as Record<string, unknown>;
  const usage = provider === "gemini" ? response.usageMetadata : response.usage;
  if (!usage || typeof usage !== "object") return;
  const counts = usage as Record<string, unknown>;
  const input =
    provider === "gemini" ? counts.promptTokenCount : counts.prompt_tokens;
  const output =
    provider === "gemini"
      ? counts.candidatesTokenCount
      : counts.completion_tokens;
  if (typeof input === "number" && typeof output === "number") {
    console.info(
      JSON.stringify({
        event: "ai_usage",
        provider,
        stage: stage ?? "unspecified",
        inputTokens: input,
        outputTokens: output,
      }),
    );
  }
}
