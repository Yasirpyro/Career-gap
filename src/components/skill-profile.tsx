"use client";
import type { User } from "firebase/auth";
import { useEffect, useState } from "react";
import {
  profileSchema,
  type EvidenceEntry,
  type Project,
} from "@/lib/profile/schema";
import { logOut, profileRequest } from "@/lib/auth/client";
import { PROFILE_CLEARED_EVENT } from "@/lib/profile/cloud-sync";
import { AuthControl, useProfileAuth } from "./profile-auth";
import { Button } from "./ui/button";
import styles from "./screens.module.css";
const emptyProject = {
  title: "",
  description: "",
  url: "",
  skills: "",
  id: "",
};
export function SkillProfile() {
  const { user, loading } = useProfileAuth();
  return (
    <SkillProfileContent
      key={user?.uid || "guest"}
      user={user}
      loading={loading}
    />
  );
}
function SkillProfileContent({
  user,
  loading,
}: {
  user: User | null;
  loading: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [evidence, setEvidence] = useState<EvidenceEntry[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [draft, setDraft] = useState(emptyProject);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    if (!user) return;
    profileRequest(user)
      .then((data) => {
        const parsed = profileSchema.safeParse(data);
        if (!parsed.success)
          throw new Error("Saved profile data could not be loaded. Please retry.");
        if (active) {
          setLoaded(true);
          setEvidence(parsed.data.evidence);
          setProjects(parsed.data.projects);
          setFailed(false);
        }
      })
      .catch((error) => {
        if (active) setFailed(true);
        if (active)
          setMessage(
            error instanceof Error
              ? error.message
              : "Profile unavailable. Please retry.",
          );
      });
    return () => {
      active = false;
    };
  }, [user, revision]);
  async function mutate(path: string, method: string, body?: unknown) {
    if (!user || busy) return;
    setBusy(true);
    setMessage("");
    setFailed(false);
    try {
      if (path === "/account") {
        const token = await user.getIdTokenResult(true);
        const authTime = Number(token.claims.auth_time);
        if (!Number.isFinite(authTime) || Date.now() / 1000 - authTime > 300)
          throw new Error(
            "Sign in again before deleting your account. Your cloud data was not changed.",
          );
      }
      await profileRequest(user, path, method, body);
      if (path === "")
        window.dispatchEvent(new Event(PROFILE_CLEARED_EVENT));
      setRevision((value) => value + 1);
      setMessage("Profile updated.");
      if (method === "POST") setDraft(emptyProject);
      if (path === "/account") await logOut();
    } catch (error) {
      setFailed(true);
      setMessage(
        error instanceof Error ? error.message : "Update failed. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  const groups = new Map<string, EvidenceEntry[]>();
  for (const entry of evidence) {
    if (
      !entry.skill.toLowerCase().includes(search.toLowerCase()) ||
      (filter !== "all" && entry.source !== filter)
    )
      continue;
    groups.set(entry.skillId, [...(groups.get(entry.skillId) || []), entry]);
  }
  return (
    <>
      <div className={styles.sectionTop}>
        <div>
          <h1 className="page-heading">Your skill evidence</h1>
          <p className="muted-copy">
            Keep the proof you build. See how your evidence grows over time.
          </p>
        </div>
        <AuthControl />
      </div>
      {loading ? (
        <p role="status">Restoring your account…</p>
      ) : !user ? (
        <section className={`surface ${styles.inputPanel}`}>
          <h2>Build your evidence profile</h2>
          <p>
            Sign in with Google to keep selected CV evidence and project notes
            across devices.
          </p>
          <p>
            Your analyses, saved reports, and PDF uploads remain available
            without an account.
          </p>
        </section>
      ) : (
        <>
          <p className="muted-copy">
            This profile tracks evidence. It does not change your job-readiness
            scores.
          </p>
          <div className={styles.profileFilters}>
            <label>
              Search skills
              <input
                className="text-field"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <label>
              Evidence source
              <select
                className="text-field"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              >
                <option value="all">All evidence</option>
                <option value="cv">Found in CV</option>
                <option value="user-confirmed">Self-reported</option>
              </select>
            </label>
          </div>
          {!loaded && !message && (
            <p role="status">Loading your evidence profile...</p>
          )}
          {loaded && !groups.size && (
            <p className={styles.notice}>
              {evidence.length
                ? "No evidence matches these filters."
                : "No evidence saved yet. Analyze your CV, then choose Add to skill profile."}
            </p>
          )}
          {[...groups].map(([id, entries]) => (
            <details key={id} className={`surface ${styles.profileSkill}`}>
              <summary>
                <strong>{entries[0].skill}</strong>
                <span>
                  {entries.length} evidence{" "}
                  {entries.length === 1 ? "entry" : "entries"} · Updated{" "}
                  {new Date(
                    entries
                      .map((entry) => entry.createdAt)
                      .sort()
                      .at(-1)!,
                  ).toLocaleDateString()}
                </span>
              </summary>
              {entries.map((entry) => (
                <article key={entry.id} className={styles.profileEntry}>
                  <p>
                    <strong>
                      {entry.source === "cv" ? "Found in CV" : "Self-reported"}
                    </strong>{" "}
                    · {entry.status} for {entry.jobTitle}
                  </p>
                  {entry.evidence && (
                    <blockquote className="evidence-quote">
                      {entry.evidence}
                    </blockquote>
                  )}
                  <p className="muted-copy">
                    {new Date(entry.createdAt).toLocaleDateString()}
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => {
                      if (confirm("Remove this evidence entry?"))
                        void mutate(
                          `/evidence?id=${encodeURIComponent(entry.id)}`,
                          "DELETE",
                        );
                    }}
                  >
                    Remove evidence
                  </Button>
                </article>
              ))}
            </details>
          ))}
          <section className={styles.reportSection}>
            <h2>Your projects</h2>
            <p className="muted-copy">
              Project descriptions and links are self-reported.
            </p>
            {projects.map((project) => (
              <article
                key={project.id}
                className={`surface ${styles.inputPanel}`}
              >
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <p>{project.skills.join(" · ")}</p>
                {project.url && (
                  <a href={project.url} target="_blank" rel="noreferrer">
                    View project
                  </a>
                )}
                <div className={styles.reportActions}>
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() =>
                      setDraft({
                        ...project,
                        skills: project.skills.join(", "),
                      })
                    }
                  >
                    Edit project
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => {
                      if (confirm("Remove this project?"))
                        void mutate(
                          `/projects?id=${encodeURIComponent(project.id)}`,
                          "DELETE",
                        );
                    }}
                  >
                    Remove project
                  </Button>
                </div>
              </article>
            ))}
            <form
              className={`surface ${styles.inputPanel} ${styles.profileForm}`}
              onSubmit={(event) => {
                event.preventDefault();
                void mutate("/projects", "POST", {
                  ...(draft.id ? { id: draft.id } : {}),
                  title: draft.title,
                  description: draft.description,
                  url: draft.url,
                  skills: draft.skills
                    .split(",")
                    .map((skill) => skill.trim())
                    .filter(Boolean),
                });
              }}
            >
              <h3>{draft.id ? "Edit project" : "Add a project"}</h3>
              <label>
                Project title
                <input
                  className="text-field"
                  disabled={busy}
                  required
                  maxLength={160}
                  value={draft.title}
                  onChange={(event) =>
                    setDraft({ ...draft, title: event.target.value })
                  }
                />
              </label>
              <label>
                What did you build?
                <textarea
                  className="text-field"
                  disabled={busy}
                  required
                  maxLength={4000}
                  value={draft.description}
                  onChange={(event) =>
                    setDraft({ ...draft, description: event.target.value })
                  }
                />
              </label>
              <label>
                Project link (optional)
                <input
                  className="text-field"
                  disabled={busy}
                  type="url"
                  pattern="https://.*"
                  placeholder="https://"
                  value={draft.url}
                  onChange={(event) =>
                    setDraft({ ...draft, url: event.target.value })
                  }
                />
              </label>
              <label>
                Skills (separate with commas)
                <input
                  className="text-field"
                  disabled={busy}
                  required
                  value={draft.skills}
                  onChange={(event) =>
                    setDraft({ ...draft, skills: event.target.value })
                  }
                />
              </label>
              <div className={styles.reportActions}>
                <Button disabled={busy}>
                  {busy ? "Saving…" : "Save project"}
                </Button>
                {draft.id && (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => setDraft(emptyProject)}
                  >
                    Cancel editing
                  </Button>
                )}
              </div>
            </form>
          </section>
          <section className={styles.reportSection}>
            <h2>Manage your data</h2>
            <p>
              Clear cloud profile removes saved reports, evidence, and projects
              from your account. PDF files stay in this browser. Older PDF
              uploads, if any, must be removed from Firebase Storage separately.
            </p>
            <div className={styles.reportActions}>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      "Delete all cloud profile data, saved reports, evidence, and projects?",
                    )
                  )
                    void mutate("", "DELETE");
                }}
              >
                Clear cloud profile
              </Button>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      "Delete your account and its cloud profile data, reports, evidence, and projects? Local browser data will remain. Older PDF uploads, if any, must be removed from Firebase Storage separately. Sign in again first if requested.",
                    )
                  )
                    void mutate("/account", "DELETE");
                }}
              >
                Delete account
              </Button>
            </div>
          </section>
          {message && <p role={failed ? "alert" : "status"}>{message}</p>}
          {failed && (
            <Button
              variant="secondary"
              onClick={() => {
                setMessage("");
                setFailed(false);
                setRevision((value) => value + 1);
              }}
            >
              Reload profile
            </Button>
          )}
        </>
      )}
    </>
  );
}
