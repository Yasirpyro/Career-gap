import { z } from "zod";

const DB_NAME = "careergap-cv-library";
const STORE = "pdfs";
const metaSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  size: z
    .number()
    .int()
    .positive()
    .max(5 * 1024 * 1024),
  savedAt: z.iso.datetime(),
});
export type SavedCvSummary = z.infer<typeof metaSchema>;
const recordSchema = metaSchema.extend({
  text: z.string().trim().min(1).max(12000),
  file: z.custom<Blob>((value) => value instanceof Blob),
});
type RecordData = z.infer<typeof recordSchema>;
const message =
  "Saved PDF CVs are unavailable. Allow browser storage or upload the PDF again.";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let finished = false;
    const timer = window.setTimeout(() => {
      finished = true;
      reject(new Error(message));
    }, 8000);
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, 1);
    } catch {
      window.clearTimeout(timer);
      reject(new Error(message));
      return;
    }
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE))
        request.result.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onblocked = () => {
      finished = true;
      window.clearTimeout(timer);
      reject(
        new Error(
          "Close other CareerGap tabs, then retry loading your saved PDFs.",
        ),
      );
    };
    request.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error(message));
    };
    request.onsuccess = () => {
      window.clearTimeout(timer);
      if (finished) {
        request.result.close();
        return;
      }
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () =>
        reject(
          new Error(
            "Your PDF could not be saved or loaded. Browser storage may be full or disabled.",
          ),
        );
      tx.onabort = () =>
        reject(
          new Error("Your PDF storage change was interrupted. Please retry."),
        );
    });
  } finally {
    db.close();
  }
}
export async function listSavedCvs(): Promise<SavedCvSummary[]> {
  const values: unknown[] = await run("readonly", (s) => s.getAll());
  return values
    .map((value) => metaSchema.parse(value))
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}
export async function saveCv(
  file: File,
  text: string,
): Promise<SavedCvSummary> {
  if (
    !file.name.toLowerCase().endsWith(".pdf") ||
    file.size === 0 ||
    file.size > 5 * 1024 * 1024
  )
    throw new Error("Choose a PDF up to 5 MB.");
  const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  const id = Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const record: RecordData = recordSchema.parse({
    id,
    name: file.name,
    size: file.size,
    savedAt: new Date().toISOString(),
    text,
    file,
  });
  await run("readwrite", (s) => s.put(record));
  return metaSchema.parse(record);
}
export async function getSavedCv(
  id: string,
): Promise<{ file: File; text: string }> {
  const value: unknown = await run("readonly", (s) => s.get(id));
  if (value === undefined)
    throw new Error(
      "This saved PDF was removed. Choose another CV or upload it again.",
    );
  const record = recordSchema.parse(value);
  if (record.file.size !== record.size)
    throw new Error(
      "This saved PDF is damaged. Remove it and upload it again.",
    );
  return {
    file: new File([record.file], record.name, { type: "application/pdf" }),
    text: record.text,
  };
}
export async function removeSavedCv(id: string): Promise<void> {
  await run("readwrite", (s) => s.delete(id));
}
