import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

async function main() {
  const [curriculumRaw, catalogRaw] = await Promise.all([
    readFile(path.resolve("packages/catalog/tutorials-curriculum.json"), "utf8"),
    readFile(path.resolve("packages/catalog/catalog.json"), "utf8"),
  ]);

  const data = JSON.parse(curriculumRaw);
  const catalog = JSON.parse(catalogRaw);
  const skuIds = new Set(catalog.products.map((p) => p.id));
  const creatorIds = new Set(data.creators.map((c) => c.id));

  assert.equal(data.schemaVersion, 1);
  assert.ok(data.creators.length >= 12, `Expected >= 12 creators, got ${data.creators.length}`);
  assert.equal(data.lessons.length, 8, `Expected 8 lessons, got ${data.lessons.length}`);
  assert.ok(data.videos.length >= 32, `Expected >= 32 videos, got ${data.videos.length}`);

  const lessonIds = new Set();
  const videoIds = new Set();

  for (const creator of data.creators) {
    assert.ok(creator.nameZh && creator.nameEn, `Creator missing bilingual name: ${creator.id}`);
    assert.ok(creator.bioZh && creator.bioEn, `Creator missing bio: ${creator.id}`);
    assert.match(creator.channelUrl, /^https:\/\//, `Creator URL must be https: ${creator.id}`);
  }

  for (const lesson of data.lessons) {
    assert.ok(!lessonIds.has(lesson.id), `Duplicate lesson id: ${lesson.id}`);
    lessonIds.add(lesson.id);

    assert.ok(lesson.titleZh && lesson.titleEn, `Missing title on lesson ${lesson.id}`);
    assert.ok(lesson.summaryZh && lesson.summaryEn, `Missing summary on lesson ${lesson.id}`);
    assert.ok(Array.isArray(lesson.toolsZh) && lesson.toolsZh.length >= 2, `toolsZh too short: ${lesson.id}`);
    assert.ok(Array.isArray(lesson.toolsEn) && lesson.toolsEn.length >= 2, `toolsEn too short: ${lesson.id}`);
    assert.ok(Array.isArray(lesson.steps) && lesson.steps.length >= 3, `Expected >=3 steps: ${lesson.id}`);
    for (const step of lesson.steps) {
      assert.ok(step.titleZh && step.titleEn && step.techniqueZh && step.techniqueEn && step.amountZh && step.amountEn);
    }
    assert.ok(
      Array.isArray(lesson.commonMistakes) && lesson.commonMistakes.length >= 2,
      `Expected >=2 mistakes: ${lesson.id}`,
    );
    for (const mistake of lesson.commonMistakes) {
      assert.ok(
        mistake.symptomZh && mistake.symptomEn && mistake.whyZh && mistake.whyEn && mistake.rescueFixZh && mistake.rescueFixEn,
        `Incomplete mistake in ${lesson.id}`,
      );
    }
    assert.ok(
      Array.isArray(lesson.zoneAdaptations) && lesson.zoneAdaptations.length >= 3,
      `Expected >=3 zoneAdaptations: ${lesson.id}`,
    );
    for (const adapt of lesson.zoneAdaptations) {
      assert.ok(
        adapt.featureKey && adapt.labelZh && adapt.labelEn && adapt.placementZh && adapt.placementEn && adapt.avoidZh && adapt.avoidEn,
        `Incomplete zoneAdaptation in ${lesson.id}`,
      );
    }
    assert.ok(
      Array.isArray(lesson.creatorVideos) && lesson.creatorVideos.length >= 3,
      `Expected >=3 creatorVideos: ${lesson.id}`,
    );
    for (const video of lesson.creatorVideos) {
      assert.ok(!videoIds.has(video.id), `Duplicate video id: ${video.id}`);
      videoIds.add(video.id);
      assert.ok(creatorIds.has(video.creatorId), `Unknown creatorId: ${video.creatorId}`);
      assert.ok(["YouTube", "B站", "小红书"].includes(video.platform), `Invalid platform: ${video.platform}`);
      assert.ok(video.titleZh && video.titleEn && video.takeawayZh && video.takeawayEn);
      assert.ok(Array.isArray(video.targetFeatures) && video.targetFeatures.length >= 1);
      assert.match(video.url, /^https:\/\//, `Video URL must be https: ${video.id}`);
    }
    assert.ok(
      Array.isArray(lesson.recommendedProductIds) && lesson.recommendedProductIds.length >= 2,
      `Expected linked SKUs for ${lesson.id}`,
    );
    for (const pid of lesson.recommendedProductIds) {
      assert.ok(skuIds.has(pid), `Unknown SKU ${pid} linked from ${lesson.id}`);
    }
  }

  console.log(
    `[tutorials:verify] OK — ${data.lessons.length} lessons, ${data.creators.length} creators, ${data.videos.length} videos verified against catalog.json`,
  );
}

main().catch((error) => {
  console.error("[tutorials:verify] failed:", error);
  process.exit(1);
});
