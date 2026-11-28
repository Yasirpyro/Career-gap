import type { z } from "zod";
import type { routeErrorSchema } from "@/lib/schemas/routes";

export type ErrorCode = z.infer<typeof routeErrorSchema>["code"];

export class RouteError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export function errorResponse(error: unknown): Response {
  const failure =
    error instanceof RouteError
      ? error
      : new RouteError(
          "SERVICE_UNAVAILABLE",
          "The analysis service is unavailable. Please try again.",
          503,
        );
  return Response.json(
    { code: failure.code, message: failure.message },
    {
      status: failure.status,
      headers: {
        "Cache-Control": "no-store",
        ...(failure.code === "RATE_LIMITED" ? { "Retry-After": "60" } : {}),
      },
    },
  );
}
