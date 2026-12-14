import type { LabColor } from "./color-science";

export type LocaleCode = "zh-CN" | "en-US";
export type MarketCode = "CN" | "US";
export type ProductDomain = "beauty" | "accent";

export type BeautyCategoryId =
  | "primer"
  | "concealer"
  | "base"
  | "powder"
  | "contour"
  | "brow"
  | "eye"
  | "blush"
  | "lip";

export type AccentCategoryId = "earring" | "necklace" | "hairwear" | "eyewear" | "bag";
export type CatalogCategoryId = BeautyCategoryId | AccentCategoryId;

export type BeautySubCategory =
  | "primer-serum"
  | "liquid-concealer"
  | "liquid-foundation"
  | "cushion-foundation"
  | "tinted-moisturizer"
  | "loose-powder"
  | "pressed-powder"
  | "setting-spray"
  | "bronzer-contour"
  | "highlighter"
  | "brow-pencil"
  | "brow-powder"
  | "brow-gel"
  | "eyeshadow-palette"
  | "single-glitter"
  | "eyeliner"
  | "mascara"
  | "lash-primer"
  | "liquid-blush"
  | "powder-blush"
  | "lip-gloss"
  | "lip-tint"
  | "lip-balm"
  | "lip-stick"
  | string;

export type AccentSubCategory =
  | "ear-stud"
  | "ear-hoop"
  | "ear-drop"
  | "collarbone-chain"
  | "pendant-necklace"
  | "choker-collar"
  | "headband"
  | "hair-clip"
  | "hair-tie"
  | "optical-frame"
  | "sunglasses"
  | "shoulder-bag"
  | "tote-bag";

export type CatalogSubCategory = BeautySubCategory | AccentSubCategory | string;

export type Undertone = "warm" | "neutral" | "cool" | "unknown";
export type SkinProfile = "dry" | "oily" | "combination" | "normal" | "unknown";
export type PriceTier = "all" | "budget" | "mid" | "prestige";
export type BrandOriginFilter = "全部品牌" | "欧美" | "日韩" | "国货";

export type StyleAnchor =
  | "editorial-commute"
  | "korean-soft"
  | "minimalist-western"
  | "romantic-french"
  | "modern-chinese";

export type OccasionId =
  | "quick-commute"
  | "office-meeting"
  | "soft-date"
  | "photo-ready"
  | "evening-social"
  | "weekend-travel";

export type SeasonId = "spring-summer" | "autumn-winter";

export type TopNecklineColorId =
  | "oatmeal"
  | "black"
  | "navy"
  | "warm-brown"
  | "soft-pink"
  | "mist-blue"
  | "olive";

export type MetalTone = "warm-gold" | "cool-silver" | "mixed-pearl-gold";

export type VanityItemStatus = "holy-grail" | "owned" | "too-yellow" | "too-dry" | "too-deep";
export type VanitySuitabilityTag = "suited" | "neutral" | "avoid";
export type PracticeCheckIn = "nailed-it" | "eye-tricky" | "base-cakey" | "shade-off";
export type SuitabilityVerdict = "strong-match" | "try-with-care" | "high-risk";

export type VanityItemMeta = {
  openedAt?: string | null;
  paoMonths?: number | null;
  suitability?: VanitySuitabilityTag | null;
  note?: string;
};

export type CustomVanityItem = {
  id: string;
  brand: string;
  name: string;
  shade: string;
  categoryId: BeautyCategoryId;
  subCategory?: string | null;
  finish?: string;
  color: string;
  colorLab: LabColor;
  status: VanityItemStatus;
  suitability: VanitySuitabilityTag;
  openedAt: string | null;
  paoMonths: number;
  matchedSkuId: number | null;
  note: string;
  createdAt: string;
};

export type FeedbackKind =
  | "too-yellow"
  | "too-deep"
  | "too-dry"
  | "too-oily"
  | "too-bold"
  | "over-budget"
  | "not-for-me"
  | "broken-link"
  | "other";

export type MarketOffer = {
  market: MarketCode;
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
  // V2.5 affiliate & tracking reservation
  affiliateNetwork?: string;
  trackingMeta?: Record<string, string>;
};

export type CatalogSpu = {
  spuId: string;
  brand: string;
  brandKey: string;
  brandOrigin: "欧美" | "日韩" | "国货";
  domain: ProductDomain;
  categoryId: CatalogCategoryId;
  subCategory?: CatalogSubCategory | null;
  typeZh: string;
  name: string;
  nameZh: string;
  finish: string;
  skinTags: SkinProfile[];
  styles: StyleAnchor[];
  occasions: OccasionId[];
  seasons: SeasonId[];
  productUrl: string;
  imageUrl: string | null;
  skuIds: number[];
};

export type CatalogSku = {
  id: number;
  spuId: string;
  skuCode: string;
  externalVariantId: string;
  externalSku: string | null;
  brand: string;
  brandKey: string;
  brandOrigin: "欧美" | "日韩" | "国货";
  region: string;
  domain: ProductDomain;
  categoryId: CatalogCategoryId;
  subCategory?: CatalogSubCategory | null;
  type: string;
  name: string;
  nameZh: string;
  shade: string;
  shadeZh: string;
  tone: string;
  finish: string;
  undertone: Undertone;
  shadeDepth: number | null;
  metalTone: MetalTone | null;
  color: string;
  colorLab: LabColor;
  imageUrl: string | null;
  skin: string;
  skinTags: SkinProfile[];
  styles: StyleAnchor[];
  occasions: OccasionId[];
  seasons: SeasonId[];
  price: string;
  priceAmount: number;
  currency: "USD";
  priceTier: Exclude<PriceTier, "all">;
  latest: boolean;
  url: string;
  inStock: boolean;
  offers: MarketOffer[];
  source: {
    provider: string;
    storeUrl: string;
    handle: string;
    fetchedAt: string;
    verifiedAt: string;
  };
};

export type TutorialLink = {
  id: string;
  platform: "YouTube" | "小红书" | "抖音" | "Instagram";
  creator: string;
  title: string;
  titleEn: string;
  tags: string;
  url: string;
  stepIds: string[];
  categoryIds: string[];
  skinTags: SkinProfile[];
  productIds: number[];
};

export type StyleDNA = {
  undertone: Exclude<Undertone, "unknown">;
  skinProfile: Exclude<SkinProfile, "unknown">;
  shadeDepth: number;
  faceShape: string;
  styleAnchor: StyleAnchor;
  budgetTier: PriceTier;
  market: MarketCode;
  preferredOrigin: BrandOriginFilter;
  defaultTopColor: TopNecklineColorId;
  anchorProductIds: number[];
  featureProfile?: LocalFeatureProfile;
};

export type HarmonyPalette = {
  seasonName: string;
  makeupColors: string[];
  topColorHex: string;
  topColorId: TopNecklineColorId;
  metalTone: MetalTone;
  avoidColors: string[];
  rationale: string;
};

export type LookMakeupStep = {
  id: string;
  order: number;
  area: "base" | "brow" | "eye" | "cheek" | "lip";
  isQuickCore: boolean;
  title: string;
  action: string;
  amount: string;
  texture: string;
  avoid: string;
  productCategoryId: BeautyCategoryId;
  primarySkuId: number;
  candidateSkuIds: number[];
  tutorialIds: string[];
};

export type FaceFramingSlot = {
  slot: AccentCategoryId;
  title: string;
  rationale: string;
  tip: string;
  primarySkuId: number;
  candidateSkuIds: number[];
};

export type FaceFramingHarmony = {
  topColorId: TopNecklineColorId;
  topColorName: string;
  topColorHex: string;
  makeupAdjustment: string;
  flatteringTopColors: Array<{ id: TopNecklineColorId; name: string; hex: string }>;
  metalTone: MetalTone;
  metalLabel: string;
  slots: FaceFramingSlot[];
};

export type BeautyObservation = {
  faceShape: string;
  undertone: string;
  skinCondition: string;
  direction: string;
  confidence: number;
  caveats: string[];
  colorProfile: {
    season: string;
    palette: string[];
    bestColors: string[];
    avoidColors: string[];
  };
  skinObservation: {
    summary: string;
    areas: string[];
    caveat: string;
  };
  styleMatches: Array<{
    id: string;
    name: string;
    score: number;
    why: string;
    colors: string[];
  }>;
  zoneAnalysis?: MultiZoneColorEstimate;
  previewPrompt?: {
    prompt: string;
    negativePrompt: string;
    preserveIdentity: boolean;
    disclosure: string;
  };
};

export type LookbookRecord = {
  id: string;
  userId: string;
  title: string;
  subtitle: string;
  createdAt: string;
  occasion: OccasionId;
  season: SeasonId;
  styleAnchor: StyleAnchor;
  topColorId: TopNecklineColorId;
  budgetTier: PriceTier;
  market: MarketCode;
  sourceAnchorSkuId: number | null;
  photoAssetId: string | null;
  analysisJobId: string | null;
  provider: string;
  previewImageUrl: string | null;
  imageProvider: string | null;
  previewDisclosure: string | null;
  observation: BeautyObservation;
  harmonyPalette: HarmonyPalette;
  makeupPlan: LookMakeupStep[];
  faceFraming: FaceFramingHarmony;
  slotOverrides: Record<string, number>;
  completedStepIds: string[];
  practiceCheckIn: PracticeCheckIn | null;
  // V2.5 sharing & travel capsule reservation
  visibility: "private" | "unlisted";
  shareSlug?: string;
  capsuleId?: string;
};

export type CapsuleTrip = {
  id: string;
  title: string;
  days: number;
  lookbookIds: string[];
  sharedSkuIds: number[];
  createdAt: string;
};

export type PhotoAsset = {
  id: string;
  analysisId: string;
  name: string;
  mimeType: string;
  size: number;
  retention: "immediate" | "3d";
  expiresAt: string;
  createdAt: string;
  deletedAt: string | null;
};

export type RecommendationFeedback = {
  id: string;
  userId: string;
  analysisId: string;
  productId: number | null;
  kind: FeedbackKind;
  note: string;
  createdAt: string;
};

export type SkuSuitabilityResult = {
  score: number;
  verdict: SuitabilityVerdict;
  reasonCodes: string[];
  summary: string;
  negativeHint: string | null;
  similarOwnedSkuId: number | null;
  offer: MarketOffer;
};

export type ShadeAlternativeMatch = {
  sku: CatalogSku;
  deltaE: number;
  similarityScore: number;
  colorDiffNote: string;
  suitability: SkuSuitabilityResult;
  priceSavingsPercent: number | null;
  isLocalOfficial: boolean;
};

export type SplitShadeComparison = {
  skuA: CatalogSku;
  skuB: CatalogSku;
  deltaE: number;
  similarityScore: number;
  colorDiffNote: string;
  suitabilityA: SkuSuitabilityResult;
  suitabilityB: SkuSuitabilityResult;
  priceDiffNote: string;
};

export type HexShadeMatch = {
  sku: CatalogSku;
  deltaE: number;
  similarityScore: number;
  colorDiffNote: string;
  isLocalOfficial: boolean;
  offer: MarketOffer;
};

export type EyeType = "hooded" | "monolid" | "inner-double" | "double";
export type FaceProportion = "round-short" | "oval" | "long-midface" | "square-jaw";
export type BrowDensity = "sparse" | "balanced" | "full";
export type LipProfile = "thin" | "balanced" | "full-deep";
export type ContrastLevel = "low-contrast" | "medium-contrast" | "high-contrast";

export type LocalFeatureProfile = {
  eyeType: EyeType;
  faceProportion: FaceProportion;
  browDensity: BrowDensity;
  lipProfile: LipProfile;
  contrastLevel: ContrastLevel;
};

export type FacialZoneId = "forehead" | "cheeks" | "underEye" | "jawline" | "lipArea";

export type FacialZoneSample = {
  zone: FacialZoneId;
  labelZh: string;
  labelEn: string;
  hex: string;
  labL: number;
  labA: number;
  labB: number;
};

export type MultiZoneColorEstimate = {
  sampledHex: string;
  undertone: Exclude<Undertone, "unknown">;
  shadeDepth: number;
  lightingQuality: "good" | "dim" | "high-contrast";
  contrastLevel: ContrastLevel;
  underEyeDeltaL: number;
  cheekRednessDeltaA: number;
  zones: FacialZoneSample[];
  zoneFindingsZh: string[];
  zoneFindingsEn: string[];
  note: string;
};

export type CurriculumCreator = {
  id: string;
  nameZh: string;
  nameEn: string;
  platform: "YouTube" | "B站" | "小红书";
  focusZones: string[];
  bioZh: string;
  bioEn: string;
  channelUrl: string;
  videoCount: number;
};

export type CurriculumStep = {
  titleZh: string;
  titleEn: string;
  techniqueZh: string;
  techniqueEn: string;
  amountZh: string;
  amountEn: string;
};

export type CurriculumMistake = {
  symptomZh: string;
  symptomEn: string;
  whyZh: string;
  whyEn: string;
  rescueFixZh: string;
  rescueFixEn: string;
};

export type CurriculumZoneAdaptation = {
  featureKey: string;
  labelZh: string;
  labelEn: string;
  placementZh: string;
  placementEn: string;
  avoidZh: string;
  avoidEn: string;
};

export type CurriculumVideo = {
  id: string;
  creatorId: string;
  creatorName: string;
  platform: "YouTube" | "B站" | "小红书";
  titleZh: string;
  titleEn: string;
  durationLabel: string;
  difficulty: "beginner" | "intermediate";
  focusTimestamp: string;
  takeawayZh: string;
  takeawayEn: string;
  targetFeatures: string[];
  url: string;
  lessonId?: string;
  zone?: string;
  categoryIds?: string[];
};

export type CurriculumLesson = {
  id: string;
  order: number;
  zone: string;
  difficulty: "beginner" | "intermediate";
  durationMinutes: number;
  titleZh: string;
  titleEn: string;
  summaryZh: string;
  summaryEn: string;
  toolsZh: string[];
  toolsEn: string[];
  steps: CurriculumStep[];
  commonMistakes: CurriculumMistake[];
  zoneAdaptations: CurriculumZoneAdaptation[];
  creatorVideos: CurriculumVideo[];
  categoryIds: string[];
  subCategories?: string[];
  recommendedProductIds: number[];
};

export type CurriculumStats = {
  totalCreators: number;
  totalLessons: number;
  totalVideos: number;
  totalSteps: number;
  totalMistakes: number;
  totalAdaptations: number;
  platforms: string[];
};

export type ZoneTeachingRecommendation = {
  lesson: CurriculumLesson;
  zonePriorityScore: number;
  featureMatchReasonsZh: string[];
  featureMatchReasonsEn: string[];
  matchedAdaptations: CurriculumZoneAdaptation[];
  rankedVideos: CurriculumVideo[];
  linkedCategoryIds: string[];
};

export type PracticeTroubleshootingResult = {
  issue: string;
  lessonId: string;
  zoneTitleZh: string;
  zoneTitleEn: string;
  rootCauseZh: string;
  rootCauseEn: string;
  stepsZh: string[];
  stepsEn: string[];
  rescueVideo: CurriculumVideo | null;
};

