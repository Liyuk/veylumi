import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const demoUser = {
  id: "mock-user-yuki",
  displayName: "Yuki",
  email: "yuki@local.veylumi",
  createdAt: "2026-06-16T09:00:00.000Z",
};

const defaultSettings = {
  displayName: "Yuki",
  email: "yuki@local.veylumi",
  region: "中国大陆",
  market: "CN",
  language: "zh-CN",
  skinProfile: "混合皮",
  undertone: "暖调",
  savePhotosForThreeDays: false,
  personalizedTutorials: true,
};

const defaultStyleDNA = {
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
};

export function structuralDefaults() {
  return {
    version: 1,
    authenticated: true,
    onboardingCompleted: false,
    user: demoUser,
    styleDNA: defaultStyleDNA,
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
    settings: defaultSettings,
  };
}

function emptyState() {
  return { ...structuralDefaults(), revision: 0 };
}

function syncMarket(settings = {}, styleDNA = {}) {
  const rawMarket = settings.market ?? styleDNA.market ?? (settings.region === "美国/海外" ? "US" : "CN");
  const market = rawMarket === "US" ? "US" : "CN";
  const region = market === "US" ? "美国/海外" : "中国大陆";
  return { market, region };
}

export function normalizeState(value = {}) {
  const defaults = structuralDefaults();
  const state = { ...defaults, ...value };
  const mergedSettings = { ...defaults.settings, ...(state.settings ?? {}) };
  const mergedDna = { ...defaults.styleDNA, ...(state.styleDNA ?? {}) };
  const { market, region } = syncMarket(mergedSettings, mergedDna);
  const language =
    mergedSettings.language === "English" || mergedSettings.language === "en-US" ? "en-US" : "zh-CN";

  const rawVanity = state.vanityItems && typeof state.vanityItems === "object" ? state.vanityItems : {};
  const rawVanityMeta = state.vanityMeta && typeof state.vanityMeta === "object" ? state.vanityMeta : {};
  const cleanVanityMeta = {};
  for (const [id, meta] of Object.entries(rawVanityMeta)) {
    const numId = Number(id);
    if (Number.isInteger(numId) && meta && typeof meta === "object") {
      cleanVanityMeta[numId] = meta;
    }
  }
  const ownedSet = new Set(Array.isArray(state.ownedProductIds) ? state.ownedProductIds : []);
  for (const [id, status] of Object.entries(rawVanity)) {
    const numId = Number(id);
    if (Number.isInteger(numId) && (status === "holy-grail" || status === "owned")) {
      ownedSet.add(numId);
    }
  }

  return {
    version: 1,
    revision: Number.isFinite(Number(state.revision)) ? Number(state.revision) : 0,
    authenticated: state.authenticated !== false,
    onboardingCompleted: Boolean(state.onboardingCompleted),
    user: { ...defaults.user, ...(state.user ?? {}) },
    styleDNA: { ...mergedDna, market },
    savedProductIds: Array.isArray(state.savedProductIds) ? [...new Set(state.savedProductIds)] : [],
    ownedProductIds: [...ownedSet],
    vanityItems: rawVanity,
    vanityMeta: cleanVanityMeta,
    customVanityItems: Array.isArray(state.customVanityItems) ? state.customVanityItems : [],
    analyses: Array.isArray(state.analyses) ? state.analyses : [],
    lookbooks: Array.isArray(state.lookbooks) ? state.lookbooks : [],
    capsules: Array.isArray(state.capsules) ? state.capsules : [],
    photos: Array.isArray(state.photos) ? state.photos : [],
    feedback: Array.isArray(state.feedback) ? state.feedback : [],
    settings: { ...mergedSettings, market, region, language },
  };
}

export class ConflictError extends Error {
  constructor(message = "数据已被其他写入更新，请刷新后重试") {
    super(message);
    this.name = "ConflictError";
    this.code = "API_CONFLICT";
  }
}

export function createJsonRepository(filePath = path.resolve(".data/veylumi.json")) {
  let queue = Promise.resolve();

  async function read() {
    try {
      return normalizeState(JSON.parse(await readFile(filePath, "utf8")));
    } catch (error) {
      if (error?.code === "ENOENT") return emptyState();
      throw new Error("本地数据文件损坏或无法读取");
    }
  }

  async function write(state) {
    await mkdir(path.dirname(filePath), { recursive: true });
    const temporaryPath = `${filePath}.${process.pid}.tmp`;
    await writeFile(temporaryPath, JSON.stringify(state, null, 2), "utf8");
    await rename(temporaryPath, filePath);
    return state;
  }

  function transaction(mutator) {
    queue = queue
      .catch(() => undefined)
      .then(mutator)
      .catch((error) => {
        console.error("[local-repository] 写入失败", error);
        throw error;
      });
    return queue;
  }

  return {
    async snapshot() {
      return read();
    },
    async replace(state, { expectedRevision, skipConflict = false } = {}) {
      return transaction(async () => {
        const current = await read();
        if (!skipConflict && expectedRevision !== undefined && Number(current.revision) !== Number(expectedRevision)) {
          throw new ConflictError("数据已被其他写入更新，请刷新后重试");
        }
        const next = { ...normalizeState(state), revision: Number(current.revision) + 1 };
        return write(next);
      });
    },
    async update(mutator, { expectedRevision } = {}) {
      return transaction(async () => {
        const current = await read();
        if (expectedRevision !== undefined && Number(current.revision) !== Number(expectedRevision)) {
          throw new ConflictError();
        }
        const next = { ...normalizeState(mutator(current)), revision: Number(current.revision) + 1 };
        return write(next);
      });
    },
    async append(collection, value) {
      return transaction(async () => {
        const current = await read();
        const next = {
          ...current,
          revision: Number(current.revision) + 1,
          [collection]: [...(current[collection] ?? []), value],
        };
        return write(next);
      });
    },
  };
}
