import { randomUUID } from "node:crypto";

function localResult(hints = {}) {
  const undertoneHint = String(hints.undertone ?? "").toLowerCase();
  const isCool = undertoneHint === "cool" || /冷|cool/.test(undertoneHint);
  const isNeutral = undertoneHint === "neutral" || /中性|neutral/.test(undertoneHint);

  const makeupPlan = [
    ["prep", "妆前准备：保湿与局部打底", "全脸保湿，T区与鼻翼按需薄涂妆前。"],
    ["conceal", "遮瑕系统：泪沟与局部修色", "黑眼圈、泪沟和泛红先点涂液体遮瑕，边缘轻拍匀。"],
    ["foundation", "轻薄均匀底妆", "面中向发际线垂直拍匀，保留轮廓自然衔接。"],
    ["set", "八点轻量定妆", "按眉部、眼皮、眼下、鼻翼与下巴顺序轻拍定妆。"],
    ["sculpt", "骨相修饰与鼻影", "沿眉头下方与鼻梁轻扫柔和阴影，避免生硬界线。"],
    ["eye", "眉眼消肿与睫毛定位", "低饱和哑光铺底，深一号色拉长眼尾，睫毛根部定型。"],
    ["blush", "面中氛围腮红", "腮红落在外眼角下方约 2cm 向太阳穴扩散。"],
    ["finish", "唇妆收尾与色彩呼应", "口红内深外浅点涂晕染，与今日上衣领口形成协调呼应。"],
  ].map(([id, title, action], index) => ({
    id,
    order: index + 1,
    area: index === 5 ? "eye" : index === 7 ? "lip" : index === 6 ? "cheek" : "base",
    title,
    action,
    amount: index === 3 ? "每区轻拍 10–15 次" : "少量多次",
    texture: isCool ? "清透柔雾、冷粉低饱和" : "自然光泽、低饱和暖调",
    avoid: "避免厚重、硬边和高对比晕染。",
    productCategoryIds: index === 7 ? ["lip"] : index === 6 ? ["blush"] : index === 5 ? ["eye"] : ["base"],
    tutorialIds: ["tutorial-korean-daily"],
  }));

  if (isCool) {
    return {
      faceShape: "椭圆比例",
      undertone: "冷粉调",
      skinCondition: "混合偏干 · 光泽感佳",
      direction: "清冷韩系柔雾妆",
      confidence: 86,
      caveats: [
        "这是本地结构化演示分析，真实效果会受环境光线与相机白平衡影响。",
      ],
      colorProfile: {
        season: "柔夏冷调（Soft Summer）",
        palette: ["#E6A8B8", "#B66E80", "#8E6F7D", "#28384E"],
        bestColors: ["冷灰粉", "玫瑰豆沙", "芋泥木质", "月光银"],
        avoidColors: ["荧光橘", "重黄土棕"],
      },
      skinObservation: {
        summary: "照片条件下肤色底调偏冷粉，面中适合清透提亮。",
        areas: ["面中保留柔光", "唇颊选玫瑰木质调最显白"],
        caveat: "这是照片条件下的视觉观察，不是皮肤检测或医疗判断。",
      },
      styleMatches: [
        { id: "korean-soft", name: "清冷韩系柔雾", score: 93, why: "冷粉与低饱和玫瑰调可放大清透质感。", colors: ["冷灰粉", "玫瑰豆沙", "银调"] },
        { id: "editorial-commute", name: "松弛编辑通勤", score: 87, why: "低对比眉眼利落且日常耐看。", colors: ["裸粉", "灰棕"] },
        { id: "romantic-french", name: "温柔法式轻复古", score: 82, why: "浆果/梅子唇作单点视觉重心。", colors: ["莓果红", "象牙白"] },
      ],
      makeupPlan,
      previewPrompt: {
        prompt: "Preserve identity, face shape and skin texture. Apply a soft cool-rose Korean mist daily look with luminous skin, softly feathered brows, muted mauve blush and rosewood gradient lips.",
        negativePrompt: "Do not reshape face, whiten skin unnaturally, or remove skin texture.",
        preserveIdentity: true,
        disclosure: "AI preview, not a guarantee",
      },
    };
  }

  return {
    faceShape: "椭圆偏长",
    undertone: isNeutral ? "中性均衡调" : "中性偏暖",
    skinCondition: "混合皮 · T 区轻微出油",
    direction: "柔和暖中性日常妆",
    confidence: 86,
    caveats: [
      "这是本地结构化模拟结果，不是医疗诊断或真实视觉模型结论。",
      "肤色和肤质判断会受到光线、相机和底妆影响。",
    ],
    colorProfile: {
      season: "暖春与柔秋之间的暖中性倾向",
      palette: ["#D8947E", "#BA9277", "#86524B", "#E4BD9D"],
      bestColors: ["蜜桃", "奶茶棕", "暖玫瑰", "香槟金"],
      avoidColors: ["高饱和荧光粉", "偏蓝紫", "纯黑大面积"],
    },
    skinObservation: {
      summary: "照片条件下肤色整体均匀，T 区有轻微光泽，面颊纹理自然可见。",
      areas: ["T 区轻微出油", "鼻翼需要更薄的底妆", "眼下适合局部遮瑕"],
      caveat: "这是照片条件下的视觉观察，不是皮肤检测或医疗判断。",
    },
    styleMatches: [
      { id: "editorial-commute", name: "柔和暖中性日常妆", score: 92, why: "兼顾椭圆偏长比例与中性偏暖色彩，适合低对比、自然通勤场景。", colors: ["蜜桃", "奶茶棕", "暖玫瑰"] },
      { id: "korean-soft", name: "自然韩系妆", score: 88, why: "轻薄底妆和柔和眼尾能保留面部自然比例。", colors: ["米杏", "低饱和棕", "MLBB"] },
      { id: "modern-chinese", name: "智性新中式清雅", score: 85, why: "低饱和木质茶棕与克制留白呼应五官。", colors: ["茶棕", "燕麦白", "珍珠金"] },
    ],
    makeupPlan,
    previewPrompt: {
      prompt: "Preserve identity, face shape, skin texture and natural asymmetry. Apply a soft warm-neutral daily makeup look with a light luminous base, gently defined brows, softly extended brown liner, peach-beige blush and muted rosewood lips.",
      negativePrompt: "Do not reshape the face, enlarge eyes, whiten skin, remove natural texture, change ethnicity, add logos or invent products.",
      preserveIdentity: true,
      disclosure: "AI preview, not a guarantee",
    },
  };
}

export async function analyzeLocalPhoto({ filename, mimeType, size, hints }) {
  const isImage = typeof mimeType === "string" && mimeType.startsWith("image/");
  const result = localResult(hints);
  return {
    provider: "local-mock",
    model: "veylumi-local-face-fixture-v2",
    traceId: `local_${randomUUID()}`,
    inspection: {
      faceCount: 1,
      isHumanPhoto: true,
      isFrontal: true,
      quality: isImage && size > 0 ? "pass" : "warn",
      reasons: isImage && size > 0 ? ["检测到本地 Demo 单人正脸样本"] : ["图片元数据不完整，使用降级模拟结果"],
      confidence: 96,
    },
    analysis: result,
    input: { filename: filename ?? "upload", mimeType: mimeType ?? "unknown", size: Number(size ?? 0) },
  };
}
