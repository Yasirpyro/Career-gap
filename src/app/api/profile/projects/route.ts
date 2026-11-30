import { NextResponse } from "next/server";
import { readJson } from "@/lib/ai/guards";
import {
  profileUser,
  profileError,
  recordId,
  ProfileError,
} from "@/lib/profile/server";
import { projectInputSchema } from "@/lib/profile/schema";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const { root, db, lock } = await profileUser(request);
    const input = projectInputSchema.parse(await readJson(request));
    const reference = root
      .collection("projects")
      .doc(input.id || crypto.randomUUID());
    const now = new Date().toISOString();
    await db.runTransaction(async (transaction) => {
      if ((await transaction.get(lock)).exists)
        throw new ProfileError("Profile deletion is in progress.", 409);
      const previous = await transaction.get(reference);
      transaction.set(reference, {
        ...input,
        id: reference.id,
        createdAt: previous.data()?.createdAt || now,
        updatedAt: now,
      });
    });
    return NextResponse.json({ id: reference.id });
  } catch (error) {
    return profileError(error);
  }
}
export async function DELETE(request: Request) {
  try {
    const { root } = await profileUser(request);
    await root.collection("projects").doc(recordId(request)).delete();
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return profileError(error);
  }
}
