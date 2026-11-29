import { describe, expect, it } from "vitest";
import { verifyEvidence } from "../../src/lib/engine/evidence";

describe("CV evidence", () => {
  it("returns a literal excerpt from the original text", () => {
    const cv = "Ali built dashboards. Wrote: SQL,\n  Python and اردو reports.";
    expect(verifyEvidence(cv, "wrote sql python")).toBe(
      "Wrote: SQL,\n  Python",
    );
    expect(verifyEvidence(cv, "اردو reports.")).toBe("اردو reports.");
    expect(verifyEvidence(cv, "dashboards; wrote")).toBe("dashboards. Wrote");
    expect(verifyEvidence("Built 🚀 apps", "built 🚀")).toBe("Built 🚀");
  });
  it.each([null, "", "— !!!", "Python expert", "SQL and Python"])(
    "rejects missing or invented evidence",
    (snippet) => {
      expect(verifyEvidence("Experienced in SQL, Python", snippet)).toBeNull();
    },
  );
});
