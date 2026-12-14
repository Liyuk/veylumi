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

test("server-renders the V2 Veylumi Atelier shell without skeleton placeholders or /admin nav links", async () => {
  const response = await render("/");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<title>Veylumi — Personal Beauty (&amp;|&) Shade Intelligence<\/title>/i);
  assert.match(html, /CN ¥/);
  assert.match(html, /中文/);
  assert.doesNotMatch(html, /href="\/admin"/);
  assert.doesNotMatch(html, /Your site is taking shape|Building your site|sites-skeleton/);
});

test("isolated /admin route renders catalog health inspector cleanly", async () => {
  const response = await render("/admin");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Veylumi 内部数据巡检台|Total Real SKUs/);
});

test("keeps V2 component and feature boundaries clean", async () => {
  const [page, shell, ui, data] = await Promise.all([
    readFile(new URL("../apps/web/app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/Shell.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/ui.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/catalog-data.ts", import.meta.url), "utf8"),
  ]);
  assert.match(page, /from "\.\/components\/Shell"/);
  assert.match(page, /from "\.\/features\/atelier\/AtelierView"/);
  assert.match(page, /from "\.\/features\/studio\/LookStudioView"/);
  assert.match(page, /from "\.\/features\/catalog\/CatalogView"/);
  assert.match(page, /from "\.\/features\/my-space\/MySpaceView"/);
  assert.doesNotMatch(page, /<Theme[^>]*>[\s\S]*<Theme/);
  assert.match(shell, /v2-privacy-pill/);
  assert.match(ui, /export function ProductLikeButton/);
  assert.match(ui, /export function SuitabilityBadge/);
  assert.match(data, /export const spus/);
  assert.match(data, /export const products/);
  assert.match(data, /export const tutorials/);
});
