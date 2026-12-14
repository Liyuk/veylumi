import {
  evaluateSkuSuitability,
  generateCompleteLook,
  normalizeFeatureProfile,
  type CatalogSku,
  type LocaleCode,
  type LookbookRecord,
  type MarketCode,
  type OccasionId,
  type PhotoAsset,
  type PriceTier,
  type ProductDomain,
  type SeasonId,
  type StyleAnchor,
  type TopNecklineColorId,
} from "../../../packages/domain";
import { brands, exchangeRateReference, healthReport, products, schemaVersion, spus, tutorials, updatedAt } from "./catalog-data";
import {
  applyLocalOperation,
  createDefaultDb,
  getLatestCheckIn,
  LOCAL_DB_STORAGE_KEY,
  normalizeLocalDb,
  seedColdStartData,
  type AnalysisRecord,
  type LocalDb,
  type StateOperation,
} from "./local-db";
import { estimateSkinToneFromImage } from "./lib/canvas-color";
import {
  clearAllPhotoThumbnails,
  compressThumbnailDataUrl,
  deletePhotoThumbnail,
  purgeExpiredThumbnails,
  savePhotoThumbnail,
} from "./lib/photo-storage";

function purgeExpiredPhotoRecords(db: LocalDb): { next: LocalDb; changed: boolean } {
  const now = Date.now();
  let changed = false;
  const photos = db.photos.map((photo) => {
    if (photo.deletedAt === null && new Date(photo.expiresAt).getTime() <= now) {
      changed = true;
      deletePhotoThumbnail(photo.id);
      return { ...photo, deletedAt: new Date(now).toISOString() };
    }
    return photo;
  });
  return { next: changed ? normalizeLocalDb({ ...db, photos }) : db, changed };
}

export function loadStaticDb(): LocalDb {
  if (typeof window === "undefined") {
    return seedColdStartData({ ...createDefaultDb(), authenticated: false, onboardingCompleted: false }, products, "zh-CN");
  }
  purgeExpiredThumbnails();
  try {
    const raw = window.localStorage.getItem(LOCAL_DB_STORAGE_KEY);
    if (!raw) {
      return saveStaticDb(
        seedColdStartData({ ...createDefaultDb(), authenticated: false, onboardingCompleted: false }, products, "zh-CN"),
      );
    }
    const parsed = normalizeLocalDb(JSON.parse(raw) as Partial<LocalDb>);
    const { next, changed } = purgeExpiredPhotoRecords(parsed);
    if (changed) {
      return saveStaticDb(next);
    }
    return next;
  } catch {
    return saveStaticDb(
      seedColdStartData({ ...createDefaultDb(), authenticated: false, onboardingCompleted: false }, products, "zh-CN"),
    );
  }
}

export function saveStaticDb(db: LocalDb): LocalDb {
  const normalized = normalizeLocalDb(db);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCAL_DB_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore quota errors in constrained browsers
    }
  }
  return normalized;
}

export function applyStaticOperation(command: StateOperation): LocalDb {
  const current = loadStaticDb();

  if (command.operation === "clearAllData" || command.operation === "resetDemoData") {
    clearAllPhotoThumbnails();
  }
  if (command.operation === "setPhotoRetention" && command.retention === "immediate") {
    deletePhotoThumbnail(command.photoId);
  }

  let updated = applyLocalOperation(current, command);

  if (command.operation === "completeOnboarding") {
    updated = seedColdStartData(updated, products, updated.settings.language);
  }

  return saveStaticDb({ ...updated, revision: current.revision + 1 });
}

export function fetchStaticCatalog() {
  return {
    schemaVersion,
    updatedAt,
    exchangeRateReference,
    brands,
    spus,
    products,
    tutorials,
    healthReport,
  };
}

export function fetchStaticAiProviders() {
  return {
    activeProvider: "browser-local-canvas",
    availableProviders: ["browser-local-canvas"],
    byokSupported: true,
    envVisionConfigured: false,
    authMode: "static",
  };
}

export function fetchStaticRecommendations(params: {
  domain?: ProductDomain | null;
  categoryId?: string | null;
  market?: MarketCode | null;
  budgetTier?: PriceTier | null;
  limit?: number;
}) {
  const db = loadStaticDb();
  const market = params.market ?? db.styleDNA.market;
  const dna = {
    ...db.styleDNA,
    market,
    budgetTier: params.budgetTier ?? db.styleDNA.budgetTier,
  };

  let pool: CatalogSku[] = products;
  if (params.domain) {
    pool = pool.filter((sku) => sku.domain === params.domain);
  }
  if (params.categoryId) {
    pool = pool.filter((sku) => sku.categoryId === params.categoryId);
  }

  const ranked = pool
    .map((sku) => ({
      productId: sku.id,
      sku,
      suitability: evaluateSkuSuitability(sku, dna, db.vanityItems, db.feedback, products, db.settings.language),
    }))
    .sort((a, b) => b.suitability.score - a.suitability.score || a.productId - b.productId)
    .slice(0, params.limit ?? 12);

  return {
    modelVersion: "rules-v2",
    fallback: false,
    items: ranked.map((entry) => ({
      productId: entry.productId,
      score: entry.suitability.score,
      verdict: entry.suitability.verdict,
      reason: entry.suitability.summary,
      reasonCodes: entry.suitability.reasonCodes,
      offer: entry.suitability.offer,
    })),
  };
}

export async function startStaticPhotoAnalysis(params: {
  file?: File | null;
  imageData?: string;
  fileName: string;
  mimeType: string;
  size: number;
  retain3d: boolean;
  occasion: OccasionId;
  season: SeasonId;
  styleAnchor: StyleAnchor;
  topColorId: TopNecklineColorId;
  budgetTier: PriceTier;
  anchorSkuId?: number | null;
  personaOverride?: {
    undertone: "warm" | "cool" | "neutral";
    skinProfile: "dry" | "oily" | "combination" | "normal";
    shadeDepth: number;
    faceShape: string;
  } | null;
  prioritizeVanity?: boolean;
  onStatus?: (status: "queued" | "running" | "completed") => void;
}): Promise<{ db: LocalDb; analysis: AnalysisRecord; lookbook: LookbookRecord; thumbnailUrl: string | null }> {
  params.onStatus?.("queued");
  const current = loadStaticDb();
  const locale: LocaleCode = current.settings.language;

  params.onStatus?.("running");
  const source = params.file ?? params.imageData ?? "";
  const estimate = source ? await estimateSkinToneFromImage(source, locale) : null;

  const detectedUndertone = params.personaOverride?.undertone ?? estimate?.undertone ?? current.styleDNA.undertone;
  const detectedDepth = params.personaOverride?.shadeDepth ?? estimate?.shadeDepth ?? current.styleDNA.shadeDepth;
  const detectedFaceShape = params.personaOverride?.faceShape ?? current.styleDNA.faceShape;

  const nextDna = {
    ...current.styleDNA,
    undertone: detectedUndertone,
    skinProfile: params.personaOverride?.skinProfile ?? current.styleDNA.skinProfile,
    shadeDepth: detectedDepth,
    faceShape: detectedFaceShape,
    styleAnchor: params.styleAnchor,
    defaultTopColor: params.topColorId,
    budgetTier: params.budgetTier,
    featureProfile: normalizeFeatureProfile({
      ...current.styleDNA.featureProfile,
      contrastLevel: estimate?.contrastLevel ?? current.styleDNA.featureProfile?.contrastLevel,
    }),
  };

  const now = new Date();
  const nowIso = now.toISOString();
  const photoId = `photo_${Date.now()}`;
  const analysisId = `ana_${Date.now()}`;
  const expiresAt = params.retain3d
    ? new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString()
    : nowIso;

  let thumbnailUrl: string | null = null;
  if (params.retain3d) {
    if (params.file) {
      thumbnailUrl = await compressThumbnailDataUrl(params.file);
    } else if (params.imageData && params.imageData.length < 180_000) {
      thumbnailUrl = params.imageData;
    }
    if (thumbnailUrl) {
      savePhotoThumbnail(photoId, thumbnailUrl, expiresAt);
    }
  }

  const photoAsset: PhotoAsset = {
    id: photoId,
    analysisId,
    name: params.fileName,
    mimeType: params.mimeType,
    size: params.size,
    retention: params.retain3d ? "3d" : "immediate",
    expiresAt,
    createdAt: nowIso,
    deletedAt: params.retain3d ? null : nowIso,
  };

  const anchorSku = params.anchorSkuId ? products.find((s) => s.id === params.anchorSkuId) ?? null : null;

  const photoObservation = estimate
    ? {
        faceShape: detectedFaceShape,
        confidence: estimate.lightingQuality === "good" ? 89 : 79,
        caveats: [estimate.note],
        zoneAnalysis: estimate,
        skinObservation: {
          summary:
            locale === "zh-CN"
              ? `本地浏览器 5 区 CIELAB 采样均值 ${estimate.sampledHex}，判断底调偏向 ${detectedUndertone}（深度 ${detectedDepth}/6）。`
              : `Browser 5-zone CIELAB sample ${estimate.sampledHex} indicates ${detectedUndertone} undertone (depth ${detectedDepth}/6).`,
          areas:
            locale === "zh-CN"
              ? [
                  ...estimate.zoneFindingsZh,
                  "原始图片仅在浏览器内存 Canvas 采样后立即丢弃",
                ]
              : [
                  ...estimate.zoneFindingsEn,
                  "Original image stream discarded immediately after local browser sampling",
                ],
          caveat:
            locale === "zh-CN"
              ? "纯浏览器本地光线与肤色采样估算，无云端留存，非医疗皮肤诊断。"
              : "Browser-local optical estimation only; no server upload and not a medical skin diagnosis.",
        },
      }
    : undefined;

  const lookbook = generateCompleteLook({
    id: `look_${Date.now()}`,
    userId: current.user.id,
    styleDNA: nextDna,
    occasion: params.occasion,
    season: params.season,
    styleAnchor: params.styleAnchor,
    topColorId: params.topColorId,
    budgetTier: params.budgetTier,
    anchorSku,
    allSkus: products,
    vanityMap: current.vanityItems,
    feedback: current.feedback,
    prioritizeVanity: params.prioritizeVanity,
    lastPracticeCheckIn: getLatestCheckIn(current),
    photoAssetId: photoId,
    analysisJobId: analysisId,
    provider: params.personaOverride ? "sample-persona-local" : "browser-canvas-cielab",
    photoObservation: photoObservation ?? null,
    locale,
  });

  const analysis: AnalysisRecord = {
    ...lookbook.observation,
    id: analysisId,
    userId: current.user.id,
    createdAt: nowIso,
    mode: params.personaOverride ? "示例肤色档案" : "本地正面光照采样",
    inputSummary: params.fileName,
    provider: lookbook.provider,
    analysisJobId: analysisId,
    photoAssetId: photoId,
    previewImageUrl: null,
    imageProvider: null,
    imageModel: null,
    previewDisclosure: null,
  };

  const savedDb = saveStaticDb({
    ...current,
    revision: current.revision + 1,
    styleDNA: nextDna,
    analyses: [analysis, ...current.analyses],
    lookbooks: [lookbook, ...current.lookbooks],
    photos: [photoAsset, ...current.photos],
  });

  params.onStatus?.("completed");
  return { db: savedDb, analysis, lookbook, thumbnailUrl };
}
