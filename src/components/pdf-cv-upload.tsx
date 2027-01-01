"use client";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Upload } from "lucide-react";
import { extractPdfText } from "@/lib/pdf/extract";
import {
  listSavedCvs,
  saveCv,
  getSavedCv,
  removeSavedCv,
  CVS_UPDATED_EVENT,
  type SavedCvSummary,
} from "@/lib/pdf/library";
import { Button } from "./ui/button";
import styles from "./screens.module.css";

type PdfState =
  "idle" | "reading" | "preview" | "error" | "applied" | "canceled";
export function PdfCvUpload({
  onUseText,
}: {
  onUseText: (text: string) => void;
}) {
  const [stage, setStage] = useState<PdfState>("idle");
  const [filename, setFilename] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<SavedCvSummary[]>([]);
  const [selected, setSelected] = useState("");
  const [libraryBusy, setLibraryBusy] = useState(false);
  const [loadingLibrary, setLoadingLibrary] = useState(true);
  const [libraryError, setLibraryError] = useState("");
  const [notice, setNotice] = useState("");
  const [retryAction, setRetryAction] = useState<
    "list" | "load" | "remove" | "save"
  >("list");
  const mounted = useRef(false);
  const operation = useRef(0);
  const previewFile = useRef<File | null>(null);
  const previewId = useRef<string | null>(null);
  const pendingSave = useRef<{ file: File; text: string } | null>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    mounted.current = true;
    const refresh = () => {
      const token = ++operation.current;
      void listSavedCvs()
        .then((items) => {
          if (!mounted.current || operation.current !== token) return;
          setSaved(items);
          setSelected((current) =>
            items.some((item) => item.id === current)
              ? current
              : (items[0]?.id ?? ""),
          );
        })
        .catch(() => {
          if (mounted.current && operation.current === token)
            setLibraryError(
              "Saved PDF CVs could not be loaded. Retry or upload a PDF.",
            );
        })
        .finally(() => {
          if (mounted.current) setLoadingLibrary(false);
        });
    };
    refresh();
    window.addEventListener(CVS_UPDATED_EVENT, refresh);
    return () => {
      mounted.current = false;
      window.removeEventListener(CVS_UPDATED_EVENT, refresh);
      active.current?.abort();
      active.current = null;
    };
  }, []);
  async function libraryAction(action: "list" | "load" | "remove" | "save") {
    if (libraryBusy) return;
    const token = ++operation.current;
    setLibraryBusy(true);
    setLibraryError("");
    setRetryAction(action);
    try {
      if (action === "load") {
        active.current?.abort();
        active.current = null;
        const result = await getSavedCv(selected);
        if (!mounted.current || operation.current !== token) return;
        previewFile.current = result.file;
        previewId.current = selected;
        setFilename(result.file.name);
        setText(result.text);
        setError("");
        setStage("preview");
      } else if (action === "save") {
        const snapshot = pendingSave.current;
        if (!snapshot) return;
        await saveCv(snapshot.file, snapshot.text);
        if (!mounted.current || operation.current !== token) return;
        pendingSave.current = null;
        setNotice("PDF CV saved in this browser. Account sync runs when enabled.");
      } else if (action === "remove") {
        await removeSavedCv(selected);
        if (!mounted.current || operation.current !== token) return;
        if (previewId.current === selected) {
          previewFile.current = null;
          previewId.current = null;
        }
        setNotice(
          "PDF CV removed from this browser. Any enabled account copy will also be removed.",
        );
      }
      if (action !== "load") {
        const items = await listSavedCvs();
        if (!mounted.current || operation.current !== token) return;
        setSaved(items);
        setSelected((current) =>
          items.some((item) => item.id === current)
            ? current
            : (items[0]?.id ?? ""),
        );
      }
    } catch (failure) {
      if (!mounted.current || operation.current !== token) return;
      setLibraryError(
        action === "save"
          ? "Your CV is ready to use, but its PDF could not be saved. Retry saving it for reuse."
          : failure instanceof Error
            ? failure.message
            : "Saved PDF CVs are unavailable. Please retry.",
      );
    } finally {
      if (mounted.current && operation.current === token) setLibraryBusy(false);
    }
  }
  function cancel() {
    operation.current++;
    setLibraryBusy(false);
    previewFile.current = null;
    previewId.current = null;
    active.current?.abort();
    active.current = null;
    setText("");
    setStage("canceled");
    setError("");
  }
  async function readFile(file: File) {
    if (libraryBusy) return;
    operation.current++;
    previewFile.current = file;
    previewId.current = null;
    pendingSave.current = null;
    setLibraryError("");
    setNotice("");
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setFilename(file.name);
    setText("");
    setError("");
    setStage("reading");
    try {
      if (!file.name.toLowerCase().endsWith(".pdf"))
        throw new Error("Choose a PDF file, or paste your CV text below.");
      if (file.size > 5 * 1024 * 1024)
        throw new Error(
          "This PDF is larger than 5 MB. Choose a smaller PDF, or paste your CV text below.",
        );
      const extracted = await extractPdfText(file, controller.signal);
      if (active.current !== controller) return;
      if (!extracted.trim())
        throw new Error(
          "This PDF has no readable text. Use a text-based PDF, or paste your CV text below.",
        );
      if (extracted.length > 12000)
        throw new Error(
          "This PDF exceeds 12,000 characters. Use a shorter PDF, or paste the relevant CV text below.",
        );
      setText(extracted);
      setStage("preview");
    } catch (error) {
      if (active.current !== controller) return;
      setError(
        error instanceof Error
          ? error.message
          : "The PDF could not be read. Choose another PDF, or paste your CV text below.",
      );
      setStage("error");
    } finally {
      if (active.current === controller) active.current = null;
    }
  }
  const valid = text.trim().length > 0 && text.length <= 12000;
  return (
    <div id="cv-pdf-options" className={styles.pdfUpload}>
      <label htmlFor="cv-pdf" className={styles.pdfLabel}>
        <Upload size={16} aria-hidden="true" />
        Upload PDF CV
      </label>
      <input
        id="cv-pdf"
        type="file"
        disabled={libraryBusy}
        accept="application/pdf,.pdf"
        className={styles.pdfFile}
        aria-describedby="pdf-help"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void readFile(file);
        }}
      />
      <p id="pdf-help" className={styles.pdfHelp}>
        Text PDFs · 5 MB · 20 pages. Saved in this browser; account sync is optional.
      </p>
      {saved.length > 0 ? (
        <div className={styles.pdfLibrary}>
          <label htmlFor="previous-pdf-cv">Previous PDF CV</label>
          <select
            id="previous-pdf-cv"
            className="text-field"
            value={selected}
            disabled={libraryBusy || stage === "reading"}
            onChange={(event) => setSelected(event.target.value)}
          >
            {saved.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {new Date(item.savedAt).toLocaleString()}
              </option>
            ))}
          </select>
          <div className={styles.pdfActions}>
            <Button
              type="button"
              variant="secondary"
              disabled={libraryBusy || stage === "reading"}
              onClick={() => void libraryAction("load")}
            >
              Load selected CV
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={libraryBusy || stage === "reading"}
              onClick={() => void libraryAction("remove")}
            >
              Remove saved CV
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.pdfLibrary}>
          <label htmlFor="previous-pdf-cv">Previous PDF CV</label>
          <select id="previous-pdf-cv" className="text-field" disabled>
            <option>
              {loadingLibrary ? "Loading saved PDFs…" : "No saved PDFs yet"}
            </option>
          </select>
        </div>
      )}
      <div
        role="status"
        aria-live="polite"
        className={[styles.pdfHelp, styles.extractionStatus].join(" ")}
      >
        {libraryBusy
          ? retryAction === "save"
            ? "Saving PDF CV"
            : retryAction === "load"
              ? "Loading saved PDF CV"
              : retryAction === "remove"
                ? "Removing saved PDF CV"
                : "Loading saved PDF CVs"
          : loadingLibrary
            ? "Loading saved PDF CVs"
            : notice}
      </div>
      {libraryError && (
        <div role="alert" className={styles.pdfError}>
          <p>{libraryError}</p>
          <Button
            type="button"
            variant="secondary"
            disabled={libraryBusy}
            onClick={() => void libraryAction(retryAction)}
          >
            {retryAction === "save"
              ? "Retry saving PDF"
              : "Retry saved PDF action"}
          </Button>
        </div>
      )}
      {filename && <p className={styles.pdfFilename}>{filename}</p>}
      <div role="status" aria-live="polite" className={styles.extractionStatus}>
        {stage === "reading" ? (
          <>
            <LoaderCircle
              size={16}
              aria-hidden="true"
              className={styles.extractionSpinner}
            />
            Reading PDF
          </>
        ) : stage === "preview" ? (
          "PDF text is ready to review. Your existing CV has not changed."
        ) : stage === "applied" ? (
          "Extracted text added to Your CV. Review it before analysis."
        ) : stage === "canceled" ? (
          "PDF reading canceled. Your CV has not changed."
        ) : (
          ""
        )}
      </div>
      {stage === "error" && (
        <div role="alert" className={styles.pdfError}>
          <p>{error}</p>
          <p>
            Your existing CV has not changed. Choose another file above to
            retry.
          </p>
        </div>
      )}
      {stage === "reading" && (
        <Button type="button" variant="secondary" onClick={cancel}>
          Cancel PDF reading
        </Button>
      )}
      {stage === "preview" && (
        <div className={styles.pdfPreview}>
          <label htmlFor="pdf-preview">Extracted CV text</label>
          <p className={styles.pdfHelp}>
            Check the text and fix any extraction errors. Using this text
            replaces the Your CV field and clears earlier results.
          </p>
          <textarea
            id="pdf-preview"
            className="text-field"
            value={text}
            maxLength={12000}
            onChange={(event) => setText(event.target.value)}
            aria-describedby="pdf-preview-help"
          />
          <p id="pdf-preview-help" className={styles.pdfHelp}>
            {text.length.toLocaleString()} / 12,000 characters.{" "}
            {text.trim().length >= 200
              ? "Ready to use."
              : "Analysis needs at least 200 characters."}
          </p>
          <div className={styles.pdfActions}>
            <Button
              type="button"
              disabled={!valid || libraryBusy}
              onClick={() => {
                onUseText(text);
                if (previewFile.current) {
                  pendingSave.current = { file: previewFile.current, text };
                  void libraryAction("save");
                }
                setText("");
                setStage("applied");
              }}
            >
              Use extracted text
            </Button>
            <Button type="button" variant="secondary" onClick={cancel}>
              Discard preview
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
