import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson } from "@/lib/ai/guards";
import {
  ProfileError,
  profileError,
  profileUser,
} from "@/lib/profile/server";

export const runtime = "nodejs";

const choiceSchema = z.union([
  z.object({ consent: z.literal(true) }),
  z.object({ choice: z.literal("dismissed") }),
]);

export async function GET(request: Request) {
  try {
    const { root } = await profileUser(request, false, "profile-sync", 30);
    const snapshot = await root.collection("settings").doc("cloudSync").get();
    const data = snapshot.data();
    const choice =
      data?.choice === "dismissed"
        ? "dismissed"
        : data?.enabled === true
          ? "enabled"
          : null;
    return NextResponse.json({
      enabled: data?.enabled === true,
      choice,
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
    const input = choiceSchema.parse(await readJson(request));
    const reference = root.collection("settings").doc("cloudSync");
    const acceptedAt = new Date().toISOString();
    const choice = await db.runTransaction(async (transaction) => {
      if ((await transaction.get(lock)).exists)
        throw new ProfileError("Profile deletion is in progress.", 409);
      const current = await transaction.get(reference);
      if ("choice" in input && current.data()?.enabled === true)
        return "enabled";
      if ("choice" in input) {
        transaction.set(reference, {
          enabled: false,
          choice: "dismissed",
          dismissedAt: current.data()?.dismissedAt || new Date().toISOString(),
          version: 1,
        });
        return "dismissed";
      }
      transaction.set(reference, {
        enabled: true,
        choice: "enabled",
        acceptedAt: current.data()?.acceptedAt || acceptedAt,
        version: 1,
      });
      return "enabled";
    });
    return NextResponse.json({
      enabled: choice === "enabled",
      choice,
      version: 1,
    });
  } catch (error) {
    return profileError(error);
  }
}
