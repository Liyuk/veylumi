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
import type { MarketOffer, SuitabilityVerdict } from "../../../../packages/domain";
import { useI18n } from "../i18n";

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
  const { t } = useI18n();
  const isLocal = offer.availability === "local-official";
  return (
    <div className="v2-price-block">
      <div className="v2-price-main v2-num">
        <strong>{offer.priceDisplay}</strong>
        {cnyApprox ? <span className="v2-price-approx">· 约 ¥{cnyApprox}</span> : null}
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
  const { pick } = useI18n();
  return (
    <a className="v2-tutorial-card" href={url} target="_blank" rel="noreferrer">
      <div className="v2-tutorial-meta">
        <span className="v2-platform-pill">{platform}</span>
        <ArrowTopRightIcon />
      </div>
      <h4>{title}</h4>
      <p>
        {creator} · {tags}
      </p>
      <span className="v2-tutorial-cta">{pick("打开跟练视频", "Open tutorial")}</span>
    </a>
  );
}
