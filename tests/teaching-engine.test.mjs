import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  DEFAULT_FEATURE_PROFILE,
  getPracticeTroubleshooting,
  matchLocalTechniques,
  normalizeFeatureProfile,
} from "../packages/domain/teaching-engine.ts";

const TEST_DNA = {
  undertone: "warm",
  skinProfile: "combination",
  shadeDepth: 3,
  faceShape: "椭圆偏长",
  styleAnchor: "korean-soft",
  budgetTier: "all",
  market: "CN",
  preferredOrigin: "全部品牌",
  defaultTopColor: "soft-pink",
  anchorProductIds: [1],
  featureProfile: { ...DEFAULT_FEATURE_PROFILE },
};

const curriculum = JSON.parse(
  await readFile(path.resolve("packages/catalog/tutorials-curriculum.json"), "utf8"),
);

test("normalizeFeatureProfile preserves valid fields and sanitizes legacy inputs", () => {
  const clean = normalizeFeatureProfile({
    eyeType: "monolid",
    faceProportion: "long-midface",
    contrastLevel: "high-contrast",
  });
  assert.equal(clean.eyeType, "monolid");
  assert.equal(clean.faceProportion, "long-midface");
  assert.equal(clean.contrastLevel, "high-contrast");
  assert.equal(clean.browDensity, "balanced");

  const fallback = normalizeFeatureProfile(undefined);
  assert.equal(fallback.eyeType, "hooded");
  assert.equal(fallback.contrastLevel, "low-contrast");
});

test("matchLocalTechniques elevates zone lessons matching local facial features and check-in issues", () => {
  const eyeFocused = matchLocalTechniques({
    styleDNA: {
      ...TEST_DNA,
      featureProfile: normalizeFeatureProfile({ eyeType: "monolid", contrastLevel: "low-contrast" }),
    },
    lessons: curriculum.lessons,
    lastCheckInIssue: "eye-tricky",
  });

  assert.ok(eyeFocused.length === curriculum.lessons.length);
  assert.ok(
    eyeFocused[0].lesson.zone === "eye" || eyeFocused[1].lesson.zone === "eye",
    "Expected eye-zone lesson ranked at top for eye-tricky + monolid",
  );
  assert.ok(eyeFocused[0].rankedVideos.length >= 3);
  assert.ok(eyeFocused[0].featureMatchReasonsZh.length >= 1);
  assert.ok(eyeFocused[0].featureMatchReasonsEn.length >= 1);

  const cheekFocused = matchLocalTechniques({
    styleDNA: {
      ...TEST_DNA,
      featureProfile: normalizeFeatureProfile({ faceProportion: "long-midface" }),
    },
    lessons: curriculum.lessons,
    zone: "cheek",
  });
  assert.equal(cheekFocused.length, 1);
  assert.equal(cheekFocused[0].matchedAdaptations[0].featureKey, "long-midface");
});

test("getPracticeTroubleshooting returns actionable rescue steps and videos for all CheckIn tags", () => {
  for (const issue of ["eye-tricky", "base-cakey", "shade-off", "nailed-it"]) {
    const res = getPracticeTroubleshooting({
      issue,
      styleDNA: TEST_DNA,
      lessons: curriculum.lessons,
    });
    assert.ok(res.lessonId);
    assert.ok(res.zoneTitleZh && res.zoneTitleEn);
    assert.ok(res.stepsZh.length >= 2 && res.stepsEn.length >= 2);
    assert.ok(res.rescueVideo && res.rescueVideo.url.startsWith("https://"));
  }
});
