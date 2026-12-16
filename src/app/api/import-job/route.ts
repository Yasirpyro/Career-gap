import { errorResponse, RouteError } from "@/lib/ai/errors";
import { cacheOutput, cachedInput, hashInput, rateLimit, readJson } from "@/lib/ai/guards";
import { importJobInputSchema, importJobOutputSchema } from "@/lib/jobs/contracts";
import { validateJobUrl } from "@/lib/jobs/fetch";
import { importJob } from "@/lib/jobs/import";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  try {
    rateLimit(request, "import-job");
    const parsed = importJobInputSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new RouteError("INVALID_INPUT", "Enter a valid public job listing URL.", 400);
    const url = validateJobUrl(parsed.data.url).href;
    const key = hashInput("import-job-v1", [url, process.env.GEMINI_MODEL]);
    const cached = cachedInput(key);
    const output = cached === undefined ? await importJob(url) : importJobOutputSchema.parse(cached);
    if (cached === undefined) cacheOutput(key, output);
    return Response.json(output, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error instanceof RouteError ? error : new RouteError("SERVICE_UNAVAILABLE", "This page could not be imported. Paste the job description or try the employer’s original listing.", 503));
  }
}
