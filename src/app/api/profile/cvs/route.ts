import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson } from "@/lib/ai/guards";
import { cloudCvInputSchema, cloudCvSchema } from "@/lib/profile/schema";
import {
  ProfileError,
  profileError,
  profileUser,
  requireCloudSync,
} from "@/lib/profile/server";

export const runtime = "nodejs";

const batchSchema = z
  .object({ cvs: z.array(cloudCvInputSchema).max(10) })
  .superRefine(({ cvs }, context) => {
    if (new Set(cvs.map((cv) => cv.id)).size !== cvs.length)
      context.addIssue({
        code: "custom",
        message: "PDF CV identifiers must be unique.",
      });
  });
const readySchema = z.object({
  ids: z.array(z.string().regex(/^[0-9a-f]{64}$/)).min(1).max(10),
});
const slots = Array.from({ length: 10 }, (_, index) => index);

function slotReferences(root: Awaited<ReturnType<typeof profileUser>>["root"]) {
  return slots.map((slot) => root.collection("cvs").doc(String(slot)));
}

export async function GET(request: Request) {
  try {
    const { root } = await profileUser(request, false, "profile-sync", 30);
    await requireCloudSync(root);
    const snapshot = await root.collection("cvs").get();
    const cvs = snapshot.docs.map((document) =>
      cloudCvSchema.parse(document.data()),
    );
    return NextResponse.json({ cvs });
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
    await requireCloudSync(root);
    const input = batchSchema.parse(await readJson(request, 300_000));
    const references = slotReferences(root);
    const cvs = await db.runTransaction(async (transaction) => {
      if ((await transaction.get(lock)).exists)
        throw new ProfileError("Profile deletion is in progress.", 409);
      const snapshots = await Promise.all(
        references.map((reference) => transaction.get(reference)),
      );
      const existing = snapshots.map((snapshot) =>
        snapshot.exists ? cloudCvSchema.parse(snapshot.data()) : null,
      );
      const usedSlots = new Set<number>();
      const byId = new Map<string, (typeof existing)[number]>();
      existing.forEach((cv) => {
        if (cv) {
          usedSlots.add(cv.slot);
          byId.set(cv.id, cv);
        }
      });
      const assigned = input.cvs.map((cv) => {
        const previous = byId.get(cv.id);
        if (previous) return { ...cv, slot: previous.slot, status: previous.status };
        const slot = slots.find((candidate) => !usedSlots.has(candidate));
        if (slot === undefined)
          throw new ProfileError(
            "Your account has reached the limit of 10 synced PDF CVs. Remove a saved PDF before adding another.",
            409,
          );
        usedSlots.add(slot);
        return { ...cv, slot, status: "pending" as const };
      });
      assigned.forEach((cv) => {
        transaction.set(references[cv.slot], cv);
      });
      return assigned.map((cv) => cloudCvSchema.parse(cv));
    });
    return NextResponse.json({ cvs });
  } catch (error) {
    return profileError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { root, db, lock } = await profileUser(
      request,
      false,
      "profile-sync",
      30,
    );
    await requireCloudSync(root);
    const { ids } = readySchema.parse(await readJson(request));
    if (new Set(ids).size !== ids.length)
      throw new ProfileError("Select unique PDF CVs to sync.", 400);
    const references = slotReferences(root);
    await db.runTransaction(async (transaction) => {
      if ((await transaction.get(lock)).exists)
        throw new ProfileError("Profile deletion is in progress.", 409);
      const snapshots = await Promise.all(
        references.map((reference) => transaction.get(reference)),
      );
      const targets = snapshots.filter(
        (snapshot) =>
          snapshot.exists &&
          ids.includes(String(snapshot.data()?.id)),
      );
      if (targets.length !== ids.length)
        throw new ProfileError("A saved PDF is no longer available.", 404);
      for (const snapshot of targets) {
        const data = cloudCvSchema.parse(snapshot.data());
        transaction.set(snapshot.ref, { ...data, status: "ready" });
      }
    });
    return NextResponse.json({ ready: ids.length });
  } catch (error) {
    return profileError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const { root, db, lock } = await profileUser(
      request,
      false,
      "profile-sync",
      30,
    );
    await requireCloudSync(root);
    const id = new URL(request.url).searchParams.get("id");
    if (id !== null && !/^[0-9a-f]{64}$/.test(id))
      throw new ProfileError("Select a valid saved PDF.", 400);
    const references = slotReferences(root);
    await db.runTransaction(async (transaction) => {
      if ((await transaction.get(lock)).exists)
        throw new ProfileError("Profile deletion is in progress.", 409);
      const snapshots = await Promise.all(
        references.map((reference) => transaction.get(reference)),
      );
      for (const snapshot of snapshots) {
        if (!snapshot.exists) continue;
        const cv = cloudCvSchema.parse(snapshot.data());
        if (id === null || cv.id === id) transaction.delete(snapshot.ref);
      }
    });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return profileError(error);
  }
}
