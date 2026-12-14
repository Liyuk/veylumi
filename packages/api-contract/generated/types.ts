/** Generated-shape TypeScript declarations derived from openapi.yaml (Veylumi V2). */
export type AnalysisStatus = "queued" | "running" | "completed" | "failed";
export type ApiMeta = { requestId: string };
export type ApiSuccess<T> = { ok: true; data: T; meta: ApiMeta };
export type ApiFailure = { ok: false; error: { code: string; message: string; details?: unknown }; meta: ApiMeta };
export type ApiEnvelope<T> = ApiSuccess<T> | ApiFailure;
export type AnalysisInput = { imageData: string; filename: string; mimeType: string; size: number };
export type AnalysisJob<T = unknown> = {
  jobId: string;
  status: AnalysisStatus;
  result: T | null;
  error: string | null;
  createdAt?: string;
  startedAt?: string;
  completedAt?: string;
};
export type MarketOffer = {
  market: "CN" | "US";
  currency: "CNY" | "USD";
  priceAmount: number;
  priceDisplay: string;
  sourcePriceUsd: number | null;
  retailer: string;
  url: string;
  linkKind: "direct" | "flagship-search";
  availability: "local-official" | "cross-border";
  inStock: boolean;
  verifiedAt: string;
  affiliateNetwork?: string;
  trackingMeta?: Record<string, string>;
};
export type Product = {
  id: number;
  spuId?: string;
  skuCode?: string;
  brand: string;
  name: string;
  nameZh?: string;
  type: string;
  price: string;
  priceAmount?: number;
  priceTier?: string;
  tone: string;
  shade: string;
  shadeZh?: string;
  region: string;
  domain?: "beauty" | "accent";
  color: string;
  colorLab?: { l: number; a: number; b: number };
  imageUrl?: string | null;
  url: string;
  categoryId: string;
  undertone: string;
  finish: string;
  skinTags: string[];
  offers?: MarketOffer[];
};
export type Tutorial = {
  id?: string;
  platform: string;
  creator: string;
  title: string;
  titleEn?: string;
  tags: string;
  url: string;
  productIds: number[];
};
export type StateOperation =
  | { operation: "toggleSavedProduct"; productId: number }
  | { operation: "toggleOwnedProduct"; productId: number }
  | { operation: "setVanityItem"; productId: number; status: "holy-grail" | "owned" | "too-yellow" | "too-dry" | "too-deep" | null }
  | { operation: "updateSettings"; settings: Record<string, unknown> }
  | { operation: "updateStyleDNA"; styleDNA: Record<string, unknown> }
  | { operation: "completeOnboarding"; styleDNA?: Record<string, unknown>; settings?: Record<string, unknown> }
  | { operation: "addFeedback"; feedback: Record<string, unknown> }
  | { operation: "saveLookbook"; lookbook: Record<string, unknown> }
  | { operation: "updateLookbook"; id: string; patch: Record<string, unknown> }
  | { operation: "deleteLookbook"; id: string }
  | { operation: "setPhotoRetention"; photoId: string; retention: "immediate" | "3d" }
  | { operation: "clearAllData" }
  | { operation: "resetDemoData" };
export type AnalysisResult = Record<string, unknown> | null;
export type StateSettings = {
  displayName?: string;
  email?: string;
  region?: string;
  market?: "CN" | "US";
  language?: string;
  skinProfile?: string;
  undertone?: string;
  savePhotosForThreeDays?: boolean;
  personalizedTutorials?: boolean;
  [key: string]: unknown;
};
export type StateSnapshot = {
  version: number;
  revision: number;
  authenticated?: boolean;
  onboardingCompleted?: boolean;
  user?: Record<string, unknown>;
  styleDNA?: Record<string, unknown>;
  savedProductIds: number[];
  ownedProductIds?: number[];
  vanityItems?: Record<string, string>;
  analyses: Record<string, unknown>[];
  lookbooks?: Record<string, unknown>[];
  capsules?: Record<string, unknown>[];
  photos?: Record<string, unknown>[];
  feedback: Record<string, unknown>[];
  settings: StateSettings;
};
export type RecommendationItem = {
  productId: number;
  score: number;
  reason: string;
  reasonCodes?: string[];
  caveat: string;
};
export type RecommendationResponse = {
  items: RecommendationItem[];
  ruleVersion: number;
  modelVersion: string;
  fallback: boolean;
  cached: boolean;
  degraded?: string;
};
export type AiProvidersResponse = {
  activeProvider: string;
  availableProviders: string[];
  byokSupported: boolean;
  authMode: string;
};
