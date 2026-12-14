"use client";

import { useState } from "react";
import { Dialog } from "@radix-ui/themes";
import {
  ArrowTopRightIcon,
  BackpackIcon,
  Cross2Icon,
  HeartFilledIcon,
  HeartIcon,
  MagicWandIcon,
  MixIcon,
} from "@radix-ui/react-icons";
import {
  evaluateSkuSuitability,
  findShadeAlternatives,
  getOfferForMarket,
  type CatalogSku,
  type MarketCode,
  type RecommendationFeedback,
  type StyleDNA,
  type VanityItemStatus,
} from "../../../../packages/domain";
import { products, skusBySpuId } from "../catalog-data";
import { useI18n } from "../i18n";
import { appHref } from "../lib/assets";
import {
  formatBrandName,
  formatRetailerLabel,
  formatSkuToneSummary,
  MarketPriceTag,
  ProductImage,
  SuitabilityBadge,
} from "./ui";

const VANITY_STATUSES: Array<{ value: VanityItemStatus; labelKey: string }> = [
  { value: "holy-grail", labelKey: "vanityStatus.holyGrail" },
  { value: "owned", labelKey: "vanityStatus.owned" },
  { value: "too-yellow", labelKey: "vanityStatus.tooYellow" },
  { value: "too-dry", labelKey: "vanityStatus.tooDry" },
  { value: "too-deep", labelKey: "vanityStatus.tooDeep" },
];

export function ProductDetailDrawer({
  sku,
  styleDNA,
  market,
  vanityItems,
  savedProductIds,
  feedback,
  onClose,
  onSwitchSku,
  onToggleSave,
  onSetVanityStatus,
  onCompareShade,
  onBuildLookWithSku,
}: {
  sku: CatalogSku | null;
  styleDNA: StyleDNA;
  market: MarketCode;
  vanityItems: Record<number, VanityItemStatus>;
  savedProductIds: number[];
  feedback: RecommendationFeedback[];
  onClose: () => void;
  onSwitchSku: (sku: CatalogSku) => void;
  onToggleSave: (skuId: number) => void;
  onSetVanityStatus: (skuId: number, status: VanityItemStatus | null) => void;
  onCompareShade: (sku: CatalogSku) => void;
  onBuildLookWithSku: (sku: CatalogSku) => void;
}) {
  const { t, locale } = useI18n();
  const [skuOverride, setSkuOverride] = useState<{ baseId: number; pickedId: number } | null>(null);

  if (!sku) return null;

  const selectedId = skuOverride?.baseId === sku.id ? skuOverride.pickedId : sku.id;
  const siblings = skusBySpuId.get(sku.spuId) ?? [sku];
  const activeSku = siblings.find((item) => item.id === selectedId) ?? sku;
  const activeDna = styleDNA.market === market ? styleDNA : { ...styleDNA, market };

  const suit = evaluateSkuSuitability(activeSku, activeDna, vanityItems, feedback, products, locale);
  const cnOffer = getOfferForMarket(activeSku, "CN");
  const usOffer = getOfferForMarket(activeSku, "US");
  const dupes =
    activeSku.domain === "beauty"
      ? findShadeAlternatives(activeSku, products, activeDna, {
          localOnly: false,
          crossBrandOnly: true,
          limit: 3,
          vanityMap: vanityItems,
          feedback,
          locale,
        })
      : [];

  const isSaved = savedProductIds.includes(activeSku.id);
  const currentVanity = vanityItems[activeSku.id] ?? null;

  return (
    <Dialog.Root open={Boolean(sku)} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Content className="v2-drawer" data-detail-drawer aria-describedby="v2-drawer-desc">
        <div className="v2-drawer-head">
          <div>
            <span className="v2-eyebrow">
              {formatBrandName(activeSku.brand, locale)} · {t(`category.${activeSku.categoryId}`)}
            </span>
            <Dialog.Title className="v2-drawer-title">
              {locale === "en-US" ? activeSku.name : activeSku.nameZh}
            </Dialog.Title>
          </div>
          <button type="button" className="v2-close-icon-btn" onClick={onClose} aria-label={t("common.close")}>
            <Cross2Icon />
          </button>
        </div>

        <p id="v2-drawer-desc" className="v2-drawer-shade-sub">
          <span className="v2-swatch-dot" style={{ backgroundColor: activeSku.color }} />
          <strong>{locale === "en-US" ? activeSku.shade : activeSku.shadeZh || activeSku.shade}</strong>
          <span className="v2-tag-chip">{formatSkuToneSummary(activeSku, locale)}</span>
        </p>

        <div className="v2-drawer-scroll">
          <div className="v2-drawer-hero">
            <ProductImage
              src={activeSku.imageUrl}
              alt={activeSku.name}
              fallbackColor={activeSku.color}
              label={activeSku.shade}
              className="v2-drawer-img"
            />
            <div className="v2-drawer-meta-col">
              <SuitabilityBadge verdict={suit.verdict} score={suit.score} />
              <p className="v2-drawer-summary">{suit.summary}</p>
              {suit.negativeHint ? <p className="v2-negative-hint">{suit.negativeHint}</p> : null}

              <div className="v2-lab-chip v2-num">
                <span className="v2-swatch-block" style={{ backgroundColor: activeSku.color }} />
                <div>
                  <strong>{activeSku.color.toUpperCase()}</strong>
                  <small>
                    CIELAB L* {activeSku.colorLab.l} · a* {activeSku.colorLab.a} · b* {activeSku.colorLab.b}
                  </small>
                </div>
              </div>
            </div>
          </div>

          {siblings.length > 1 ? (
            <section className="v2-drawer-section">
              <h4>{t("product.selectShade")}</h4>
              <div className="v2-pill-row">
                {siblings.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`v2-shade-select-pill ${item.id === activeSku.id ? "is-active" : ""}`}
                    onClick={() => {
                      setSkuOverride({ baseId: sku.id, pickedId: item.id });
                      onSwitchSku(item);
                    }}
                  >
                    <span className="v2-swatch-mini" style={{ backgroundColor: item.color }} />
                    <span>{locale === "en-US" ? item.shade : item.shadeZh || item.shade}</span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <section className="v2-drawer-section">
            <h4>{t("drawer.vanityStatusLabel")}</h4>
            <div className="v2-pill-row">
              {VANITY_STATUSES.map((entry) => {
                const active = currentVanity === entry.value;
                return (
                  <button
                    key={entry.value}
                    type="button"
                    className={`v2-pill-btn ${active ? "is-active" : ""}`}
                    onClick={() => onSetVanityStatus(activeSku.id, active ? null : entry.value)}
                  >
                    <BackpackIcon />
                    <span>{t(entry.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="v2-drawer-section">
            <h4>{t("drawer.marketComparison")}</h4>
            <div className="v2-offer-compare-grid">
              <div className={`v2-offer-box ${market === "CN" ? "is-selected-market" : ""}`}>
                <small>{t("drawer.cnOffer")}</small>
                <MarketPriceTag
                  offer={cnOffer}
                  cnyApprox={
                    cnOffer.currency === "USD" && cnOffer.sourcePriceUsd
                      ? Math.round(cnOffer.sourcePriceUsd * 7.25)
                      : null
                  }
                />
                <span className="v2-retailer-line">
                  {formatRetailerLabel(cnOffer.retailer, "CN", locale)}
                </span>
                <a href={cnOffer.url} target="_blank" rel="noreferrer" className="v2-link-inline">
                  <span>{t("drawer.officialLink")}</span>
                  <ArrowTopRightIcon />
                </a>
              </div>

              <div className={`v2-offer-box ${market === "US" ? "is-selected-market" : ""}`}>
                <small>{t("drawer.usOffer")}</small>
                <MarketPriceTag offer={usOffer} />
                <span className="v2-retailer-line">
                  {formatRetailerLabel(usOffer.retailer, "US", locale)}
                </span>
                <a href={usOffer.url} target="_blank" rel="noreferrer" className="v2-link-inline">
                  <span>{t("drawer.officialLink")}</span>
                  <ArrowTopRightIcon />
                </a>
              </div>
            </div>

            <div className="v2-provenance-row v2-num">
              <span>
                {t("drawer.skuCodeLabel")}: <b>{activeSku.skuCode}</b>
              </span>
              <span>
                {t("drawer.externalIdLabel")}: <b>{activeSku.externalVariantId}</b>
              </span>
              <span>
                {t("common.verifiedAt")}: <b>{activeSku.source.verifiedAt}</b>
              </span>
            </div>
          </section>

          {dupes.length > 0 ? (
            <section className="v2-drawer-section">
              <h4>{t("drawer.topDupesTitle")}</h4>
              <div className="v2-dupe-mini-list">
                {dupes.map((match) => (
                  <button
                    key={match.sku.id}
                    type="button"
                    className="v2-dupe-mini-row"
                    onClick={() => {
                      setSkuOverride({ baseId: sku.id, pickedId: match.sku.id });
                      onSwitchSku(match.sku);
                    }}
                  >
                    <span className="v2-swatch-dot" style={{ backgroundColor: match.sku.color }} />
                    <div className="v2-dupe-mini-copy">
                      <strong>
                        {formatBrandName(match.sku.brand, locale)} ·{" "}
                        {locale === "en-US" ? match.sku.shade : match.sku.shadeZh || match.sku.shade}
                      </strong>
                      <small>{match.colorDiffNote}</small>
                    </div>
                    <div className="v2-dupe-mini-stats v2-num">
                      <span>{t("drawer.deltaE", { value: match.deltaE.toFixed(1) })}</span>
                      {match.priceSavingsPercent && match.priceSavingsPercent > 0 ? (
                        <em className="v2-save-badge">
                          {t("drawer.savingsPct", { pct: match.priceSavingsPercent })}
                        </em>
                      ) : null}
                      <b>{match.suitability.offer.priceDisplay}</b>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <div className="v2-drawer-foot">
          <button
            type="button"
            className={`v2-btn-secondary ${isSaved ? "is-saved" : ""}`}
            onClick={() => onToggleSave(activeSku.id)}
          >
            {isSaved ? <HeartFilledIcon /> : <HeartIcon />}
            <span>{isSaved ? t("common.saved") : t("common.save")}</span>
          </button>

          {activeSku.domain === "beauty" ? (
            <button
              type="button"
              className="v2-btn-secondary"
              onClick={() => {
                onCompareShade(activeSku);
                onClose();
              }}
            >
              <MixIcon />
              <span>{t("drawer.compareShadeBtn")}</span>
            </button>
          ) : null}

          <a
            href={appHref(`/catalog/${activeSku.spuId}`)}
            className="v2-btn-secondary"
            onClick={onClose}
          >
            <span>{t("pdp.openFullPage")}</span>
            <ArrowTopRightIcon />
          </a>

          <button
            type="button"
            className="v2-btn-primary"
            onClick={() => {
              onBuildLookWithSku(activeSku);
              onClose();
            }}
          >
            <MagicWandIcon />
            <span>{t("drawer.buildLookBtn")}</span>
          </button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
