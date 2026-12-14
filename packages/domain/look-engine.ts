import { colorSimilarityScore, deltaE76, describeColorDifference, hexToLab } from "./color-science";
import type {
  AccentCategoryId,
  BeautyCategoryId,
  BeautyObservation,
  CatalogSku,
  FaceFramingHarmony,
  HarmonyPalette,
  HexShadeMatch,
  LocaleCode,
  LookMakeupStep,
  LookbookRecord,
  MarketCode,
  MarketOffer,
  MetalTone,
  OccasionId,
  PracticeCheckIn,
  PriceTier,
  RecommendationFeedback,
  SeasonId,
  ShadeAlternativeMatch,
  SkuSuitabilityResult,
  SplitShadeComparison,
  StyleAnchor,
  StyleDNA,
  SuitabilityVerdict,
  TopNecklineColorId,
  Undertone,
  VanityItemStatus,
} from "./v2";

export const TOP_NECKLINE_COLORS: Array<{
  id: TopNecklineColorId;
  hex: string;
  nameZh: string;
  nameEn: string;
  toneBias: "warm" | "cool" | "neutral";
}> = [
  { id: "oatmeal", hex: "#e8dfd2", nameZh: "燕麦米白", nameEn: "Oatmeal Cream", toneBias: "warm" },
  { id: "black", hex: "#232122", nameZh: "经典纯黑", nameEn: "Crisp Black", toneBias: "neutral" },
  { id: "navy", hex: "#28384e", nameZh: "藏青靛蓝", nameEn: "Deep Navy", toneBias: "cool" },
  { id: "warm-brown", hex: "#7d5542", nameZh: "焦糖大地棕", nameEn: "Espresso Brown", toneBias: "warm" },
  { id: "soft-pink", hex: "#e4c2c7", nameZh: "柔雾藕粉", nameEn: "Muted Rose", toneBias: "cool" },
  { id: "mist-blue", hex: "#9db4c4", nameZh: "雾霾灰蓝", nameEn: "Mist Blue", toneBias: "cool" },
  { id: "olive", hex: "#6a7356", nameZh: "鼠尾草橄榄", nameEn: "Sage Olive", toneBias: "warm" },
];

export const STYLE_ANCHOR_META: Record<
  StyleAnchor,
  { nameZh: string; nameEn: string; descZh: string; descEn: string }
> = {
  "korean-soft": {
    nameZh: "清冷韩系柔雾",
    nameEn: "Korean Soft Mist",
    descZh: "通透水光底妆与柔和消肿眼颊",
    descEn: "Translucent skin and soft-focus eye/cheek blending",
  },
  "editorial-commute": {
    nameZh: "松弛编辑通勤",
    nameEn: "Editorial Commute",
    descZh: "低饱和轮廓与耐看日常质感",
    descEn: "Low-contrast definition and polished daily ease",
  },
  "modern-chinese": {
    nameZh: "智性新中式清雅",
    nameEn: "Modern Chinese Elegance",
    descZh: "柔雾匀净画布、克制留白与木质茶棕唇",
    descEn: "Soft matte canvas, serene proportion, and tea-rosewood lips",
  },
  "romantic-french": {
    nameZh: "温柔法式轻复古",
    nameEn: "Romantic French",
    descZh: "极简眼妆配浆果/红茶氛围唇",
    descEn: "Undone eyes balanced with rosewood or berry lips",
  },
  "minimalist-western": {
    nameZh: "美式极简 Clean Girl",
    nameEn: "Minimalist Clean Girl",
    descZh: "原生肌理感、立体野生眉与缎光裸唇",
    descEn: "Skin-like finish, feathered brows, and satin nude lips",
  },
};

export function getOfferForMarket(sku: CatalogSku, market: MarketCode): MarketOffer {
  const exact = sku.offers?.find((offer) => offer.market === market);
  if (exact) return exact;
  return (
    sku.offers?.[0] ?? {
      market,
      currency: market === "CN" ? "CNY" : "USD",
      priceAmount: sku.priceAmount,
      priceDisplay: sku.price,
      sourcePriceUsd: sku.priceAmount,
      retailer: sku.brand,
      url: sku.url,
      linkKind: "direct",
      availability: "local-official",
      inStock: sku.inStock,
      verifiedAt: sku.source?.verifiedAt ?? new Date().toISOString(),
    }
  );
}

export function formatMarketPrice(
  sku: CatalogSku,
  market: MarketCode,
  locale: LocaleCode = "zh-CN",
): {
  primary: string;
  isCrossBorder: boolean;
  availability: "local-official" | "cross-border";
  cnyApprox: number;
} {
  const offer = getOfferForMarket(sku, market);
  const cnyApprox =
    offer.currency === "CNY" ? offer.priceAmount : Math.round(offer.priceAmount * 7.25);
  const primary =
    locale === "en-US" ? offer.priceDisplay.replace(/·\s*约\s*¥/g, "· ~¥") : offer.priceDisplay;
  return {
    primary,
    isCrossBorder: offer.availability === "cross-border",
    availability: offer.availability,
    cnyApprox,
  };
}

function collectNegativeSignals(
  vanityMap: Record<number, VanityItemStatus>,
  feedback: RecommendationFeedback[],
  skus: CatalogSku[],
) {
  const skuById = new Map(skus.map((s) => [s.id, s]));
  const counts: Record<string, number> = {
    "too-yellow": 0,
    "too-deep": 0,
    "too-dry": 0,
    "too-oily": 0,
    "too-bold": 0,
    "over-budget": 0,
  };

  for (const [rawId, status] of Object.entries(vanityMap ?? {})) {
    const sku = skuById.get(Number(rawId));
    if (!sku) continue;
    if (status === "too-yellow") counts["too-yellow"] += 1;
    if (status === "too-dry") counts["too-dry"] += 1;
    if (status === "too-deep") counts["too-deep"] += 1;
  }

  for (const entry of feedback ?? []) {
    if (entry.kind in counts) counts[entry.kind] += 1;
  }
  return counts;
}

function findSimilarOwnedSku(
  sku: CatalogSku,
  vanityMap: Record<number, VanityItemStatus>,
  allSkus: CatalogSku[],
): number | null {
  const ownedIds = Object.entries(vanityMap ?? {})
    .filter(([, status]) => status === "holy-grail" || status === "owned")
    .map(([id]) => Number(id));
  if (!ownedIds.length) return null;
  if (ownedIds.includes(sku.id)) return sku.id;

  const skuById = new Map(allSkus.map((s) => [s.id, s]));
  let bestId: number | null = null;
  let bestSim = 0;
  for (const ownedId of ownedIds) {
    const owned = skuById.get(ownedId);
    if (!owned || owned.categoryId !== sku.categoryId) continue;
    const sim = colorSimilarityScore(sku.colorLab, owned.colorLab);
    if (sim >= 82 && sim > bestSim) {
      bestSim = sim;
      bestId = owned.id;
    }
  }
  return bestId;
}

export function evaluateSkuSuitability(
  sku: CatalogSku,
  styleDNA: StyleDNA,
  vanityMap: Record<number, VanityItemStatus> = {},
  feedback: RecommendationFeedback[] = [],
  allSkus: CatalogSku[] = [],
  locale: LocaleCode = "zh-CN",
): SkuSuitabilityResult {
  const offer = getOfferForMarket(sku, styleDNA.market);
  const negatives = collectNegativeSignals(vanityMap, feedback, allSkus);
  const skuById = new Map(allSkus.map((s) => [s.id, s]));

  let score = 46;
  const reasonCodes: string[] = [];
  let negativeHint: string | null = null;

  // 1. Undertone alignment
  if (sku.undertone === styleDNA.undertone) {
    score += 20;
    reasonCodes.push("undertone_match");
  } else if (sku.undertone === "neutral" || styleDNA.undertone === "neutral") {
    score += 12;
    reasonCodes.push("undertone_compatible");
  } else {
    score -= 10;
    reasonCodes.push("undertone_contrast");
  }

  // 2. Skin compatibility (matters especially for beauty complexion/cheek)
  if (sku.domain === "beauty") {
    if (sku.skinTags.includes(styleDNA.skinProfile)) {
      score += 14;
      reasonCodes.push("skin_match");
    } else {
      score -= 8;
      reasonCodes.push("skin_mismatch");
    }
  } else {
    score += 10;
  }

  // 3. Anchor shade Delta E calibration (Findation signal)
  const anchorShades = (styleDNA.anchorProductIds ?? [])
    .map((id) => skuById.get(id))
    .filter((item): item is CatalogSku => Boolean(item));
  const sameCategoryAnchor = anchorShades.find((a) => a.categoryId === sku.categoryId);
  if (sameCategoryAnchor && sameCategoryAnchor.id !== sku.id) {
    const sim = colorSimilarityScore(sameCategoryAnchor.colorLab, sku.colorLab);
    if (sim >= 84) {
      score += 12;
      reasonCodes.push("anchor_calibrated");
    }
  } else if (sku.shadeDepth != null && Math.abs(sku.shadeDepth - styleDNA.shadeDepth) <= 1) {
    score += 6;
    reasonCodes.push("depth_match");
  }

  // 4. Local market availability boost
  if (offer.availability === "local-official") {
    score += 8;
    reasonCodes.push("market_local");
  }
  if (!offer.inStock) {
    score -= 12;
  }

  // 5. Budget fit
  if (styleDNA.budgetTier !== "all") {
    if (sku.priceTier === styleDNA.budgetTier) {
      score += 5;
      reasonCodes.push("budget_match");
    } else if (styleDNA.budgetTier === "budget" && sku.priceTier === "prestige") {
      score -= 10;
    }
  }

  // 6. Silent negative memory penalties (vanity duds + feedback)
  if (negatives["too-yellow"] > 0 && sku.undertone === "warm") {
    score -= 14;
    reasonCodes.push("feedback_adjusted");
    negativeHint =
      locale === "zh-CN"
        ? "你曾反馈过色号偏黄，本款暖调权重已自动下调"
        : "Weighted down based on your past 'too yellow' feedback";
  }
  if (negatives["too-dry"] > 0 && /matte|雾|哑|粉饼/i.test(`${sku.finish} ${sku.nameZh}`)) {
    score -= 12;
    reasonCodes.push("feedback_adjusted");
    negativeHint =
      locale === "zh-CN"
        ? "已参考你对拔干质地的反馈，建议做好妆前保湿"
        : "Note: matte texture flagged against your past dryness feedback";
  }
  if (negatives["too-deep"] > 0 && (sku.shadeDepth ?? 2) >= 4) {
    score -= 12;
    reasonCodes.push("feedback_adjusted");
    negativeHint =
      locale === "zh-CN"
        ? "已参考你对偏深色号的反馈，建议少量点涂"
        : "Adjusted for your past 'too deep' feedback — apply lightly";
  }
  if (negatives["over-budget"] > 0 && sku.priceTier === "prestige") {
    score -= 10;
    reasonCodes.push("feedback_adjusted");
  }
  if (vanityMap[sku.id] === "too-yellow" || vanityMap[sku.id] === "too-dry" || vanityMap[sku.id] === "too-deep") {
    score -= 22;
    negativeHint =
      locale === "zh-CN"
        ? "你在梳妆台将其标为踩雷闲置"
        : "Marked as a mismatch in your Vanity";
  }

  // Style affinity slight tie-breaker
  if (sku.styles.includes(styleDNA.styleAnchor)) {
    score += 4;
    reasonCodes.push("style_match");
  }

  const bounded = Math.max(15, Math.min(99, Math.round(score)));
  let verdict: SuitabilityVerdict = "try-with-care";
  if (bounded >= 76 && !negativeHint) verdict = "strong-match";
  else if (bounded < 56 || vanityMap[sku.id] === "too-yellow" || vanityMap[sku.id] === "too-dry") {
    verdict = "high-risk";
  }

  const summary = buildSuitabilitySummary(sku, reasonCodes, offer, locale);
  const similarOwnedSkuId = findSimilarOwnedSku(sku, vanityMap, allSkus);

  return {
    score: bounded,
    verdict,
    reasonCodes: [...new Set(reasonCodes)],
    summary,
    negativeHint,
    similarOwnedSkuId,
    offer,
  };
}

function buildSuitabilitySummary(
  sku: CatalogSku,
  reasonCodes: string[],
  offer: MarketOffer,
  locale: LocaleCode,
): string {
  const parts: string[] = [];
  if (reasonCodes.includes("undertone_match")) {
    parts.push(locale === "zh-CN" ? "底色契合" : "Undertone match");
  } else if (reasonCodes.includes("undertone_compatible")) {
    parts.push(locale === "zh-CN" ? "中性百搭调" : "Compatible neutral tone");
  } else if (reasonCodes.includes("undertone_contrast")) {
    parts.push(locale === "zh-CN" ? "冷暖略反差" : "Undertone contrast");
  }

  if (reasonCodes.includes("skin_match")) {
    parts.push(locale === "zh-CN" ? "肤质友好" : "Skin-type fit");
  } else if (reasonCodes.includes("skin_mismatch")) {
    parts.push(locale === "zh-CN" ? "质地需打底调节" : "Prep skin for finish");
  }

  if (reasonCodes.includes("anchor_calibrated")) {
    parts.push(locale === "zh-CN" ? "与基准色号高度呼应" : "Matches your anchor shade");
  }

  if (offer.availability === "local-official") {
    parts.push(locale === "zh-CN" ? "本土官方可购" : "Local official stock");
  } else {
    parts.push(locale === "zh-CN" ? "跨境参考" : "Cross-border");
  }

  return parts.join(" · ") || (locale === "zh-CN" ? sku.tone : `${sku.undertone} undertone`);
}

function getDupeSubGroup(sku: CatalogSku): string | null {
  const sub = String(sku.subCategory ?? "").toLowerCase();
  if (sku.categoryId === "eye") {
    if (sub === "mascara" || sub === "lash-primer") return "lash";
    if (sub === "eyeliner") return "eyeliner";
    if (sub === "single-glitter") return "single-glitter";
    return "eyeshadow-palette";
  }
  if (sku.categoryId === "contour") {
    if (sub === "highlighter") return "highlighter";
    return "bronzer-contour";
  }
  if (sku.categoryId === "powder") {
    if (sub === "setting-spray") return "setting-spray";
    if (sub === "loose-powder") return "loose-powder";
    return "pressed-powder";
  }
  return null;
}

export function findShadeAlternatives(
  referenceSku: CatalogSku,
  allSkus: CatalogSku[],
  styleDNA: StyleDNA,
  options: {
    localOnly?: boolean;
    crossBrandOnly?: boolean;
    skinFilter?: SkinProfileFilter;
    budgetTier?: PriceTier;
    limit?: number;
    vanityMap?: Record<number, VanityItemStatus>;
    feedback?: RecommendationFeedback[];
    locale?: LocaleCode;
  } = {},
): ShadeAlternativeMatch[] {
  const {
    localOnly = false,
    crossBrandOnly = true,
    skinFilter = "all",
    budgetTier = "all",
    limit = 6,
    vanityMap = {},
    feedback = [],
    locale = "zh-CN",
  } = options;

  const refOffer = getOfferForMarket(referenceSku, styleDNA.market);
  const baseCandidates = allSkus
    .filter((candidate) => candidate.id !== referenceSku.id)
    .filter((candidate) => candidate.categoryId === referenceSku.categoryId)
    .filter((candidate) => !crossBrandOnly || candidate.spuId !== referenceSku.spuId)
    .filter((candidate) => !localOnly || getOfferForMarket(candidate, styleDNA.market).availability === "local-official")
    .filter((candidate) => skinFilter === "all" || candidate.skinTags.includes(skinFilter))
    .filter((candidate) => budgetTier === "all" || candidate.priceTier === budgetTier);

  const refSubGroup = getDupeSubGroup(referenceSku);
  const subGrouped = refSubGroup
    ? baseCandidates.filter((candidate) => getDupeSubGroup(candidate) === refSubGroup)
    : baseCandidates;
  const candidatePool = subGrouped.length > 0 ? subGrouped : baseCandidates;

  return candidatePool
    .map((candidate) => {
      const de = deltaE76(referenceSku.colorLab, candidate.colorLab);
      const similarityScore = colorSimilarityScore(referenceSku.colorLab, candidate.colorLab);
      const suitability = evaluateSkuSuitability(candidate, styleDNA, vanityMap, feedback, allSkus, locale);
      const candOffer = suitability.offer;

      let priceSavingsPercent: number | null = null;
      const refUsd = referenceSku.priceAmount;
      const candUsd = candidate.priceAmount;
      if (refUsd > 0 && candUsd < refUsd) {
        priceSavingsPercent = Math.round(((refUsd - candUsd) / refUsd) * 100);
      } else if (refOffer.currency === candOffer.currency && refOffer.priceAmount > 0 && candOffer.priceAmount < refOffer.priceAmount) {
        priceSavingsPercent = Math.round(((refOffer.priceAmount - candOffer.priceAmount) / refOffer.priceAmount) * 100);
      }

      return {
        sku: candidate,
        deltaE: de,
        similarityScore,
        colorDiffNote: describeColorDifference(referenceSku.colorLab, candidate.colorLab, locale),
        suitability,
        priceSavingsPercent,
        isLocalOfficial: candOffer.availability === "local-official",
      };
    })
    .sort((a, b) => {
      const localDelta = localOnly ? 0 : (b.isLocalOfficial ? 4 : 0) - (a.isLocalOfficial ? 4 : 0);
      const rankA = a.similarityScore * 0.72 + a.suitability.score * 0.28 + (a.isLocalOfficial ? 4 : 0);
      const rankB = b.similarityScore * 0.72 + b.suitability.score * 0.28 + (b.isLocalOfficial ? 4 : 0);
      return rankB - rankA + localDelta * 0.01;
    })
    .slice(0, limit);
}

export function inferSwatchUndertone(hex: string): Exclude<Undertone, "unknown"> {
  const lab = hexToLab(hex);
  const warmScore = lab.b - lab.a * 0.45;
  if (warmScore >= 10) return "warm";
  if (warmScore <= 2) return "cool";
  return "neutral";
}

export function findClosestSkusByHex(
  hex: string,
  allSkus: CatalogSku[],
  options: {
    categoryId?: BeautyCategoryId | "all";
    market?: MarketCode;
    limit?: number;
    locale?: LocaleCode;
  } = {},
): HexShadeMatch[] {
  const { categoryId = "lip", market = "CN", limit = 5, locale = "zh-CN" } = options;
  const targetLab = hexToLab(hex);

  return allSkus
    .filter((sku) => sku.domain === "beauty")
    .filter((sku) => categoryId === "all" || sku.categoryId === categoryId)
    .map((sku) => {
      const de = deltaE76(targetLab, sku.colorLab);
      const similarityScore = colorSimilarityScore(targetLab, sku.colorLab);
      const offer = getOfferForMarket(sku, market);
      return {
        sku,
        deltaE: de,
        similarityScore,
        colorDiffNote: describeColorDifference(targetLab, sku.colorLab, locale),
        isLocalOfficial: offer.availability === "local-official",
        offer,
      };
    })
    .sort((a, b) => a.deltaE - b.deltaE || a.sku.id - b.sku.id)
    .slice(0, limit);
}

type SkinProfileFilter = "all" | "dry" | "oily" | "combination" | "normal";

export function compareTwoShades(
  skuA: CatalogSku,
  skuB: CatalogSku,
  styleDNA: StyleDNA,
  vanityMap: Record<number, VanityItemStatus> = {},
  feedback: RecommendationFeedback[] = [],
  allSkus: CatalogSku[] = [],
  locale: LocaleCode = "zh-CN",
): SplitShadeComparison {
  const deltaE = deltaE76(skuA.colorLab, skuB.colorLab);
  const similarityScore = colorSimilarityScore(skuA.colorLab, skuB.colorLab);
  const suitabilityA = evaluateSkuSuitability(skuA, styleDNA, vanityMap, feedback, allSkus, locale);
  const suitabilityB = evaluateSkuSuitability(skuB, styleDNA, vanityMap, feedback, allSkus, locale);

  const pA = suitabilityA.offer.priceAmount;
  const pB = suitabilityB.offer.priceAmount;
  let priceDiffNote = locale === "zh-CN" ? "两款参考价基本持平" : "Similar reference price";
  if (pA > pB * 1.15) {
    const pct = Math.round(((pA - pB) / pA) * 100);
    priceDiffNote =
      locale === "zh-CN"
        ? `${skuB.brand} 约省 ${pct}%`
        : `${skuB.brand} saves ~${pct}%`;
  } else if (pB > pA * 1.15) {
    const pct = Math.round(((pB - pA) / pB) * 100);
    priceDiffNote =
      locale === "zh-CN"
        ? `${skuA.brand} 约省 ${pct}%`
        : `${skuA.brand} saves ~${pct}%`;
  }

  return {
    skuA,
    skuB,
    deltaE,
    similarityScore,
    colorDiffNote: describeColorDifference(skuA.colorLab, skuB.colorLab, locale),
    suitabilityA,
    suitabilityB,
    priceDiffNote,
  };
}

function rankCategoryCandidates(
  categoryId: BeautyCategoryId | AccentCategoryId,
  allSkus: CatalogSku[],
  styleDNA: StyleDNA,
  options: {
    occasion: OccasionId;
    season: SeasonId;
    styleAnchor: StyleAnchor;
    budgetTier: PriceTier;
    metalTone?: MetalTone;
    anchorSku?: CatalogSku | null;
    vanityMap: Record<number, VanityItemStatus>;
    feedback: RecommendationFeedback[];
    prioritizeVanity?: boolean;
    locale: LocaleCode;
  },
): number[] {
  const pool = allSkus.filter((s) => s.categoryId === categoryId);
  if (!pool.length) return [];

  const scored = pool.map((sku) => {
    if (options.anchorSku && sku.id === options.anchorSku.id) {
      return { id: sku.id, score: 999 };
    }
    const suit = evaluateSkuSuitability(sku, styleDNA, options.vanityMap, options.feedback, allSkus, options.locale);
    let score = suit.score;

    if (
      options.prioritizeVanity &&
      (options.vanityMap[sku.id] === "holy-grail" || options.vanityMap[sku.id] === "owned")
    ) {
      score += options.vanityMap[sku.id] === "holy-grail" ? 180 : 150;
    }

    if (sku.styles.includes(options.styleAnchor)) score += 10;
    if (sku.occasions.includes(options.occasion)) score += 7;
    if (sku.seasons.includes(options.season)) score += 4;
    if (options.budgetTier !== "all" && sku.priceTier === options.budgetTier) score += 8;

    if ((categoryId === "earring" || categoryId === "necklace") && options.metalTone) {
      if (sku.metalTone === options.metalTone) score += 18;
      else if (sku.metalTone === "mixed-pearl-gold") score += 9;
      else score -= 8;
    }

    if (options.anchorSku && sku.categoryId !== options.anchorSku.categoryId) {
      const harmonySim = colorSimilarityScore(options.anchorSku.colorLab, sku.colorLab);
      if (harmonySim >= 65) score += 6;
    }

    return { id: sku.id, score };
  });

  scored.sort((a, b) => b.score - a.score || a.id - b.id);
  return scored.slice(0, 3).map((item) => item.id);
}

export function resolveEffectiveSkuId(
  slotKey: string,
  defaultSkuId: number,
  candidateSkuIds: number[],
  slotOverrides: Record<string, number> = {},
): number {
  const override = slotOverrides[slotKey];
  if (override && candidateSkuIds.includes(override)) return override;
  return defaultSkuId;
}

function buildMetalTone(undertone: StyleDNA["undertone"], topColorId: TopNecklineColorId): MetalTone {
  const top = TOP_NECKLINE_COLORS.find((item) => item.id === topColorId);
  if (undertone === "warm") return top?.toneBias === "cool" ? "mixed-pearl-gold" : "warm-gold";
  if (undertone === "cool") return top?.toneBias === "warm" ? "mixed-pearl-gold" : "cool-silver";
  return "mixed-pearl-gold";
}

function getSeasonPalette(
  undertone: StyleDNA["undertone"],
  styleAnchor: StyleAnchor,
  locale: LocaleCode,
): { seasonName: string; makeupColors: string[]; avoidColors: string[] } {
  if (undertone === "cool") {
    return {
      seasonName:
        locale === "zh-CN"
          ? styleAnchor === "korean-soft"
            ? "柔夏冷粉雾调（Soft Summer）"
            : "清冷玫瑰中性调（Cool Rose）"
          : "Soft Summer · Cool Rose",
      makeupColors: ["#E6A8B8", "#B66E80", "#8E6F7D"],
      avoidColors:
        locale === "zh-CN"
          ? ["高饱和荧光橘", "偏黄土棕色", "暖金色大面积珠光"]
          : ["Fluorescent orange", "Yellow-heavy terracotta", "Brassy gold shimmer"],
    };
  }
  if (undertone === "warm") {
    return {
      seasonName:
        locale === "zh-CN"
          ? styleAnchor === "modern-chinese"
            ? "温润秋茶调（Warm Autumn Tea）"
            : "暖春与柔秋之间（Warm Neutral）"
          : "Warm Spring / Soft Autumn",
      makeupColors: ["#D78B78", "#BA8C71", "#8C4844"],
      avoidColors:
        locale === "zh-CN"
          ? ["冷调荧光芭比粉", "高灰紫调唇色", "纯黑大面积眼影"]
          : ["Cool neon pink", "Chalky violet lips", "Heavy charcoal eyeshadow"],
    };
  }
  return {
    seasonName:
      locale === "zh-CN"
        ? "平衡中性柔雾调（Balanced Neutral）"
        : "Balanced Soft Neutral",
    makeupColors: ["#DFA292", "#A85F5E", "#9C7B70"],
    avoidColors:
      locale === "zh-CN"
        ? ["极端荧光高饱和色", "过冷发灰粉底"]
        : ["Extreme neon pigments", "Ashy over-cool bases"],
  };
}

export function generateCompleteLook(params: {
  id?: string;
  userId?: string;
  styleDNA: StyleDNA;
  occasion: OccasionId;
  season: SeasonId;
  styleAnchor?: StyleAnchor;
  topColorId?: TopNecklineColorId;
  budgetTier?: PriceTier;
  anchorSku?: CatalogSku | null;
  allSkus: CatalogSku[];
  vanityMap?: Record<number, VanityItemStatus>;
  feedback?: RecommendationFeedback[];
  prioritizeVanity?: boolean;
  lastPracticeCheckIn?: PracticeCheckIn | null;
  photoAssetId?: string | null;
  analysisJobId?: string | null;
  provider?: string;
  previewImageUrl?: string | null;
  imageProvider?: string | null;
  previewDisclosure?: string | null;
  photoObservation?: Partial<BeautyObservation> | null;
  locale?: LocaleCode;
}): LookbookRecord {
  const {
    id = `look_${Date.now()}`,
    userId = "mock-user-yuki",
    styleDNA,
    occasion,
    season,
    styleAnchor = styleDNA.styleAnchor,
    topColorId = styleDNA.defaultTopColor,
    budgetTier = styleDNA.budgetTier,
    anchorSku = null,
    allSkus,
    vanityMap = {},
    feedback = [],
    prioritizeVanity = false,
    lastPracticeCheckIn = null,
    photoAssetId = null,
    analysisJobId = null,
    provider = "veylumi-look-engine-v2",
    previewImageUrl = null,
    imageProvider = null,
    previewDisclosure = null,
    photoObservation = null,
    locale = "zh-CN",
  } = params;

  const effectiveDNA: StyleDNA = {
    ...styleDNA,
    styleAnchor,
    budgetTier,
    defaultTopColor: topColorId,
  };

  const metalTone = buildMetalTone(effectiveDNA.undertone, topColorId);
  const topMeta = TOP_NECKLINE_COLORS.find((item) => item.id === topColorId) ?? TOP_NECKLINE_COLORS[0];
  const seasonPalette = getSeasonPalette(effectiveDNA.undertone, styleAnchor, locale);
  const anchorMeta = STYLE_ANCHOR_META[styleAnchor];

  const rankOpts = {
    occasion,
    season,
    styleAnchor,
    budgetTier,
    metalTone,
    anchorSku,
    vanityMap,
    feedback,
    prioritizeVanity,
    locale,
  };

  const stepDefinitions: Array<{
    id: string;
    order: number;
    area: LookMakeupStep["area"];
    isQuickCore: boolean;
    categoryId: BeautyCategoryId;
    titleZh: string;
    titleEn: string;
    actionZh: string;
    actionEn: string;
    amountZh: string;
    amountEn: string;
    textureZh: string;
    textureEn: string;
    avoidZh: string;
    avoidEn: string;
    tutorialIds: string[];
  }> = [
    {
      id: "prep",
      order: 1,
      area: "base",
      isQuickCore: false,
      categoryId: "primer",
      titleZh: "妆前保湿与T区打底",
      titleEn: "Skin Prep & Primer Placement",
      actionZh:
        effectiveDNA.skinProfile === "oily"
          ? "仅在 T 区与鼻翼薄涂柔焦妆前乳，两颊保持轻薄保湿。"
          : "面中与眼下轻拍保湿妆前，等待 30 秒成膜后再上底妆。",
      actionEn:
        effectiveDNA.skinProfile === "oily"
          ? "Press a thin blur primer over the T-zone and sides of nose only."
          : "Tap hydrating primer across cheeks and under-eyes; wait 30s to set.",
      amountZh: "半颗黄豆大小",
      amountEn: "Pea-sized thin layer",
      textureZh: effectiveDNA.skinProfile === "oily" ? "局部柔焦控油" : "水润抓粉乳液",
      textureEn: effectiveDNA.skinProfile === "oily" ? "Soft-matte blur" : "Hydrating grip",
      avoidZh: "避免全脸厚叠油润妆前，容易导致底妆移位。",
      avoidEn: "Avoid heavy layers on oily zones to prevent base sliding.",
      tutorialIds: [effectiveDNA.skinProfile === "dry" ? "tutorial-dry-base" : "tutorial-oily-base"],
    },
    {
      id: "conceal",
      order: 2,
      area: "base",
      isQuickCore: false,
      categoryId: "concealer",
      titleZh: "分区遮瑕与泪沟提亮",
      titleEn: "Targeted Concealing & Tear-Trough Lift",
      actionZh: "黑眼圈边缘与鼻翼泛红点涂轻薄遮瑕，再用细节刷仅拍开边缘。",
      actionEn: "Dot concealer at the lower shadow line and redness; tap edges outward only.",
      amountZh: "每处 2–3 小点",
      amountEn: "2–3 micro dots per zone",
      textureZh: "水润高延展遮瑕液",
      textureEn: "Hydrating serum concealer",
      avoidZh: "不要直接刷在紧贴下睫毛的卧蚕区，容易卡出细纹。",
      avoidEn: "Keep product out of immediate lower lash creases.",
      tutorialIds: ["tutorial-conceal-teartrough"],
    },
    {
      id: "foundation",
      order: 3,
      area: "base",
      isQuickCore: false,
      categoryId: "base",
      titleZh: "轻薄均匀底妆（面中厚、轮廓薄）",
      titleEn: "Sheer-to-Medium Base Blending",
      actionZh: "从苹果肌向发际线由内向外垂直拍开，保留下颌线自然衔接。",
      actionEn: "Press from center cheeks outward with a damp sponge for seamless jawline fade.",
      amountZh: "半泵起少量叠加",
      amountEn: "Half-pump, build only on center",
      textureZh: effectiveDNA.skinProfile === "oily" ? "自然柔雾" : "清透缎光",
      textureEn: effectiveDNA.skinProfile === "oily" ? "Soft natural matte" : "Luminous satin",
      avoidZh: "不要来回拉扯涂抹，也不必用粉底反复遮盖已遮瑕区域。",
      avoidEn: "Avoid dragging back and forth over concealed areas.",
      tutorialIds: [effectiveDNA.skinProfile === "dry" ? "tutorial-dry-base" : "tutorial-oily-base"],
    },
    {
      id: "set",
      order: 4,
      area: "base",
      isQuickCore: false,
      categoryId: "powder",
      titleZh: "八点轻量定妆",
      titleEn: "Selective Zone Setting",
      actionZh: "先用散粉刷轻扫眉部、上眼皮与鼻翼；两颊若追求光泽可保留微光不重压。",
      actionEn: "Lightly dust brows, lids, and around nose; keep cheekbones luminous.",
      amountZh: "余粉轻按 10–15 下",
      amountEn: "Light press with excess tapped off",
      textureZh: "微米级透明/浅米定妆粉",
      textureEn: "Finely milled translucent powder",
      avoidZh: "干皮不要在眼下与苹果肌大面积厚压粉饼。",
      avoidEn: "Avoid heavy pressing under dry eyes.",
      tutorialIds: ["tutorial-oily-base", "tutorial-chinese-elegance"],
    },
    {
      id: "sculpt",
      order: 5,
      area: "base",
      isQuickCore: false,
      categoryId: "contour",
      titleZh: "自然骨相修容与鼻影",
      titleEn: "Soft Structural Contour & Nose Bridge",
      actionZh: "从眉头下方顺着鼻梁侧轻扫短弧线，下颌缘向耳垂后轻扫收窄。",
      actionEn: "Blend soft taupe contour along the brow-nose socket and under jawline.",
      amountZh: "刷具抖落余粉后上脸",
      amountEn: "Tap brush excess before touching skin",
      textureZh: effectiveDNA.undertone === "cool" ? "偏灰冷棕阴影" : "柔和中性灰棕",
      textureEn: effectiveDNA.undertone === "cool" ? "Cool grey-taupe" : "Neutral soft taupe",
      avoidZh: "避免从鼻头直拉两条硬线到山根，生硬感极强。",
      avoidEn: "Avoid two unbroken harsh lines along the nose.",
      tutorialIds: ["tutorial-contour-nose"],
    },
    {
      id: "brow",
      order: 6,
      area: "brow",
      isQuickCore: false,
      categoryId: "brow",
      titleZh: "毛流感自然定眉",
      titleEn: "Feathered Brow Definition",
      actionZh: "先填补眉尾空隙与眉峰转折，再用染眉膏逆刷后顺梳立起眉头。",
      actionEn: "Fill sparse tail strokes first, then brush brow gel upward at the inner brow.",
      amountZh: "眉头减淡、眉腰实、眉尾收细",
      amountEn: "Lighter front, clean defined tail",
      textureZh: "细芯眉笔 + 透明/浅棕染眉膏",
      textureEn: "Micro pencil + airy brow gel",
      avoidZh: "不要把眉头画成方正直角，压低眉眼距离。",
      avoidEn: "Avoid boxy, harsh inner brow corners.",
      tutorialIds: ["tutorial-brow-wild"],
    },
    {
      id: "eye",
      order: 7,
      area: "eye",
      isQuickCore: true,
      categoryId: "eye",
      titleZh: "核心消肿眼妆与睫毛定型",
      titleEn: "Quick-Core Eye Definition & Lashes",
      actionZh:
        lastPracticeCheckIn === "eye-tricky"
          ? "【实操加强】只用 2 个颜色：浅哑光色大面积铺眼窝消肿，深棕贴睫毛根部平拉 3mm 替代硬眼线，刷出根根分明睫毛。"
          : "浅哑光铺底消肿，深一号色压在眼尾后 1/3 晕染拉长，睫毛夹翘后从根部轻刷。",
      actionEn:
        lastPracticeCheckIn === "eye-tricky"
          ? "[Focused Tip] Keep to 2 shades: matte neutral lid wash + soft brown shadow smudged 3mm at outer lash line + clean mascara."
          : "Sweep matte neutral wash across lid, deepen outer third, curl lashes and coat roots.",
      amountZh: "眼尾逐层少量加深",
      amountEn: "Build depth at outer third only",
      textureZh: "低饱和哑光 + 微细提亮",
      textureEn: "Low-saturation matte + subtle shimmer",
      avoidZh: "眉下保留 7–8mm 留白，避免大片深黑压眼眶。",
      avoidEn: "Leave clean space beneath brow bone; skip thick black shadow.",
      tutorialIds: ["tutorial-eye-puffy", "tutorial-korean-daily"],
    },
    {
      id: "finish",
      order: 8,
      area: "cheek",
      isQuickCore: true,
      categoryId: "blush",
      titleZh: "面中腮红提气与唇色呼应",
      titleEn: "Quick-Core Cheek Glow & Lip Harmony",
      actionZh: `腮红落点在外眼角正下方约 2cm 处向太阳穴斜扫，配合今日「${topMeta.nameZh}」领口选${effectiveDNA.undertone === "cool" ? "清冷玫瑰豆沙" : "暖杏茶棕"}口红咬唇晕染。`,
      actionEn: `Place blush 2cm below the outer eye sweeping toward temples; pair with a ${effectiveDNA.undertone === "cool" ? "cool rosewood" : "warm peach-tea"} lip to echo your ${topMeta.nameEn} neckline.`,
      amountZh: "液体/膏状取绿豆半颗先拍手背再上脸",
      amountEn: "Tap half a grain on back of hand first",
      textureZh: "清透光泽或柔雾融肤",
      textureEn: "Dewy skin-melt or soft blur",
      avoidZh: "腮红落点不要低于鼻翼水平线，避免显面部下垂。",
      avoidEn: "Keep blush above nostril line for visual lift.",
      tutorialIds: ["tutorial-milktea", "tutorial-clean-girl"],
    },
  ];

  // Add step 9 conceptually inside quick core? Wait: quick-core has 3 core steps (foundation/base + eye + blush/lip). Let's make sure a dedicated lip step exists OR step 8 covers cheek + lip and step 3 covers quick base so 3 steps are isQuickCore = true!
  // Let's also allow Step 8 = Cheek (blush) + add Step 8b or mark foundation (step 3) + eye (step 7) + finish (step 8) as isQuickCore = true, AND ensure lip category SKU is also featured in a dedicated quick-core or step 8! Better: let's keep 8 steps total where Step 7 = Eye, Step 8 = Lip, and Step 6 = Blush? Let's check PRD §9.2: 8 steps (prep, conceal, foundation, set, sculpt, eye, blush, lip) — oh! Having step 6=brow+sculpt or step 1=prep, 2=conceal, 3=base, 4=set, 5=contour, 6=eye, 7=blush, 8=lip covers ALL 8 makeup categories cleanly AND keeps 8 steps (plus brow in prep/brow step or step 5)!
  // Actually let's check: having step 3 (foundation), step 6 (eye), step 7 (blush), step 8 (lip) — if 3 steps are quick-core: Base (foundation), Eye (eye), Cheek & Lip (let's make Step 7 Blush + Step 8 Lip, with Base + Eye + Lip or Blush as quick core, or 3 quick core = Foundation, Eye, Lip and Blush tucked in step 7). Even cleaner: mark Foundation (step 3), Eye (step 7), and Blush+Lip (step 8) OR Base, Cheek, Lip! Wait — if Step 7 is Blush and Step 8 is Lip, then marking Step 3 (Base), Step 7 (Blush), Step 8 (Lip) or Eye/Blush/Lip gives 3 Quick Core steps, and in Quick Mode user gets the essential 5-minute trio (Base/Conceal, Eye/Brow, Cheek/Lip)! Let's make step 3 (`foundation`), step 7 (`eye`), step 8 (`lip` + `blush` in step 6/7) — let's make step definitions map cleanly:
  // Step 1: prep (`primer`)
  // Step 2: conceal (`concealer`)
  // Step 3: foundation (`base`) [isQuickCore: true]
  // Step 4: set (`powder`)
  // Step 5: sculpt (`contour`)
  // Step 6: brow (`brow`)
  // Step 7: eye (`eye`) [isQuickCore: true]
  // Step 8: blush (`blush`) -> let's swap step 6/8 or include Lip! Wait: we want LIP SKU directly in the 8-step plan! Let's check: in step 1-8:
  // 1. prep (`primer`)
  // 2. conceal (`concealer`)
  // 3. foundation (`base`) -> quick core
  // 4. set (`powder`)
  // 5. sculpt (`contour`)
  // 6. brow-eye (`eye`, plus brow note/tutorial) -> quick core
  // 7. blush (`blush`)
  // 8. lip (`lip`) -> quick core!
  // Let's also include `brow` SKU in `eye` or `prep`? Wait: if we have 9 beauty categories (`primer, concealer, base, powder, contour, brow, eye, blush, lip`), let's make the 8 steps map to:
  // 1: primer, 2: concealer, 3: base (Quick Core), 4: powder, 5: contour, 6: brow, 7: eye (Quick Core), 8: blush+lip (or 9? No, PRD says 8 steps; let's keep 8 steps and when Step 8 is Lip we can pick blush in Step 7 and lip in Step 8, and mention brow grooming in Step 1 prep OR keep 8 steps = 1: primer, 2: concealer, 3: base, 4: powder, 5: contour, 6: brow, 7: blush, 8: lip? Wait: eye needs its own SKU!). Let's simply make Step 6 = Brow & Eye (or keep 8 steps: prep+primer, conceal, base, set+powder, contour, brow, eye, blush, lip = 9? No, step 4 = conceal & prep? Let's check: what if Step 1 = Prep (`primer`), Step 2 = Conceal & Base (`base` / `concealer`), Step 3 = Set & Sculpt (`powder` / `contour`), Step 4 = Brow (`brow`), Step 5 = Eye (`eye`), Step 6 = Blush (`blush`), Step 7 = Lip (`lip`), Step 8 = Final Touch?). Better yet: having **8 clean steps** (`1. 妆前打底 primer`, `2. 分区遮瑕 concealer`, `3. 均匀底妆 base` [QuickCore], `4. 轻薄定妆 powder`, `5. 骨相修容与眉形 contour` [or brow], `6. 眼部消肿塑形 eye` [QuickCore], `7. 面中腮红提气 blush`, `8. 唇部呼应定妆 lip` [QuickCore]) covers 8 core steps AND puts `brow` in Step 1 or `brow` step if we want! Wait: why not have 8 steps covering all 8 most-frequent steps, and `brow` as candidate/secondary in Step 6 or make the full plan 9 steps (`8` makeup + brow) or keep 8 steps where Step 5 is `brow` and Step 4 is `powder`+`contour`? Let's keep **8 steps** cleanly matching `PRD-v1.md`:
  // 1. prep (`primer`)
  // 2. conceal (`concealer`)
  // 3. foundation (`base`) [isQuickCore: true]
  // 4. set (`powder`)
  // 5. sculpt (`contour`)
  // 6. brow-eye (`eye`, plus `brow` in `tutorialIds`) [isQuickCore: true]
  // 7. blush (`blush`)
  // 8. lip (`lip`) [isQuickCore: true]
  // Let's update stepDefinitions to exactly this clean 8-step order so Base, Eye, Blush, and Lip ALL get dedicated SKUs!

  const finalStepSpecs = [
    stepDefinitions[0], // 1. primer
    stepDefinitions[1], // 2. concealer
    { ...stepDefinitions[2], isQuickCore: true }, // 3. base (Quick Core #1)
    stepDefinitions[3], // 4. powder
    stepDefinitions[4], // 5. contour
    {
      ...stepDefinitions[6],
      id: "eye",
      order: 6,
      isQuickCore: true, // 6. eye (Quick Core #2)
      titleZh: "眉眼消肿与睫毛定位",
      titleEn: "Quick-Core Brow Framing & Eye Definition",
      tutorialIds: ["tutorial-eye-puffy", "tutorial-brow-wild", "tutorial-korean-daily"],
    },
    {
      id: "blush",
      order: 7,
      area: "cheek" as const,
      isQuickCore: false,
      categoryId: "blush" as const,
      titleZh: "面中膨胀与氛围腮红",
      titleEn: "Lifted Cheek & Flush Placement",
      actionZh: "外眼角正下方约 2cm 起笔向太阳穴轻拍晕染，自然提拉面中比例。",
      actionEn: "Tap blush starting 2cm under outer eye corner, blending gently upward.",
      amountZh: "少量取粉先在手背匀色",
      amountEn: "Tap excess on back of hand first",
      textureZh: "贴肤膏状/柔雾腮红",
      textureEn: "Skin-melting cream or soft blur",
      avoidZh: "落点勿低于鼻翼水平线。",
      avoidEn: "Keep placement above nostril level.",
      tutorialIds: ["tutorial-milktea", "tutorial-korean-daily"],
    },
    {
      id: "lip",
      order: 8,
      area: "lip" as const,
      isQuickCore: true, // 8. lip (Quick Core #3)
      categoryId: "lip" as const,
      titleZh: "唇妆收尾与领口色彩呼应",
      titleEn: "Quick-Core Lip Harmony Finish",
      actionZh:
        locale === "zh-CN"
          ? `内深外浅点涂晕染，配合今日「${topMeta.nameZh}」领口平衡整张脸明度。`
          : `Apply gradient lip concentrated at center to balance your ${topMeta.nameEn} neckline.`,
      actionEn: `Apply gradient lip concentrated at center to balance your ${topMeta.nameEn} neckline.`,
      amountZh: "薄涂两层更显清透质感",
      amountEn: "Two sheer layers for longevity",
      textureZh: styleAnchor === "korean-soft" ? "水光成膜唇釉" : "柔雾/缎光唇膏",
      textureEn: styleAnchor === "korean-soft" ? "Dewy tint" : "Soft satin lip",
      avoidZh: "避免唇线过硬生硬勾勒，保持边缘柔和过渡。",
      avoidEn: "Keep lip perimeter softly diffused.",
      tutorialIds: ["tutorial-milktea", "tutorial-chinese-elegance", "tutorial-clean-girl"],
    },
  ];

  const makeupPlan: LookMakeupStep[] = finalStepSpecs.map((spec) => {
    const candidates = rankCategoryCandidates(spec.categoryId, allSkus, effectiveDNA, rankOpts);
    return {
      id: spec.id,
      order: spec.order,
      area: spec.area,
      isQuickCore: spec.isQuickCore,
      title: locale === "zh-CN" ? spec.titleZh : spec.titleEn,
      action:
        spec.id === "foundation" && lastPracticeCheckIn === "base-cakey"
          ? locale === "zh-CN"
            ? `【实操加强】先喷一次保湿喷雾再用微湿粉扑少量点拍：${spec.actionZh}`
            : `[Focused Tip] Use a damp sponge with half the usual amount: ${spec.actionEn}`
          : locale === "zh-CN"
            ? spec.actionZh
            : spec.actionEn,
      amount: locale === "zh-CN" ? spec.amountZh : spec.amountEn,
      texture: locale === "zh-CN" ? spec.textureZh : spec.textureEn,
      avoid: locale === "zh-CN" ? spec.avoidZh : spec.avoidEn,
      productCategoryId: spec.categoryId,
      primarySkuId: candidates[0] ?? 1,
      candidateSkuIds: candidates.length ? candidates : [1],
      tutorialIds: spec.tutorialIds,
    };
  });

  // 20% MECE Face-Framing Harmony (Earring + Necklace + Hairwear + Bag)
  const earringCandidates = rankCategoryCandidates("earring", allSkus, effectiveDNA, rankOpts);
  const necklaceCandidates = rankCategoryCandidates("necklace", allSkus, effectiveDNA, rankOpts);
  const hairwearCandidates = rankCategoryCandidates("hairwear", allSkus, effectiveDNA, rankOpts);
  const bagCandidates = rankCategoryCandidates("bag", allSkus, effectiveDNA, rankOpts);

  const flatteringTopColors = TOP_NECKLINE_COLORS.filter(
    (item) => item.toneBias === effectiveDNA.undertone || item.toneBias === "neutral",
  )
    .slice(0, 3)
    .map((item) => ({
      id: item.id,
      name: locale === "zh-CN" ? item.nameZh : item.nameEn,
      hex: item.hex,
    }));

  const metalLabel =
    metalTone === "warm-gold"
      ? locale === "zh-CN"
        ? "暖金色金属（18K 金）"
        : "Warm Gold (18K Plated)"
      : metalTone === "cool-silver"
        ? locale === "zh-CN"
          ? "冷银白金属（镀铑/纯银）"
          : "Cool Silver / Rhodium"
        : locale === "zh-CN"
          ? "柔光珍珠 + 浅香槟金"
          : "Luminous Pearl + Soft Gold";

  const makeupAdjustment =
    topMeta.toneBias === "cool" && effectiveDNA.undertone === "warm"
      ? locale === "zh-CN"
        ? `你偏暖调肌肤穿「${topMeta.nameZh}」等冷调领口时，建议唇颊改走中性玫瑰/蜜桃茶调，并用暖金耳饰把面部气色拉回温暖平衡。`
        : `When wearing cool ${topMeta.nameEn}, bridge the contrast with neutral-rose cheeks and warm gold jewelry near the face.`
      : topMeta.id === "black"
        ? locale === "zh-CN"
          ? "纯黑领口容易放大面部阴影与眼下暗沉：底妆保持中心透亮，唇妆加一档提气色，配金属耳圈打破沉闷。"
          : "Crisp black deepens facial contrast: keep under-eyes bright, elevate lip saturation slightly, and add bright metallic earrings."
        : locale === "zh-CN"
          ? `「${topMeta.nameZh}」与你的${effectiveDNA.undertone === "cool" ? "冷调" : effectiveDNA.undertone === "warm" ? "暖调" : "中性"}肤色同频衬肤，保持低饱和唇颊呼应即可呈现松弛高级感。`
          : `${topMeta.nameEn} naturally flatters your ${effectiveDNA.undertone} undertone—keep cheek and lip saturation cohesive for effortless polish.`;

  const faceFraming: FaceFramingHarmony = {
    topColorId,
    topColorName: locale === "zh-CN" ? topMeta.nameZh : topMeta.nameEn,
    topColorHex: topMeta.hex,
    makeupAdjustment,
    flatteringTopColors,
    metalTone,
    metalLabel,
    slots: [
      {
        slot: "earring" as AccentCategoryId,
        title: locale === "zh-CN" ? "耳际金属与轮廓点睛" : "Face-Framing Earrings",
        rationale:
          locale === "zh-CN"
            ? `依据你的${effectiveDNA.undertone === "cool" ? "冷调" : effectiveDNA.undertone === "warm" ? "暖调" : "中性"}底色匹配「${metalLabel}」，在耳际形成自然反光板并柔和下颌线。`
            : `Matched to ${metalLabel} to act as a natural light reflector near your jawline.`,
        tip:
          locale === "zh-CN"
            ? "日常通勤优先小耳圈或贴耳单钻耳钉，与眼妆光泽同频而不抢镜。"
            : "Favor delicate hoops or solitaire studs for daytime so they echo lid luminosity.",
        primarySkuId: earringCandidates[0] ?? 1,
        candidateSkuIds: earringCandidates,
      },
      {
        slot: "necklace" as AccentCategoryId,
        title: locale === "zh-CN" ? "锁骨与领口颈饰呼应" : "Collarbone Necklace",
        rationale:
          locale === "zh-CN"
            ? `在「${topMeta.nameZh}」领口与唇颊之间建立「${metalLabel}」过渡锚点，拉伸颈部留白。`
            : `Bridges your ${topMeta.nameEn} neckline and lip color with ${metalLabel} collarbone shine.`,
        tip:
          locale === "zh-CN"
            ? "细锁骨链或温润珍珠颈链能自然串联面部与上衣视觉重心。"
            : "A fine collarbone chain or pearl choker links facial warmth directly to your neckline.",
        primarySkuId: necklaceCandidates[0] ?? 1,
        candidateSkuIds: necklaceCandidates,
      },
      {
        slot: "hairwear" as AccentCategoryId,
        title: locale === "zh-CN" ? "颅顶与发际头饰氛围" : "Hairwear & Crown Accent",
        rationale:
          locale === "zh-CN"
            ? "在颅顶与侧发加入低饱和发箍、抓夹或真丝发圈，优化头包脸比例并稳住整体色温。"
            : "Balances crown volume and hairline framing around the face with cohesive color temperature.",
        tip:
          locale === "zh-CN"
            ? "法式缎面发箍/真丝大肠圈增加温柔松弛感，醋酸抓夹半扎最显颅顶轻盈。"
            : "Half-up claw clips lift crown height, while satin headbands or silk scrunchies soften the jawline.",
        primarySkuId: hairwearCandidates[0] ?? 1,
        candidateSkuIds: hairwearCandidates,
      },
      {
        slot: "bag" as AccentCategoryId,
        title: locale === "zh-CN" ? "视觉收尾包袋点缀" : "Cohesive Bag Accent",
        rationale:
          locale === "zh-CN"
            ? `包袋色系与今日妆容主色相呼应，让「妆面 + 领口 + 配饰」落在一个调色盘内。`
            : "Bridges your lip/cheek color story with your neckline palette for one unified impression.",
        tip:
          locale === "zh-CN"
            ? "腋下包或小号手提包可将视觉重心上移至腰线以上，更显轻盈。"
            : "Higher-carried shoulder or hand totes keep visual weight lifted.",
        primarySkuId: bagCandidates[0] ?? 1,
        candidateSkuIds: bagCandidates,
      },
    ],
  };

  const harmonyPalette: HarmonyPalette = {
    seasonName: seasonPalette.seasonName,
    makeupColors: seasonPalette.makeupColors,
    topColorHex: topMeta.hex,
    topColorId,
    metalTone,
    avoidColors: seasonPalette.avoidColors,
    rationale: makeupAdjustment,
  };

  const occasionLabels: Record<OccasionId, { zh: string; en: string }> = {
    "quick-commute": { zh: "早八极速通勤", en: "Quick Morning Commute" },
    "office-meeting": { zh: "正式职场会议", en: "Executive Office" },
    "soft-date": { zh: "温柔约会", en: "Soft Date" },
    "photo-ready": { zh: "上镜拍照", en: "Photo-Ready Glow" },
    "evening-social": { zh: "轻晚宴聚会", en: "Evening Social" },
    "weekend-travel": { zh: "周末松弛旅行", en: "Weekend Escape" },
  };

  const occLabel = occasionLabels[occasion] ?? occasionLabels["quick-commute"];
  const title =
    anchorSku
      ? locale === "zh-CN"
        ? `以 ${anchorSku.shadeZh || anchorSku.shade} 为灵感的${anchorMeta.nameZh}`
        : `${anchorMeta.nameEn} Built Around ${anchorSku.shade}`
      : locale === "zh-CN"
        ? `${anchorMeta.nameZh} · ${occLabel.zh}`
        : `${anchorMeta.nameEn} · ${occLabel.en}`;

  const undertoneLabel =
    effectiveDNA.undertone === "warm"
      ? locale === "zh-CN"
        ? "暖调"
        : "Warm"
      : effectiveDNA.undertone === "cool"
        ? locale === "zh-CN"
          ? "冷调"
          : "Cool"
        : locale === "zh-CN"
          ? "中性调"
          : "Neutral";

  const skinLabels: Record<string, { zh: string; en: string }> = {
    dry: { zh: "干皮", en: "Dry" },
    oily: { zh: "油皮", en: "Oily" },
    combination: { zh: "混合皮", en: "Combination" },
    normal: { zh: "中性肤质", en: "Normal" },
  };
  const skinLabel = skinLabels[effectiveDNA.skinProfile] ?? skinLabels.combination;

  const baseObservation: BeautyObservation = {
    faceShape: photoObservation?.faceShape ?? effectiveDNA.faceShape,
    undertone: photoObservation?.undertone ?? undertoneLabel,
    skinCondition:
      photoObservation?.skinCondition ??
      (locale === "zh-CN" ? `${skinLabel.zh} · ${anchorMeta.nameZh}` : `${skinLabel.en} · ${anchorMeta.nameEn}`),
    direction: title,
    confidence: photoObservation?.confidence ?? 88,
    caveats: photoObservation?.caveats ?? [
      locale === "zh-CN"
        ? "色号与配色基于你的 Style DNA 与 CIELAB 色度模型推导，实际显色受室内光线与唇底色影响。"
        : "Matched from your Style DNA and CIELAB color metrics; natural lighting affects final perceived shade.",
    ],
    colorProfile: photoObservation?.colorProfile ?? {
      season: seasonPalette.seasonName,
      palette: [...seasonPalette.makeupColors, topMeta.hex],
      bestColors:
        effectiveDNA.undertone === "cool"
          ? locale === "zh-CN"
            ? ["冷灰粉", "玫瑰豆沙", "芋泥木质", "月光银"]
            : ["Dusty rose", "Cool mauve", "Plum berry", "Moonlight silver"]
          : locale === "zh-CN"
            ? ["柔杏蜜桃", "乌龙奶茶", "暖玫瑰棕", "香槟金"]
            : ["Soft peach", "Oolong milk tea", "Warm rosewood", "Champagne gold"],
      avoidColors: seasonPalette.avoidColors,
    },
    skinObservation: photoObservation?.skinObservation ?? {
      summary:
        locale === "zh-CN"
          ? `当前方案围绕「${skinLabel.zh}」持妆需求与「${undertoneLabel}」底色协调设计。`
          : `Formulated around ${skinLabel.en} wear longevity and ${undertoneLabel} undertone harmony.`,
      areas:
        effectiveDNA.skinProfile === "oily"
          ? locale === "zh-CN"
            ? ["T区局部控油定妆", "面中保留轻薄光泽"]
            : ["Targeted T-zone powder", "Keep outer perimeter sheer"]
          : locale === "zh-CN"
            ? ["眼下与鼻翼加强保湿", "膏状/液体颊彩更贴肤"]
            : ["Hydrate under-eye & nose wings", "Cream/liquid cheek textures melt best"],
      caveat:
        locale === "zh-CN"
          ? "这是彩妆搭配与质地参考，不替代皮肤检测或医学建议。"
          : "Cosmetic texture guidance only, not a dermatological diagnosis.",
    },
    styleMatches: photoObservation?.styleMatches ?? [
      {
        id: styleAnchor,
        name: locale === "zh-CN" ? anchorMeta.nameZh : anchorMeta.nameEn,
        score: 94,
        why: locale === "zh-CN" ? anchorMeta.descZh : anchorMeta.descEn,
        colors: seasonPalette.makeupColors,
      },
      {
        id: "editorial-commute",
        name: locale === "zh-CN" ? STYLE_ANCHOR_META["editorial-commute"].nameZh : STYLE_ANCHOR_META["editorial-commute"].nameEn,
        score: 88,
        why: locale === "zh-CN" ? "兼顾通勤高效与自然提气" : "Balanced everyday polish",
        colors: ["#D78B78", "#BA8C71", "#E8DFD2"],
      },
      {
        id: "korean-soft",
        name: locale === "zh-CN" ? STYLE_ANCHOR_META["korean-soft"].nameZh : STYLE_ANCHOR_META["korean-soft"].nameEn,
        score: 84,
        why: locale === "zh-CN" ? "强调眼颊消肿与低饱和过渡" : "Soft-focus eye and cheek transitions",
        colors: ["#DFA292", "#C98574", "#F2D8DE"],
      },
    ],
    zoneAnalysis: photoObservation?.zoneAnalysis,
    previewPrompt: photoObservation?.previewPrompt,
  };

  return {
    id,
    userId,
    title,
    subtitle: locale === "zh-CN" ? `${topMeta.nameZh}领口呼应 · ${metalLabel}` : `${topMeta.nameEn} · ${metalLabel}`,
    createdAt: new Date().toISOString(),
    occasion,
    season,
    styleAnchor,
    topColorId,
    budgetTier,
    market: styleDNA.market,
    sourceAnchorSkuId: anchorSku?.id ?? null,
    photoAssetId,
    analysisJobId,
    provider,
    previewImageUrl,
    imageProvider,
    previewDisclosure,
    observation: baseObservation,
    harmonyPalette,
    makeupPlan,
    faceFraming,
    slotOverrides: {},
    completedStepIds: [],
    practiceCheckIn: null,
    visibility: "private",
  };
}
