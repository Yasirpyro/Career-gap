import { NextResponse } from "next/server";
import { readJson } from "@/lib/ai/guards";
import {
  profileUser,
  profileError,
  recordId,
  ProfileError,
} from "@/lib/profile/server";
import { prepareEvidence } from "@/lib/profile/prepare";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const { root, db, lock } = await profileUser(request);
    const input = await readJson(request);
    let entries;
    try {
      entries = prepareEvidence(input);
    } catch {
      throw new ProfileError(
        "Selected evidence must match your CV. Check your selection.",
        400,
      );
    }
    await db.runTransaction(async (transaction) => {
      if ((await transaction.get(lock)).exists)
        throw new ProfileError("Profile deletion is in progress.", 409);
      const references = entries.map((entry) =>
        root.collection("evidence").doc(entry.id),
      );
      const snapshots = await Promise.all(
        references.map((reference) => transaction.get(reference)),
      );
      entries.forEach((entry, index) => {
        if (!snapshots[index].exists) transaction.set(references[index], entry);
      });
    });
    return NextResponse.json({ saved: entries.length });
  } catch (error) {
    return profileError(error);
  }
}
export async function DELETE(request: Request) {
  try {
    const { root } = await profileUser(request);
    await root.collection("evidence").doc(recordId(request)).delete();
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return profileError(error);
  }
}
