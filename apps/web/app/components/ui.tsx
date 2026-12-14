"use client";

import { useState } from "react";
import {
  ArrowTopRightIcon,
  CheckCircledIcon,
  ExclamationTriangleIcon,
  HeartFilledIcon,
  HeartIcon,
  InfoCircledIcon,
} from "@radix-ui/react-icons";
import type { CatalogSku, LocaleCode, MarketCode, MarketOffer, SuitabilityVerdict } from "../../../../packages/domain";
import { useI18n } from "../i18n";

export function formatBrandName(brand: string, locale: LocaleCode): string {
  if (locale === "zh-CN") return brand;
  const cleaned = brand.replace(/\s*[\u4e00-\u9fff]+.*$/, "").trim();
  return cleaned || brand;
}

export function formatBrandOrigin(origin: CatalogSku["brandOrigin"], locale: LocaleCode): string {
  if (locale === "zh-CN") return origin;
  if (origin === "欧美") return "US / EU";
  if (origin === "日韩") return "JP / KR";
  return "C-Beauty";
}

export function formatRetailerLabel(
  retailer: string | undefined,
  market: MarketCode,
  locale: LocaleCode,
): string {
  if (!retailer) return "";
  if (locale === "zh-CN") return retailer;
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

export function formatSkuFinish(sku: CatalogSku, locale: LocaleCode): string {
  if (locale === "zh-CN") return sku.finish;
  const f = sku.finish;
  if (/水光|玻璃|蜜泽|果冻/.test(f)) return "Dewy Glass Glow";
  if (/缎|丝/.test(f)) return "Luminous Satin";
  if (/奶油|膏/.test(f)) return "Creamy Skin-Melt";
  if (/丝绒|云朵|柔雾/.test(f)) return "Soft Velvet Blur";
  if (/哑|控油|柔焦|磨皮/.test(f)) return "Soft-Focus Matte";
  if (/微闪|珠光/.test(f)) return "Micro-Shimmer + Matte";
  if (/贴肤|清透|伪素颜|轻薄/.test(f)) return "Sheer Second-Skin";
  if (/牛皮|植鞣|荔枝纹皮/.test(f)) return "Supple Calfskin Leather";
  if (/暖金/.test(f)) return "18k Warm Gold Plated";
  if (/冷.*银/.test(f)) return "Mirrored Sterling Silver";
  return sku.domain === "beauty" ? "Sheer Natural Finish" : "Refined Studio Finish";
}

export function formatSkuToneSummary(sku: CatalogSku, locale: LocaleCode): string {
  if (locale === "zh-CN") return sku.tone;
  const u =
    sku.undertone === "cool"
      ? "Cool / Rosy"
      : sku.undertone === "warm"
        ? "Warm / Peach"
        : "Balanced Neutral";
  return typeof sku.shadeDepth === "number" ? `${u} · Depth ${sku.shadeDepth}/6` : u;
}

export function formatTutorialPlatform(platform: string, locale: LocaleCode): string {
  if (locale === "zh-CN") return platform;
  if (platform === "抖音") return "Douyin";
  if (platform === "小红书") return "RED / Xiaohongshu";
  return platform;
}

export function formatTutorialCreator(creator: string, locale: LocaleCode): string {
  if (locale === "zh-CN") return creator;
  if (creator === "Veylumi 精选") return "Veylumi Curated";
  return creator;
}

export function formatTutorialTags(tags: string, locale: LocaleCode): string {
  if (locale === "zh-CN") return tags;
  return tags
    .replace(/韩系/g, "K-Beauty")
    .replace(/日韩/g, "JP/KR")
    .replace(/通勤/g, "Commute")
    .replace(/新手/g, "Beginner")
    .replace(/油皮/g, "Oily Skin")
    .replace(/干皮/g, "Dry Skin")
    .replace(/底妆/g, "Base")
    .replace(/持妆/g, "Longwear")
    .replace(/奶油肌/g, "Creamy Skin")
    .replace(/服帖/g, "Melt-In")
    .replace(/遮瑕/g, "Concealer")
    .replace(/泪沟/g, "Tear Trough")
    .replace(/结构提亮/g, "Structured Lift")
    .replace(/修容/g, "Contour")
    .replace(/鼻影/g, "Nose Bridge")
    .replace(/骨相/g, "Bone Structure")
    .replace(/眉妆/g, "Brows")
    .replace(/野生眉/g, "Feathered")
    .replace(/眼妆/g, "Eyes")
    .replace(/消肿/g, "De-Puff")
    .replace(/奶茶妆/g, "Milk Tea")
    .replace(/中性偏暖/g, "Warm-Neutral")
    .replace(/唇颊呼应/g, "Cheek & Lip")
    .replace(/美式极简/g, "US Minimalist")
    .replace(/早八速成/g, "Quick AM")
    .replace(/新中式/g, "Modern Chinese")
    .replace(/留白/g, "Soft Contrast")
    .replace(/质感/g, "Tailored ")
    .replace(/冷皮/g, "Cool")
    .replace(/橄榄皮/g, "Olive")
    .replace(/选色/g, "Shade Match")
    .replace(/色彩呼应/g, "Drape Harmony")
    .replace(/首饰冷暖/g, "Metal Tone")
    .replace(/提气色/g, "Brighten")
    .replace(/卧蚕/g, "Aegyo-Sal")
    .replace(/膨胀色腮红/g, "Expansion Blush")
    .replace(/水光唇/g, "Glass Lip")
    .replace(/唇周晕染/g, "Blurred Edge");
}

export function SuitabilityBadge({
  verdict,
  score,
}: {
  verdict: SuitabilityVerdict;
  score?: number;
}) {
  const { t } = useI18n();
  const label =
    verdict === "strong-match"
      ? t("product.verdictStrong")
      : verdict === "try-with-care"
        ? t("product.verdictCare")
        : t("product.verdictRisk");

  const Icon =
    verdict === "strong-match"
      ? CheckCircledIcon
      : verdict === "try-with-care"
        ? InfoCircledIcon
        : ExclamationTriangleIcon;

  return (
    <span className={`v2-verdict-badge v2-verdict-${verdict}`}>
      <Icon />
      <span>{label}</span>
      {typeof score === "number" && <em className="v2-num">{score}%</em>}
    </span>
  );
}

export function ConfidencePill({
  confidence,
  label,
}: {
  confidence: number;
  label?: string;
}) {
  const { pick } = useI18n();
  return (
    <span className="v2-confidence-pill">
      <InfoCircledIcon />
      <span>{label ?? pick("匹配置信度", "Confidence")}</span>
      <strong className="v2-num">{confidence}%</strong>
    </span>
  );
}

export function MarketPriceTag({
  offer,
  cnyApprox,
}: {
  offer: MarketOffer;
  cnyApprox?: number | null;
}) {
  const { t, locale } = useI18n();
  const isLocal = offer.availability === "local-official";
  const showCnyApprox =
    offer.market === "CN" &&
    Boolean(cnyApprox) &&
    !offer.priceDisplay.includes("¥");
  const displayPrice =
    locale === "en-US" ? offer.priceDisplay.replace(/·\s*约\s*¥/g, "· ~¥") : offer.priceDisplay;
  return (
    <div className="v2-price-block">
      <div className="v2-price-main v2-num">
        <strong>{displayPrice}</strong>
        {showCnyApprox ? (
          <span className="v2-price-approx">
            {locale === "zh-CN" ? `· 约 ¥${cnyApprox}` : `· ~¥${cnyApprox}`}
          </span>
        ) : null}
      </div>
      <span className={`v2-channel-pill ${isLocal ? "is-local" : "is-cross"}`}>
        {isLocal ? t("market.localOfficial") : t("market.crossBorder")}
      </span>
    </div>
  );
}

export function ProductImage({
  src,
  alt,
  fallbackColor,
  label,
  className = "v2-product-img",
}: {
  src: string | null | undefined;
  alt: string;
  fallbackColor: string;
  label?: string;
  className?: string;
}) {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div
        className={`${className} v2-product-fallback`}
        style={{
          background: `radial-gradient(circle at 30% 30%, #ffffff55, transparent 58%), ${fallbackColor}`,
        }}
        role="img"
        aria-label={alt}
      >
        <span>{label ?? alt.slice(0, 12)}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => setErrored(true)}
    />
  );
}

export function ProductLikeButton({
  saved,
  onToggle,
  label,
  className = "v2-icon-toggle",
}: {
  saved: boolean;
  onToggle: () => void;
  label?: string;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className={`${className} ${saved ? "is-active" : ""}`}
      aria-label={label ?? (saved ? t("common.saved") : t("common.save"))}
      aria-pressed={saved}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      {saved ? <HeartFilledIcon /> : <HeartIcon />}
    </button>
  );
}

export function Metric({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="v2-metric">
      <small>{label}</small>
      <strong className="v2-num">{value}</strong>
      {sub ? <span>{sub}</span> : null}
    </div>
  );
}

export function TutorialCard({
  platform,
  title,
  creator,
  tags,
  url,
}: {
  platform: string;
  title: string;
  creator: string;
  tags: string;
  url: string;
}) {
  const { pick, locale } = useI18n();
  return (
    <a className="v2-tutorial-card" href={url} target="_blank" rel="noreferrer">
      <div className="v2-tutorial-meta">
        <span className="v2-platform-pill">{formatTutorialPlatform(platform, locale)}</span>
        <ArrowTopRightIcon />
      </div>
      <h4>{title}</h4>
      <p>
        {formatTutorialCreator(creator, locale)} · {formatTutorialTags(tags, locale)}
      </p>
      <span className="v2-tutorial-cta">{pick("打开跟练视频", "Open tutorial")}</span>
    </a>
  );
}
