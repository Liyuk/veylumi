// Veylumi V2 Screenshot Capture: serves apps/web/dist/client over /veylumi/ and captures 10 real desktop & mobile PNGs.
import { createServer } from "node:http";
import { mkdir, readFile, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const CLIENT_DIR = path.resolve("apps/web/dist/client");
const OUT_DIR = path.resolve("docs/screenshots");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

async function safeStat(target) {
  if (!target.startsWith(CLIENT_DIR)) return null;
  try {
    return await stat(target);
  } catch {
    return null;
  }
}

function startStaticServer() {
  return createServer(async (req, res) => {
    const reqUrl = new URL(req.url ?? "/", "http://127.0.0.1");
    const pathname = decodeURIComponent(reqUrl.pathname);
    if (!pathname.startsWith("/veylumi")) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const rel = pathname.slice("/veylumi".length) || "/";
    if (rel.endsWith("/")) {
      const idx = path.join(CLIENT_DIR, rel, "index.html");
      if ((await safeStat(idx))?.isFile()) {
        res.writeHead(200, { "content-type": MIME[".html"] });
        res.end(await readFile(idx));
        return;
      }
    }
    const exact = path.join(CLIENT_DIR, rel);
    const st = await safeStat(exact);
    if (st?.isFile()) {
      const ext = path.extname(exact).toLowerCase();
      res.writeHead(200, { "content-type": MIME[ext] ?? "application/octet-stream" });
      res.end(await readFile(exact));
      return;
    }
    if (st?.isDirectory()) {
      res.writeHead(301, { location: `/veylumi${rel}/` });
      res.end();
      return;
    }
    const html = path.join(CLIENT_DIR, `${rel}.html`);
    if ((await safeStat(html))?.isFile()) {
      res.writeHead(200, { "content-type": MIME[".html"] });
      res.end(await readFile(html));
      return;
    }
    res.writeHead(404);
    res.end("Not found");
  });
}

await mkdir(OUT_DIR, { recursive: true });
for (const file of await readdir(OUT_DIR)) {
  if (file.endsWith(".png")) {
    await rm(path.join(OUT_DIR, file), { force: true });
  }
}

const server = startStaticServer();
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const BASE = `http://127.0.0.1:${port}/veylumi/`;

const chromeExecutable = "/opt/google/chrome/chrome";
const launchOpts = { headless: true, args: ["--no-sandbox", "--disable-gpu"] };
try {
  await stat(chromeExecutable);
  launchOpts.executablePath = chromeExecutable;
} catch {
  // Use Playwright's bundled Chromium outside VM
}

const browser = await chromium.launch(launchOpts);

try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  async function snap(filename) {
    await page.waitForTimeout(450);
    const outPath = path.join(OUT_DIR, filename);
    await page.screenshot({ path: outPath, fullPage: false });
    console.log("captured:", filename);
  }

  // 1. L1 Homepage Hero
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.locator("[data-landing-hero]").waitFor({ state: "visible" });
  await snap("v2-01-home-hero.png");

  // 2. L2 1-Photo Guide
  await page.goto(`${BASE}how-it-works`, { waitUntil: "networkidle" });
  await snap("v2-02-how-it-works.png");

  // 3. L2 Dual-Market Catalog
  await page.goto(`${BASE}catalog`, { waitUntil: "networkidle" });
  await page.locator("[data-sku-card]").first().waitFor({ state: "visible" });
  await snap("v2-03-catalog.png");

  // 4. L2 Shade & Dupe Lab
  await page.goto(`${BASE}shade-lab`, { waitUntil: "networkidle" });
  await page.locator("[data-split-compare]").waitFor({ state: "visible" });
  await snap("v2-04-shade-lab.png");

  // 5. L3 fwee Pudding Pot PDP
  await page.goto(`${BASE}catalog/spu-fwee-pudding-pot`, { waitUntil: "networkidle" });
  await page.locator('[data-pdp-spu="spu-fwee-pudding-pot"]').waitFor({ state: "visible" });
  await snap("v2-05-pdp-fwee.png");

  // 6. L3 Korean Soft Mist Lookbook
  await page.goto(`${BASE}looks/korean-soft`, { waitUntil: "networkidle" });
  await snap("v2-06-look-korean.png");

  // 6b. L2 Tutorials Hub & Feature Matcher
  await page.goto(`${BASE}tutorials`, { waitUntil: "networkidle" });
  await page.locator("[data-feature-matcher]").waitFor({ state: "visible" });
  await page.locator('[data-feature-opt="eye:hooded"]').click();
  await snap("v2-12-tutorials-hub.png");

  // 6c. L3 Tutorial Lesson Breakdown
  await page.goto(`${BASE}tutorials/eye-shaping`, { waitUntil: "networkidle" });
  await page.locator('[data-tutorial-lesson="eye-shaping"]').waitFor({ state: "visible" });
  await snap("v2-13-tutorial-lesson.png");

  // 11. Programmatic Dupe Detail Page (AEO Summary + Table)
  await page.goto(`${BASE}dupes/spu-fwee-pudding-pot`, { waitUntil: "networkidle" });
  await page.locator("[data-aeo-summary]").waitFor({ state: "visible" });
  await snap("v2-11-dupes-fwee.png");

  // 7. Sign in & capture Atelier Workspace
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.locator("[data-open-auth]").click();
  await page.locator("[data-auth-submit]").click();
  await page.locator("[data-enter-workspace]").click();
  await page.waitForURL(/\/workspace/);
  await page.locator("[data-drape-strip]").waitFor({ state: "visible" });
  await snap("v2-07-workspace.png");

  // 8. Look Studio with 5-Zone Photo Upload, Teaching Plan & Vanity-First Products
  await page.locator('[data-nav-tab="studio"]').click();
  await page.getByRole("tab", { name: /上传正面自然光照/ }).click();
  await page.locator('input[type="file"]').setInputFiles(
    path.resolve("apps/web/public/demo/face-warm.jpeg"),
  );
  await page.locator("[data-studio-generate]").click();
  await page.locator("[data-active-look]").waitFor({ state: "visible" });
  await page.locator("[data-zone-analysis-card]").waitFor({ state: "visible" });
  await page.locator("[data-zone-analysis-card]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(2700);
  await snap("v2-08-studio.png");

  // 9. Mobile L1 Homepage (390x844)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE, { waitUntil: "networkidle" });
  await snap("v2-09-mobile-home.png");

  // 10. Mobile Atelier Workspace (390x844)
  await page.goto(`${BASE}workspace`, { waitUntil: "networkidle" });
  await page.locator("[data-drape-strip]").waitFor({ state: "visible" });
  await snap("v2-10-mobile-workspace.png");
} finally {
  await browser.close();
  server.close();
}
