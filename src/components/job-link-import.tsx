"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Button } from "./ui/button";
import styles from "./screens.module.css";

import { importJobOutputSchema as resultSchema } from "@/lib/jobs/contracts";
export function JobLinkImport({
  value,
  onImport,
}: {
  value: string;
  onImport: (text: string) => void;
}) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [source, setSource] = useState<z.infer<typeof resultSchema> | null>(
    null,
  );
  const request = useRef<AbortController | null>(null);
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  useEffect(() => () => request.current?.abort(), []);
  async function load() {
    if (!url.trim() || busy) return;
    if (
      value.trim() &&
      !window.confirm(
        "Replace the current job description with imported requirements?",
      )
    )
      return;
    const initial = value;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setMessage("");
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      const response = await fetch("/api/import-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
        signal: controller.signal,
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const error = z.object({ message: z.string() }).safeParse(body);
        throw new Error(
          error.success
            ? error.data.message
            : "This page could not be imported. Paste its job requirements instead.",
        );
      }
      const result = resultSchema.parse(body);
      if (request.current !== controller) return;
      if (latest.current !== initial) {
        setMessage("Your job description changed. Import again to replace it.");
        return;
      }
      onImport(result.jobDescription);
      setSource(result);
      setMessage("Requirements imported. Review the text before continuing.");
    } catch (error) {
      if (request.current === controller)
        setMessage(
          controller.signal.aborted
            ? "Import stopped. Your existing text is unchanged."
            : error instanceof Error
              ? error.message
              : "Import failed. Paste the job requirements instead.",
        );
    } finally {
      clearTimeout(timer);
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <section
      id="job-link-options"
      className={styles.pdfUpload}
      aria-label="Import job link"
    >
      <label htmlFor="job-link">Job listing URL</label>
      <input
        id="job-link"
        className="text-field"
        type="url"
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        placeholder="https://company.com/careers/job"
        disabled={busy}
      />
      <div
        className={`${styles.reportActions} ${styles.jobImportActions}`}
      >
        <Button
          type="button"
          disabled={busy || !url.trim()}
          onClick={() => void load()}
        >
          {busy ? "Importing requirements…" : "Import requirements"}
        </Button>
        {busy && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => request.current?.abort()}
          >
            Cancel import
          </Button>
        )}
      </div>
      <p className="muted-copy">
        Public job pages only. If a site blocks access, paste its requirements
        above.
      </p>
      {source && (
        <p>
          {source.jobTitle || "Imported job"} ·{" "}
          <a href={source.sourceUrl} target="_blank" rel="noreferrer">
            View source
          </a>
        </p>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
