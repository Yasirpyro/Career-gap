import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson } from "@/lib/ai/guards";
import { savedReportSchema } from "@/lib/reports/storage";
import {
  ProfileError,
  profileError,
  profileUser,
  requireCloudSync,
} from "@/lib/profile/server";

export const runtime = "nodejs";

const reportEntrySchema = z.object({
  report: savedReportSchema,
  updatedAt: z.iso.datetime(),
});
const reportsInputSchema = z
  .object({ reports: z.array(reportEntrySchema).max(10) })
  .superRefine(({ reports }, context) => {
    const ids = new Set<string>();
    for (const { report } of reports) {
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(report.id) || ids.has(report.id)) {
        context.addIssue({
          code: "custom",
          message: "Saved report identifiers must be unique and valid.",
        });
        return;
      }
      ids.add(report.id);
      if (new TextEncoder().encode(JSON.stringify(report)).byteLength > 900_000) {
        context.addIssue({
          code: "custom",
          message: "A saved report is too large to sync.",
        });
        return;
      }
    }
  });

export async function GET(request: Request) {
  try {
    const { root } = await profileUser(request, false, "profile-sync", 30);
    await requireCloudSync(root);
    const snapshot = await root.collection("reports").get();
    const reports = snapshot.docs.map((document) => {
      const data = document.data();
      return {
        report: savedReportSchema.parse(data),
        updatedAt:
          typeof data.updatedAt === "string"
            ? data.updatedAt
            : data.createdAt,
      };
    });
    return NextResponse.json({ reports });
  } catch (error) {
    return profileError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const { root, db, lock } = await profileUser(
      request,
      false,
      "profile-sync",
      30,
    );
    await requireCloudSync(root);
    const input = reportsInputSchema.parse(await readJson(request, 2_000_000));
    const collection = root.collection("reports");
    const references = input.reports.map(({ report }) =>
      collection.doc(report.id),
    );
    await db.runTransaction(async (transaction) => {
      if ((await transaction.get(lock)).exists)
        throw new ProfileError("Profile deletion is in progress.", 409);
      input.reports.forEach(({ report, updatedAt }, index) => {
        transaction.set(references[index], { ...report, updatedAt });
      });
    });
    return NextResponse.json({ saved: input.reports.length });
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
    const snapshot = await root.collection("reports").get();
    for (let index = 0; index < snapshot.docs.length; index += 25) {
      const page = snapshot.docs.slice(index, index + 25);
      await db.runTransaction(async (transaction) => {
        if ((await transaction.get(lock)).exists)
          throw new ProfileError("Profile deletion is in progress.", 409);
        for (const document of page) transaction.delete(document.ref);
      });
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return profileError(error);
  }
}
