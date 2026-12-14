import rules from "./rules.json" with { type: "json" };

const allowedUndertones = new Set(["cool", "neutral", "warm", "unknown"]);
const allowedSkin = new Set(["dry", "oily", "combination", "normal", "unknown"]);
const allowedMarkets = new Set(["CN", "US"]);
const allowedDomains = new Set(["beauty", "accent"]);

function normalizeMarket(value) {
  const str = String(value ?? "").trim();
  if (str === "US" || /美国|海外/i.test(str)) return "US";
  if (str === "CN" || /中国/i.test(str)) return "CN";
  return "CN";
}

function normalizeOrigin(value) {
  const str = String(value ?? "").trim();
  if (str === "日韩" || str === "欧美" || str === "国货" || str === "全部品牌") return str;
  // Never let consumer market strings ("美国/海外", "中国大陆", "US", "CN") accidentally filter brand origin!
  return "全部品牌";
}

function labDistance(labA, labB) {
  if (!labA || !labB) return null;
  const dl = Number(labA.l ?? 50) - Number(labB.l ?? 50);
  const da = Number(labA.a ?? 0) - Number(labB.a ?? 0);
  const db = Number(labA.b ?? 0) - Number(labB.b ?? 0);
  return Math.sqrt(dl * dl + da * da + db * db);
}

function safeContext(value = {}) {
  return {
    undertone: allowedUndertones.has(value.undertone) ? value.undertone : "unknown",
    skin: allowedSkin.has(value.skin) ? value.skin : "unknown",
    market: allowedMarkets.has(value.market) ? value.market : normalizeMarket(value.market ?? value.region),
    region: normalizeOrigin(value.brandOrigin ?? value.region),
    domain: allowedDomains.has(value.domain) ? value.domain : null,
    categoryId: typeof value.categoryId === "string" && value.categoryId ? value.categoryId : null,
    budgetTier: typeof value.budgetTier === "string" && value.budgetTier !== "all" ? value.budgetTier : null,
    referenceColorLab: value.referenceColorLab ?? null,
    styleAnchor: typeof value.styleAnchor === "string" && value.styleAnchor ? value.styleAnchor : null,
  };
}

export function rankCandidates({ context, products, signals = {}, limit = 12, fallback = false } = {}) {
  const normalized = safeContext(context);
  const boundedLimit = Math.max(1, Math.min(Number.isInteger(limit) ? limit : 12, 100));
  const negativeKinds = new Set(Array.isArray(signals.negativeKinds) ? signals.negativeKinds : []);
  const ownedSet = new Set(Array.isArray(signals.ownedProductIds) ? signals.ownedProductIds : []);
  const dudSet = new Set(Array.isArray(signals.dudProductIds) ? signals.dudProductIds : []);

  const items = (Array.isArray(products) ? products : [])
    .filter((product) => product && Number.isInteger(product.id))
    .filter((product) => !normalized.domain || !product.domain || product.domain === normalized.domain)
    .filter((product) => normalized.region === "全部品牌" || product.region === normalized.region || product.brandOrigin === normalized.region)
    .filter((product) => !normalized.categoryId || product.categoryId === normalized.categoryId)
    .map((product) => {
      let score = rules.weights.base;
      const reasons = [];
      const reasonCodes = [];

      if (normalized.undertone !== "unknown") {
        if (product.undertone === normalized.undertone) {
          score += rules.weights.undertone;
          reasons.push("undertone match");
          reasonCodes.push("undertone_match");
        } else if (product.undertone === "neutral" || normalized.undertone === "neutral") {
          score += Math.round(rules.weights.undertone * 0.55);
          reasons.push("undertone compatible");
          reasonCodes.push("undertone_compatible");
        }
      }

      if (normalized.skin !== "unknown" && Array.isArray(product.skinTags) && product.skinTags.includes(normalized.skin)) {
        score += rules.weights.skin;
        reasons.push("skin match");
        reasonCodes.push("skin_match");
      }

      const offer = Array.isArray(product.offers)
        ? product.offers.find((item) => item.market === normalized.market)
        : null;

      if (offer?.availability === "local-official") {
        score += rules.weights.marketLocal;
        reasons.push("local official");
        reasonCodes.push("market_local");
      } else if (normalized.region === "全部品牌" || product.region === normalized.region) {
        score += Math.round(rules.weights.region * 0.5);
        reasons.push("region available");
        reasonCodes.push("region_available");
      }

      if (!normalized.categoryId || product.categoryId === normalized.categoryId) {
        score += rules.weights.category;
        reasons.push("category match");
        reasonCodes.push("category_match");
      }

      if (normalized.budgetTier && product.priceTier === normalized.budgetTier) {
        score += rules.weights.budgetMatch;
        reasonCodes.push("budget_match");
      }

      if (normalized.styleAnchor && Array.isArray(product.styles) && product.styles.includes(normalized.styleAnchor)) {
        score += 4;
        reasonCodes.push("style_match");
      }

      if (normalized.referenceColorLab && product.colorLab) {
        const de = labDistance(normalized.referenceColorLab, product.colorLab);
        if (de !== null && de <= 18) {
          score += Math.round(((18 - de) / 18) * rules.weights.shadeDistance);
          reasonCodes.push("shade_close");
        }
      }

      if (negativeKinds.has("too-yellow") && product.undertone === "warm") {
        score += rules.weights.feedbackPenalty;
        reasonCodes.push("feedback_adjusted");
      }
      if (negativeKinds.has("too-dry") && /matte|雾|哑/i.test(`${product.finish ?? ""} ${product.nameZh ?? ""}`)) {
        score += rules.weights.feedbackPenalty;
        reasonCodes.push("feedback_adjusted");
      }
      if (negativeKinds.has("too-deep") && (product.shadeDepth ?? 2) >= 4) {
        score += rules.weights.feedbackPenalty;
        reasonCodes.push("feedback_adjusted");
      }
      if (dudSet.has(product.id)) {
        score -= 20;
        reasonCodes.push("vanity_mismatch");
      }
      if (ownedSet.has(product.id)) {
        reasonCodes.push("owned_in_vanity");
      }

      return {
        productId: product.id,
        score: Math.max(10, Math.min(Math.round(score), rules.weights.max)),
        reason: reasons.join(" · ") || "catalog recommendation",
        reasonCodes,
        caveat: "Shade and finish should be verified before purchase.",
      };
    })
    .sort((left, right) => right.score - left.score || left.productId - right.productId)
    .slice(0, boundedLimit);

  return {
    items,
    ruleVersion: rules.version,
    modelVersion: "rules-v2",
    fallback: Boolean(fallback),
  };
}
