import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SERVER_DIST_ENTRY = path.resolve("apps/web/dist/server/index.js");

function parseJsonLdScripts(html) {
  const matches = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  const parsed = [];
  for (const match of matches) {
    const json = JSON.parse(match[1].replace(/\\u003c/g, "<"));
    if (Array.isArray(json)) {
      parsed.push(...json);
    } else {
      parsed.push(json);
    }
  }
  return parsed;
}

async function renderRouteHtml(routePath) {
  const { default: handler } = await import(`${pathToFileURL(SERVER_DIST_ENTRY).href}?t=${Date.now()}`);
  const response = await handler.fetch(new Request(`http://127.0.0.1:3000${routePath}`));
  assert.equal(response.status, 200, `Expected 200 for ${routePath}`);
  return response.text();
}

test("SEO/GEO/AEO generated files in apps/web/public are valid and complete", async () => {
  const [catalogRaw, curriculumRaw, robotsTxt, sitemapXml, llmsTxt, llmsFullTxt] = await Promise.all([
    readFile(path.resolve("packages/catalog/catalog.json"), "utf8"),
    readFile(path.resolve("packages/catalog/tutorials-curriculum.json"), "utf8"),
    readFile(path.resolve("apps/web/public/robots.txt"), "utf8"),
    readFile(path.resolve("apps/web/public/sitemap.xml"), "utf8"),
    readFile(path.resolve("apps/web/public/llms.txt"), "utf8"),
    readFile(path.resolve("apps/web/public/llms-full.txt"), "utf8"),
  ]);

  const catalog = JSON.parse(catalogRaw);
  const curriculum = JSON.parse(curriculumRaw);
  const beautySpus = catalog.spus.filter((spu) => spu.domain === "beauty");

  // robots.txt checks
  assert.match(robotsTxt, /Disallow:\s*\/admin/i);
  assert.match(robotsTxt, /Disallow:\s*\/workspace/i);
  assert.match(robotsTxt, /Disallow:\s*\/studio/i);
  assert.match(robotsTxt, /User-agent:\s*OAI-SearchBot/i);
  assert.match(robotsTxt, /User-agent:\s*GPTBot/i);
  assert.match(robotsTxt, /User-agent:\s*ClaudeBot/i);
  assert.match(robotsTxt, /User-agent:\s*PerplexityBot/i);
  assert.match(robotsTxt, /Sitemap:\s*https:\/\/liyuk\.github\.io\/veylumi\/sitemap\.xml/);

  // sitemap.xml checks (dynamic public URL count: 7 static + 5 looks + 8 tutorials + all SPUs + beauty dupes, zero private URLs)
  const locs = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  const expectedSitemapCount =
    7 + 5 + curriculum.lessons.length + catalog.spus.length + beautySpus.length;
  assert.equal(locs.length, expectedSitemapCount, `Expected ${expectedSitemapCount} public URLs in sitemap.xml, got ${locs.length}`);
  assert.ok(locs.includes("https://liyuk.github.io/veylumi/"));
  assert.ok(locs.includes("https://liyuk.github.io/veylumi/tutorials"));
  assert.ok(locs.includes("https://liyuk.github.io/veylumi/tutorials/eye-shaping"));
  assert.ok(locs.includes("https://liyuk.github.io/veylumi/dupes"));
  assert.ok(locs.includes("https://liyuk.github.io/veylumi/dupes/spu-fwee-pudding-pot"));
  assert.ok(locs.includes("https://liyuk.github.io/veylumi/catalog/spu-fwee-pudding-pot"));
  assert.ok(locs.includes("https://liyuk.github.io/veylumi/catalog/spu-gorjana-solitaire-studs"));
  assert.ok(locs.includes("https://liyuk.github.io/veylumi/looks/korean-soft"));
  for (const loc of locs) {
    assert.ok(!/\/(admin|workspace|studio)(\/|$)/.test(loc), `Private URL leaked in sitemap: ${loc}`);
  }

  // llms.txt & llms-full.txt checks
  assert.match(llmsTxt, /llms-full\.txt/);
  assert.match(llmsTxt, /https:\/\/liyuk\.github\.io\/veylumi\/tutorials/);
  assert.match(llmsTxt, /https:\/\/liyuk\.github\.io\/veylumi\/dupes/);
  assert.ok(llmsFullTxt.includes("/tutorials/eye-shaping"), "llms-full.txt missing tutorial URL");
  for (const spu of beautySpus) {
    assert.ok(llmsFullTxt.includes(`/dupes/${spu.spuId}`), `llms-full.txt missing dupe URL for ${spu.spuId}`);
  }
  assert.ok(!llmsFullTxt.includes("/admin"), "llms-full.txt leaked /admin");
  assert.ok(!llmsFullTxt.includes("/workspace"), "llms-full.txt leaked /workspace");
  assert.ok(!llmsFullTxt.includes("/studio"), "llms-full.txt leaked /studio");
});

test("SSR metadata, canonical URLs, JSON-LD graphs, and visible FAQs across public & private routes", async () => {
  await access(SERVER_DIST_ENTRY);

  // 1. Home /
  const homeHtml = await renderRouteHtml("/");
  assert.match(homeHtml, /<title>Veylumi — Personal Beauty (&amp;|&) Shade Intelligence<\/title>/);
  assert.match(homeHtml, /<link rel="canonical" href="https:\/\/liyuk\.github\.io\/veylumi\/"\/?>/);
  assert.match(homeHtml, /property="og:title"/);
  assert.match(homeHtml, /data-home-faq/);
  assert.match(homeHtml, /data-aeo-faq/);
  const homeSchemas = parseJsonLdScripts(homeHtml);
  const homeTypes = new Set(homeSchemas.map((s) => s["@type"]));
  for (const requiredType of ["Organization", "WebSite", "SoftwareApplication", "FAQPage"]) {
    assert.ok(homeTypes.has(requiredType), `Home missing JSON-LD @type=${requiredType}`);
  }

  // 2. Public L2 routes have distinct canonical & titles + schemas
  for (const route of ["/tutorials", "/how-it-works", "/catalog", "/shade-lab", "/dupes", "/privacy"]) {
    const html = await renderRouteHtml(route);
    assert.match(
      html,
      new RegExp(`<link rel="canonical" href="https:\\/\\/liyuk\\.github\\.io\\/veylumi${route.replace("/", "\\/")}"\\s*\\/?>`),
      `Missing canonical for ${route}`,
    );
    const schemas = parseJsonLdScripts(html);
    assert.ok(
      schemas.some((s) => s["@type"] === "BreadcrumbList"),
      `Missing BreadcrumbList JSON-LD on ${route}`,
    );
  }

  // 3. L3 Product Page /catalog/spu-fwee-pudding-pot & v2.4 MECE accent PDP
  const spuHtml = await renderRouteHtml("/catalog/spu-fwee-pudding-pot");
  assert.match(spuHtml, /<title>fwee.*Pudding Pot.*\| Veylumi<\/title>/);
  assert.match(
    spuHtml,
    /<link rel="canonical" href="https:\/\/liyuk\.github\.io\/veylumi\/catalog\/spu-fwee-pudding-pot"\/?>/,
  );
  assert.match(spuHtml, /data-aeo-faq/);
  const spuSchemas = parseJsonLdScripts(spuHtml);
  assert.ok(spuSchemas.some((s) => s["@type"] === "ProductGroup"), "Missing ProductGroup schema");
  assert.ok(spuSchemas.some((s) => s["@type"] === "FAQPage"), "Missing FAQPage schema on SPU page");
  assert.ok(spuSchemas.some((s) => s["@type"] === "BreadcrumbList"), "Missing BreadcrumbList on SPU page");

  const accentHtml = await renderRouteHtml("/catalog/spu-gorjana-solitaire-studs");
  assert.match(accentHtml, /Lennox/i);
  assert.match(accentHtml, /data-aeo-faq/);
  const accentSchemas = parseJsonLdScripts(accentHtml);
  assert.ok(accentSchemas.some((s) => s["@type"] === "ProductGroup"), "Missing ProductGroup schema on accent PDP");

  // 4. L3 Lookbook /looks/korean-soft
  const lookHtml = await renderRouteHtml("/looks/korean-soft");
  assert.match(lookHtml, /<title>.*清冷韩系柔雾.*\| Veylumi<\/title>/);
  assert.match(lookHtml, /data-aeo-faq/);
  const lookSchemas = parseJsonLdScripts(lookHtml);
  assert.ok(lookSchemas.some((s) => s["@type"] === "HowTo"), "Missing HowTo schema");
  assert.ok(lookSchemas.some((s) => s["@type"] === "FAQPage"), "Missing FAQPage schema on look page");

  // 4b. L2/L3 Teaching Curriculum /tutorials & /tutorials/eye-shaping
  const tutHubHtml = await renderRouteHtml("/tutorials");
  assert.match(tutHubHtml, /data-tutorials-hub/);
  assert.match(tutHubHtml, /data-aeo-faq/);
  const tutHubSchemas = parseJsonLdScripts(tutHubHtml);
  assert.ok(tutHubSchemas.some((s) => s["@type"] === "ItemList"), "Missing ItemList schema on /tutorials");
  assert.ok(tutHubSchemas.some((s) => s["@type"] === "FAQPage"), "Missing FAQPage schema on /tutorials");

  const lessonHtml = await renderRouteHtml("/tutorials/eye-shaping");
  assert.match(lessonHtml, /data-tutorial-lesson="eye-shaping"/);
  assert.match(lessonHtml, /data-aeo-faq/);
  const lessonSchemas = parseJsonLdScripts(lessonHtml);
  assert.ok(lessonSchemas.some((s) => s["@type"] === "HowTo"), "Missing HowTo schema on lesson page");
  assert.ok(lessonSchemas.some((s) => s["@type"] === "BreadcrumbList"), "Missing BreadcrumbList on lesson page");
  assert.ok(lessonSchemas.some((s) => s["@type"] === "FAQPage"), "Missing FAQPage schema on lesson page");

  // 5. Programmatic Dupe Detail Pages (existing & newly added v2.3.0 / v2.4.0 SPUs)
  const dupeHtml = await renderRouteHtml("/dupes/spu-fwee-pudding-pot");
  assert.match(dupeHtml, /<title>fwee.*平替.*\| Veylumi<\/title>/);
  assert.match(
    dupeHtml,
    /<link rel="canonical" href="https:\/\/liyuk\.github\.io\/veylumi\/dupes\/spu-fwee-pudding-pot"\/?>/,
  );
  assert.match(dupeHtml, /data-aeo-summary/);
  assert.match(dupeHtml, /<table class="m2-dupe-table"/);
  assert.match(dupeHtml, /data-aeo-faq/);
  const dupeSchemas = parseJsonLdScripts(dupeHtml);
  assert.ok(dupeSchemas.some((s) => s["@type"] === "ItemList"), "Missing ItemList schema on dupe page");
  assert.ok(dupeSchemas.some((s) => s["@type"] === "FAQPage"), "Missing FAQPage schema on dupe page");

  for (const newDupeRoute of [
    "/dupes/spu-dior-lip-maximizer",
    "/dupes/spu-ud-moondust",
    "/dupes/spu-3ce-face-blush",
    "/dupes/spu-dior-rosy-glow",
    "/dupes/spu-ysl-loveshine-lip",
    "/dupes/spu-ud-all-nighter-spray",
  ]) {
    const html = await renderRouteHtml(newDupeRoute);
    assert.match(html, /data-aeo-summary/, `Missing data-aeo-summary on ${newDupeRoute}`);
    assert.match(html, /<table class="m2-dupe-table"/, `Missing dupe table on ${newDupeRoute}`);
  }

  // 6. Private/interactive routes are noindex
  for (const privateRoute of ["/admin", "/workspace", "/studio"]) {
    const html = await renderRouteHtml(privateRoute);
    assert.match(html, /name="robots"\s+content="noindex/i, `Missing noindex directive on ${privateRoute}`);
  }
});
