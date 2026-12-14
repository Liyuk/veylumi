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
  assert.equal(look.faceFraming.slots.length, 2);
  assert.ok(look.faceFraming.slots.some((s) => s.slot === "jewelry"));
  assert.ok(look.faceFraming.slots.some((s) => s.slot === "bag"));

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
