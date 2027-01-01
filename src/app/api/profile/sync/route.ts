import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson } from "@/lib/ai/guards";
import {
  ProfileError,
  profileError,
  profileUser,
} from "@/lib/profile/server";

export const runtime = "nodejs";

const consentSchema = z.object({ consent: z.literal(true) });

export async function GET(request: Request) {
  try {
    const { root } = await profileUser(request, false, "profile-sync", 30);
    const snapshot = await root.collection("settings").doc("cloudSync").get();
    const data = snapshot.data();
    return NextResponse.json({
      enabled: data?.enabled === true,
      version: data?.version ?? null,
    });
  } catch (error) {
    return profileError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { root, db, lock } = await profileUser(
      request,
      false,
      "profile-sync",
      30,
    );
    consentSchema.parse(await readJson(request));
    const reference = root.collection("settings").doc("cloudSync");
    const acceptedAt = new Date().toISOString();
    await db.runTransaction(async (transaction) => {
      if ((await transaction.get(lock)).exists)
        throw new ProfileError("Profile deletion is in progress.", 409);
      const current = await transaction.get(reference);
      transaction.set(reference, {
        enabled: true,
        acceptedAt: current.data()?.acceptedAt || acceptedAt,
        version: 1,
      });
    });
    return NextResponse.json({ enabled: true, version: 1 });
  } catch (error) {
    return profileError(error);
  }
}
