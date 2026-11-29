"use client";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Upload } from "lucide-react";
import { extractPdfText } from "@/lib/pdf/extract";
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
  const active = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
    },
    [],
  );
  function cancel() {
    active.current?.abort();
    active.current = null;
    setText("");
    setStage("canceled");
    setError("");
  }
  async function readFile(file: File) {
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
    <div className={styles.pdfUpload}>
      <label htmlFor="cv-pdf" className={styles.pdfLabel}>
        <Upload size={16} aria-hidden="true" />
        Upload PDF CV
      </label>
      <input
        id="cv-pdf"
        type="file"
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
        Read locally in your browser. Up to 5 MB, 20 pages and 12,000
        characters. Text-based PDFs only.
      </p>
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
              disabled={!valid}
              onClick={() => {
                onUseText(text);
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
