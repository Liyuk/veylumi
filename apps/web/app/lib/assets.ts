import type { LocaleCode, SkinProfile, StyleAnchor, TopNecklineColorId } from "../../../../packages/domain";

export function baseAssetPrefix(): string {
  try {
    const raw =
      ((import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ??
        (typeof window !== "undefined" && window.location.pathname.startsWith("/veylumi")
          ? "/veylumi/"
          : "/")) ||
      "/";
    return raw.endsWith("/") ? raw.slice(0, -1) : raw;
  } catch {
    return "";
  }
}

export function publicAssetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, "");
  const prefix = baseAssetPrefix();
  return prefix ? `${prefix}/${clean}` : `/${clean}`;
}

/** Build internal Next/Vinext navigation href respecting static GitHub Pages subpath (`/veylumi`). */
export function appHref(routePath: string): string {
  const clean = routePath === "/" ? "" : `/${routePath.replace(/^\/+/, "")}`;
  const prefix = baseAssetPrefix();
  if (!clean) return prefix ? `${prefix}/` : "/";
  return prefix ? `${prefix}${clean}` : clean;
}

export const BRAND_VISUALS = {
  heroPortrait: "brand/hero-portrait.jpg",
  heroStillLife: "brand/hero-still-life.jpg",
  heroSwatches: "brand/hero-swatches.jpg",
  guideOnePhoto: "brand/guide-one-photo.jpg",
} as const;

export type SamplePersona = {
  id: string;
  name: string;
  imagePath: string;
  undertone: "warm" | "cool" | "neutral";
  skinProfile: Exclude<SkinProfile, "unknown">;
  shadeDepth: number;
  faceShape: string;
  styleAnchor: StyleAnchor;
  topColorId: TopNecklineColorId;
  summaryZh: string;
  summaryEn: string;
};

export const SAMPLE_PERSONAS: SamplePersona[] = [
  {
    id: "persona-yuki-warm",
    name: "Yuki",
    imagePath: "demo/face-warm.jpeg",
    undertone: "warm",
    skinProfile: "combination",
    shadeDepth: 3,
    faceShape: "椭圆偏长",
    styleAnchor: "editorial-commute",
    topColorId: "oatmeal",
    summaryZh: "暖中性混合皮 · 日常松弛通勤",
    summaryEn: "Warm-Neutral Combo · Editorial Commute",
  },
  {
    id: "persona-sora-cool",
    name: "Sora",
    imagePath: "demo/persona-cool.svg",
    undertone: "cool",
    skinProfile: "dry",
    shadeDepth: 1,
    faceShape: "柔和小圆脸",
    styleAnchor: "korean-soft",
    topColorId: "mist-blue",
    summaryZh: "冷粉调干皮 · 清冷韩系柔雾",
    summaryEn: "Cool Fair Dry · Korean Soft Mist",
  },
  {
    id: "persona-claire-neutral",
    name: "Claire",
    imagePath: "demo/persona-neutral.svg",
    undertone: "neutral",
    skinProfile: "oily",
    shadeDepth: 3,
    faceShape: "立体鹅蛋脸",
    styleAnchor: "modern-chinese",
    topColorId: "black",
    summaryZh: "中性油混皮 · 智性新中式清雅",
    summaryEn: "Neutral Combo-Oily · Modern Chinese",
  },
];

export function personaLabel(persona: SamplePersona, locale: LocaleCode): string {
  return locale === "zh-CN" ? `${persona.name} · ${persona.summaryZh}` : `${persona.name} · ${persona.summaryEn}`;
}
