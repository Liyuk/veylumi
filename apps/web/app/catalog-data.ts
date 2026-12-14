import catalog from "../../../packages/catalog/catalog.json";
import healthReportJson from "../../../packages/catalog/health-report.json";
import tutorialsCurriculumJson from "../../../packages/catalog/tutorials-curriculum.json";
import type {
  CatalogSku,
  CatalogSpu,
  CurriculumCreator,
  CurriculumLesson,
  CurriculumStats,
  CurriculumVideo,
  TutorialLink,
} from "../../../packages/domain";

export type CatalogHealthReport = typeof healthReportJson;

export const schemaVersion = catalog.schemaVersion as number;
export const updatedAt = catalog.updatedAt as string;
export const exchangeRateReference = catalog.exchangeRateReference as number;
export const brands = catalog.brands as Array<{
  key: string;
  name: string;
  brandOrigin: "欧美" | "日韩" | "国货";
  storeUrl: string;
  cnAvailability: "local-official" | "cross-border";
}>;

export const spus = catalog.spus as CatalogSpu[];
export const products = catalog.products as CatalogSku[];
export const tutorials = catalog.tutorials as TutorialLink[];
export const healthReport = healthReportJson as CatalogHealthReport;
export const tutorialsCurriculum = tutorialsCurriculumJson as {
  schemaVersion: number;
  updatedAt: string;
  stats: CurriculumStats;
  creators: CurriculumCreator[];
  lessons: CurriculumLesson[];
  videos: CurriculumVideo[];
};
export const curriculumLessons = tutorialsCurriculum.lessons;
export const creatorRoster = tutorialsCurriculum.creators;
export const creatorVideos = tutorialsCurriculum.videos;
export const curriculumStats = tutorialsCurriculum.stats;
export const lessonById = new Map<string, CurriculumLesson>(
  curriculumLessons.map((lesson) => [lesson.id, lesson]),
);

export const skuById = new Map<number, CatalogSku>(products.map((sku) => [sku.id, sku]));
export const spuById = new Map<string, CatalogSpu>(spus.map((spu) => [spu.spuId, spu]));
export const skusBySpuId = new Map<string, CatalogSku[]>();
for (const sku of products) {
  const existing = skusBySpuId.get(sku.spuId) ?? [];
  existing.push(sku);
  skusBySpuId.set(sku.spuId, existing);
}
