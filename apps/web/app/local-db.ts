import {
  DEFAULT_FEATURE_PROFILE,
  generateCompleteLook,
  normalizeFeatureProfile,
  type BeautyObservation,
  type CapsuleTrip,
  type CatalogSku,
  type CustomVanityItem,
  type FeedbackKind,
  type LocaleCode,
  type LookbookRecord,
  type MarketCode,
  type PhotoAsset,
  type PracticeCheckIn,
  type RecommendationFeedback,
  type SharedUserSettings,
  type StyleDNA,
  type VanityItemMeta,
  type VanityItemStatus,
} from "../../../packages/domain";

export const BYOK_SESSION_KEY = "veylumi.byok.session.v2";
export const LOCAL_DB_STORAGE_KEY = "veylumi.v2.db";

export type ByokSessionConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
  provider: "auto" | "openai-vision" | "codex" | "local-mock";
};

export type UserSettings = SharedUserSettings & {
  displayName: string;
  email: string;
  region: string;
  skinProfile: string;
  undertone: string;
  savePhotosForThreeDays: boolean;
};

export type AnalysisRecord = BeautyObservation & {
  id: string;
  userId: string;
  createdAt: string;
  mode: string;
  inputSummary: string;
  provider: string;
  analysisJobId?: string | null;
  photoAssetId?: string | null;
  previewImageUrl?: string | null;
  imageProvider?: string | null;
  imageModel?: string | null;
  previewDisclosure?: string | null;
};

export type LocalDb = {
  version: number;
  revision: number;
  authenticated: boolean;
  onboardingCompleted: boolean;
  user: {
    id: string;
    displayName: string;
    email: string;
    createdAt: string;
  };
  styleDNA: StyleDNA;
  savedProductIds: number[];
  ownedProductIds: number[];
  vanityItems: Record<number, VanityItemStatus>;
  vanityMeta: Record<number, VanityItemMeta>;
  customVanityItems: CustomVanityItem[];
  analyses: AnalysisRecord[];
  lookbooks: LookbookRecord[];
  capsules: CapsuleTrip[];
  photos: PhotoAsset[];
  feedback: RecommendationFeedback[];
  settings: UserSettings;
};

export type StateOperation =
  | { operation: "toggleSavedProduct"; productId: number }
  | { operation: "toggleOwnedProduct"; productId: number }
  | { operation: "setVanityItem"; productId: number; status: VanityItemStatus | null }
  | { operation: "setVanityMeta"; productId: number; meta: Partial<VanityItemMeta> | null }
  | { operation: "upsertCustomVanityItem"; item: CustomVanityItem }
  | { operation: "deleteCustomVanityItem"; id: string }
  | { operation: "updateSettings"; settings: Partial<UserSettings> }
  | { operation: "updateStyleDNA"; styleDNA: Partial<StyleDNA> }
  | {
      operation: "completeOnboarding";
      styleDNA?: Partial<StyleDNA>;
      settings?: Partial<UserSettings>;
      seedLookbook?: LookbookRecord | null;
      seedSavedIds?: number[];
      seedVanity?: Record<number, VanityItemStatus>;
    }
  | {
      operation: "addFeedback";
      feedback: {
        userId?: string;
        analysisId: string;
        productId?: number | null;
        kind: FeedbackKind;
        note?: string;
      };
    }
  | { operation: "saveLookbook"; lookbook: LookbookRecord }
  | { operation: "updateLookbook"; id: string; patch: Partial<LookbookRecord> }
  | { operation: "deleteLookbook"; id: string }
  | { operation: "setPhotoRetention"; photoId: string; retention: "immediate" | "3d" }
  | { operation: "setAuthenticated"; authenticated: boolean; displayName?: string }
  | { operation: "clearAllData" }
  | { operation: "resetDemoData" };

export const DEFAULT_STYLE_DNA: StyleDNA = {
  undertone: "warm",
  skinProfile: "combination",
  shadeDepth: 3,
  faceShape: "椭圆偏长",
  styleAnchor: "korean-soft",
  budgetTier: "all",
  market: "CN",
  preferredOrigin: "全部品牌",
  defaultTopColor: "soft-pink",
  anchorProductIds: [1],
  featureProfile: { ...DEFAULT_FEATURE_PROFILE },
};

export const DEFAULT_USER_SETTINGS: UserSettings = {
  displayName: "Yuki",
  email: "yuki@local.veylumi",
  region: "中国大陆",
  market: "CN",
  language: "zh-CN",
  skinProfile: "混合皮",
  undertone: "暖调",
  savePhotosForThreeDays: false,
  personalizedTutorials: true,
  savePhotosByDefault: false,
};

export function createDefaultDb(): LocalDb {
  return {
    version: 1,
    revision: 0,
    authenticated: false,
    onboardingCompleted: false,
    user: {
      id: "mock-user-yuki",
      displayName: "Yuki",
      email: "yuki@local.veylumi",
      createdAt: "2026-06-16T09:00:00.000Z",
    },
    styleDNA: { ...DEFAULT_STYLE_DNA, anchorProductIds: [...DEFAULT_STYLE_DNA.anchorProductIds] },
    savedProductIds: [],
    ownedProductIds: [],
    vanityItems: {},
    vanityMeta: {},
    customVanityItems: [],
    analyses: [],
    lookbooks: [],
    capsules: [],
    photos: [],
    feedback: [],
    settings: { ...DEFAULT_USER_SETTINGS },
  };
}

function syncMarketFields(
  settings: Partial<UserSettings> | undefined,
  dna: Partial<StyleDNA> | undefined,
): { market: MarketCode; region: string } {
  const raw =
    settings?.market ??
    dna?.market ??
    (settings?.region === "美国/海外" ? "US" : "CN");
  const market: MarketCode = raw === "US" ? "US" : "CN";
  return {
    market,
    region: market === "US" ? "美国/海外" : "中国大陆",
  };
}

function syncSkinLabels(dna: StyleDNA, locale: LocaleCode): { skinProfile: string; undertone: string } {
  const skinMap: Record<StyleDNA["skinProfile"], [string, string]> = {
    dry: ["干皮", "Dry"],
    oily: ["油皮", "Oily"],
    combination: ["混合皮", "Combination"],
    normal: ["中性肌", "Balanced"],
  };
  const toneMap: Record<StyleDNA["undertone"], [string, string]> = {
    warm: ["暖调", "Warm"],
    cool: ["冷调", "Cool"],
    neutral: ["中性调", "Neutral"],
  };
  const s = skinMap[dna.skinProfile] ?? skinMap.combination;
  const t = toneMap[dna.undertone] ?? toneMap.warm;
  return locale === "en-US" ? { skinProfile: s[1], undertone: t[1] } : { skinProfile: s[0], undertone: t[0] };
}

export function normalizeLocalDb(raw: Partial<LocalDb> | null | undefined): LocalDb {
  const defaults = createDefaultDb();
  const base = raw && typeof raw === "object" ? raw : {};
  const mergedSettings: UserSettings = {
    ...defaults.settings,
    ...(base.settings ?? {}),
    savePhotosByDefault: Boolean(base.settings?.savePhotosForThreeDays ?? base.settings?.savePhotosByDefault),
  };
  const mergedDna: StyleDNA = {
    ...defaults.styleDNA,
    ...(base.styleDNA ?? {}),
    anchorProductIds: Array.isArray(base.styleDNA?.anchorProductIds)
      ? base.styleDNA.anchorProductIds.filter((id) => Number.isInteger(id))
      : defaults.styleDNA.anchorProductIds,
    featureProfile: normalizeFeatureProfile(base.styleDNA?.featureProfile),
  };
  const { market, region } = syncMarketFields(mergedSettings, mergedDna);
  const language: LocaleCode =
    mergedSettings.language === "en-US" || (mergedSettings.language as string) === "English"
      ? "en-US"
      : "zh-CN";

  const rawVanity: Record<number, VanityItemStatus> = {};
  if (base.vanityItems && typeof base.vanityItems === "object") {
    for (const [k, v] of Object.entries(base.vanityItems)) {
      const id = Number(k);
      if (Number.isInteger(id) && v) rawVanity[id] = v as VanityItemStatus;
    }
  }
  const rawVanityMeta: Record<number, VanityItemMeta> = {};
  if (base.vanityMeta && typeof base.vanityMeta === "object") {
    for (const [k, v] of Object.entries(base.vanityMeta)) {
      const id = Number(k);
      if (Number.isInteger(id) && v && typeof v === "object") {
        rawVanityMeta[id] = v as VanityItemMeta;
      }
    }
  }
  const ownedSet = new Set<number>(Array.isArray(base.ownedProductIds) ? base.ownedProductIds : []);
  for (const [idStr, status] of Object.entries(rawVanity)) {
    const id = Number(idStr);
    if (status === "holy-grail" || status === "owned") ownedSet.add(id);
  }

  return {
    ...defaults,
    ...base,
    revision: Number.isFinite(Number(base.revision)) ? Number(base.revision) : 0,
    authenticated: typeof base.authenticated === "boolean" ? base.authenticated : defaults.authenticated,
    onboardingCompleted: Boolean(base.onboardingCompleted),
    user: { ...defaults.user, ...(base.user ?? {}) },
    styleDNA: { ...mergedDna, market },
    savedProductIds: Array.isArray(base.savedProductIds) ? [...new Set(base.savedProductIds)] : [],
    ownedProductIds: [...ownedSet],
    vanityItems: rawVanity,
    vanityMeta: rawVanityMeta,
    customVanityItems: Array.isArray(base.customVanityItems) ? base.customVanityItems : [],
    analyses: Array.isArray(base.analyses) ? base.analyses : [],
    lookbooks: Array.isArray(base.lookbooks) ? base.lookbooks : [],
    capsules: Array.isArray(base.capsules) ? base.capsules : [],
    photos: Array.isArray(base.photos) ? base.photos : [],
    feedback: Array.isArray(base.feedback) ? base.feedback : [],
    settings: {
      ...mergedSettings,
      market,
      region,
      language,
      savePhotosForThreeDays: Boolean(mergedSettings.savePhotosForThreeDays),
      savePhotosByDefault: Boolean(mergedSettings.savePhotosForThreeDays),
    },
  };
}

export function seedColdStartData(db: LocalDb, allSkus: CatalogSku[], locale: LocaleCode): LocalDb {
  if (!allSkus.length) return db;
  const dna = db.styleDNA;

  // Pick 2 Vanity items matching anchor selections or top undertone/category matches
  const vanityMap: Record<number, VanityItemStatus> = { ...db.vanityItems };
  const anchors = dna.anchorProductIds.filter((id) => allSkus.some((s) => s.id === id));
  const candidateBeauty = allSkus.filter((s) => s.domain === "beauty" && (s.undertone === dna.undertone || s.undertone === "neutral"));
  const firstVanityId = anchors[0] ?? candidateBeauty[0]?.id ?? allSkus[0].id;
  const secondVanityId =
    anchors[1] ??
    candidateBeauty.find((s) => s.id !== firstVanityId && s.categoryId === "lip")?.id ??
    allSkus.find((s) => s.id !== firstVanityId)?.id ??
    firstVanityId;

  if (!(firstVanityId in vanityMap)) vanityMap[firstVanityId] = "holy-grail";
  if (!(secondVanityId in vanityMap)) vanityMap[secondVanityId] = "owned";

  const ownedIds = Object.entries(vanityMap)
    .filter(([, status]) => status === "holy-grail" || status === "owned")
    .map(([id]) => Number(id));

  // Pick 2 Saved wishlist items distinct from owned
  const savedSet = new Set(db.savedProductIds);
  if (savedSet.size < 2) {
    const wishlistPicks = allSkus.filter(
      (s) => s.domain === "beauty" && !ownedIds.includes(s.id) && (s.undertone === dna.undertone || s.undertone === "neutral"),
    );
    for (const pick of wishlistPicks.slice(0, 2 - savedSet.size)) {
      savedSet.add(pick.id);
    }
  }

  // Generate 1 starter Lookbook matched to StyleDNA
  let lookbooks = [...db.lookbooks];
  if (lookbooks.length === 0) {
    const anchorSku = allSkus.find((s) => s.id === firstVanityId) ?? null;
    const starterLook = generateCompleteLook({
      id: `look_starter_${Date.now()}`,
      userId: db.user.id,
      styleDNA: dna,
      occasion: "quick-commute",
      season: "spring-summer",
      styleAnchor: dna.styleAnchor,
      topColorId: dna.defaultTopColor,
      budgetTier: dna.budgetTier,
      anchorSku,
      allSkus,
      vanityMap,
      feedback: db.feedback,
      locale,
    });
    lookbooks = [starterLook];
  }

  return normalizeLocalDb({
    ...db,
    vanityItems: vanityMap,
    ownedProductIds: ownedIds,
    savedProductIds: [...savedSet],
    lookbooks,
  });
}

export function applyLocalOperation(db: LocalDb, command: StateOperation): LocalDb {
  if (command.operation === "toggleSavedProduct") {
    const exists = db.savedProductIds.includes(command.productId);
    return normalizeLocalDb({
      ...db,
      savedProductIds: exists
        ? db.savedProductIds.filter((id) => id !== command.productId)
        : [...db.savedProductIds, command.productId],
    });
  }

  if (command.operation === "toggleOwnedProduct") {
    const nextVanity = { ...db.vanityItems };
    const nextMeta = { ...db.vanityMeta };
    const wasOwned =
      db.ownedProductIds.includes(command.productId) ||
      nextVanity[command.productId] === "owned" ||
      nextVanity[command.productId] === "holy-grail";
    if (wasOwned) {
      delete nextVanity[command.productId];
      delete nextMeta[command.productId];
      return normalizeLocalDb({
        ...db,
        vanityItems: nextVanity,
        vanityMeta: nextMeta,
        ownedProductIds: db.ownedProductIds.filter((id) => id !== command.productId),
      });
    }
    nextVanity[command.productId] = "owned";
    return normalizeLocalDb({
      ...db,
      vanityItems: nextVanity,
      ownedProductIds: [...new Set([...db.ownedProductIds, command.productId])],
    });
  }

  if (command.operation === "setVanityItem") {
    const nextVanity = { ...db.vanityItems };
    const nextMeta = { ...db.vanityMeta };
    let nextOwned = [...db.ownedProductIds];
    if (!command.status) {
      delete nextVanity[command.productId];
      delete nextMeta[command.productId];
      nextOwned = nextOwned.filter((id) => id !== command.productId);
    } else {
      nextVanity[command.productId] = command.status;
      if (command.status === "holy-grail" || command.status === "owned") {
        nextOwned = [...new Set([...nextOwned, command.productId])];
      } else {
        nextOwned = nextOwned.filter((id) => id !== command.productId);
      }
    }
    return normalizeLocalDb({
      ...db,
      vanityItems: nextVanity,
      vanityMeta: nextMeta,
      ownedProductIds: nextOwned,
    });
  }

  if (command.operation === "setVanityMeta") {
    const nextMeta = { ...db.vanityMeta };
    if (!command.meta) {
      delete nextMeta[command.productId];
    } else {
      nextMeta[command.productId] = {
        ...(nextMeta[command.productId] ?? {}),
        ...command.meta,
      };
    }
    return normalizeLocalDb({ ...db, vanityMeta: nextMeta });
  }

  if (command.operation === "upsertCustomVanityItem") {
    const exists = db.customVanityItems.some((item) => item.id === command.item.id);
    const customVanityItems = exists
      ? db.customVanityItems.map((item) => (item.id === command.item.id ? command.item : item))
      : [command.item, ...db.customVanityItems];
    return normalizeLocalDb({ ...db, customVanityItems });
  }

  if (command.operation === "deleteCustomVanityItem") {
    return normalizeLocalDb({
      ...db,
      customVanityItems: db.customVanityItems.filter((item) => item.id !== command.id),
    });
  }

  if (command.operation === "updateSettings") {
    const nextSettings = { ...db.settings, ...command.settings };
    const { market, region } = syncMarketFields(nextSettings, db.styleDNA);
    return normalizeLocalDb({
      ...db,
      settings: { ...nextSettings, market, region },
      styleDNA: { ...db.styleDNA, market },
      user: {
        ...db.user,
        displayName: command.settings.displayName ?? db.user.displayName,
        email: command.settings.email ?? db.user.email,
      },
    });
  }

  if (command.operation === "updateStyleDNA") {
    const nextDna: StyleDNA = {
      ...db.styleDNA,
      ...command.styleDNA,
      featureProfile: normalizeFeatureProfile({
        ...db.styleDNA.featureProfile,
        ...command.styleDNA.featureProfile,
      }),
    };
    const { market, region } = syncMarketFields(undefined, nextDna);
    const nextVanity = { ...db.vanityItems };
    const nextOwned = new Set(db.ownedProductIds);
    for (const id of nextDna.anchorProductIds) {
      if (!(id in nextVanity)) nextVanity[id] = "holy-grail";
      if (nextVanity[id] === "holy-grail" || nextVanity[id] === "owned") nextOwned.add(id);
    }
    const labels = syncSkinLabels(nextDna, db.settings.language);
    return normalizeLocalDb({
      ...db,
      styleDNA: { ...nextDna, market },
      vanityItems: nextVanity,
      ownedProductIds: [...nextOwned],
      settings: { ...db.settings, ...labels, market, region },
    });
  }

  if (command.operation === "completeOnboarding") {
    let next = db;
    if (command.styleDNA) {
      next = applyLocalOperation(next, { operation: "updateStyleDNA", styleDNA: command.styleDNA });
    }
    if (command.settings) {
      next = applyLocalOperation(next, { operation: "updateSettings", settings: command.settings });
    }
    const mergedVanity = command.seedVanity ? { ...next.vanityItems, ...command.seedVanity } : next.vanityItems;
    const mergedSaved = command.seedSavedIds
      ? [...new Set([...next.savedProductIds, ...command.seedSavedIds])]
      : next.savedProductIds;
    const mergedLooks =
      command.seedLookbook && !next.lookbooks.some((l) => l.id === command.seedLookbook?.id)
        ? [command.seedLookbook, ...next.lookbooks]
        : next.lookbooks;
    return normalizeLocalDb({
      ...next,
      authenticated: true,
      onboardingCompleted: true,
      vanityItems: mergedVanity,
      savedProductIds: mergedSaved,
      lookbooks: mergedLooks,
    });
  }

  if (command.operation === "setAuthenticated") {
    const nextName =
      typeof command.displayName === "string" && command.displayName.trim()
        ? command.displayName.trim()
        : db.user.displayName;
    return normalizeLocalDb({
      ...db,
      authenticated: command.authenticated,
      user: { ...db.user, displayName: nextName },
      settings: { ...db.settings, displayName: nextName },
    });
  }

  if (command.operation === "addFeedback") {
    const entry: RecommendationFeedback = {
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: command.feedback.userId ?? db.user.id,
      analysisId: command.feedback.analysisId,
      productId: command.feedback.productId ?? null,
      kind: command.feedback.kind,
      note: command.feedback.note ?? "",
      createdAt: new Date().toISOString(),
    };
    return normalizeLocalDb({ ...db, feedback: [entry, ...db.feedback] });
  }

  if (command.operation === "saveLookbook") {
    const exists = db.lookbooks.some((item) => item.id === command.lookbook.id);
    const lookbooks = exists
      ? db.lookbooks.map((item) => (item.id === command.lookbook.id ? command.lookbook : item))
      : [command.lookbook, ...db.lookbooks];
    return normalizeLocalDb({ ...db, lookbooks });
  }

  if (command.operation === "updateLookbook") {
    return normalizeLocalDb({
      ...db,
      lookbooks: db.lookbooks.map((item) =>
        item.id === command.id ? ({ ...item, ...command.patch } as LookbookRecord) : item,
      ),
    });
  }

  if (command.operation === "deleteLookbook") {
    return normalizeLocalDb({
      ...db,
      lookbooks: db.lookbooks.filter((item) => item.id !== command.id),
    });
  }

  if (command.operation === "setPhotoRetention") {
    const nowIso = new Date().toISOString();
    const is3d = command.retention === "3d";
    const expIso = is3d
      ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
      : nowIso;
    return normalizeLocalDb({
      ...db,
      photos: db.photos.map((photo) =>
        photo.id !== command.photoId
          ? photo
          : {
              ...photo,
              retention: command.retention,
              expiresAt: expIso,
              deletedAt: is3d ? null : nowIso,
            },
      ),
    });
  }

  if (command.operation === "clearAllData") {
    const defaults = createDefaultDb();
    return normalizeLocalDb({
      ...defaults,
      onboardingCompleted: true,
      settings: db.settings,
      styleDNA: { ...defaults.styleDNA, market: db.styleDNA.market },
    });
  }

  if (command.operation === "resetDemoData") {
    return createDefaultDb();
  }

  return db;
}

export function getLatestCheckIn(db: LocalDb): PracticeCheckIn | null {
  for (const look of db.lookbooks) {
    if (look.practiceCheckIn) return look.practiceCheckIn;
  }
  return null;
}

const DEFAULT_BYOK: ByokSessionConfig = {
  apiKey: "",
  baseUrl: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
  provider: "auto",
};

export function readByokSession(): ByokSessionConfig {
  if (typeof window === "undefined") return { ...DEFAULT_BYOK };
  try {
    const raw = window.sessionStorage.getItem(BYOK_SESSION_KEY);
    if (!raw) return { ...DEFAULT_BYOK };
    const parsed = JSON.parse(raw) as Partial<ByokSessionConfig>;
    return {
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      baseUrl: typeof parsed.baseUrl === "string" && parsed.baseUrl.trim() ? parsed.baseUrl : DEFAULT_BYOK.baseUrl,
      model: typeof parsed.model === "string" && parsed.model.trim() ? parsed.model : DEFAULT_BYOK.model,
      provider:
        parsed.provider === "openai-vision" ||
        parsed.provider === "codex" ||
        parsed.provider === "local-mock" ||
        parsed.provider === "auto"
          ? parsed.provider
          : "auto",
    };
  } catch {
    return { ...DEFAULT_BYOK };
  }
}

export function saveByokSession(config: ByokSessionConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(BYOK_SESSION_KEY, JSON.stringify(config));
  } catch {
    // ignore quota
  }
}

export function clearByokSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(BYOK_SESSION_KEY);
  } catch {
    // ignore
  }
}
