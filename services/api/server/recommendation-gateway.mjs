import { rankCandidates } from "../../../packages/recommendation-contract/engine.mjs";

const undertoneMap = new Map([
  ["暖", "warm"],
  ["冷", "cool"],
  ["中性", "neutral"],
  ["warm", "warm"],
  ["cool", "cool"],
  ["neutral", "neutral"],
]);

const skinMap = new Map([
  ["干", "dry"],
  ["油", "oily"],
  ["混合", "combination"],
  ["中性", "normal"],
  ["dry", "dry"],
  ["oily", "oily"],
  ["combination", "combination"],
  ["normal", "normal"],
]);

function mapped(value, map) {
  return [...map].find(([needle]) => String(value ?? "").toLowerCase().includes(needle))?.[1] ?? "unknown";
}

function normalizeMarket(value) {
  const raw = String(value ?? "").trim();
  if (raw === "US" || /美国|海外/i.test(raw)) return "US";
  if (raw === "CN" || /中国/i.test(raw)) return "CN";
  return "CN";
}

export function contextFromState(state = {}, overrides = {}) {
  const dna = state.styleDNA ?? {};
  const settings = state.settings ?? {};
  const latestAnalysis = state.lookbooks?.[0]?.observation ?? state.analyses?.[0]?.result ?? null;

  const undertoneSource =
    dna.undertone ??
    (settings.undertone && settings.undertone !== "未设置" ? settings.undertone : null) ??
    latestAnalysis?.undertone ??
    "unknown";

  const skinSource =
    dna.skinProfile ??
    (settings.skinProfile && settings.skinProfile !== "未设置" ? settings.skinProfile : null) ??
    latestAnalysis?.skinCondition ??
    "unknown";

  return {
    undertone: mapped(undertoneSource, undertoneMap),
    skin: mapped(skinSource, skinMap),
    market: normalizeMarket(overrides.market ?? dna.market ?? settings.market ?? settings.region),
    region: dna.preferredOrigin ?? "全部品牌",
    domain: overrides.domain ?? null,
    categoryId: overrides.categoryId ?? null,
    budgetTier: overrides.budgetTier ?? dna.budgetTier ?? "all",
    styleAnchor: dna.styleAnchor ?? null,
  };
}

function buildAnonymizedSignals(state = {}) {
  const vanityItems = state.vanityItems ?? {};
  const dudProductIds = [];
  const ownedProductIds = new Set(Array.isArray(state.ownedProductIds) ? state.ownedProductIds : []);
  const negativeKinds = new Set();

  for (const [id, status] of Object.entries(vanityItems)) {
    const numId = Number(id);
    if (!Number.isInteger(numId)) continue;
    if (status === "holy-grail" || status === "owned") ownedProductIds.add(numId);
    if (status === "too-yellow" || status === "too-dry" || status === "too-deep") {
      dudProductIds.push(numId);
      negativeKinds.add(status);
    }
  }

  for (const entry of state.feedback ?? []) {
    if (entry?.kind) negativeKinds.add(entry.kind);
  }

  return {
    savedProductIds: state.savedProductIds ?? [],
    ownedProductIds: [...ownedProductIds],
    dudProductIds,
    negativeKinds: [...negativeKinds],
    feedbackCount: state.feedback?.length ?? 0,
  };
}

export function createRecommendationGateway({
  url = process.env.VEYLUMI_RECOMMENDATION_URL ?? null,
  token = process.env.VEYLUMI_RECOMMENDATION_TOKEN ?? null,
  timeoutMs = Number(process.env.VEYLUMI_RECOMMENDATION_TIMEOUT_MS ?? 700),
  cacheTtlMs = Number(process.env.VEYLUMI_RECOMMENDATION_CACHE_TTL_MS ?? 30_000),
  fetchImpl = fetch,
} = {}) {
  const cache = new Map();
  const metrics = {
    remoteRequests: 0,
    cachedRequests: 0,
    fallbackRequests: 0,
    totalRemoteDurationMs: 0,
    lastHealth: url && token ? "unknown" : "unconfigured",
    lastCheckedAt: null,
    modelVersion: null,
    ruleVersion: null,
  };

  async function rank({ state, products, domain = null, categoryId = null, market = null, budgetTier = null, limit = 12 }) {
    const context = contextFromState(state, { domain, categoryId, market, budgetTier });
    const payload = {
      context,
      products,
      limit,
      signals: buildAnonymizedSignals(state),
    };
    const key = JSON.stringify({
      revision: state.revision,
      domain,
      categoryId,
      market: context.market,
      budgetTier: context.budgetTier,
      limit,
    });
    const cached = cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      metrics.cachedRequests += 1;
      return { ...cached.value, cached: true };
    }

    if (!url || !token) {
      metrics.fallbackRequests += 1;
      return {
        ...rankCandidates({ ...payload, fallback: true }),
        degraded: "recommendation-service-unconfigured",
        cached: false,
      };
    }

    try {
      const started = performance.now();
      const response = await fetchImpl(`${url.replace(/\/$/, "")}/v1/rank`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const body = await response.json();
      if (!response.ok || !body.ok || !body.data) throw new Error("invalid recommendation response");
      metrics.remoteRequests += 1;
      metrics.totalRemoteDurationMs += performance.now() - started;
      metrics.lastHealth = "healthy";
      metrics.lastCheckedAt = new Date().toISOString();
      metrics.modelVersion = body.data.modelVersion;
      metrics.ruleVersion = body.data.ruleVersion;
      const value = { ...body.data, fallback: false, cached: false };
      cache.set(key, { value, expiresAt: Date.now() + cacheTtlMs });
      return value;
    } catch {
      metrics.fallbackRequests += 1;
      metrics.lastHealth = "degraded";
      metrics.lastCheckedAt = new Date().toISOString();
      return {
        ...rankCandidates({ ...payload, fallback: true }),
        degraded: "recommendation-service-unavailable",
        cached: false,
      };
    }
  }

  function getMetrics() {
    return {
      status: metrics.lastHealth,
      remoteRequests: metrics.remoteRequests,
      cachedRequests: metrics.cachedRequests,
      fallbackRequests: metrics.fallbackRequests,
      averageRemoteDurationMs: metrics.remoteRequests
        ? Math.round(metrics.totalRemoteDurationMs / metrics.remoteRequests)
        : 0,
      lastCheckedAt: metrics.lastCheckedAt,
      modelVersion: metrics.modelVersion,
      ruleVersion: metrics.ruleVersion,
    };
  }

  return { rank, getMetrics };
}
