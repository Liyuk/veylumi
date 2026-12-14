import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { CORE_CREATORS } from "./creators.mjs";
import { CURRICULUM_LESSONS } from "./curriculum.mjs";

async function main() {
  const catalogPath = path.resolve("packages/catalog/catalog.json");
  const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
  const products = catalog.products ?? [];

  const lessons = CURRICULUM_LESSONS.map((lesson) => {
    const matchedSkus = products
      .filter((sku) => {
        if (sku.domain !== "beauty") return false;
        if (lesson.subCategories?.length && sku.subCategory) {
          return lesson.subCategories.includes(sku.subCategory);
        }
        return lesson.categoryIds.includes(sku.categoryId);
      })
      .slice(0, 12);

    const primaryProductIds = (matchedSkus.length
      ? matchedSkus
      : products.filter((sku) => lesson.categoryIds.includes(sku.categoryId)).slice(0, 8)
    ).map((sku) => sku.id);

    const creatorVideos = lesson.creatorVideos.map((video) => ({
      ...video,
      lessonId: lesson.id,
      zone: lesson.zone,
      categoryIds: lesson.categoryIds,
    }));

    return {
      ...lesson,
      creatorVideos,
      recommendedProductIds: primaryProductIds,
    };
  });

  const videos = lessons.flatMap((lesson) => lesson.creatorVideos);
  const creators = CORE_CREATORS.map((creator) => ({
    ...creator,
    videoCount: videos.filter((v) => v.creatorId === creator.id).length,
  }));

  const payload = {
    schemaVersion: 1,
    updatedAt: catalog.updatedAt ?? new Date().toISOString(),
    stats: {
      totalCreators: creators.length,
      totalLessons: lessons.length,
      totalVideos: videos.length,
      totalSteps: lessons.reduce((acc, l) => acc + l.steps.length, 0),
      totalMistakes: lessons.reduce((acc, l) => acc + l.commonMistakes.length, 0),
      totalAdaptations: lessons.reduce((acc, l) => acc + l.zoneAdaptations.length, 0),
      platforms: [...new Set(videos.map((v) => v.platform))],
    },
    creators,
    lessons,
    videos,
  };

  const outPath = path.resolve("packages/catalog/tutorials-curriculum.json");
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(
    `[tutorials:build] wrote ${lessons.length} lessons, ${creators.length} creators, ${videos.length} videos -> ${outPath}`,
  );
}

main().catch((error) => {
  console.error("[tutorials:build] failed:", error);
  process.exit(1);
});
