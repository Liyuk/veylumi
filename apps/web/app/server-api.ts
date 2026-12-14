import {
  generateCompleteLook,
  normalizeFeatureProfile,
  type CatalogSku,
  type CatalogSpu,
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
  type TutorialLink,
} from "../../../packages/domain";
import { healthReport, products, type CatalogHealthReport } from "./catalog-data";
import {
  applyLocalOperation,
  getLatestCheckIn,
  normalizeLocalDb,
  readByokSession,
  type AnalysisRecord,
  type LocalDb,
  type StateOperation,
} from "./local-db";
import { estimateSkinToneFromImage } from "./lib/canvas-color";
import { compressThumbnailDataUrl, savePhotoThumbnail } from "./lib/photo-storage";
import {
  applyStaticOperation,
  fetchStaticAiProviders,
  fetchStaticCatalog,
  fetchStaticRecommendations,
  loadStaticDb,
  startStaticPhotoAnalysis,
} from "./static-adapter";

const viteBase = (import.meta as { env?: { BASE_URL?: string; VITE_STATIC_DEMO?: string; NEXT_PUBLIC_STATIC_DEMO?: string; VITE_API_BASE_URL?: string } }).env;
const isNonRootBase =
  typeof viteBase?.BASE_URL === "string" && viteBase.BASE_URL !== "/" && viteBase.BASE_URL.length > 1;
const isSubpathStaticHost =
  typeof window !== "undefined" &&
  (window.location.pathname.startsWith("/veylumi") ||
    window.location.hostname.endsWith("github.io"));

export const STATIC_DEMO_MODE =
  Boolean(viteBase?.VITE_STATIC_DEMO === "1" || viteBase?.NEXT_PUBLIC_STATIC_DEMO === "1") ||
  isNonRootBase ||
  isSubpathStaticHost ||
  (typeof process !== "undefined" &&
    (process.env.VEYLUMI_STATIC === "1" || process.env.NEXT_PUBLIC_STATIC_DEMO === "1"));

export const API_BASE =
  (typeof viteBase?.VITE_API_BASE_URL === "string" ? viteBase.VITE_API_BASE_URL : undefined) ??
  (typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_BASE_URL : undefined) ??
  "http://127.0.0.1:4000";

let cachedToken: string | null = null;
let runtimeStaticFallback = false;

export function isStaticRuntime(): boolean {
  return STATIC_DEMO_MODE || runtimeStaticFallback;
}

async function getApiToken(): Promise<string> {
  if (cachedToken) return cachedToken;
  const res = await fetch(`${API_BASE}/api/bootstrap`);
  if (!res.ok) throw new Error("Failed to bootstrap local API");
  const json = (await res.json()) as { data?: { token?: string } };
  if (!json.data?.token) throw new Error("Missing bootstrap token");
  cachedToken = json.data.token;
  return cachedToken;
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getApiToken();
  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${token}`);
  if (init.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const body = (await res.json().catch(() => ({}))) as {
    data?: T;
    error?: { message?: string; code?: string };
  };
  if (!res.ok) {
    const err = new Error(body.error?.message ?? `Request failed (${res.status})`) as Error & {
      status?: number;
      code?: string;
    };
    err.status = res.status;
    err.code = body.error?.code;
    throw err;
  }
  return body.data as T;
}

export async function fetchDb(): Promise<LocalDb> {
  if (isStaticRuntime()) {
    return loadStaticDb();
  }
  try {
    const raw = await apiRequest<LocalDb>("/api/state");
    return normalizeLocalDb(raw);
  } catch (error) {
    if (error instanceof TypeError) {
      // Static preview fallback when no local API server is attached
      runtimeStaticFallback = true;
      return loadStaticDb();
    }
    throw error;
  }
}

export async function applyStateOperation(
  command: StateOperation,
  expectedRevision: number,
): Promise<LocalDb> {
  if (isStaticRuntime()) {
    return applyStaticOperation(command);
  }
  try {
    const updated = await apiRequest<LocalDb>("/api/state", {
      method: "PATCH",
      headers: { "if-match": String(expectedRevision) },
      body: JSON.stringify(command),
    });
    return normalizeLocalDb(updated);
  } catch (error) {
    const status = (error as { status?: number })?.status;
    if (status === 409) {
      const fresh = await fetchDb();
      if (command.operation === "toggleSavedProduct" || command.operation === "toggleOwnedProduct") {
        const retried = await apiRequest<LocalDb>("/api/state", {
          method: "PATCH",
          headers: { "if-match": String(fresh.revision) },
          body: JSON.stringify(command),
        });
        return normalizeLocalDb(retried);
      }
      const merged = applyLocalOperation(fresh, command);
      const replaced = await apiRequest<LocalDb>("/api/state", {
        method: "POST",
        headers: { "if-match": String(fresh.revision) },
        body: JSON.stringify(merged),
      });
      return normalizeLocalDb(replaced);
    }
    throw error;
  }
}

export async function fetchFullCatalog(): Promise<{
  schemaVersion: number;
  updatedAt: string;
  exchangeRateReference: number;
  spus: CatalogSpu[];
  products: CatalogSku[];
  tutorials: TutorialLink[];
  healthReport: CatalogHealthReport;
}> {
  if (isStaticRuntime()) {
    return fetchStaticCatalog();
  }
  return apiRequest("/api/catalog");
}

export async function fetchAiProviders(): Promise<{
  activeProvider: string;
  availableProviders: string[];
  byokSupported: boolean;
  envVisionConfigured: boolean;
  authMode: string;
}> {
  if (isStaticRuntime()) {
    return fetchStaticAiProviders();
  }
  return apiRequest("/api/ai/providers");
}

export async function fetchRecommendations(params: {
  domain?: ProductDomain | null;
  categoryId?: string | null;
  market?: MarketCode | null;
  budgetTier?: PriceTier | null;
  limit?: number;
}) {
  if (isStaticRuntime()) {
    return fetchStaticRecommendations(params);
  }
  const query = new URLSearchParams();
  if (params.domain) query.set("domain", params.domain);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.market) query.set("market", params.market);
  if (params.budgetTier) query.set("budgetTier", params.budgetTier);
  if (params.limit) query.set("limit", String(params.limit));
  return apiRequest(`/api/recommendations?${query.toString()}`);
}

export async function startPhotoAnalysis(params: {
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
  if (isStaticRuntime()) {
    return startStaticPhotoAnalysis(params);
  }

  const current = await fetchDb();
  const locale: LocaleCode = current.settings.language;

  let dataUrl = params.imageData ?? "";
  if (!dataUrl && params.file) {
    dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error("Failed to read photo"));
      reader.readAsDataURL(params.file as File);
    });
  }

  const canvasSample = params.file || dataUrl ? await estimateSkinToneFromImage(params.file ?? dataUrl, locale) : null;
  const byok = readByokSession();
  const headers: Record<string, string> = {
    "idempotency-key": `analyze_${Date.now()}`,
  };
  if (byok.apiKey.trim()) {
    headers["x-veylumi-byok-key"] = byok.apiKey.trim();
    if (byok.baseUrl.trim()) headers["x-veylumi-byok-base-url"] = byok.baseUrl.trim();
    if (byok.model.trim()) headers["x-veylumi-byok-model"] = byok.model.trim();
  }
  if (byok.provider !== "auto") {
    headers["x-veylumi-ai-provider"] = byok.provider;
  }

  params.onStatus?.("queued");
  const job = await apiRequest<{
    jobId: string;
    status: "queued" | "running" | "completed" | "failed";
    result?: {
      analysis?: Partial<AnalysisRecord>;
      provider?: string;
      previewImageUrl?: string | null;
      imageProvider?: string | null;
      imageModel?: string | null;
    };
  }>("/api/analyze", {
    method: "POST",
    headers,
    body: JSON.stringify({
      imageData: dataUrl,
      fileName: params.fileName,
      mimeType: params.mimeType,
      size: params.size,
      hints: {
        undertone: params.personaOverride?.undertone ?? canvasSample?.undertone ?? current.styleDNA.undertone,
        skinProfile: params.personaOverride?.skinProfile ?? current.styleDNA.skinProfile,
        styleAnchor: params.styleAnchor,
        topColorId: params.topColorId,
      },
    }),
  });

  let finalJob = job;
  for (let attempt = 0; attempt < 40 && !["completed", "failed"].includes(finalJob.status); attempt += 1) {
    params.onStatus?.("running");
    await new Promise((r) => setTimeout(r, 250));
    finalJob = await apiRequest(`/api/analyze/${finalJob.jobId}`);
  }
  if (finalJob.status === "failed") {
    throw new Error("Photo analysis job failed");
  }

  const aiObs = finalJob.result?.analysis;
  const aiUndertoneStr = String(aiObs?.undertone ?? "");
  const inferredUndertone: "warm" | "cool" | "neutral" =
    params.personaOverride?.undertone ??
    (/冷|cool/i.test(aiUndertoneStr) ? "cool" : /中性|neutral/i.test(aiUndertoneStr) ? "neutral" : canvasSample?.undertone ?? current.styleDNA.undertone);

  const nextDna = {
    ...current.styleDNA,
    undertone: inferredUndertone,
    skinProfile: params.personaOverride?.skinProfile ?? current.styleDNA.skinProfile,
    shadeDepth: params.personaOverride?.shadeDepth ?? canvasSample?.shadeDepth ?? current.styleDNA.shadeDepth,
    faceShape: params.personaOverride?.faceShape ?? aiObs?.faceShape ?? current.styleDNA.faceShape,
    styleAnchor: params.styleAnchor,
    defaultTopColor: params.topColorId,
    budgetTier: params.budgetTier,
    featureProfile: normalizeFeatureProfile({
      ...current.styleDNA.featureProfile,
      contrastLevel: canvasSample?.contrastLevel ?? current.styleDNA.featureProfile?.contrastLevel,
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
    if (params.file) thumbnailUrl = await compressThumbnailDataUrl(params.file);
    else if (dataUrl && dataUrl.length < 180_000) thumbnailUrl = dataUrl;
    if (thumbnailUrl) savePhotoThumbnail(photoId, thumbnailUrl, expiresAt);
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
  const mergedObservation =
    aiObs || canvasSample
      ? {
          ...(aiObs ?? {}),
          zoneAnalysis: canvasSample ?? aiObs?.zoneAnalysis,
          skinObservation: aiObs?.skinObservation
            ? {
                ...aiObs.skinObservation,
                areas: [
                  ...(locale === "zh-CN"
                    ? canvasSample?.zoneFindingsZh ?? []
                    : canvasSample?.zoneFindingsEn ?? []),
                  ...(aiObs.skinObservation.areas ?? []),
                ],
              }
            : canvasSample
              ? {
                  summary: canvasSample.note,
                  areas: locale === "zh-CN" ? canvasSample.zoneFindingsZh : canvasSample.zoneFindingsEn,
                  caveat:
                    locale === "zh-CN"
                      ? "纯浏览器本地光线与肤色采样估算，无云端留存，非医疗皮肤诊断。"
                      : "Browser-local optical estimation only; no server upload and not a medical skin diagnosis.",
                }
              : undefined,
        }
      : null;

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
    analysisJobId: finalJob.jobId,
    provider: finalJob.result?.provider ?? "local-ai",
    previewImageUrl: finalJob.result?.previewImageUrl ?? null,
    imageProvider: finalJob.result?.imageProvider ?? null,
    photoObservation: mergedObservation,
    locale,
  });

  const analysis: AnalysisRecord = {
    ...lookbook.observation,
    id: analysisId,
    userId: current.user.id,
    createdAt: nowIso,
    mode: params.personaOverride ? "示例肤色档案" : "本地接口识别",
    inputSummary: params.fileName,
    provider: lookbook.provider,
    analysisJobId: finalJob.jobId,
    photoAssetId: photoId,
    previewImageUrl: finalJob.result?.previewImageUrl ?? null,
    imageProvider: finalJob.result?.imageProvider ?? null,
    imageModel: finalJob.result?.imageModel ?? null,
  };

  const updatedState = normalizeLocalDb({
    ...current,
    styleDNA: nextDna,
    analyses: [analysis, ...current.analyses],
    lookbooks: [lookbook, ...current.lookbooks],
    photos: [photoAsset, ...current.photos],
  });

  const persisted = await apiRequest<LocalDb>("/api/state", {
    method: "POST",
    headers: { "if-match": String(current.revision) },
    body: JSON.stringify(updatedState),
  });

  params.onStatus?.("completed");
  return { db: normalizeLocalDb(persisted), analysis, lookbook, thumbnailUrl };
}

export async function fetchAdminMetrics(adminToken: string): Promise<{
  mode: "static" | "server";
  catalogHealth: CatalogHealthReport;
  metrics: Record<string, unknown>;
}> {
  if (isStaticRuntime()) {
    return {
      mode: "static",
      catalogHealth: healthReport,
      metrics: { requestCount: 0, errorCount: 0, routes: {} },
    };
  }
  const token = await getApiToken();
  const res = await fetch(`${API_BASE}/api/admin/metrics`, {
    headers: {
      authorization: `Bearer ${token}`,
      "x-admin-token": adminToken,
    },
  });
  if (!res.ok) {
    throw new Error(`Admin metrics failed (${res.status})`);
  }
  const json = (await res.json()) as { data?: Record<string, unknown> };
  const data = json.data ?? {};
  return {
    mode: "server",
    catalogHealth: (data.catalogHealth as CatalogHealthReport) ?? healthReport,
    metrics: data,
  };
}

export async function fetchAdminLogs(adminToken: string, limit = 50): Promise<Array<Record<string, unknown>>> {
  if (isStaticRuntime()) return [];
  const token = await getApiToken();
  const res = await fetch(`${API_BASE}/api/admin/logs?limit=${limit}`, {
    headers: {
      authorization: `Bearer ${token}`,
      "x-admin-token": adminToken,
    },
  });
  if (!res.ok) return [];
  const json = (await res.json()) as { data?: Array<Record<string, unknown>> };
  return Array.isArray(json.data) ? json.data : [];
}
