import { readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const clientDir = resolve(process.env.VEYLUMI_STATIC_OUT_DIR ?? "apps/web/dist/client");
const basePath = (process.env.VEYLUMI_BASE_PATH ?? "/veylumi").replace(/\/+$/, "");
if (basePath === "") {
  console.log("[static-rewrite] base path is empty, skipping rewrite");
  process.exit(0);
}

const TEXT_EXTENSIONS = new Set([".html", ".js", ".css", ".json", ".rsc", ".svg", ".txt", ".map", ".mjs"]);

async function* walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

const escapedBase = basePath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE_ASSETS = new RegExp(`(?<!${escapedBase})(\\/assets\\/)`, "g");
const RE_FAVICON = new RegExp(`(?<!${escapedBase})(\\/favicon\\.svg)`, "g");
const RE_DEMO = new RegExp(`(?<!${escapedBase})(\\/demo\\/)`, "g");

async function main() {
  let rewritten = 0;
  for await (const file of walk(clientDir)) {
    const ext = file.slice(file.lastIndexOf(".")).toLowerCase();
    if (!TEXT_EXTENSIONS.has(ext) || file.endsWith(".map")) continue;

    const original = await readFile(file, "utf8");
    const next = original
      .replace(RE_ASSETS, `${basePath}$1`)
      .replace(RE_FAVICON, `${basePath}$1`)
      .replace(RE_DEMO, `${basePath}$1`);

    if (next !== original) {
      await writeFile(file, next, "utf8");
      rewritten += 1;
    }
  }
  console.log(`[static-rewrite] prefixed ${rewritten} files under ${clientDir} with base "${basePath}"`);
}

main().catch((error) => {
  console.error("[static-rewrite] failed:", error);
  process.exit(1);
});
