import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

const BEAUTY_CATEGORIES = ["primer", "concealer", "base", "powder", "contour", "brow", "eye", "blush", "lip"];
const ACCENT_CATEGORIES = ["earring", "necklace", "hairwear", "eyewear", "bag"];

async function verifyLinks(products) {
  const sample = [];
  const seenHosts = new Set();
  for (const product of products) {
    try {
      const host = new URL(product.url).hostname;
      if (!seenHosts.has(host)) {
        seenHosts.add(host);
        sample.push(product);
      }
    } catch {
      throw new Error(`Invalid URL on SKU ${product.skuCode}: ${product.url}`);
    }
  }
  const results = await Promise.all(
    sample.map(async (sku) => {
      try {
        const res = await fetch(sku.url, {
          method: "GET",
          headers: { "user-agent": "Mozilla/5.0" },
          signal: AbortSignal.timeout(10000),
        });
        return { brand: sku.brand, url: sku.url, status: res.status };
      } catch (error) {
        return { brand: sku.brand, url: sku.url, status: 0, error: error.message };
      }
    }),
  );
  for (const item of results) {
    assert.ok(item.status >= 200 && item.status < 400, `Link check failed for ${item.brand} (${item.url}): status=${item.status}`);
    console.log(`[catalog:verify] live link OK (${item.status}) ${item.brand}: ${item.url}`);
  }
}

async function main() {
  const catalogPath = path.resolve("packages/catalog/catalog.json");
  const reportPath = path.resolve("packages/catalog/health-report.json");
  const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
  const report = JSON.parse(await readFile(reportPath, "utf8"));

  assert.equal(catalog.schemaVersion, 2, "schemaVersion must be 2");
  assert.ok(Array.isArray(catalog.spus) && catalog.spus.length >= 20, "expected >= 20 SPUs");
  assert.ok(Array.isArray(catalog.products) && catalog.products.length >= 70, `expected >= 70 SKUs, got ${catalog.products?.length}`);
  assert.ok(Array.isArray(catalog.tutorials) && catalog.tutorials.length >= 12, "expected >= 12 tutorials");

  const spuSet = new Set(catalog.spus.map((s) => s.spuId));
  const idSet = new Set();
  const skuCodeSet = new Set();

  for (const cat of [...BEAUTY_CATEGORIES, ...ACCENT_CATEGORIES]) {
    const count = catalog.products.filter((p) => p.categoryId === cat).length;
    assert.ok(count >= 1, `category "${cat}" has 0 SKUs`);
  }

  for (const sku of catalog.products) {
    assert.ok(Number.isInteger(sku.id) && sku.id > 0, `invalid SKU id: ${sku.id}`);
    assert.ok(!idSet.has(sku.id), `duplicate SKU id: ${sku.id}`);
    idSet.add(sku.id);

    assert.ok(sku.skuCode && !skuCodeSet.has(sku.skuCode), `invalid/duplicate skuCode: ${sku.skuCode}`);
    skuCodeSet.add(sku.skuCode);

    assert.ok(spuSet.has(sku.spuId), `unknown spuId "${sku.spuId}" on SKU ${sku.skuCode}`);
    assert.ok(typeof sku.subCategory === "string" && sku.subCategory.length > 0, `missing subCategory on ${sku.skuCode}`);
    assert.ok(typeof sku.imageUrl === "string" && /^https?:\/\//.test(sku.imageUrl), `missing official imageUrl on ${sku.skuCode}`);
    assert.match(sku.color, /^#[0-9a-fA-F]{6}$/, `invalid hex color on ${sku.skuCode}: ${sku.color}`);
    assert.ok(
      sku.colorLab &&
        Number.isFinite(sku.colorLab.l) &&
        Number.isFinite(sku.colorLab.a) &&
        Number.isFinite(sku.colorLab.b),
      `invalid colorLab on ${sku.skuCode}`,
    );

    const cnOffer = sku.offers?.find((o) => o.market === "CN");
    const usOffer = sku.offers?.find((o) => o.market === "US");
    assert.ok(cnOffer && cnOffer.currency === "CNY" && cnOffer.priceAmount > 0, `missing/invalid CN offer on ${sku.skuCode}`);
    assert.ok(usOffer && usOffer.currency === "USD" && usOffer.priceAmount > 0, `missing/invalid US offer on ${sku.skuCode}`);
    assert.match(usOffer.url, /^https:\/\//, `invalid US offer url on ${sku.skuCode}`);
    assert.match(cnOffer.url, /^https:\/\//, `invalid CN offer url on ${sku.skuCode}`);
    assert.ok(usOffer.verifiedAt && cnOffer.verifiedAt, `missing verifiedAt on ${sku.skuCode}`);
  }

  const blush1 = catalog.products.find((p) => p.id === 1);
  assert.equal(blush1?.categoryId, "blush", "id 1 must remain Rare Beauty Hope blush");
  assert.equal(report.totalSkus, catalog.products.length, "health-report totalSkus mismatch");
  assert.equal(report.totalSpus, catalog.spus.length, "health-report totalSpus mismatch");

  if (process.argv.includes("--check-links")) {
    await verifyLinks(catalog.products);
  }

  console.log(
    `[catalog:verify] PASSED: ${catalog.spus.length} SPUs, ${catalog.products.length} SKUs across ${Object.keys(report.byCategory).length} categories, ${catalog.tutorials.length} tutorials`,
  );
}

main().catch((error) => {
  console.error("[catalog:verify] failed:", error);
  process.exit(1);
});
