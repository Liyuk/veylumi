import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

test("tutorials-curriculum.json contains complete verified bilingual lessons, creators, videos, and SKU links", async () => {
  const [curriculumRaw, catalogRaw] = await Promise.all([
    readFile(path.resolve("packages/catalog/tutorials-curriculum.json"), "utf8"),
    readFile(path.resolve("packages/catalog/catalog.json"), "utf8"),
  ]);

  const curriculum = JSON.parse(curriculumRaw);
  const catalog = JSON.parse(catalogRaw);
  const skuIds = new Set(catalog.products.map((p) => p.id));
  const creatorIds = new Set(curriculum.creators.map((c) => c.id));

  assert.equal(curriculum.schemaVersion, 1);
  assert.ok(curriculum.creators.length >= 12);
  assert.equal(curriculum.lessons.length, 8);
  assert.ok(curriculum.videos.length >= 32);

  for (const creator of curriculum.creators) {
    assert.ok(creator.nameZh && creator.nameEn);
    assert.ok(creator.bioZh && creator.bioEn);
    assert.match(creator.channelUrl, /^https:\/\//);
  }

  const seenVideos = new Set();
  for (const lesson of curriculum.lessons) {
    assert.ok(lesson.id && lesson.titleZh && lesson.titleEn);
    assert.ok(lesson.steps.length >= 3);
    assert.ok(lesson.commonMistakes.length >= 2);
    assert.ok(lesson.zoneAdaptations.length >= 3);
    assert.ok(lesson.creatorVideos.length >= 3);
    assert.ok(lesson.recommendedProductIds.length >= 2);
    for (const pid of lesson.recommendedProductIds) {
      assert.ok(skuIds.has(pid), `Missing SKU id ${pid} on ${lesson.id}`);
    }
    for (const video of lesson.creatorVideos) {
      assert.ok(!seenVideos.has(video.id));
      seenVideos.add(video.id);
      assert.ok(creatorIds.has(video.creatorId));
      assert.match(video.url, /^https:\/\//);
    }
  }
});
