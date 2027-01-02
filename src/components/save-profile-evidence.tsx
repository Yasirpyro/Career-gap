"use client";
import { useState } from "react";
import { useProfileAuth } from "./profile-auth";
import { profileRequest } from "@/lib/auth/client";
import type { Match, Requirement } from "@/lib/schemas";
import { Button } from "./ui/button";
import styles from "./screens.module.css";
export function SaveProfileEvidence({
  cvText,
  jobTitle,
  requirements,
  matches,
}: {
  cvText: string;
  jobTitle: string;
  requirements: Requirement[];
  matches: Match[];
}) {
  const { user } = useProfileAuth();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const entries = requirements.flatMap((requirement) => {
    const match = matches.find((item) => item.requirementId === requirement.id);
    return match && (match.source === "user-confirmed" || match.evidence)
      ? [{ requirement, match }]
      : [];
  });
  async function save() {
    if (!user || busy || !selected.length) return;
    setBusy(true);
    setMessage("");
    setSaveFailed(false);
    try {
      const bytes = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(
          JSON.stringify([cvText, jobTitle, requirements]),
        ),
      );
      const reportId = Array.from(new Uint8Array(bytes), (value) =>
        value.toString(16).padStart(2, "0"),
      ).join("");
      await profileRequest(user, "/evidence", "POST", {
        reportId,
        cvText,
        jobTitle,
        entries: entries
          .filter((item) => selected.includes(item.requirement.id))
          .map(({ requirement, match }) => ({
            skill: requirement.name,
            category: requirement.category,
            status: match.status,
            source: match.source,
            evidence: match.evidence,
          })),
      });
      setMessage("Selected evidence saved to your skill profile.");
    } catch (error) {
      setSaveFailed(true);
      setMessage(
        error instanceof Error ? error.message : "Save failed. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={`no-print ${styles.reportSection}`}>
      <Button
        type="button"
        variant="secondary"
        aria-expanded={open}
        disabled={busy}
        onClick={() => setOpen(!open)}
      >
        Add to skill profile
      </Button>
      {open && (
        <div
          className={`surface ${styles.inputPanel} ${styles.profileEvidencePanel}`}
          aria-busy={busy}
        >
          <h3>Choose evidence to keep</h3>
          <p>
            Only selected evidence goes to your skill profile. Saved reports
            sync separately after consent. Original PDF files stay in this
            browser.
          </p>
          {!user && (
            <p>
              Sign in on the Skill profile page to save evidence here.
            </p>
          )}
          {!entries.length && <p>No supporting evidence is available yet.</p>}
          {entries.map(({ requirement, match }) => (
            <label key={requirement.id} className={styles.profileChoice}>
              <input
                type="checkbox"
                disabled={busy}
                checked={selected.includes(requirement.id)}
                onChange={(event) =>
                  setSelected((current) =>
                    event.target.checked
                      ? [...current, requirement.id]
                      : current.filter((id) => id !== requirement.id),
                  )
                }
              />
              <span>
                <strong>{requirement.name}</strong> ·{" "}
                {match.source === "cv" ? "Found in CV" : "Self-reported"}
                <br />
                {match.evidence || `${match.status} for ${jobTitle}`}
              </span>
            </label>
          ))}
          <Button
            type="button"
            disabled={!user || !selected.length || busy}
            onClick={() => void save()}
          >
            {busy ? "Saving evidence…" : "Save selected evidence"}
          </Button>
          {message && (
            <p
              role={saveFailed ? "alert" : "status"}
              className={styles.profileEvidenceStatus}
            >
              {message}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
