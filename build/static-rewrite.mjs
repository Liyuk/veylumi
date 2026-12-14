import { copyFile, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const clientDir = resolve(process.env.VEYLUMI_STATIC_OUT_DIR ?? "apps/web/dist/client");
const basePath = (process.env.VEYLUMI_BASE_PATH ?? "/veylumi").replace(/\/+$/, "");

const TEXT_EXTENSIONS = new Set([".html", ".js", ".css", ".json", ".rsc", ".svg", ".txt", ".map", ".mjs"]);

async function* walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

async function ensureDirectoryIndexes(rootDir) {
  let created = 0;
  async function scanDir(dir) {
    const entries = await readdir(dir, { withFileTypes: true });
    const dirNames = new Set(entries.filter((e) => e.isDirectory()).map((e) => e.name));

    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith(".html")) {
        const stem = entry.name.slice(0, -5);
        if (dirNames.has(stem)) {
          const indexDest = join(dir, stem, "index.html");
          try {
            await stat(indexDest);
          } catch {
            await copyFile(join(dir, entry.name), indexDest);
            created += 1;
          }
        }
      } else if (entry.isDirectory() && !entry.name.startsWith(".")) {
        await scanDir(join(dir, entry.name));
      }
    }
  }
  await scanDir(rootDir);

  // Also ensure /looks/ has an index fallback pointing to korean-soft
  const looksDefault = join(rootDir, "looks", "korean-soft.html");
  const looksIndex = join(rootDir, "looks", "index.html");
  try {
    await stat(looksDefault);
    try {
      await stat(looksIndex);
    } catch {
      await copyFile(looksDefault, looksIndex);
      created += 1;
    }
  } catch {
    // looks directory absent
  }

  return created;
}

const escapedBase = basePath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE_ASSETS = new RegExp(`(?<!${escapedBase})(\\/assets\\/)`, "g");
const RE_FAVICON = new RegExp(
  `(?<!${escapedBase})(\\/(?:favicon\\.svg|favicon\\.ico|favicon-32x32\\.png|apple-touch-icon\\.png))`,
  "g",
);
const RE_DEMO = new RegExp(`(?<!${escapedBase})(\\/demo\\/)`, "g");
const RE_BRAND = new RegExp(`(?<!${escapedBase})(\\/brand\\/)`, "g");

async function main() {
  let rewritten = 0;
  if (basePath === "") {
    console.log("[static-rewrite] base path is empty, skipping prefix rewrite");
  } else {
    for await (const file of walk(clientDir)) {
      const ext = file.slice(file.lastIndexOf(".")).toLowerCase();
      if (!TEXT_EXTENSIONS.has(ext) || file.endsWith(".map")) continue;

      const original = await readFile(file, "utf8");
      const next = original
        .replace(RE_ASSETS, `${basePath}$1`)
        .replace(RE_FAVICON, `${basePath}$1`)
        .replace(RE_DEMO, `${basePath}$1`)
        .replace(RE_BRAND, `${basePath}$1`);

      if (next !== original) {
        await writeFile(file, next, "utf8");
        rewritten += 1;
      }
    }
  }

  const indexFallbacks = await ensureDirectoryIndexes(clientDir);
  console.log(
    `[static-rewrite] prefixed ${rewritten} files under ${clientDir} with base "${basePath}", ensured ${indexFallbacks} directory index fallbacks`,
  );
}

main().catch((error) => {
  console.error("[static-rewrite] failed:", error);
  process.exit(1);
});
