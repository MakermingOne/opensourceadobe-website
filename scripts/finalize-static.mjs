import { copyFile, readdir, readFile, writeFile } from "node:fs/promises";
import { transform } from "esbuild";
import { join } from "node:path";
// Cloudflare serves the nearest 404.html with HTTP 404. Keep locale errors
// static as well, without a Worker, redirects or language negotiation.
const root = join(process.cwd(), "out");
for (const entry of await readdir(root, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  try { await copyFile(join(root, entry.name, "404", "index.html"), join(root, entry.name, "404.html")); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
}

// Next bundles its own runtime as well as the client components. Apply the
// syntax target to both, while keeping the original script and chunk format.
const chunks = join(root, "_next/static/chunks");
for (const name of await readdir(chunks, { recursive: true })) {
  if (!name.endsWith(".js")) continue;
  const path = join(chunks, name);
  const source = await readFile(path, "utf8");
  const { code } = await transform(source, {
    target: "es2018",
    supported: { "dynamic-import": true, "import-meta": true },
    minifyWhitespace: true,
    legalComments: "inline",
  });
  await writeFile(path, code);
}
