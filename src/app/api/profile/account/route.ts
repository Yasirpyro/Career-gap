import { NextResponse } from "next/server";
import { profileUser, profileError, ProfileError } from "@/lib/profile/server";
export const runtime = "nodejs";
export async function DELETE(request: Request) {
  try {
    const { root, db, auth, token, idToken, lock } = await profileUser(
      request,
      true,
    );
    if (Date.now() / 1000 - token.auth_time > 300)
      throw new ProfileError(
        "Sign in again before deleting your account.",
        401,
      );
    await lock.set({ deleting: true, account: true });
    await db.recursiveDelete(root);
    await auth.deleteUser(idToken);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return profileError(error);
  }
}
