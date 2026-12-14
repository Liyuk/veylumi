import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { BRAND_MANIFEST, SPU_SEEDS } from "./sources.mjs";
import { V24_SHOPIFY_BEAUTY_SEEDS } from "./seeds-v24-beauty.mjs";
import { V24_SHOPIFY_ACCENT_SEEDS } from "./seeds-v24-accents.mjs";

const USER_AGENT = "VeylumiCatalogSync/2.0 (+https://liyuk.github.io/veylumi/)";
const ALL_SHOPIFY_SEEDS = [...SPU_SEEDS, ...V24_SHOPIFY_BEAUTY_SEEDS, ...V24_SHOPIFY_ACCENT_SEEDS];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(url, retries = 2) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { "user-agent": USER_AGENT, accept: "application/json" },
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} from ${url}`);
      }
      return response.json();
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await sleep(500 * (attempt + 1));
      }
    }
  }
  throw lastError;
}

async function fetchStoreCatalog(brandKey, storeUrl) {
  const page1 = await fetchJson(`${storeUrl}/products.json?limit=250`);
  const products = Array.isArray(page1?.products) ? [...page1.products] : [];
  if (products.length >= 250) {
    try {
      const page2 = await fetchJson(`${storeUrl}/products.json?limit=250&page=2`);
      if (Array.isArray(page2?.products)) {
        products.push(...page2.products);
      }
    } catch {
      // Optional page 2
    }
  }
  return new Map(products.map((item) => [item.handle, item]));
}

function normalizeVariantMatch(variants, needle) {
  const target = needle.trim().toLowerCase();
  if (target === "__first__") {
    return variants[0] ?? null;
  }
  if (variants.length === 1 && target === "default title") {
    return variants[0];
  }
  return (
    variants.find((variant) => String(variant.title ?? "").trim().toLowerCase() === target) ??
    variants.find((variant) => String(variant.title ?? "").trim().toLowerCase().includes(target)) ??
    null
  );
}

async function main() {
  const onlyMissing = process.argv.includes("--only-missing");
  const outputPath = path.resolve("packages/catalog/raw-snapshot.json");
  const existingMap = new Map();

  if (onlyMissing) {
    try {
      const prev = JSON.parse(await readFile(outputPath, "utf8"));
      for (const item of prev.items ?? []) {
        existingMap.set(item.spuId, item);
      }
      console.log(`[catalog:fetch] --only-missing loaded ${existingMap.size} cached SPUs`);
    } catch {
      console.log("[catalog:fetch] no prior snapshot found; performing full fetch");
    }
  }

  const fetchedAt = new Date().toISOString();
  const seedsToFetch = ALL_SHOPIFY_SEEDS.filter((seed) => !existingMap.has(seed.spuId));
  const bulkStores = new Map();
  for (const seed of seedsToFetch) {
    const brand = BRAND_MANIFEST[seed.brandKey];
    const seedStoreUrl = seed.storeUrl ?? brand.storeUrl;
    if (brand.fetchMode === "single" || seed.storeUrl) continue;
    if (!bulkStores.has(seedStoreUrl)) {
      bulkStores.set(seedStoreUrl, brand.brand);
    }
  }

  const storeMaps = new Map();
  const bulkEntries = [...bulkStores.entries()];
  for (let i = 0; i < bulkEntries.length; i += 6) {
    const chunk = bulkEntries.slice(i, i + 6);
    await Promise.all(
      chunk.map(async ([storeUrl, brandLabel]) => {
        const map = await fetchStoreCatalog(brandLabel, storeUrl);
        storeMaps.set(storeUrl, map);
        console.log(`[catalog:fetch] ${brandLabel} (${storeUrl}): loaded ${map.size} live products`);
      }),
    );
  }

  const itemsBySpu = new Map(existingMap);
  const warnings = [];

  for (const seed of seedsToFetch) {
    const brand = BRAND_MANIFEST[seed.brandKey];
    const seedStoreUrl = seed.storeUrl ?? brand.storeUrl;
    const priceScale = seed.priceScale ?? brand.priceScale ?? 1;
    const storeMap = storeMaps.get(seedStoreUrl);
    let rawProduct = storeMap?.get(seed.handle) ?? null;

    if (!rawProduct) {
      try {
        await sleep(50);
        const single = await fetchJson(`${seedStoreUrl}/products/${seed.handle}.json`);
        rawProduct = single?.product ?? null;
      } catch (error) {
        warnings.push(`Missing product ${seed.brandKey}/${seed.handle}: ${error.message}`);
        continue;
      }
    }

    if (!rawProduct) {
      warnings.push(`Product not found: ${seed.brandKey}/${seed.handle}`);
      continue;
    }

    const productImages = Array.isArray(rawProduct.images) ? rawProduct.images : [];
    const fallbackImage = rawProduct.image?.src ?? productImages[0]?.src ?? null;
    const rawVariants = Array.isArray(rawProduct.variants) ? rawProduct.variants : [];
    const matchedVariants = [];

    for (const vSeed of seed.variants) {
      const found = normalizeVariantMatch(rawVariants, vSeed.match);
      if (!found) {
        warnings.push(`Missing variant "${vSeed.match}" on ${seed.brandKey}/${seed.handle}`);
        continue;
      }
      const imageFromVariant =
        found.featured_image?.src ??
        productImages.find((img) => Array.isArray(img.variant_ids) && img.variant_ids.includes(found.id))?.src ??
        fallbackImage;

      matchedVariants.push({
        match: vSeed.match,
        externalVariantId: String(found.id),
        externalSku: found.sku ? String(found.sku) : null,
        variantTitle: String(found.title ?? vSeed.match),
        priceUsd: Number((Number(found.price ?? 0) * priceScale).toFixed(2)),
        available: found.available !== false,
        imageUrl: imageFromVariant ? String(imageFromVariant).split("?")[0] : null,
      });
    }

    itemsBySpu.set(seed.spuId, {
      spuId: seed.spuId,
      brandKey: seed.brandKey,
      handle: seed.handle,
      titleEn: String(rawProduct.title ?? seed.nameZh),
      productUrl: `${seedStoreUrl}/products/${seed.handle}`,
      imageUrl: fallbackImage ? String(fallbackImage).split("?")[0] : null,
      fetchedAt,
      variants: matchedVariants,
    });
  }

  const items = ALL_SHOPIFY_SEEDS.map((seed) => itemsBySpu.get(seed.spuId)).filter(Boolean);
  const totalVariants = items.reduce((sum, item) => sum + item.variants.length, 0);
  if (warnings.length) {
    console.warn(`[catalog:fetch] warnings (${warnings.length}):\n  - ${warnings.join("\n  - ")}`);
  }
  if (totalVariants < 70) {
    throw new Error(`Expected >= 70 fetched variants, got ${totalVariants}`);
  }

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(
    outputPath,
    JSON.stringify(
      {
        fetchedAt,
        storeCount: new Set(items.map((item) => item.brandKey)).size,
        spuCount: items.length,
        skuCount: totalVariants,
        items,
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );
  console.log(`[catalog:fetch] wrote ${items.length} SPUs / ${totalVariants} real variants to ${outputPath}`);
}

main().catch((error) => {
  console.error("[catalog:fetch] failed:", error);
  process.exit(1);
});
