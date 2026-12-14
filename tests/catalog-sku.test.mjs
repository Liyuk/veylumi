import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const catalog = JSON.parse(
  await readFile(new URL("../packages/catalog/catalog.json", import.meta.url), "utf8"),
);
const health = JSON.parse(
  await readFile(new URL("../packages/catalog/health-report.json", import.meta.url), "utf8"),
);

test("catalog schema v2 contains 213 SPUs and 477 real SKUs across 14 MECE categories", () => {
  assert.equal(catalog.schemaVersion, 2);
  assert.equal(catalog.spus.length, 213);
  assert.equal(catalog.products.length, 477);
  assert.equal(health.totalBrands, 68);
  assert.equal(health.totalSpus, 213);
  assert.equal(health.totalSkus, 477);
  assert.equal(health.totalTutorials, 16);

  const beautyCategories = ["primer", "concealer", "base", "powder", "contour", "brow", "eye", "blush", "lip"];
  const accentCategories = ["earring", "necklace", "hairwear", "eyewear", "bag"];
  for (const cat of [...beautyCategories, ...accentCategories]) {
    assert.ok((health.byCategory[cat] ?? 0) > 0, `expected SKUs in category ${cat}`);
  }
  assert.equal(health.byCategory.jewelry ?? 0, 0, "legacy jewelry category must be removed");

  for (const subCat of [
    "tinted-moisturizer",
    "loose-powder",
    "pressed-powder",
    "setting-spray",
    "lip-balm",
    "eyeliner",
    "mascara",
    "lash-primer",
    "single-glitter",
    "highlighter",
    "ear-stud",
    "ear-hoop",
    "ear-drop",
    "collarbone-chain",
    "pendant-necklace",
    "choker-collar",
    "headband",
    "hair-clip",
    "hair-tie",
    "optical-frame",
    "sunglasses",
    "tote-bag",
    "shoulder-bag",
  ]) {
    assert.ok((health.bySubCategory?.[subCat] ?? 0) > 0, `expected SKUs in subCategory ${subCat}`);
  }

  assert.ok((health.byProvider?.["shopify-official-json"] ?? 0) > 0, "expected shopify-official-json provider SKUs");
  assert.ok(
    (health.byProvider?.["curated-official-verified"] ?? 0) > 0,
    "expected curated-official-verified provider SKUs",
  );
});

test("catalog preserves Rare Beauty Hope id 1 and legacy milestone SKU IDs 99, 112, 133, 171, 191", () => {
  const hero = catalog.products.find((p) => p.id === 1);
  assert.ok(hero, "id: 1 must exist");
  assert.equal(hero.brand, "Rare Beauty");
  assert.match(hero.shade, /Hope/i);
  assert.equal(hero.categoryId, "blush");

  assert.equal(catalog.products.find((p) => p.id === 99)?.spuId, "spu-fwee-pudding-pot");
  assert.equal(catalog.products.find((p) => p.id === 112)?.spuId, "spu-romand-juicy-tint");
  assert.equal(catalog.products.find((p) => p.id === 133)?.spuId, "spu-tirtir-glow-cushion");
  assert.equal(catalog.products.find((p) => p.id === 171)?.spuId, "spu-dior-lip-maximizer");
  assert.equal(catalog.products.find((p) => p.id === 191)?.spuId, "spu-suqqu-brow");
});

test("every SKU carries valid CIELAB coordinates, subCategory, dual CN/US offers, and official images", () => {
  for (const sku of catalog.products) {
    assert.equal(typeof sku.skuCode, "string");
    assert.ok(sku.skuCode.length > 0);
    assert.equal(typeof sku.subCategory, "string", `missing subCategory on SKU ${sku.id}`);
    assert.ok(sku.subCategory.length > 0, `empty subCategory on SKU ${sku.id}`);
    assert.ok(sku.colorLab && Number.isFinite(sku.colorLab.l) && Number.isFinite(sku.colorLab.a) && Number.isFinite(sku.colorLab.b));
    assert.ok(/^#[0-9a-f]{6}$/i.test(sku.color), `invalid hex for ${sku.id}: ${sku.color}`);
    assert.ok(typeof sku.imageUrl === "string" && sku.imageUrl.startsWith("https://"), `expected official image URL on ${sku.id}`);

    const cnOffer = sku.offers.find((o) => o.market === "CN");
    const usOffer = sku.offers.find((o) => o.market === "US");
    assert.ok(cnOffer, `missing CN offer for SKU ${sku.id}`);
    assert.ok(usOffer, `missing US offer for SKU ${sku.id}`);
    assert.ok(cnOffer.verifiedAt && usOffer.verifiedAt);
    assert.ok(["local-official", "cross-border"].includes(cnOffer.availability));
    assert.ok(["local-official", "cross-border"].includes(usOffer.availability));
  }
});
