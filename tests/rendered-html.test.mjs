import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../apps/web/dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${path}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the L1 Veylumi editorial landing page without skeleton placeholders or /admin links", async () => {
  const response = await render("/");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<title>Veylumi — Personal Beauty (&amp;|&) Shade Intelligence<\/title>/i);
  assert.match(html, /data-landing-hero/);
  assert.match(html, /data-veylumi-logo/);
  assert.match(html, /favicon\.svg/);
  assert.match(html, /favicon-32x32\.png/);
  assert.match(html, /apple-touch-icon\.png/);
  assert.match(html, /hero-portrait\.jpg/);
  assert.match(html, /data-open-auth/);
  assert.match(html, /CN ¥/);
  assert.match(html, /中文/);
  assert.doesNotMatch(html, /href="\/admin"/);
  assert.doesNotMatch(html, /Your site is taking shape|Building your site|sites-skeleton/);

  const faviconSvg = await readFile(new URL("../apps/web/public/favicon.svg", import.meta.url), "utf8");
  assert.doesNotMatch(faviconSvg, /#0C79D8/i);
  assert.match(faviconSvg, /#D67393/i);
});

const catalog = JSON.parse(
  await readFile(new URL("../packages/catalog/catalog.json", import.meta.url), "utf8"),
);
const beautySpuCount = catalog.spus.filter((spu) => spu.domain === "beauty").length;

test("server-renders L2 and L3 static routes cleanly with zero /admin nav leaks", async () => {
  const routeChecks = [
    ["/tutorials", /data-tutorials-hub[\s\S]*data-feature-matcher[\s\S]*data-creator-collection/],
    ["/tutorials/eye-shaping", /data-tutorial-lesson="eye-shaping"[\s\S]*data-zone-adaptations/],
    ["/how-it-works", /1-PHOTO WORKFLOW GUIDE|guide-one-photo\.jpg/],
    ["/catalog", /VERIFIED DUAL-MARKET SPUS|data-catalog-tab="beauty"/],
    ["/shade-lab", /CIELAB ΔE COLOR SCIENCE[\s\S]*data-split-compare[\s\S]*data-swatch-lab-card|data-swatch-lab-card[\s\S]*data-split-compare/],
    ["/dupes", new RegExp(`${beautySpuCount} 个彩妆系列|${beautySpuCount} BEAUTY LINES|m2-dupe-hub-grid`)],
    ["/privacy", /TRUST (&amp;|&) ANTI-HALLUCINATION|data-clear-all-btn/],
    ["/workspace", /data-drape-strip|v2-sidebar/],
    ["/studio", /data-studio-generate|v2-sidebar/],
    ["/catalog/spu-rare-soft-pinch-blush", /data-pdp-spu="spu-rare-soft-pinch-blush"|Soft Pinch/],
    ["/dupes/spu-fwee-pudding-pot", /data-aeo-summary/],
    ["/looks/korean-soft", /韩系温柔清冷|Korean Soft/],
  ];

  for (const [routePath, expectedPattern] of routeChecks) {
    const response = await render(routePath);
    assert.equal(response.status, 200, `Expected 200 for ${routePath}, got ${response.status}`);
    const html = await response.text();
    assert.match(html, expectedPattern, `Missing expected content on ${routePath}`);
    assert.doesNotMatch(html, /href="\/admin"/, `Leaked /admin link on ${routePath}`);
  }
});

test("isolated /admin route renders catalog health inspector cleanly", async () => {
  const response = await render("/admin");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Veylumi 内部数据巡检台|Total Real SKUs/);
});

test("keeps V2 L1/L2/L3 component and feature boundaries clean", async () => {
  const [page, workbench, shell, ui, data] = await Promise.all([
    readFile(new URL("../apps/web/app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/WorkbenchClient.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/Shell.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/ui.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/catalog-data.ts", import.meta.url), "utf8"),
  ]);
  assert.match(page, /from "\.\/components\/SiteHeader"/);
  assert.match(page, /from "\.\/components\/SiteFooter"/);
  assert.match(page, /from "\.\/components\/AuthModal"/);
  assert.match(page, /from "\.\/components\/ProductDetailDrawer"/);
  assert.match(page, /from "\.\/features\/landing\/LandingHomeView"/);
  assert.doesNotMatch(page, /<Theme[^>]*>[\s\S]*<Theme/);

  assert.match(workbench, /from "\.\/Shell"/);
  assert.match(workbench, /from "\.\.\/features\/atelier\/AtelierView"/);
  assert.match(workbench, /from "\.\.\/features\/studio\/LookStudioView"/);
  assert.match(workbench, /from "\.\.\/features\/catalog\/CatalogView"/);
  assert.match(workbench, /from "\.\.\/features\/my-space\/MySpaceView"/);

  assert.match(shell, /v2-privacy-pill/);
  assert.match(ui, /export function ProductLikeButton/);
  assert.match(ui, /export function SuitabilityBadge/);
  assert.match(data, /export const spus/);
  assert.match(data, /export const products/);
  assert.match(data, /export const tutorials/);
});
