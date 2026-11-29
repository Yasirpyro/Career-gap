const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PAGES = 20;
const MAX_TEXT = 12000;

export async function extractPdfText(
  file: File,
  signal: AbortSignal,
): Promise<string> {
  if (!file.name.toLowerCase().endsWith(".pdf"))
    throw new Error("Choose a PDF file.");
  if (file.size === 0 || file.size > MAX_BYTES)
    throw new Error("Choose a PDF smaller than 5 MB.");
  signal.throwIfAborted();
  const data = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  if (!new TextDecoder().decode(data.subarray(0, 1024)).includes("%PDF-"))
    throw new Error("This file is not a valid PDF.");
  const pdfjs = await import("pdfjs-dist");
  signal.throwIfAborted();
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
  const loading = pdfjs.getDocument({
    data,
    cMapUrl: "/pdfjs/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    disableFontFace: true,
    useWorkerFetch: true,
  });
  const abort = () => {
    void loading.destroy();
  };
  signal.addEventListener("abort", abort, { once: true });
  try {
    const pdf = await loading.promise;
    signal.throwIfAborted();
    if (pdf.numPages > MAX_PAGES)
      throw new Error("Choose a CV with 20 pages or fewer.");
    const pages: string[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      signal.throwIfAborted();
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      const lines = content.items
        .map((item) =>
          "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "",
        )
        .join("");
      pages.push(lines.trim());
      page.cleanup();
      if (pages.join("\n\n").length > MAX_TEXT)
        throw new Error(
          "The extracted CV exceeds 12,000 characters. Upload a shorter CV or paste a selected version.",
        );
    }
    signal.throwIfAborted();
    const result = pages.filter(Boolean).join("\n\n").trim();
    if (!result)
      throw new Error(
        "No selectable text was found. This may be a scanned PDF. Paste your CV text or use a text-based PDF.",
      );
    return result;
  } catch (error) {
    signal.throwIfAborted();
    if (error instanceof Error && error.name === "PasswordException")
      throw new Error(
        "This PDF is password protected. Upload an unlocked copy or paste your CV text.",
      );
    if (
      error instanceof Error &&
      ["InvalidPDFException", "UnknownErrorException"].includes(error.name)
    )
      throw new Error(
        "This PDF could not be read. Upload another copy or paste your CV text.",
      );
    throw error;
  } finally {
    signal.removeEventListener("abort", abort);
    await loading.destroy();
  }
}
