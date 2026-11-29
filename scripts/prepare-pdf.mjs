import { cp, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
const require = createRequire(import.meta.url);
const source = path.dirname(require.resolve("pdfjs-dist/package.json"));
const destination = path.resolve("public/pdfjs");
await mkdir(destination, { recursive: true });
for (const entry of ["build/pdf.worker.min.mjs", "cmaps", "standard_fonts"]) {
  await cp(
    path.join(source, entry),
    path.join(destination, path.basename(entry)),
    { recursive: true },
  );
}
