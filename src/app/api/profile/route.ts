import { NextResponse } from "next/server";
import { profileUser, profileError, ProfileError } from "@/lib/profile/server";
import { evidenceEntrySchema, projectSchema } from "@/lib/profile/schema";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    const { root } = await profileUser(request);
    const [evidence, projects] = await Promise.all([
      root.collection("evidence").orderBy("createdAt", "desc").get(),
      root.collection("projects").orderBy("updatedAt", "desc").get(),
    ]);
    return NextResponse.json({
      evidence: evidence.docs.map((doc) =>
        evidenceEntrySchema.parse(doc.data()),
      ),
      projects: projects.docs.map((doc) => projectSchema.parse(doc.data())),
    });
  } catch (error) {
    return profileError(error);
  }
}
export async function DELETE(request: Request) {
  try {
    const { root, db, lock } = await profileUser(request, true);
    await db.runTransaction(async (transaction) => {
      if ((await transaction.get(lock)).data()?.account)
        throw new ProfileError("Account deletion is in progress.", 409);
      transaction.set(lock, { deleting: true, account: false });
    });
    await db.recursiveDelete(root);
    await db.runTransaction(async (transaction) => {
      if (!(await transaction.get(lock)).data()?.account)
        transaction.delete(lock);
    });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return profileError(error);
  }
}
