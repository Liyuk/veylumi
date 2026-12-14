import type { Metadata } from "next";
import {
  findShadeAlternatives,
  generateCompleteLook,
  getOfferForMarket,
  STYLE_ANCHOR_META,
  type CatalogSku,
  type CatalogSpu,
  type CurriculumLesson,
  type LocaleCode,
  type LookbookRecord,
  type MarketCode,
  type ShadeAlternativeMatch,
  type StyleAnchor,
  type StyleDNA,
  type TopNecklineColorId,
} from "../../../../packages/domain";
import {
  creatorRoster,
  creatorVideos,
  curriculumLessons,
  healthReport,
  lessonById,
  products,
  skusBySpuId,
  spuById,
  spus,
} from "../catalog-data";
import { BRAND_VISUALS } from "./assets";

export const SITE_URL = (process.env.VEYLUMI_SITE_URL ?? "https://liyuk.github.io/veylumi").replace(/\/+$/, "");
export const SITE_NAME = "Veylumi";
export const DEFAULT_TITLE = "Veylumi — Personal Beauty & Shade Intelligence";
export const DEFAULT_DESCRIPTION = `80% real shade matching, CIELAB ΔE cross-brand dupes, and 3/8-step tutorials + 20% neckline & earring color harmony. Zero-storage photo privacy across ${healthReport.totalSpus} verified SPUs / ${healthReport.totalSkus} shades (CN & US).`;

export const BEAUTY_SPUS: CatalogSpu[] = spus.filter((spu) => spu.domain === "beauty");
const BEAUTY_SHADE_COUNT = products.filter((sku) => sku.domain === "beauty").length;

export const SEO_NEUTRAL_DNA: StyleDNA = {
  undertone: "neutral",
  skinProfile: "combination",
  shadeDepth: 2,
  faceShape: "椭圆脸",
  styleAnchor: "korean-soft",
  budgetTier: "all",
  market: "CN",
  preferredOrigin: "全部品牌",
  defaultTopColor: "soft-pink",
  anchorProductIds: [1],
};

export type FaqItem = {
  questionZh: string;
  answerZh: string;
  questionEn: string;
  answerEn: string;
};

const CATEGORY_LABELS: Record<string, { zh: string; en: string }> = {
  primer: { zh: "妆前打底", en: "Primer" },
  concealer: { zh: "遮瑕修色", en: "Concealer" },
  base: { zh: "粉底气垫", en: "Base / Cushion" },
  powder: { zh: "定妆蜜粉", en: "Setting Powder" },
  contour: { zh: "修容高光", en: "Contour & Highlight" },
  brow: { zh: "眉部彩妆", en: "Brow" },
  eye: { zh: "眼影眼妆", en: "Eyeshadow" },
  blush: { zh: "腮红修颜", en: "Blush" },
  lip: { zh: "唇釉口红", en: "Lip Tint & Lipstick" },
  earring: { zh: "耳饰", en: "Earrings" },
  necklace: { zh: "颈饰", en: "Necklaces" },
  hairwear: { zh: "头饰发饰", en: "Hairwear" },
  eyewear: { zh: "眼镜墨镜", en: "Eyewear" },
  bag: { zh: "面周包袋", en: "Bags" },
};

const SKIN_LABELS: Record<string, { zh: string; en: string }> = {
  dry: { zh: "干皮", en: "Dry skin" },
  oily: { zh: "油皮", en: "Oily skin" },
  combination: { zh: "混合皮", en: "Combination skin" },
  normal: { zh: "中性肌", en: "Balanced skin" },
};

const UNDERTONE_LABELS: Record<string, { zh: string; en: string }> = {
  cool: { zh: "冷粉 / 橄榄冷调", en: "Cool / rosy undertone" },
  warm: { zh: "暖黄 / 蜜桃调", en: "Warm / peach undertone" },
  neutral: { zh: "中性百搭调", en: "Neutral undertone" },
  unknown: { zh: "通用色调", en: "Universal tone" },
};

export function canonicalUrl(routePath: string): string {
  const trimmed = String(routePath ?? "/").trim();
  if (!trimmed || trimmed === "/") {
    return `${SITE_URL}/`;
  }
  const clean = (trimmed.startsWith("/") ? trimmed : `/${trimmed}`).replace(/\/+$/, "");
  return `${SITE_URL}${clean}`;
}

export function absoluteAssetUrl(assetPath: string | null | undefined): string {
  if (!assetPath) {
    return `${SITE_URL}${BRAND_VISUALS.heroPortrait}`;
  }
  if (/^https?:\/\//i.test(assetPath)) {
    return assetPath;
  }
  const normalized = assetPath.startsWith("/") ? assetPath : `/${assetPath}`;
  const stripped = normalized.startsWith("/veylumi/") ? normalized.slice("/veylumi".length) : normalized;
  return `${SITE_URL}${stripped}`;
}

export function formatBrandPureEn(brand: string): string {
  const cleaned = brand.replace(/\s*[\u4e00-\u9fff]+.*$/, "").trim();
  return cleaned || brand;
}

export function formatProductNameZh(brand: string, nameZh: string): string {
  const b = brand.trim();
  const n = nameZh.trim();
  const pureEn = formatBrandPureEn(b);
  const zhBrand = b.match(/[\u4e00-\u9fff]+/)?.[0];
  if (
    n.toLowerCase().startsWith(b.toLowerCase()) ||
    n.toLowerCase().startsWith(pureEn.toLowerCase()) ||
    (zhBrand && n.startsWith(zhBrand))
  ) {
    return n;
  }
  return `${b} ${n}`;
}

export function formatProductNameEn(brand: string, nameEn: string): string {
  const pure = formatBrandPureEn(brand);
  const n = nameEn.trim();
  if (n.toLowerCase().startsWith(pure.toLowerCase())) {
    return n;
  }
  return `${pure} ${n}`;
}

export function formatCategoryLabel(categoryId: string, locale: LocaleCode = "zh-CN"): string {
  const entry = CATEGORY_LABELS[categoryId];
  if (!entry) return categoryId;
  return locale === "en-US" ? entry.en : entry.zh;
}

export function formatSkinTagsSummary(skinTags: string[], locale: LocaleCode = "zh-CN"): string {
  if (!skinTags.length) {
    return locale === "en-US" ? "All skin types" : "全肤质友好";
  }
  return skinTags
    .map((tag) => SKIN_LABELS[tag]?.[locale === "en-US" ? "en" : "zh"] ?? tag)
    .join(locale === "en-US" ? ", " : " / ");
}

export function formatUndertoneText(undertone: string, locale: LocaleCode = "zh-CN"): string {
  const entry = UNDERTONE_LABELS[undertone] ?? UNDERTONE_LABELS.unknown;
  return locale === "en-US" ? entry.en : entry.zh;
}

export function formatOriginText(origin: CatalogSku["brandOrigin"], locale: LocaleCode = "zh-CN"): string {
  if (locale === "zh-CN") return origin;
  if (origin === "欧美") return "US / EU";
  if (origin === "日韩") return "JP / KR";
  return "C-Beauty";
}

export function formatRetailerPureEn(retailer: string, market: MarketCode): string {
  if (market === "US") {
    return retailer.replace(/\s*[\u4e00-\u9fff]+\s*/g, " ").replace(/\s+/g, " ").trim();
  }
  const lower = retailer.toLowerCase();
  if (lower.includes("sephora")) return "Sephora China / Cross-Border Official";
  if (lower.includes("canmake")) return "CANMAKE Official Flagship CN";
  if (lower.includes("花知晓") || lower.includes("flower")) return "Flower Knows Official Flagship CN";
  if (lower.includes("橘朵") || lower.includes("judydoll")) return "Judydoll Official Flagship CN";
  if (lower.includes("花西子") || lower.includes("florasis")) return "Florasis Official Flagship CN";
  if (lower.includes("clio")) return "CLUB CLIO Official Flagship CN";
  if (lower.includes("dasique")) return "Dasique Overseas Flagship CN";
  if (lower.includes("missoma")) return "Missoma Official Flagship CN";
  if (lower.includes("山下有松") || lower.includes("songmont")) return "Songmont Official Flagship CN";
  if (lower.includes("fwee")) return "fwee Official Cross-Border CN";
  if (lower.includes("rom&nd")) return "rom&nd Official Flagship CN";
  if (lower.includes("tirtir")) return "TIRTIR Overseas Flagship CN";
  return "Official Flagship / Cross-Border CN";
}

export function formatOfferDisplayEn(priceDisplay: string): string {
  return priceDisplay.replace(/·\s*约\s*¥/g, "· ~¥");
}

export function buildPageMetadata(options: {
  path: string;
  title: string;
  description: string;
  keywords?: string[];
  image?: string | null;
  imageAlt?: string;
  noIndex?: boolean;
  useAbsoluteTitle?: boolean;
  ogType?: "website" | "article";
}): Metadata {
  const url = canonicalUrl(options.path);
  const imageUrl = absoluteAssetUrl(options.image ?? BRAND_VISUALS.heroPortrait);
  const fullTitle =
    options.useAbsoluteTitle || options.title.includes("Veylumi")
      ? options.title
      : `${options.title} | ${SITE_NAME}`;

  return {
    title: options.useAbsoluteTitle ? { absolute: options.title } : options.title,
    description: options.description,
    keywords: options.keywords,
    alternates: options.noIndex ? undefined : { canonical: url },
    robots: options.noIndex
      ? { index: false, follow: false, nocache: true }
      : {
          index: true,
          follow: true,
          "max-snippet": -1,
          "max-image-preview": "large",
          "max-video-preview": -1,
        },
    openGraph: {
      type: options.ogType ?? "website",
      url,
      siteName: SITE_NAME,
      title: fullTitle,
      description: options.description,
      locale: "zh_CN",
      alternateLocale: ["en_US"],
      images: [
        {
          url: imageUrl,
          alt: options.imageAlt ?? fullTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: options.description,
      images: [imageUrl],
    },
  };
}

export const HOME_FAQ_ITEMS: FaqItem[] = [
  {
    questionZh: "Veylumi 与传统“AI 穿搭 / 测试问卷网站”有什么不同？",
    answerZh:
      "Veylumi 采用 80% 硬核美妆匹配 + 20% 面周协调（上衣领口、耳饰金属与包袋呼应）的轻量化结构。不填繁琐尺码问卷，直接用真实彩妆色号、CIELAB ΔE 平替、Vanity 避雷状态和 3/8 步跟练解决每天化什么与怎么买对。",
    questionEn: "How is Veylumi different from generic style or outfit quiz apps?",
    answerEn:
      "Veylumi uses an 80% practical beauty / 20% face-framing structure: verified shade matching, CIELAB ΔE dupe comparisons, Vanity dud memory, and 3- or 8-step tutorials paired cleanly with neckline and jewelry harmony—with zero bloated sizing forms.",
  },
  {
    questionZh: "1 张窗边自然光照在浏览器的采样流程安全吗？会上传我的原图吗？",
    answerZh:
      "静态展示站模式下，像素亮度（L*）与红绿黄蓝底调（a*/b*）采样完全在浏览器 Canvas 内存中运行，读取特征值后即刻丢弃原始照片。仅当你主动开启 3 天复盘比对时才会在本地 localStorage 保存一张 360px 缩略图（72 小时到期自动销毁）；若填写个人视觉模型 BYOK Key，也只留存在当前标签页 sessionStorage。",
    questionEn: "Is 1-photo light sampling safe? Does Veylumi upload or store original selfies?",
    answerEn:
      "In static mode, pixel L* a* b* undertone sampling runs exclusively inside browser Canvas memory and immediately discards the original file stream. An optional 360px compressed thumbnail is stored in localStorage only if you opt into 3-day comparison and auto-purges after 72 hours; custom BYOK keys remain in sessionStorage for the active tab only.",
  },
  {
    questionZh: "Veylumi 的跨品牌平替算法依据是什么？为什么显示 CIELAB ΔE？",
    answerZh: `人类肉眼对粉底、腮红、唇釉的色差敏感度接近均匀色度空间。Veylumi 为全库 ${BEAUTY_SHADE_COUNT} 个彩妆色号标注了基于官方实物图提取的 CIELAB（L* a* b*）坐标，并用 ΔE76 与拟合度百分比评估跨品牌替代可行性：通常 ΔE < 5 为高度接近的视觉平替，ΔE 5–10 属于同色系微调备选。`,
    questionEn: "How does Veylumi calculate cross-brand shade dupes with CIELAB ΔE?",
    answerEn:
      "Every beauty shade in the verified catalog carries a calibrated CIELAB (L*, a*, b*) coordinate. Veylumi ranks alternatives by ΔE76 perceptual color distance and similarity score—generally ΔE < 5 indicates a close visual match and ΔE 5–10 offers wearable tonal variations within the same category.",
  },
  {
    questionZh: "目前覆盖多少真实在售品牌和色号？中美双区渠道可靠吗？",
    answerZh: `当前已核验目录包含 ${healthReport.totalBrands} 个中/日/韩/欧美美妆与面周配饰品牌，共 ${healthReport.totalSpus} 个系列（含 ${BEAUTY_SPUS.length} 个彩妆 SPU 与 ${healthReport.totalSpus - BEAUTY_SPUS.length} 个耳饰/颈饰/头饰/眼镜/包袋配饰 SPU）、${healthReport.totalSkus} 个真实色号，严格区分 CN 本土官旗现货（${healthReport.coverage.cnLocalOfficial} 个）/跨境直邮与 US 本土官网渠道（${healthReport.coverage.usLocalOfficial} 个），AI 从不编造虚构色号。`,
    questionEn: "Which brands and markets are verified in Veylumi's catalog?",
    answerEn: `The verified catalog spans ${healthReport.totalBrands} US/EU, JP/KR, and C-Beauty brands across ${healthReport.totalSpus} SPUs (${BEAUTY_SPUS.length} beauty + ${healthReport.totalSpus - BEAUTY_SPUS.length} face-framing accent) and ${healthReport.totalSkus} individual shades, separating local official CN flagships from cross-border picks alongside US Sephora/brand stores with zero hallucinated SKUs.`,
  },
  {
    questionZh: "不注册登录、不接外部 API Key 也能完整浏览和查找平替吗？",
    answerZh: `可以。全站 L1–L3 页面（产品库、${BEAUTY_SPUS.length} 个彩妆单品平替矩阵、5 大妆风完整 8 步教程、双色差实验室与一图示例模式）全部免登录开放；只有在你需要持久保存个人化妆包（Vanity）、3/8 步打卡手账与 7 天避雷记忆时才需进入本地工作台。`,
    questionEn: "Can I explore shades, dupe tables, and tutorials without signing in or adding an API key?",
    answerEn: `Yes. All public catalog SPUs, ${BEAUTY_SPUS.length} beauty dupe matrices, 5 editorial lookbooks, the CIELAB Shade Lab, and sample personas work completely free without sign-in or BYOK keys. Sign in locally only when you want to persist your personal Vanity tags, check-ins, and custom look history.`,
  },
];

export function buildBreadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((entry, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: entry.name,
      item: canonicalUrl(entry.path),
    })),
  };
}

export function buildFaqJsonLd(faqs: FaqItem[], locale: LocaleCode = "zh-CN") {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: locale === "en-US" ? faq.questionEn : faq.questionZh,
      acceptedAnswer: {
        "@type": "Answer",
        text: locale === "en-US" ? faq.answerEn : faq.answerZh,
      },
    })),
  };
}

export function buildCollectionPageJsonLd(opts: {
  path: string;
  name: string;
  description: string;
  breadcrumbs: Array<{ name: string; path: string }>;
}) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${canonicalUrl(opts.path)}#webpage`,
      url: canonicalUrl(opts.path),
      name: opts.name,
      description: opts.description,
      inLanguage: ["zh-CN", "en-US"],
      isPartOf: {
        "@id": `${canonicalUrl("/")}#website`,
      },
    },
    buildBreadcrumbJsonLd(opts.breadcrumbs),
  ];
}

export function buildHomeJsonLd() {
  const rootUrl = canonicalUrl("/");
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${rootUrl}#organization`,
      name: SITE_NAME,
      url: rootUrl,
      logo: {
        "@type": "ImageObject",
        url: absoluteAssetUrl("/brand/logo-mark-512.png"),
        width: 512,
        height: 512,
      },
      sameAs: ["https://github.com/Liyuk/veylumi"],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${rootUrl}#website`,
      url: rootUrl,
      name: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      inLanguage: ["zh-CN", "en-US"],
      publisher: { "@id": `${rootUrl}#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/catalog?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "@id": `${rootUrl}#webapp`,
      name: "Veylumi Personal Beauty & Shade Intelligence",
      applicationCategory: "LifestyleApplication",
      operatingSystem: "Web",
      url: rootUrl,
      image: absoluteAssetUrl(BRAND_VISUALS.heroPortrait),
      description: DEFAULT_DESCRIPTION,
      featureList: [
        "1-photo browser Canvas CIELAB skin tone & contrast calibration",
        `${BEAUTY_SPUS.length} cross-brand beauty dupe matrices with CIELAB ΔE76 scoring`,
        "Dual-market (CN CNY & US USD) official retailer and flagship verification",
        "3-step quick commute & 8-step full makeup walkthroughs with face-framing collar/jewelry harmony",
      ],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
    buildFaqJsonLd(HOME_FAQ_ITEMS, "zh-CN"),
  ];
}

function buildProductVariantSchema(sku: CatalogSku, spu: CatalogSpu) {
  const cnOffer = getOfferForMarket(sku, "CN");
  const usOffer = getOfferForMarket(sku, "US");
  const cleanBrand = formatBrandPureEn(sku.brand);

  return {
    "@type": "Product",
    sku: sku.skuCode,
    productID: String(sku.id),
    name: `${formatProductNameEn(sku.brand, sku.name)} — ${sku.shade}`,
    alternateName: `${formatProductNameZh(sku.brand, sku.nameZh)} ${sku.shadeZh || sku.shade}`,
    color: sku.shadeZh ? `${sku.shade} (${sku.shadeZh})` : sku.shade,
    image: absoluteAssetUrl(sku.imageUrl ?? spu.imageUrl),
    url: canonicalUrl(`/catalog/${spu.spuId}`),
    brand: {
      "@type": "Brand",
      name: cleanBrand,
    },
    category: formatCategoryLabel(sku.categoryId, "en-US"),
    offers: [
      {
        "@type": "Offer",
        priceCurrency: cnOffer.currency,
        price: cnOffer.priceAmount,
        availability: cnOffer.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: cnOffer.url,
        seller: {
          "@type": "Organization",
          name: cnOffer.retailer,
        },
        itemCondition: "https://schema.org/NewCondition",
      },
      {
        "@type": "Offer",
        priceCurrency: usOffer.currency,
        price: usOffer.priceAmount,
        availability: usOffer.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: usOffer.url,
        seller: {
          "@type": "Organization",
          name: formatRetailerPureEn(usOffer.retailer, "US"),
        },
        itemCondition: "https://schema.org/NewCondition",
      },
    ],
  };
}

export function buildSpuSeoBundle(spuId: string) {
  const spu = spuById.get(spuId);
  if (!spu) return null;
  const siblings = skusBySpuId.get(spu.spuId) ?? [];
  if (!siblings.length) return null;

  const leadSku = siblings[0];
  const url = canonicalUrl(`/catalog/${spu.spuId}`);
  const cnOffer = getOfferForMarket(leadSku, "CN");
  const usOffer = getOfferForMarket(leadSku, "US");
  const catZh = formatCategoryLabel(spu.categoryId, "zh-CN");
  const catEn = formatCategoryLabel(spu.categoryId, "en-US");
  const pureBrand = formatBrandPureEn(spu.brand);
  const fullNameZh = formatProductNameZh(spu.brand, spu.nameZh);
  const fullNameEn = formatProductNameEn(spu.brand, spu.name);

  const dupes =
    spu.domain === "beauty"
      ? findShadeAlternatives(leadSku, products, SEO_NEUTRAL_DNA, {
          localOnly: false,
          crossBrandOnly: true,
          limit: 3,
          locale: "zh-CN",
        })
      : [];

  const topDupe = dupes[0] ?? null;

  const faqs: FaqItem[] = [
    {
      questionZh: `${fullNameZh}（${siblings.length} 个在售色号）最适合什么肤质和底调？`,
      answerZh: `${fullNameZh} 属于${catZh}品类（质地：${spu.finish}），适合${formatSkinTagsSummary(spu.skinTags, "zh-CN")}；主推色号 ${leadSku.shadeZh || leadSku.shade} 呈${formatUndertoneText(leadSku.undertone, "zh-CN")}（CIELAB L* ${leadSku.colorLab.l} / a* ${leadSku.colorLab.a} / b* ${leadSku.colorLab.b}）。`,
      questionEn: `What skin type and undertone works best for ${fullNameEn}?`,
      answerEn: `${fullNameEn} is a ${catEn.toLowerCase()} calibrated for ${formatSkinTagsSummary(spu.skinTags, "en-US")} across ${siblings.length} verified shade${siblings.length > 1 ? "s" : ""}. Hero shade ${leadSku.shade} sits in a ${formatUndertoneText(leadSku.undertone, "en-US").toLowerCase()} range (CIELAB L* ${leadSku.colorLab.l}, a* ${leadSku.colorLab.a}, b* ${leadSku.colorLab.b}).`,
    },
    {
      questionZh: `${fullNameZh} 在中国与美国的官方价格和购买渠道是什么？`,
      answerZh: `中国市场参考价 ${cnOffer.priceDisplay}（${cnOffer.availability === "local-official" ? "本土官旗现货" : "官方跨境参考"}：${cnOffer.retailer}）；美国官网 / 丝芙兰参考价 ${usOffer.priceDisplay}（${usOffer.retailer}），所有价格与跳转链接均绑定至验证版本时间戳 ${leadSku.source.verifiedAt}。`,
      questionEn: `Where can I buy ${fullNameEn} in CN and US official channels?`,
      answerEn: `CN reference price: ${formatOfferDisplayEn(cnOffer.priceDisplay)} via ${formatRetailerPureEn(cnOffer.retailer, "CN")}. US official price: ${formatOfferDisplayEn(usOffer.priceDisplay)} via ${formatRetailerPureEn(usOffer.retailer, "US")} (verified ${leadSku.source.verifiedAt}).`,
    },
    spu.domain === "beauty" && topDupe
      ? {
          questionZh: `${spu.brand} ${leadSku.shadeZh || leadSku.shade} 有哪些最接近的跨品牌平替或备选？`,
          answerZh: `按 CIELAB ΔE76 色差测算，与 ${leadSku.shadeZh || leadSku.shade} 最接近的跨品牌色号为 ${formatProductNameZh(topDupe.sku.brand, topDupe.sku.nameZh)}（${topDupe.sku.shadeZh || topDupe.sku.shade}），ΔE ${topDupe.deltaE.toFixed(1)}（相似度 ${topDupe.similarityScore}%），参考价 ${topDupe.suitability.offer.priceDisplay}。更多色号对比可在「/dupes/${spu.spuId}」查看完整矩阵。`,
          questionEn: `What is the closest cross-brand shade dupe for ${pureBrand} ${leadSku.shade}?`,
          answerEn: `By CIELAB ΔE76 distance, the closest cross-brand alternative to ${leadSku.shade} is ${formatProductNameEn(topDupe.sku.brand, topDupe.sku.name)} in ${topDupe.sku.shade} at ΔE ${topDupe.deltaE.toFixed(1)} (${topDupe.similarityScore}% match). See the full comparison matrix on /dupes/${spu.spuId}.`,
        }
      : {
          questionZh: `${fullNameZh} 应该如何搭配妆容五金冷暖和上衣领口？`,
          answerZh: `${fullNameZh} 主打 ${spu.finish} 质感，可根据耳饰金属冷暖（冷银呼应清冷柔雾粉、暖金呼应蜜桃柔棕）与低饱和上衣领口联动提亮面周气色，在「/looks/korean-soft」或工作室可预览实时呼应效果。`,
          questionEn: `How should I pair ${fullNameEn} with makeup undertone and necklines?`,
          answerEn: `${fullNameEn} complements daily facial contrast and earring/lip color temperature—silver accents clarify cool mist tones while warm gold softens peach-neutral palettes.`,
        },
  ];

  const title = `${fullNameZh} (${spu.name}) — ${siblings.length} 个实测色号 · 中美官旗与 ΔE 平替`;
  const description =
    spu.domain === "beauty" && topDupe
      ? `${fullNameZh}（${fullNameEn}）含 ${siblings.length} 个官网验证${catZh}色号。CN ${cnOffer.priceDisplay} / US ${usOffer.priceDisplay}；最接近平替为 ${topDupe.sku.brand} ${topDupe.sku.shade}（ΔE ${topDupe.deltaE.toFixed(1)}，${topDupe.similarityScore}% 相似）。`
      : `${fullNameZh}（${fullNameEn}）精选面周协调单品，CN ${cnOffer.priceDisplay} / US ${usOffer.priceDisplay}，覆盖官网通道与妆容冷暖适配指南。`;

  const image = absoluteAssetUrl(spu.imageUrl ?? leadSku.imageUrl);

  const productGroupSchema = {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    "@id": `${url}#product-group`,
    productGroupID: spu.spuId,
    name: `${fullNameZh} (${fullNameEn})`,
    description,
    url,
    image,
    category: catEn,
    brand: {
      "@type": "Brand",
      name: pureBrand,
    },
    ...(spu.domain === "beauty" ? { variesBy: ["https://schema.org/color"] } : {}),
    hasVariant: siblings.map((sku) => buildProductVariantSchema(sku, spu)),
  };

  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: "首页", path: "/" },
    { name: "产品库", path: "/catalog" },
    { name: fullNameZh, path: `/catalog/${spu.spuId}` },
  ]);

  return {
    spu,
    siblings,
    leadSku,
    title,
    description,
    keywords: [
      spu.brand,
      pureBrand,
      spu.name,
      spu.nameZh,
      leadSku.shade,
      `${pureBrand} ${spu.name} dupe`,
      `${spu.nameZh} 平替`,
      catZh,
      catEn,
    ],
    image,
    faqs,
    dupes,
    schemas: [productGroupSchema, breadcrumbs, buildFaqJsonLd(faqs, "zh-CN")],
  };
}

export function getDefaultTopColorForStyle(anchor: StyleAnchor): TopNecklineColorId {
  if (anchor === "korean-soft") return "soft-pink";
  if (anchor === "minimalist-western") return "black";
  if (anchor === "romantic-french") return "navy";
  if (anchor === "modern-chinese") return "warm-brown";
  return "oatmeal";
}

export function buildStyleLookSeoBundle(styleId: StyleAnchor | string) {
  const validAnchor: StyleAnchor = styleId in STYLE_ANCHOR_META ? (styleId as StyleAnchor) : "korean-soft";
  const meta = STYLE_ANCHOR_META[validAnchor];
  const topColorId = getDefaultTopColorForStyle(validAnchor);

  const look: LookbookRecord = generateCompleteLook({
    id: `seo_look_${validAnchor}_${topColorId}`,
    styleDNA: {
      ...SEO_NEUTRAL_DNA,
      styleAnchor: validAnchor,
      defaultTopColor: topColorId,
    },
    occasion: "quick-commute",
    season: "spring-summer",
    styleAnchor: validAnchor,
    topColorId,
    allSkus: products,
    locale: "zh-CN",
  });

  const lookEn: LookbookRecord = generateCompleteLook({
    id: `seo_look_${validAnchor}_${topColorId}_en`,
    styleDNA: {
      ...SEO_NEUTRAL_DNA,
      market: "US",
      styleAnchor: validAnchor,
      defaultTopColor: topColorId,
    },
    occasion: "quick-commute",
    season: "spring-summer",
    styleAnchor: validAnchor,
    topColorId,
    allSkus: products,
    locale: "en-US",
  });

  const skuNamesZh = look.makeupPlan
    .map((step) => {
      const sku = products.find((item) => item.id === step.primarySkuId);
      return sku ? `${formatProductNameZh(sku.brand, sku.nameZh)} (${sku.shadeZh || sku.shade})` : null;
    })
    .filter(Boolean)
    .slice(0, 4);

  const skuNamesEn = lookEn.makeupPlan
    .map((step) => {
      const sku = products.find((item) => item.id === step.primarySkuId);
      return sku ? `${formatProductNameEn(sku.brand, sku.name)} (${sku.shade})` : null;
    })
    .filter(Boolean)
    .slice(0, 4);

  const faqs: FaqItem[] = [
    {
      questionZh: `「${meta.nameZh}」妆风最适合哪种肤色与五官对比度？`,
      answerZh: `${meta.nameZh}（${meta.nameEn}）核心定位为「${meta.descZh}」，推荐季型参考为「${look.harmonyPalette.seasonName}」，对轻至中等对比度的日常通勤与自然光拍照尤其出片，不易显脏或过度厚重。`,
      questionEn: `Who suits the "${meta.nameEn}" aesthetic best?`,
      answerEn: `${meta.nameEn} focuses on ${meta.descEn.toLowerCase()}. Calibrated to the "${lookEn.harmonyPalette.seasonName}" harmony palette, it works naturally on soft-to-medium facial contrast in daylight without heavy layering.`,
    },
    {
      questionZh: `搭配「${meta.nameZh}」时，上衣领口和耳饰五金该选什么色调？`,
      answerZh: `推荐搭配 ${look.faceFraming.metalLabel} 五金饰品与「${look.faceFraming.topColorName}」等低反光面周领口，可在视觉上稳住肤色净度；避开高荧光冷亮色抢走面部焦点。`,
      questionEn: `Which top necklines and jewelry metals harmonize best with ${meta.nameEn}?`,
      answerEn: `Pair ${meta.nameEn} with ${lookEn.faceFraming.metalLabel} jewelry and face-flattering collars like ${lookEn.faceFraming.topColorName} to keep cheek and lip clarity balanced.`,
    },
    {
      questionZh: `「${meta.nameZh}」整套 8 步妆容主要用到哪些可验证官方色号？`,
      answerZh: `本妆风全套 8 步从妆前到唇釉全部锁定真实在售清单，重点色号包括：${skuNamesZh.join("、")} 等，每步均可在工作台切换 3 步极速模式或查找跨品牌平替。`,
      questionEn: `Which verified official products anchor the 8-step ${meta.nameEn} routine?`,
      answerEn: `Every step maps strictly to verified SKUs, highlighted by ${skuNamesEn.join(", ")}. You can toggle between 3-step quick commute and 8-step full guidance or open CIELAB ΔE dupes anytime.`,
    },
  ];

  const title = `${meta.nameZh} (${meta.nameEn}) 妆容教程与完整 8 步色号清单`;
  const description = `${meta.nameZh}（${meta.nameEn}）：${meta.descZh}。包含完整 ${look.makeupPlan.length} 步妆容手把手用量技巧、${look.faceFraming.metalLabel}领口搭配以及 ${skuNamesZh.slice(0, 3).join(" / ")} 官网在售色号清单。`;
  const url = canonicalUrl(`/looks/${validAnchor}`);
  const image = absoluteAssetUrl(BRAND_VISUALS.heroStillLife);

  const supplyItems = Array.from(
    new Map(
      look.makeupPlan
        .map((step) => products.find((p) => p.id === step.primarySkuId))
        .filter((s): s is CatalogSku => Boolean(s))
        .map((s) => [s.id, s]),
    ).values(),
  ).map((s) => ({
    "@type": "HowToSupply",
    name: `${formatProductNameEn(s.brand, s.name)} — ${s.shade}`,
    url: canonicalUrl(`/catalog/${s.spuId}`),
  }));

  const howToSchema = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "@id": `${url}#howto`,
    name: `${meta.nameZh} (${meta.nameEn}) — 8 步实战妆容教程`,
    description,
    url,
    image,
    totalTime: "PT12M",
    supply: supplyItems,
    step: look.makeupPlan.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.title,
      text: `${step.action}${step.amount ? ` 用量：${step.amount}` : ""}${step.avoid ? ` 避坑：${step.avoid}` : ""}`,
      url: `${url}#step-${step.order}`,
    })),
  };

  return {
    styleAnchor: validAnchor,
    meta,
    look,
    title,
    description,
    keywords: [meta.nameZh, meta.nameEn, "8步妆容教程", "Veylumi 妆风", "面周领口协调"],
    image,
    faqs,
    schemas: [
      howToSchema,
      buildBreadcrumbJsonLd([
        { name: "首页", path: "/" },
        { name: "妆风灵感", path: "/looks/korean-soft" },
        { name: meta.nameZh, path: `/looks/${validAnchor}` },
      ]),
      buildFaqJsonLd(faqs, "zh-CN"),
    ],
  };
}

export function buildDupePageBundle(
  spuId: string,
  selectedSkuId?: number,
  localOnly: boolean = false,
  market: MarketCode = "CN",
  locale: LocaleCode = "zh-CN",
) {
  const spu = spuById.get(spuId);
  if (!spu || spu.domain !== "beauty") return null;
  const siblings = skusBySpuId.get(spu.spuId) ?? [];
  if (!siblings.length) return null;

  const activeSku =
    (typeof selectedSkuId === "number" ? siblings.find((item) => item.id === selectedSkuId) : null) ??
    siblings[0];

  const activeDna: StyleDNA = { ...SEO_NEUTRAL_DNA, market };
  const rawMatches = findShadeAlternatives(activeSku, products, activeDna, {
    localOnly,
    crossBrandOnly: true,
    limit: 12,
    locale,
  });

  const matches: ShadeAlternativeMatch[] =
    rawMatches.length > 0 || localOnly
      ? rawMatches
      : findShadeAlternatives(activeSku, products, activeDna, {
          localOnly: false,
          crossBrandOnly: false,
          limit: 12,
          locale,
        });

  const bestMatch =
    findShadeAlternatives(activeSku, products, activeDna, {
      localOnly: false,
      crossBrandOnly: true,
      limit: 1,
      locale,
    })[0] ?? matches[0] ?? null;

  const bestLocalMatch =
    findShadeAlternatives(activeSku, products, activeDna, {
      localOnly: true,
      crossBrandOnly: true,
      limit: 1,
      locale,
    })[0] ?? null;

  const fullSpuNameZh = formatProductNameZh(spu.brand, spu.nameZh);
  const fullSpuNameEn = formatProductNameEn(spu.brand, spu.name);
  const fullActiveNameZh = formatProductNameZh(activeSku.brand, activeSku.nameZh);
  const fullActiveNameEn = formatProductNameEn(activeSku.brand, activeSku.name);
  const activeShadeLabelZh = activeSku.shadeZh || activeSku.shade;
  const catZh = formatCategoryLabel(spu.categoryId, "zh-CN");
  const catEn = formatCategoryLabel(spu.categoryId, "en-US");
  const activeOffer = getOfferForMarket(activeSku, market);

  const bestNameZh = bestMatch ? formatProductNameZh(bestMatch.sku.brand, bestMatch.sku.nameZh) : "";
  const bestNameEn = bestMatch ? formatProductNameEn(bestMatch.sku.brand, bestMatch.sku.name) : "";
  const localNameZh = bestLocalMatch
    ? formatProductNameZh(bestLocalMatch.sku.brand, bestLocalMatch.sku.nameZh)
    : "";
  const localNameEn = bestLocalMatch
    ? formatProductNameEn(bestLocalMatch.sku.brand, bestLocalMatch.sku.name)
    : "";

  const directSummaryZh = bestMatch
    ? `${fullActiveNameZh}（${activeShadeLabelZh}，${activeOffer.priceDisplay}）最接近的跨品牌色号平替是 ${bestNameZh}「${bestMatch.sku.shadeZh || bestMatch.sku.shade}」，CIELAB ΔE 为 ${bestMatch.deltaE.toFixed(1)}（色彩相似度 ${bestMatch.similarityScore}%），${bestMatch.suitability.offer.priceDisplay}${bestMatch.priceSavingsPercent && bestMatch.priceSavingsPercent > 0 ? `，价格约省 ${bestMatch.priceSavingsPercent}%` : ""}。`
    : `已为 ${fullActiveNameZh} 检索同类跨品牌实测色号清单。`;

  const directSummaryEn = bestMatch
    ? `The closest CIELAB dupe for ${fullActiveNameEn} (${activeSku.shade}, ${formatOfferDisplayEn(activeOffer.priceDisplay)}) is ${bestNameEn} in ${bestMatch.sku.shade} at ΔE ${bestMatch.deltaE.toFixed(1)} (${bestMatch.similarityScore}% match, ${formatOfferDisplayEn(bestMatch.suitability.offer.priceDisplay)}${bestMatch.priceSavingsPercent && bestMatch.priceSavingsPercent > 0 ? `, ~${bestMatch.priceSavingsPercent}% less` : ""}).`
    : `Explore cross-brand shade matches for ${fullActiveNameEn}.`;

  const faqs: FaqItem[] = [
    {
      questionZh: `${fullSpuNameZh} ${activeShadeLabelZh} 最相似的平替色号是哪款？ΔE 多少？`,
      answerZh: bestMatch
        ? `最接近的跨品牌色号为 ${bestNameZh}（${bestMatch.sku.shadeZh || bestMatch.sku.shade}），CIELAB ΔE76 = ${bestMatch.deltaE.toFixed(1)}（相似度 ${bestMatch.similarityScore}%），对比差异特点为「${bestMatch.colorDiffNote}」。`
        : `${fullSpuNameZh} 处于精选独立配方序列，可在色差实验室做任意双品并排计算。`,
      questionEn: `Which shade is the closest ΔE dupe for ${fullActiveNameEn} ${activeSku.shade}?`,
      answerEn: bestMatch
        ? `${bestNameEn} in ${bestMatch.sku.shade} scores ΔE ${bestMatch.deltaE.toFixed(1)} (${bestMatch.similarityScore}% perceptual match).`
        : `${fullActiveNameEn} can be compared side-by-side against any category swatch in the Shade Lab.`,
    },
    {
      questionZh: `如果只想在本国官方旗舰店直购，有什么替代色号选择？`,
      answerZh: bestLocalMatch
        ? `当前切换至 ${market === "CN" ? "中国区" : "美国区"} 本土官方直购时，优先推荐 ${localNameZh}「${bestLocalMatch.sku.shadeZh || bestLocalMatch.sku.shade}」（相似度 ${bestLocalMatch.similarityScore}%，官旗价 ${bestLocalMatch.suitability.offer.priceDisplay}，渠道：${bestLocalMatch.suitability.offer.retailer}）。`
        : `当前品类的交叉品牌平替以跨境直购官方渠道为主，可关闭本页“仅看本区”开关查看全量跨品牌高匹配候选。`,
      questionEn: `What is the best locally stocked official alternative in ${market}?`,
      answerEn: bestLocalMatch
        ? `In local ${market} official channels, ${localNameEn} (${bestLocalMatch.sku.shade}) matches at ${bestLocalMatch.similarityScore}% (${formatOfferDisplayEn(bestLocalMatch.suitability.offer.priceDisplay)} via ${formatRetailerPureEn(bestLocalMatch.suitability.offer.retailer, market)}).`
        : `Cross-border official flagships carry the closest matches in this category; toggle off the local-only filter to inspect all ranked shades.`,
    },
    {
      questionZh: `如何理解对比表中的 ΔE76 数值与成膜/光泽质地差异？`,
      answerZh: `ΔE76 < 5 表示上脸或唇颊晕开后肉眼几乎难以分辨色相差异；ΔE 5–10 为同色调高替代度备选。买平替前建议同时看表中标注的质地标签（如水光镜面 vs 柔雾哑光）与肤质提示，干皮建议避开高控油哑光底妆。`,
      questionEn: `How should I read CIELAB ΔE76 alongside finish differences?`,
      answerEn: `ΔE76 under 5 looks virtually identical once blended on skin; ΔE 5–10 delivers a wearable tonal sister shade. Always check finish (dewy serum vs soft velvet matte) and skin-type suitability before buying.`,
    },
  ];

  const url = canonicalUrl(`/dupes/${spu.spuId}`);
  const title = `${fullSpuNameZh} (${spu.name}) 平替对比与 CIELAB ΔE 色号匹配`;
  const description = directSummaryZh;
  const image = absoluteAssetUrl(spu.imageUrl ?? activeSku.imageUrl);

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${url}#dupe-list`,
    name: `${fullSpuNameZh} Cross-Brand Dupes (${fullSpuNameEn})`,
    description: directSummaryEn,
    url,
    numberOfItems: matches.length,
    itemListElement: matches.map((alt, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: `${formatProductNameEn(alt.sku.brand, alt.sku.name)} — ${alt.sku.shade} (ΔE ${alt.deltaE.toFixed(1)}, ${alt.similarityScore}%)`,
      item: {
        "@type": "Product",
        sku: alt.sku.skuCode,
        name: `${formatProductNameEn(alt.sku.brand, alt.sku.name)} — ${alt.sku.shade}`,
        color: alt.sku.shade,
        image: absoluteAssetUrl(alt.sku.imageUrl),
        url: canonicalUrl(`/catalog/${alt.sku.spuId}`),
        brand: {
          "@type": "Brand",
          name: formatBrandPureEn(alt.sku.brand),
        },
        offers: {
          "@type": "Offer",
          priceCurrency: alt.suitability.offer.currency,
          price: alt.suitability.offer.priceAmount,
          availability: alt.suitability.offer.inStock
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
          url: alt.suitability.offer.url,
        },
      },
    })),
  };

  return {
    spu,
    siblings,
    activeSku,
    matches,
    bestMatch,
    bestLocalMatch,
    title,
    description,
    keywords: [
      `${fullSpuNameZh} 平替`,
      `${fullSpuNameEn} dupe`,
      `${activeSku.shade} dupe`,
      catZh,
      catEn,
      "CIELAB ΔE",
    ],
    image,
    directSummaryZh,
    directSummaryEn,
    faqs,
    schemas: [
      itemListSchema,
      buildBreadcrumbJsonLd([
        { name: "首页", path: "/" },
        { name: "平替实验室", path: "/shade-lab" },
        { name: "全品牌平替索引", path: "/dupes" },
        { name: `${fullSpuNameZh} 平替`, path: `/dupes/${spu.spuId}` },
      ]),
      buildFaqJsonLd(faqs, "zh-CN"),
    ],
  };
}

export function buildTutorialsHubSeoBundle() {
  const url = canonicalUrl("/tutorials");
  const title = "分区化妆教程与核心博主视频合辑（8 节结构课 × 12 位创作者）";
  const description = `覆盖底妆、遮瑕、眉型、眼部消肿、腮红修容与唇妆的 ${curriculumLessons.length} 节结构化化妆课，聚合毛戈平、程十安、Jung Saem Mool、PONY 等 ${creatorRoster.length} 位核心博主 ${creatorVideos.length} 条精华视频，按眼型与脸型先学手法再选化妆品。`;

  const faqs: FaqItem[] = [
    {
      questionZh: "为什么要把化妆教程与局部特征匹配放在商品推荐前面？",
      answerZh:
        "新手画脏、卡粉或显黄，80% 来自落笔位置与取粉量，而非单一产品不够贵。先按你的眼型（内双/肿眼泡/单眼皮）、中庭比例与浓淡颜排序课程和博主演示，练会动作后再复用化妆包已有单品，能避免大量盲买试错。",
      questionEn: "Why does Veylumi place technique lessons and local feature matching ahead of shopping?",
      answerEn:
        "Most cakey bases or muddy eyeshadow come from placement and amount rather than missing another palette. Veylumi ranks lessons and creator clips for your lid shape, facial proportions, and contrast level first, then lets your existing Vanity cover the tools.",
    },
    {
      questionZh: "视频合辑覆盖哪些平台和博主类型？",
      answerZh: `当前收录 B站、小红书与 YouTube 共 ${creatorRoster.length} 位专注干货教学的美妆大师与化妆师（含毛戈平、程十安、唐毅、春楠、Jung Saem Mool、PONY、Dear Peachie 等），拆解到关键分钟数和救场结论。`,
      questionEn: "Which creators and platforms are organized in the video collection?",
      answerEn: `The library organizes ${creatorVideos.length} practical segments across ${creatorRoster.length} technique-first educators on Bilibili, Xiaohongshu, and YouTube—including Mao Geping, Cheng Shi'an, Jung Saem Mool, PONY, and Dear Peachie—with direct timestamps and rescue takeaways.`,
    },
  ];

  const listSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${url}#lesson-list`,
    name: "Veylumi 8-Lesson Zone Makeup Curriculum",
    numberOfItems: curriculumLessons.length,
    itemListElement: curriculumLessons.map((lesson, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: `${lesson.titleZh} (${lesson.titleEn})`,
      url: canonicalUrl(`/tutorials/${lesson.id}`),
    })),
  };

  return {
    title,
    description,
    keywords: [
      "新手化妆教程",
      "内双肿眼泡眼妆教学",
      "底妆卡粉救场",
      "毛戈平化妆教程合辑",
      "程十安新手化妆",
      "Jung Saem Mool",
      "Veylumi Tutorials",
    ],
    image: BRAND_VISUALS.guideOnePhoto,
    faqs,
    schemas: [
      ...buildCollectionPageJsonLd({
        path: "/tutorials",
        name: title,
        description,
        breadcrumbs: [
          { name: "首页", path: "/" },
          { name: "化妆教程", path: "/tutorials" },
        ],
      }),
      listSchema,
      buildFaqJsonLd(faqs, "zh-CN"),
    ],
  };
}

export function buildTutorialLessonSeoBundle(lessonId: string): {
  lesson: CurriculumLesson;
  title: string;
  description: string;
  keywords: string[];
  image: string;
  faqs: FaqItem[];
  schemas: Array<Record<string, unknown>>;
} | null {
  const lesson = lessonById.get(lessonId);
  if (!lesson) return null;

  const url = canonicalUrl(`/tutorials/${lesson.id}`);
  const title = `${lesson.titleZh} · 动作拆解与局部适配教程`;
  const description = `${lesson.summaryZh} 收录 ${lesson.steps.length} 步手法用量、${lesson.commonMistakes.length} 条翻车救场与 ${lesson.creatorVideos.length} 位核心博主实战视频。`;

  const faqs: FaqItem[] = lesson.commonMistakes.map((mistake) => ({
    questionZh: `出现「${mistake.symptomZh}」怎么办？`,
    answerZh: `${mistake.whyZh} 救场方法：${mistake.rescueFixZh}`,
    questionEn: `How to fix: ${mistake.symptomEn}?`,
    answerEn: `${mistake.whyEn} Rescue move: ${mistake.rescueFixEn}`,
  }));

  const howToSchema = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "@id": `${url}#howto`,
    name: `${lesson.titleZh} (${lesson.titleEn})`,
    description: lesson.summaryEn,
    totalTime: `PT${lesson.durationMinutes}M`,
    tool: lesson.toolsEn.map((name) => ({
      "@type": "HowToTool",
      name,
    })),
    step: lesson.steps.map((step, idx) => ({
      "@type": "HowToStep",
      position: idx + 1,
      name: `${step.titleZh} (${step.titleEn})`,
      text: `${step.techniqueEn} Amount: ${step.amountEn}`,
      url: `${url}#step-${idx + 1}`,
    })),
  };

  return {
    lesson,
    title,
    description,
    keywords: [
      lesson.titleZh,
      lesson.titleEn,
      `${lesson.zone} makeup tutorial`,
      ...lesson.creatorVideos.map((v) => v.creatorName),
    ],
    image: BRAND_VISUALS.guideOnePhoto,
    faqs,
    schemas: [
      howToSchema,
      buildBreadcrumbJsonLd([
        { name: "首页", path: "/" },
        { name: "化妆教程", path: "/tutorials" },
        { name: lesson.titleZh, path: `/tutorials/${lesson.id}` },
      ]),
      buildFaqJsonLd(faqs, "zh-CN"),
    ],
  };
}

