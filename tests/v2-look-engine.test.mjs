import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";

const catalog = JSON.parse(
  await readFile(new URL("../packages/catalog/catalog.json", import.meta.url), "utf8"),
);

async function loadDomain() {
  const result = await build({
    entryPoints: [path.resolve("packages/domain/index.ts")],
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
  });
  const code = result.outputFiles[0].text;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code, "utf8").toString("base64")}`;
  return import(dataUrl);
}

const domain = await loadDomain();
const skus = catalog.products;
const warmDna = {
  undertone: "warm",
  skinProfile: "combination",
  shadeDepth: 3,
  faceShape: "椭圆偏长",
  styleAnchor: "editorial-commute",
  budgetTier: "all",
  market: "CN",
  preferredOrigin: "全部品牌",
  defaultTopColor: "oatmeal",
  anchorProductIds: [1],
};

test("color-science calculates zero deltaE for identical shades and separates warm vs cool hues", () => {
  const labWarm = domain.hexToLab("#d78b78");
  const labCool = domain.hexToLab("#c8729a");
  assert.equal(domain.deltaE76(labWarm, labWarm), 0);
  assert.equal(domain.colorSimilarityScore(labWarm, labWarm), 99);
  assert.ok(domain.deltaE76(labWarm, labCool) > 10);
  const diffNote = domain.describeColorDifference(labWarm, labCool, "en-US");
  assert.equal(typeof diffNote, "string");
  assert.ok(diffNote.length > 0);
});

test("evaluateSkuSuitability scores market channels, negative vanity penalties, and similar owned items", () => {
  const hopeSku = skus.find((s) => s.id === 1);
  const localCnBlush = skus.find((s) => s.categoryId === "blush" && s.offers.some((o) => o.market === "CN" && o.availability === "local-official"));
  assert.ok(hopeSku && localCnBlush);

  const normalEval = domain.evaluateSkuSuitability(hopeSku, { ...warmDna, market: "US" }, {}, [], skus, "en-US");
  assert.equal(normalEval.offer.market, "US");
  assert.ok(normalEval.score >= 80);

  const dudEval = domain.evaluateSkuSuitability(
    hopeSku,
    { ...warmDna, market: "CN" },
    { [hopeSku.id]: "too-yellow" },
    [{ id: "fb1", userId: "u", analysisId: "a", productId: hopeSku.id, kind: "too-yellow", note: "", createdAt: new Date().toISOString() }],
    skus,
    "en-US",
  );
  assert.ok(dudEval.score < normalEval.score - 20);
  assert.ok(dudEval.negativeHint && dudEval.negativeHint.length > 0);

  const ownedAlt = domain.evaluateSkuSuitability(
    localCnBlush,
    { ...warmDna, market: "CN" },
    { [hopeSku.id]: "holy-grail" },
    [],
    skus,
    "en-US",
  );
  assert.equal(ownedAlt.offer.availability, "local-official");
  if (localCnBlush.id !== hopeSku.id) {
    assert.ok(ownedAlt.similarOwnedSkuId === null || Number.isInteger(ownedAlt.similarOwnedSkuId));
  }
});

test("findShadeAlternatives supports localOnly market filtering and cross-brand ΔE sorting", () => {
  const hopeSku = skus.find((s) => s.id === 1);
  const localOnlyDupes = domain.findShadeAlternatives(hopeSku, skus, { ...warmDna, market: "CN" }, {
    localOnly: true,
    crossBrandOnly: true,
    limit: 5,
    locale: "zh-CN",
  });
  for (const dupe of localOnlyDupes) {
    assert.equal(dupe.isLocalOfficial, true);
    assert.notEqual(dupe.sku.spuId, hopeSku.spuId);
    assert.equal(dupe.sku.categoryId, hopeSku.categoryId);
  }
});

test("compareTwoShades evaluates zero-gap split metrics and suitability", () => {
  const beauty = skus.filter((s) => s.domain === "beauty");
  const comp = domain.compareTwoShades(beauty[0], beauty[1], warmDna, {}, [], skus, "en-US");
  assert.equal(comp.skuA.id, beauty[0].id);
  assert.equal(comp.skuB.id, beauty[1].id);
  assert.ok(Number.isFinite(comp.deltaE));
  assert.ok(comp.suitabilityA.verdict);
  assert.ok(comp.suitabilityB.verdict);
});

test("generateCompleteLook produces 8-step plan (3 quick core), 20% Face-Framing Harmony, check-in adaptation, and slot swap", () => {
  const hopeSku = skus.find((s) => s.id === 1);
  const look = domain.generateCompleteLook({
    styleDNA: warmDna,
    occasion: "quick-commute",
    season: "spring-summer",
    styleAnchor: "editorial-commute",
    topColorId: "oatmeal",
    budgetTier: "all",
    anchorSku: hopeSku,
    allSkus: skus,
    lastPracticeCheckIn: "base-cakey",
    locale: "zh-CN",
  });

  assert.equal(look.makeupPlan.length, 8);
  assert.equal(look.makeupPlan.filter((s) => s.isQuickCore).length, 3);
  assert.equal(look.faceFraming.topColorId, "oatmeal");
  assert.equal(look.faceFraming.slots.length, 4);
  for (const slotId of ["earring", "necklace", "hairwear", "bag"]) {
    assert.ok(look.faceFraming.slots.some((s) => s.slot === slotId), `expected faceFraming slot ${slotId}`);
  }

  const foundationStep = look.makeupPlan.find((s) => s.id === "foundation");
  assert.match(foundationStep.action, /保湿喷雾|微湿粉扑/);

  const blushStep = look.makeupPlan.find((s) => s.id === "blush");
  assert.equal(blushStep.primarySkuId, 1);
  const altCandidate = blushStep.candidateSkuIds.find((id) => id !== blushStep.primarySkuId) ?? blushStep.primarySkuId;
  const swapped = domain.resolveEffectiveSkuId("blush", blushStep.primarySkuId, blushStep.candidateSkuIds, { blush: altCandidate });
  assert.equal(swapped, altCandidate);
});

test("generateCompleteLook prioritizeVanity lifts owned and holy-grail SKUs over unowned defaults while ignoring negative tags", () => {
  const lookWithVanity = domain.generateCompleteLook({
    styleDNA: warmDna,
    occasion: "quick-commute",
    season: "spring-summer",
    styleAnchor: "korean-soft",
    topColorId: "soft-pink",
    budgetTier: "all",
    allSkus: skus,
    vanityMap: {
      99: "owned",
      112: "holy-grail",
      1: "too-yellow",
    },
    prioritizeVanity: true,
    locale: "en-US",
  });

  const blushStep = lookWithVanity.makeupPlan.find((s) => s.id === "blush");
  const lipStep = lookWithVanity.makeupPlan.find((s) => s.id === "lip");
  assert.equal(blushStep.primarySkuId, 99);
  assert.equal(lipStep.primarySkuId, 112);
  assert.notEqual(blushStep.primarySkuId, 1);
});

test("PAO helper assigns hygiene-aware periods and evaluates expiry states accurately", () => {
  assert.equal(domain.getDefaultPaoMonths("eye", "eyeliner"), 6);
  assert.equal(domain.getDefaultPaoMonths("eye", "mascara"), 6);
  assert.equal(domain.getDefaultPaoMonths("base", "cushion"), 12);
  assert.equal(domain.getDefaultPaoMonths("base", "tinted-moisturizer"), 12);
  assert.equal(domain.getDefaultPaoMonths("lip", "lip-gloss"), 12);
  assert.equal(domain.getDefaultPaoMonths("lip", "lip-balm"), 12);
  assert.equal(domain.getDefaultPaoMonths("lip", "lipstick", "velvet"), 18);
  assert.equal(domain.getDefaultPaoMonths("powder", "setting-spray"), 12);
  assert.equal(domain.getDefaultPaoMonths("powder", "loose-powder"), 24);
  assert.equal(domain.getDefaultPaoMonths("powder", "setting-powder"), 24);
  assert.equal(domain.getDefaultPaoMonths("eye", "eyeshadow-palette"), 24);

  const now = new Date("2026-12-14T00:00:00Z");
  const expired = domain.evaluatePaoStatus("2025-06", 6, now);
  assert.equal(expired.state, "expired");
  assert.equal(expired.isHighRiskEye, true);

  const expiringSoon = domain.evaluatePaoStatus("2026-07", 6, now);
  assert.equal(expiringSoon.state, "expiring-soon");

  const fresh = domain.evaluatePaoStatus("2026-10", 18, now);
  assert.equal(fresh.state, "fresh");
  assert.ok((fresh.remainingMonths ?? 0) > 10);

  const unknown = domain.evaluatePaoStatus("", 12, now);
  assert.equal(unknown.state, "unknown");
  assert.equal(unknown.monthsOpen, null);
});

test("findClosestSkusByHex returns ascending CIELAB ΔE matches and infers swatch undertone", () => {
  const roseSwatch = "#d97c98";
  const matches = domain.findClosestSkusByHex(roseSwatch, skus, {
    categoryId: "lip",
    market: "CN",
    limit: 5,
    locale: "zh-CN",
  });

  assert.equal(matches.length, 5);
  assert.ok(matches.every((m) => m.sku.categoryId === "lip"));
  for (let i = 1; i < matches.length; i++) {
    assert.ok(matches[i - 1].deltaE <= matches[i].deltaE, "expected ascending deltaE order");
  }
  assert.ok(["warm", "cool", "neutral"].includes(domain.inferSwatchUndertone(roseSwatch)));
});

test("findShadeAlternatives keeps eyeliner, single-glitter, highlighter, and setting-spray inside their sub-category groups", () => {
  const eyelinerRef = skus.find((s) => s.subCategory === "eyeliner");
  assert.ok(eyelinerRef, "expected eyeliner SKU in catalog");
  const eyelinerDupes = domain.findShadeAlternatives(eyelinerRef, skus, warmDna, {
    crossBrandOnly: true,
    limit: 5,
  });
  assert.ok(eyelinerDupes.length > 0);
  assert.ok(eyelinerDupes.every((m) => m.sku.subCategory === "eyeliner"));

  const glitterRef = skus.find((s) => s.subCategory === "single-glitter");
  assert.ok(glitterRef, "expected single-glitter SKU in catalog");
  const glitterDupes = domain.findShadeAlternatives(glitterRef, skus, warmDna, {
    crossBrandOnly: true,
    limit: 5,
  });
  assert.ok(glitterDupes.length > 0);
  assert.ok(glitterDupes.every((m) => m.sku.subCategory === "single-glitter"));

  const highlighterRef = skus.find((s) => s.subCategory === "highlighter");
  assert.ok(highlighterRef, "expected highlighter SKU in catalog");
  const highlighterDupes = domain.findShadeAlternatives(highlighterRef, skus, warmDna, {
    crossBrandOnly: true,
    limit: 5,
  });
  assert.ok(highlighterDupes.length > 0);
  assert.ok(highlighterDupes.every((m) => m.sku.subCategory === "highlighter"));

  const sprayRef = skus.find((s) => s.subCategory === "setting-spray");
  assert.ok(sprayRef, "expected setting-spray SKU in catalog");
  const sprayDupes = domain.findShadeAlternatives(sprayRef, skus, warmDna, {
    crossBrandOnly: true,
    limit: 5,
  });
  assert.ok(sprayDupes.length > 0);
  assert.ok(sprayDupes.every((m) => m.sku.subCategory === "setting-spray"));

  const looseRef = skus.find((s) => s.subCategory === "loose-powder");
  assert.ok(looseRef, "expected loose-powder SKU in catalog");
  const looseDupes = domain.findShadeAlternatives(looseRef, skus, warmDna, {
    crossBrandOnly: true,
    limit: 5,
  });
  assert.ok(looseDupes.length > 0);
  assert.ok(looseDupes.every((m) => m.sku.subCategory === "loose-powder"));
});
