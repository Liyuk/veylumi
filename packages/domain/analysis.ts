import { recommendationRules } from "../recommendation-contract/generated";
import type { CatalogSku, SkinProfile, TutorialLink } from "./v2";

export type { SkinProfile, TutorialLink } from "./v2";
export type CatalogProduct = CatalogSku;

export type RecommendationContext = {
  undertone: "cool" | "neutral" | "warm" | "unknown";
  skin: SkinProfile;
  region: "日韩" | "欧美" | "国货" | "全部品牌";
  market?: "CN" | "US";
  categoryId?: string;
};

export type ProductMatch = {
  product: CatalogProduct;
  score: number;
  reason: string;
  caveat: string;
};

export type BeautyStyleMatch = { id: string; name: string; score: number; why: string; colors: string[] };
export type ColorProfile = { season: string; palette: string[]; bestColors: string[]; avoidColors: string[] };
export type SkinObservation = { summary: string; areas: string[]; caveat: string };
export type PreviewPrompt = { prompt: string; negativePrompt: string; preserveIdentity: boolean; disclosure: string };

export function matchProduct(product: CatalogProduct, context: RecommendationContext): ProductMatch {
  const weights = recommendationRules.weights;
  let score = weights.base;
  const reasons: string[] = [];
  if (context.undertone !== "unknown" && product.undertone === context.undertone) {
    score += weights.undertone;
    reasons.push("undertone 接近");
  }
  if (context.skin !== "unknown" && product.skinTags.includes(context.skin)) {
    score += weights.skin;
    reasons.push("肤质标签匹配");
  }
  if (context.region === "全部品牌" || product.region === context.region) {
    score += weights.region;
    reasons.push("市场风格匹配");
  }
  if (!context.categoryId || product.categoryId === context.categoryId) {
    score += weights.category;
    reasons.push("品类匹配");
  }
  if (context.market) {
    const offer = product.offers?.find((o) => o.market === context.market);
    if (offer?.availability === "local-official") {
      score += 6;
      reasons.push("本国官方可购");
    }
  }
  return {
    product,
    score: Math.min(score, weights.max),
    reason: reasons.join(" · ") || "基于妆容方向的参考推荐",
    caveat: "色号会受光线、底妆和质地影响，建议购买前查看官方试色或线下试用。",
  };
}

export function rankProducts(products: CatalogProduct[], context: RecommendationContext): ProductMatch[] {
  return products.map((product) => matchProduct(product, context)).sort((a, b) => b.score - a.score || a.product.id - b.product.id);
}

export function rankTutorials(
  tutorials: TutorialLink[],
  context: RecommendationContext,
  catalogProducts: CatalogProduct[] = [],
): TutorialLink[] {
  const skinPriority = (tutorial: TutorialLink): number => {
    if (context.skin !== "unknown" && Array.isArray(tutorial.skinTags) && tutorial.skinTags.includes(context.skin)) {
      return 3;
    }
    const relatedProducts = catalogProducts.filter((p) => tutorial.productIds.includes(p.id));
    return relatedProducts.filter((p) => context.skin !== "unknown" && p.skinTags.includes(context.skin)).length;
  };
  return [...tutorials].sort((a, b) => skinPriority(b) - skinPriority(a));
}
