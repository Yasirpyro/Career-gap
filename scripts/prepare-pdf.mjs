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

for (const [pkg,file] of [
 ["@fontsource/noto-sans","noto-sans-latin-400-normal.woff"],
 ["@fontsource/noto-sans-arabic","noto-sans-arabic-arabic-400-normal.woff"],
]) {
 const root=path.dirname(require.resolve(pkg+"/package.json"));
 await cp(path.join(root,"files",file),path.join(destination,file));
}
