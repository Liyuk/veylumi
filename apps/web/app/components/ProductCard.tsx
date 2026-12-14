"use client";

import { useState } from "react";
import {
  ArrowTopRightIcon,
  BackpackIcon,
  ExclamationTriangleIcon,
  LayersIcon,
  MagnifyingGlassIcon,
} from "@radix-ui/react-icons";
import {
  evaluateSkuSuitability,
  formatMarketPrice,
  type CatalogSku,
  type MarketCode,
  type RecommendationFeedback,
  type StyleDNA,
  type VanityItemStatus,
} from "../../../../packages/domain";
import { products, skuById, skusBySpuId } from "../catalog-data";
import { useI18n } from "../i18n";
import { appHref } from "../lib/assets";
import {
  formatBrandName,
  formatBrandOrigin,
  MarketPriceTag,
  ProductImage,
  ProductLikeButton,
  SuitabilityBadge,
} from "./ui";

export function ProductCard({
  sku,
  styleDNA,
  market,
  vanityItems,
  savedProductIds,
  feedback,
  onSelectSku,
  onToggleSave,
  onToggleVanity,
  onFindLocalDupe,
}: {
  sku: CatalogSku;
  styleDNA: StyleDNA;
  market: MarketCode;
  vanityItems: Record<number, VanityItemStatus>;
  savedProductIds: number[];
  feedback: RecommendationFeedback[];
  onSelectSku: (sku: CatalogSku) => void;
  onToggleSave: (skuId: number) => void;
  onToggleVanity: (skuId: number) => void;
  onFindLocalDupe?: (sku: CatalogSku) => void;
}) {
  const { t, locale } = useI18n();
  const [skuOverride, setSkuOverride] = useState<{ baseId: number; pickedId: number } | null>(null);
  const activeSkuId = skuOverride?.baseId === sku.id ? skuOverride.pickedId : sku.id;

  const spuSiblings = skusBySpuId.get(sku.spuId) ?? [sku];
  const activeSku = spuSiblings.find((item) => item.id === activeSkuId) ?? sku;
  const activeDna = styleDNA.market === market ? styleDNA : { ...styleDNA, market };
  const suit = evaluateSkuSuitability(activeSku, activeDna, vanityItems, feedback, products, locale);
  const priceMeta = formatMarketPrice(activeSku, market);

  const isSaved = savedProductIds.includes(activeSku.id);
  const vanityStatus = vanityItems[activeSku.id];
  const inVanity = vanityStatus === "owned" || vanityStatus === "holy-grail";
  const similarOwned = suit.similarOwnedSkuId ? skuById.get(suit.similarOwnedSkuId) : null;

  return (
    <article
      className="v2-product-card"
      data-sku-card={activeSku.id}
      onClick={() => onSelectSku(activeSku)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelectSku(activeSku);
        }
      }}
    >
      <div className="v2-product-media">
        <ProductImage
          src={activeSku.imageUrl}
          alt={`${activeSku.brand} ${activeSku.name} ${activeSku.shade}`}
          fallbackColor={activeSku.color}
          label={activeSku.shade}
        />
        <div className="v2-media-top-badges">
          <SuitabilityBadge verdict={suit.verdict} score={suit.score} />
          <ProductLikeButton
            saved={isSaved}
            onToggle={() => onToggleSave(activeSku.id)}
            label={`${activeSku.brand} ${activeSku.shade}`}
          />
        </div>
        <span className="v2-brand-origin-tag">{formatBrandOrigin(activeSku.brandOrigin, locale)}</span>
      </div>

      <div className="v2-product-body">
        <div className="v2-product-head-meta">
          <span className="v2-brand-name">{formatBrandName(activeSku.brand, locale)}</span>
          <span className="v2-category-pill">{t(`category.${activeSku.categoryId}`)}</span>
        </div>

        <h3 className="v2-product-title">
          {locale === "en-US" ? activeSku.name : activeSku.nameZh}
        </h3>
        <p className="v2-shade-name">
          <span className="v2-swatch-mini" style={{ backgroundColor: activeSku.color }} />
          <span>{locale === "en-US" ? activeSku.shade : activeSku.shadeZh || activeSku.shade}</span>
        </p>

        {spuSiblings.length > 1 ? (
          <div
            className="v2-spu-swatches"
            aria-label={t("product.selectShade")}
            onClick={(e) => e.stopPropagation()}
          >
            {spuSiblings.slice(0, 8).map((sibling) => (
              <button
                key={sibling.id}
                type="button"
                data-swatch-sku={sibling.id}
                title={locale === "en-US" ? sibling.shade : sibling.shadeZh || sibling.shade}
                aria-label={`${t("product.selectShade")}: ${sibling.shade}`}
                aria-pressed={sibling.id === activeSku.id}
                className={`v2-spu-dot ${sibling.id === activeSku.id ? "is-active" : ""}`}
                style={{ backgroundColor: sibling.color }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSkuOverride({ baseId: sku.id, pickedId: sibling.id });
                }}
              />
            ))}
            {spuSiblings.length > 8 ? (
              <span className="v2-spu-more">+{spuSiblings.length - 8}</span>
            ) : null}
          </div>
        ) : null}

        <p className="v2-suit-reason">{suit.summary}</p>

        {suit.negativeHint ? (
          <p className="v2-negative-hint">
            <ExclamationTriangleIcon />
            <span>{suit.negativeHint}</span>
          </p>
        ) : null}

        {similarOwned ? (
          <p className="v2-vanity-similar-hint">
            <LayersIcon />
            <span>
              {t("studio.similarInVanity")} {formatBrandName(similarOwned.brand, locale)} ·{" "}
              {locale === "en-US" ? similarOwned.shade : similarOwned.shadeZh || similarOwned.shade}
            </span>
          </p>
        ) : null}

        <div className="v2-product-footer">
          <MarketPriceTag offer={suit.offer} cnyApprox={suit.offer.market === "CN" ? priceMeta.cnyApprox : null} />

          <div className="v2-card-actions" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={`v2-mini-btn ${inVanity ? "is-owned" : ""}`}
              onClick={() => onToggleVanity(activeSku.id)}
            >
              <BackpackIcon />
              <span>{inVanity ? t("common.inVanity") : t("common.vanity")}</span>
            </button>

            {priceMeta.isCrossBorder && onFindLocalDupe && activeSku.domain === "beauty" ? (
              <button
                type="button"
                className="v2-mini-btn is-dupe-trigger"
                onClick={() => onFindLocalDupe(activeSku)}
              >
                <MagnifyingGlassIcon />
                <span>{t("market.localDupeBtn")}</span>
              </button>
            ) : null}

            <a
              href={appHref(`/catalog/${activeSku.spuId}`)}
              className="v2-mini-btn v2-card-pdp-link"
              onClick={(e) => e.stopPropagation()}
            >
              <span>{t("pdp.openFullPage")}</span>
              <ArrowTopRightIcon />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
