import type {
  ContrastLevel,
  CurriculumLesson,
  CurriculumVideo,
  CurriculumZoneAdaptation,
  EyeType,
  FaceProportion,
  BrowDensity,
  LipProfile,
  LocalFeatureProfile,
  PracticeTroubleshootingResult,
  StyleAnchor,
  StyleDNA,
  ZoneTeachingRecommendation,
} from "./v2";

export const DEFAULT_FEATURE_PROFILE: LocalFeatureProfile = {
  eyeType: "hooded",
  faceProportion: "oval",
  browDensity: "balanced",
  lipProfile: "balanced",
  contrastLevel: "low-contrast",
};

const VALID_EYE_TYPES = new Set<EyeType>(["hooded", "monolid", "inner-double", "double"]);
const VALID_FACE_PROPORTIONS = new Set<FaceProportion>([
  "round-short",
  "oval",
  "long-midface",
  "square-jaw",
]);
const VALID_BROW_DENSITIES = new Set<BrowDensity>(["sparse", "balanced", "full"]);
const VALID_LIP_PROFILES = new Set<LipProfile>(["thin", "balanced", "full-deep"]);
const VALID_CONTRAST_LEVELS = new Set<ContrastLevel>([
  "low-contrast",
  "medium-contrast",
  "high-contrast",
]);

export function normalizeFeatureProfile(
  input?: Partial<LocalFeatureProfile> | null,
): LocalFeatureProfile {
  return {
    eyeType: input?.eyeType && VALID_EYE_TYPES.has(input.eyeType)
      ? input.eyeType
      : DEFAULT_FEATURE_PROFILE.eyeType,
    faceProportion:
      input?.faceProportion && VALID_FACE_PROPORTIONS.has(input.faceProportion)
        ? input.faceProportion
        : DEFAULT_FEATURE_PROFILE.faceProportion,
    browDensity:
      input?.browDensity && VALID_BROW_DENSITIES.has(input.browDensity)
        ? input.browDensity
        : DEFAULT_FEATURE_PROFILE.browDensity,
    lipProfile:
      input?.lipProfile && VALID_LIP_PROFILES.has(input.lipProfile)
        ? input.lipProfile
        : DEFAULT_FEATURE_PROFILE.lipProfile,
    contrastLevel:
      input?.contrastLevel && VALID_CONTRAST_LEVELS.has(input.contrastLevel)
        ? input.contrastLevel
        : DEFAULT_FEATURE_PROFILE.contrastLevel,
  };
}

export const FEATURE_LABELS: {
  eyeType: Record<EyeType, { zh: string; en: string }>;
  faceProportion: Record<FaceProportion, { zh: string; en: string }>;
  browDensity: Record<BrowDensity, { zh: string; en: string }>;
  lipProfile: Record<LipProfile, { zh: string; en: string }>;
  contrastLevel: Record<ContrastLevel, { zh: string; en: string }>;
} = {
  eyeType: {
    hooded: { zh: "内双 / 轻微肿眼泡", en: "Hooded / Soft Lid" },
    monolid: { zh: "单眼皮", en: "Monolid" },
    "inner-double": { zh: "窄内双", en: "Tapered Inner Double" },
    double: { zh: "开扇 / 平行双眼皮", en: "Defined Crease" },
  },
  faceProportion: {
    "round-short": { zh: "圆短幼态脸", en: "Round / Short Face" },
    oval: { zh: "标准鹅蛋脸", en: "Balanced Oval" },
    "long-midface": { zh: "中庭偏长", en: "Elongated Midface" },
    "square-jaw": { zh: "方圆 / 下颌明显", en: "Structured Jawline" },
  },
  browDensity: {
    sparse: { zh: "眉毛稀疏 / 缺眉尾", en: "Sparse Brows" },
    balanced: { zh: "眉量适中", en: "Balanced Brows" },
    full: { zh: "原生浓眉", en: "Full Natural Brows" },
  },
  lipProfile: {
    thin: { zh: "偏薄唇形", en: "Thinner Lips" },
    balanced: { zh: "标准唇厚", en: "Balanced Lips" },
    "full-deep": { zh: "饱满 / 唇色偏深", en: "Full / Deep-Toned Lips" },
  },
  contrastLevel: {
    "low-contrast": { zh: "低对比淡颜", en: "Low-Contrast Soft" },
    "medium-contrast": { zh: "中对比日常", en: "Medium-Contrast" },
    "high-contrast": { zh: "高对比浓颜", en: "High-Contrast Crisp" },
  },
};

function collectActiveFeatureKeys(styleDNA: StyleDNA): string[] {
  const fp = normalizeFeatureProfile(styleDNA.featureProfile);
  const skinKey =
    styleDNA.skinProfile === "dry"
      ? "dry-skin"
      : styleDNA.skinProfile === "oily" || styleDNA.skinProfile === "combination"
        ? "oily-skin"
        : "low-contrast";

  const keys = [
    fp.eyeType,
    fp.faceProportion,
    fp.browDensity,
    fp.lipProfile,
    fp.contrastLevel,
    skinKey,
  ];
  if (fp.eyeType === "inner-double") {
    keys.push("hooded");
  }
  return [...new Set(keys)];
}

function scoreVideo(video: CurriculumVideo, activeKeys: Set<string>): number {
  let score = 0;
  for (const tag of video.targetFeatures) {
    if (activeKeys.has(tag)) {
      score += 10;
    }
  }
  if (video.difficulty === "beginner") {
    score += 2;
  }
  return score;
}

const STYLE_ZONE_AFFINITY: Record<StyleAnchor, Record<string, number>> = {
  "korean-soft": { eye: 10, cheek: 9, base: 8, lip: 7 },
  "editorial-commute": { brow: 10, concealer: 9, base: 8, cheek: 7 },
  "modern-chinese": { brow: 10, eye: 9, lip: 9, base: 8 },
  "romantic-french": { lip: 10, base: 8, brow: 8, cheek: 6 },
  "minimalist-western": { base: 10, brow: 9, lip: 8, concealer: 7 },
};

const CHECKIN_ZONE_BOOST: Record<string, string[]> = {
  "eye-tricky": ["eye", "brow"],
  "base-cakey": ["base", "concealer"],
  "shade-off": ["base", "concealer", "cheek"],
  "too-yellow": ["base", "concealer", "cheek"],
  "nailed-it": ["base", "eye", "lip"],
  smooth: ["base", "eye", "lip"],
};

export function matchLocalTechniques(params: {
  styleDNA: StyleDNA;
  lessons: CurriculumLesson[];
  styleAnchor?: StyleAnchor;
  zone?: string;
  lastCheckInIssue?: string | null;
  limit?: number;
}): ZoneTeachingRecommendation[] {
  const {
    styleDNA,
    lessons,
    styleAnchor = styleDNA.styleAnchor,
    zone = "all",
    lastCheckInIssue = null,
    limit,
  } = params;

  const fp = normalizeFeatureProfile(styleDNA.featureProfile);
  const activeKeys = collectActiveFeatureKeys(styleDNA);
  const activeSet = new Set(activeKeys);
  const boostZones = lastCheckInIssue ? CHECKIN_ZONE_BOOST[lastCheckInIssue] ?? [] : [];
  const affinityMap = STYLE_ZONE_AFFINITY[styleAnchor] ?? STYLE_ZONE_AFFINITY["korean-soft"];

  const filteredLessons =
    zone === "all" ? lessons : lessons.filter((lesson) => lesson.zone === zone);

  const scored = filteredLessons.map((lesson) => {
    const matchedAdaptations: CurriculumZoneAdaptation[] = [];
    const otherAdaptations: CurriculumZoneAdaptation[] = [];
    for (const adaptation of lesson.zoneAdaptations) {
      if (activeSet.has(adaptation.featureKey)) {
        matchedAdaptations.push(adaptation);
      } else {
        otherAdaptations.push(adaptation);
      }
    }

    const rankedVideos = [...lesson.creatorVideos].sort((a, b) => {
      return scoreVideo(b, activeSet) - scoreVideo(a, activeSet);
    });

    const videoScore = rankedVideos.reduce(
      (acc, v) => acc + v.targetFeatures.filter((t) => activeSet.has(t)).length * 4,
      0,
    );
    const adaptationScore = matchedAdaptations.length * 18;
    const anchorBoost = affinityMap[lesson.zone] ?? 4;
    const checkInBoost = boostZones.includes(lesson.zone) ? 28 : 0;
    const orderTiebreaker = Math.max(0, 12 - lesson.order);
    const zonePriorityScore =
      adaptationScore + videoScore + anchorBoost + checkInBoost + orderTiebreaker;

    const featureMatchReasonsZh: string[] = [];
    const featureMatchReasonsEn: string[] = [];

    if (boostZones.includes(lesson.zone)) {
      if (lastCheckInIssue === "eye-tricky") {
        featureMatchReasonsZh.push("针对你上次复盘反馈「眼妆容易显脏」，优先调出眼型分区消肿路线。");
        featureMatchReasonsEn.push("Prioritized for your last check-in ('Tricky Eyes') with hooded/monolid crease control.");
      } else if (lastCheckInIssue === "base-cakey") {
        featureMatchReasonsZh.push("针对上次反馈「底妆略干卡粉」，重点调整妆前与按压手法。");
        featureMatchReasonsEn.push("Prioritized after your 'Base Felt Cakey' check-in to refine prep and tapping pressure.");
      } else if (lastCheckInIssue === "too-yellow") {
        featureMatchReasonsZh.push("针对上次反馈「色号偏黄暗沉」，先校对冷暖过渡与边缘减法。");
        featureMatchReasonsEn.push("Prioritized after 'Ran Too Yellow' to balance edge sheering and neutral placement.");
      }
    }

    for (const adapt of matchedAdaptations.slice(0, 2)) {
      featureMatchReasonsZh.push(`匹配局部特征「${adapt.labelZh}」：${adapt.placementZh}`);
      featureMatchReasonsEn.push(`Tailored for ${adapt.labelEn}: ${adapt.placementEn}`);
    }

    if (featureMatchReasonsZh.length === 0) {
      featureMatchReasonsZh.push(
        `结合「${FEATURE_LABELS.eyeType[fp.eyeType].zh} / ${FEATURE_LABELS.faceProportion[fp.faceProportion].zh}」安排本区动作节奏。`,
      );
      featureMatchReasonsEn.push(
        `Calibrated around ${FEATURE_LABELS.eyeType[fp.eyeType].en} and ${FEATURE_LABELS.faceProportion[fp.faceProportion].en}.`,
      );
    }

    return {
      lesson,
      zonePriorityScore,
      featureMatchReasonsZh,
      featureMatchReasonsEn,
      matchedAdaptations: [...matchedAdaptations, ...otherAdaptations],
      rankedVideos,
      linkedCategoryIds: lesson.categoryIds,
    };
  });

  scored.sort((a, b) => b.zonePriorityScore - a.zonePriorityScore || a.lesson.order - b.lesson.order);
  return typeof limit === "number" && limit > 0 ? scored.slice(0, limit) : scored;
}

export function getPracticeTroubleshooting(params: {
  issue: string;
  styleDNA: StyleDNA;
  lessons: CurriculumLesson[];
}): PracticeTroubleshootingResult {
  const { issue, styleDNA, lessons } = params;
  const normalizedIssue = issue || "smooth";
  const fp = normalizeFeatureProfile(styleDNA.featureProfile);

  const preferredZone =
    normalizedIssue === "eye-tricky"
      ? "eye"
      : normalizedIssue === "base-cakey" || normalizedIssue === "too-yellow"
        ? "base"
        : "eye";

  const matched = matchLocalTechniques({
    styleDNA,
    lessons,
    lastCheckInIssue: normalizedIssue,
    zone: preferredZone,
  });

  const primary =
    matched[0] ??
    matchLocalTechniques({ styleDNA, lessons, lastCheckInIssue: normalizedIssue })[0];

  const lesson = primary?.lesson ?? lessons[0];
  const rescueVideo = primary?.rankedVideos[0] ?? lesson?.creatorVideos[0] ?? null;

  if (normalizedIssue === "eye-tricky") {
    const eyeAdapt = lesson?.zoneAdaptations.find((a) => a.featureKey === fp.eyeType);
    const mistake = lesson?.commonMistakes[0];
    return {
      issue: normalizedIssue,
      lessonId: lesson?.id ?? "eye-shaping",
      zoneTitleZh: "眼部消肿与防脏急救方案",
      zoneTitleEn: "Eye Crease & Muddy-Shadow Rescue",
      rootCauseZh:
        mistake?.whyZh ??
        "多数画脏不是因为盘子选错，而是睁眼检查前就把深色铺满双眼皮褶皱以上，或者每换一色没抖余粉。",
      rootCauseEn:
        mistake?.whyEn ??
        "Muddy eyes usually happen when deep pigment crosses the visible crease before checking with open eyes or without tapping off brush excess.",
      stepsZh: [
        mistake?.rescueFixZh ?? "先用干净松散晕染刷蘸极少量米肤色在边界打圈揉开深色硬边。",
        eyeAdapt
          ? `结合你的眼型（${eyeAdapt.labelZh}）：${eyeAdapt.placementZh}`
          : "正视镜子平视前方定出眼尾上扬落点，再微垂眼睑填补后 1/3 三角区。",
        "如果卧蚕变灰，用扁头刷蘸少量亮肤遮瑕沿下睫毛 2mm 下方轻切一条界线。",
      ],
      stepsEn: [
        mistake?.rescueFixEn ?? "Buff harsh shadow edges with a clean brush dipped lightly in skin-tone matte beige.",
        eyeAdapt
          ? `For your eye shape (${eyeAdapt.labelEn}): ${eyeAdapt.placementEn}`
          : "Map your outer corner height with eyes relaxed open first, then fill only the outer third.",
        "If under-eyes look ashy, sweep a micro-flat brush with peach concealer 2mm under the lower lash line to clean the edge.",
      ],
      rescueVideo,
    };
  }

  if (normalizedIssue === "base-cakey") {
    const baseMistake = lesson?.commonMistakes[0];
    return {
      issue: normalizedIssue,
      lessonId: lesson?.id ?? "base-prep",
      zoneTitleZh: "底妆起皮卡粉 · 立即可救的 3 个动作",
      zoneTitleEn: "Cakey & Flaky Base · 3-Move Technique Reset",
      rootCauseZh:
        baseMistake?.whyZh ??
        "防晒未成膜就大面积拍高遮瑕粉底，或鼻翼/眼下上粉过厚，摩擦拉扯导致起皮结块。",
      rootCauseEn:
        baseMistake?.whyEn ??
        "Foundation went on before SPF dried, or heavy concealer/foundation built up inside dry nasal or under-eye folds.",
      stepsZh: [
        baseMistake?.rescueFixZh ?? "用棉签蘸一滴轻薄乳液轻轻滚掉起皮卡粉处，等 30 秒后用微湿粉扑余粉轻拍补匀。",
        "下次用量从半泵起，先把粉底在手背刮薄，面中往外垂直轻拍，不来回横向搓。",
        "T 区外两颊干区尽量少压散粉，改成定妆喷雾喷湿粉扑轻按。",
      ],
      stepsEn: [
        baseMistake?.rescueFixEn ?? "Roll away lifted flakes with a Q-tip of lightweight lotion, wait 30s, then tap back with sponge residue only.",
        "Start next time with half a pump sheared on the back of your hand and press vertically from center cheeks outward.",
        "Skip loose powder on dry cheeks; mist your puff once with setting spray and press gently.",
      ],
      rescueVideo,
    };
  }

  if (normalizedIssue === "shade-off" || normalizedIssue === "too-yellow") {
    return {
      issue: normalizedIssue,
      lessonId: lesson?.id ?? "base-prep",
      zoneTitleZh: "底妆偏黄/暗沉 · 色调校准与过渡方案",
      zoneTitleEn: "Too-Yellow / Oxidized Tone Calibration",
      rootCauseZh:
        "氧化暗沉或面中厚涂偏黄调粉底，会让脖子与下颌线形成色差，也会拖暗腮红与唇色清透度。",
      rootCauseEn:
        "Oxidized pigment or thick warm foundation along the jawline creates a dull neck contrast and shifts blush muddy.",
      stepsZh: [
        "面中三角区改用少量偏粉紫/冷米色调提亮液局部校色，不再全脸刷厚同一瓶偏黄粉底。",
        "下颌缘与太阳穴只带粉扑极少余粉，保留 20% 原生肤色自然衔接脖子。",
        "腮红选低饱和粉紫调或蜜桃米色调中和面中黄气，比换贵价粉底更容易救回。",
      ],
      stepsEn: [
        "Brighten the inner cheek triangle with a sheer lavender/cool beige corrector instead of layering more warm base everywhere.",
        "Blend only sponge residue toward the jawline so 20% bare skin bridges naturally to your neck.",
        "Use a soft muted lavender-pink or balanced rose blush to neutralize sallow tones fast.",
      ],
      rescueVideo,
    };
  }

  return {
    issue: normalizedIssue,
    lessonId: lesson?.id ?? "quick-commute-finish",
    zoneTitleZh: "顺手记录 · 巩固今日手法节奏",
    zoneTitleEn: "Smooth Session · Lock In Your Technique Flow",
    rootCauseZh:
      "今天的手法与妆效已进入顺手状态，可以把重点动作固定成 5 分钟日常模板，并尝试一条进阶眼线或立体修容课。",
    rootCauseEn:
      "Your current layer thickness and zone transitions worked smoothly; lock this in as a 5-minute baseline or level up brow/eye detail.",
    stepsZh: [
      "记住今天最顺手的取粉量与面中留白比例，后续同一套妆风可直接复用。",
      "若想提升精致度，可点开对应博主合辑看下睫毛定型与外轮廓收窄细节。",
    ],
    stepsEn: [
      "Keep the exact pump amount and inner-cheek whitespace ratio you used today as your daily baseline.",
      "Ready to refine further? Watch the paired creator segment on outer-corner crispness and lower-lash framing.",
    ],
    rescueVideo,
  };
}
