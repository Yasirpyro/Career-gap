import { roadmapInputSchema } from "@/lib/schemas/routes";
import { buildRoadmap } from "@/lib/engine/roadmap";
import { rateLimit, readJson } from "@/lib/ai/guards";
import { errorResponse, RouteError } from "@/lib/ai/errors";
export const runtime = "nodejs";
export async function POST(request: Request): Promise<Response> {
  try {
    rateLimit(request, "roadmap");
    const parsed = roadmapInputSchema.safeParse(await readJson(request));
    if (!parsed.success)
      throw new RouteError(
        "INVALID_INPUT",
        "Send one to five gaps and a valid daily study budget.",
        400,
      );
    try {
      return Response.json(buildRoadmap(parsed.data), {
        headers: { "Cache-Control": "no-store" },
      });
    } catch {
      throw new RouteError(
        "INVALID_INPUT",
        "Check gap IDs and choose at least one minute per day.",
        400,
      );
    }
  } catch (error) {
    return errorResponse(error);
  }
}
