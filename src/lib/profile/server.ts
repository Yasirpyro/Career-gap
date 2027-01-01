import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { adminServices } from "../firebase/admin";
import { rateLimit } from "../ai/guards";

export class ProfileError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function profileUser(
  request: Request,
  allowDeleting = false,
  rateLimitStage = "profile",
  rateLimitLimit = 10,
) {
  rateLimit(request, rateLimitStage, rateLimitLimit);
  const bearer = request.headers.get("authorization");
  if (!bearer?.startsWith("Bearer "))
    throw new ProfileError("Sign in to access your skill profile.", 401);
  const idToken = bearer.slice(7);
  const { auth, db } = adminServices();
  const token = await auth.verifyIdToken(idToken, true).catch(() => {
    throw new ProfileError("Your session expired. Sign in again.", 401);
  });
  const lock = db.collection("profileLocks").doc(token.uid);
  if (!allowDeleting && (await lock.get()).exists)
    throw new ProfileError(
      "Profile deletion is in progress. Retry deletion to finish.",
      409,
    );
  return {
    auth,
    db,
    token,
    idToken,
    lock,
    root: db.collection("profiles").doc(token.uid),
  };
}
export async function requireCloudSync(
  root: Awaited<ReturnType<typeof profileUser>>["root"],
) {
  const consent = await root.collection("settings").doc("cloudSync").get();
  if (consent.data()?.enabled !== true)
    throw new ProfileError(
      "Enable cloud sync before accessing saved reports or PDFs.",
      403,
    );
}
export function profileError(error: unknown) {
  if (error instanceof ProfileError)
    return NextResponse.json(
      { message: error.message },
      { status: error.status },
    );
  if (error instanceof ZodError)
    return NextResponse.json(
      { message: "Check the profile information and try again." },
      { status: 400 },
    );
  if (
    error instanceof Error &&
    "status" in error &&
    typeof error.status === "number"
  ) {
    return NextResponse.json(
      { message: error.message },
      { status: error.status },
    );
  }
  return NextResponse.json(
    { message: "Profile service is unavailable. Please retry." },
    { status: 503 },
  );
}
export function recordId(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^[a-zA-Z0-9-]{1,100}$/.test(id))
    throw new ProfileError("Select a valid profile entry.", 400);
  return id;
}
