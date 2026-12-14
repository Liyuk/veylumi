"use client";

import { useMemo } from "react";
import { ArrowRightIcon, Pencil1Icon, ReloadIcon } from "@radix-ui/react-icons";
import {
  evaluateSkuSuitability,
  formatMarketPrice,
  resolveEffectiveSkuId,
  STYLE_ANCHOR_META,
  TOP_NECKLINE_COLORS,
  type CatalogSku,
  type LookbookRecord,
  type TopNecklineColorId,
} from "../../../../../packages/domain";
import { products, skuById } from "../../catalog-data";
import type { LocalDb } from "../../local-db";
import { useI18n } from "../../i18n";
import { formatBrandName, ProductImage } from "../../components/ui";
import { ProductCard } from "../../components/ProductCard";

export function AtelierView({
  db,
  todayLook,
  onChangeTopColor,
  onRefreshTodayLook,
  onOpenStudio,
  onOpenEditProfile,
  onSelectSku,
  onToggleSave,
  onToggleVanity,
  onFindLocalDupe,
}: {
  db: LocalDb;
  todayLook: LookbookRecord;
  onChangeTopColor: (topColorId: TopNecklineColorId) => void;
  onRefreshTodayLook: () => void;
  onOpenStudio: (look?: LookbookRecord) => void;
  onOpenEditProfile: () => void;
  onSelectSku: (sku: CatalogSku) => void;
  onToggleSave: (skuId: number) => void;
  onToggleVanity: (skuId: number) => void;
  onFindLocalDupe: (sku: CatalogSku) => void;
}) {
  const { t, locale } = useI18n();
  const market = db.settings.market;
  const dna = db.styleDNA;

  const anchorLabel =
    locale === "en-US"
      ? STYLE_ANCHOR_META[dna.styleAnchor].nameEn
      : STYLE_ANCHOR_META[dna.styleAnchor].nameZh;

  const moodboardSkus = useMemo(() => {
    const picked: CatalogSku[] = [];
    const preferredIds = ["conceal", "foundation", "blush", "lip"]
      .map((stepId) => {
        const step = todayLook.makeupPlan.find((s) => s.id === stepId);
        if (!step) return null;
        return resolveEffectiveSkuId(step.id, step.primarySkuId, step.candidateSkuIds, todayLook.slotOverrides);
      })
      .filter((id): id is number => typeof id === "number");

    for (const id of preferredIds) {
      const sku = skuById.get(id);
      if (sku) picked.push(sku);
    }
    const jewelrySlot = todayLook.faceFraming.slots.find((s) => s.slot === "jewelry");
    if (jewelrySlot) {
      const jSku = skuById.get(
        resolveEffectiveSkuId(
          jewelrySlot.slot,
          jewelrySlot.primarySkuId,
          jewelrySlot.candidateSkuIds,
          todayLook.slotOverrides,
        ),
      );
      if (jSku) picked.push(jSku);
    }
    return picked.slice(0, 4);
  }, [todayLook]);

  const topBeautyPicks = useMemo(() => {
    const ranked = products
      .filter((sku) => sku.domain === "beauty")
      .map((sku) => ({
        sku,
        suit: evaluateSkuSuitability(sku, dna, db.vanityItems, db.feedback, products, locale),
      }))
      .sort((a, b) => b.suit.score - a.suit.score || a.sku.id - b.sku.id);

    const seenSpus = new Set<string>();
    const out: CatalogSku[] = [];
    for (const entry of ranked) {
      if (seenSpus.has(entry.sku.spuId)) continue;
      seenSpus.add(entry.sku.spuId);
      out.push(entry.sku);
      if (out.length >= 6) break;
    }
    return out;
  }, [dna, db.vanityItems, db.feedback, locale]);

  const topAccentPicks = useMemo(() => {
    const ranked = products
      .filter((sku) => sku.domain === "accent")
      .map((sku) => ({
        sku,
        suit: evaluateSkuSuitability(sku, dna, db.vanityItems, db.feedback, products, locale),
      }))
      .sort((a, b) => b.suit.score - a.suit.score || a.sku.id - b.sku.id);

    const seenSpus = new Set<string>();
    const out: CatalogSku[] = [];
    for (const entry of ranked) {
      if (seenSpus.has(entry.sku.spuId)) continue;
      seenSpus.add(entry.sku.spuId);
      out.push(entry.sku);
      if (out.length >= 3) break;
    }
    return out;
  }, [dna, db.vanityItems, db.feedback, locale]);

  const undertoneLabel =
    dna.undertone === "warm"
      ? t("profile.undertoneWarm")
      : dna.undertone === "cool"
        ? t("profile.undertoneCool")
        : t("profile.undertoneNeutral");

  const skinLabel =
    dna.skinProfile === "dry"
      ? t("profile.skinDry")
      : dna.skinProfile === "oily"
        ? t("profile.skinOily")
        : dna.skinProfile === "combination"
          ? t("profile.skinCombo")
          : t("profile.skinNormal");

  return (
    <div className="v2-view-stack">
      <section className="v2-passport-strip" aria-label={t("atelier.passportTitle")}>
        <div className="v2-passport-facts">
          <span className="v2-passport-label">{t("atelier.passportTitle")}</span>
          <div className="v2-passport-pills">
            <span className="v2-pill-tag">{undertoneLabel}</span>
            <span className="v2-pill-tag">{skinLabel}</span>
            <span className="v2-pill-tag">{anchorLabel}</span>
            <span className="v2-pill-tag v2-num">
              {t("mySpace.tabVanity")}: {db.ownedProductIds.length}
            </span>
          </div>
        </div>
        <button type="button" className="v2-btn-secondary" onClick={onOpenEditProfile}>
          <Pencil1Icon />
          <span>{t("atelier.editProfile")}</span>
        </button>
      </section>

      <section className="v2-drape-strip" data-drape-strip>
        <div className="v2-drape-head">
          <strong>{t("topColor.stripLabel")}</strong>
          <span>{todayLook.faceFraming.topColorName}</span>
        </div>
        <div className="v2-drape-swatches" role="radiogroup" aria-label={t("topColor.stripLabel")}>
          {TOP_NECKLINE_COLORS.map((color) => {
            const active = dna.defaultTopColor === color.id;
            const label = locale === "en-US" ? color.nameEn : color.nameZh;
            return (
              <button
                key={color.id}
                type="button"
                role="radio"
                aria-checked={active}
                data-top-color={color.id}
                className={`v2-drape-chip ${active ? "is-active" : ""}`}
                onClick={() => onChangeTopColor(color.id)}
              >
                <span className="v2-drape-swatch" style={{ backgroundColor: color.hex }} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="v2-atelier-hero">
        <div className="v2-hero-copy">
          <span className="v2-hero-eyebrow">{t("atelier.todayHeroBadge")}</span>
          <h1>{todayLook.title}</h1>
          <p className="v2-hero-sub">{todayLook.subtitle}</p>

          <div className="v2-harmony-row">
            <div className="v2-palette-dots">
              {todayLook.harmonyPalette.makeupColors.map((hex) => (
                <span key={hex} className="v2-harmony-dot" style={{ backgroundColor: hex }} title={hex} />
              ))}
              <span
                className="v2-harmony-dot is-top-ring"
                style={{ backgroundColor: todayLook.harmonyPalette.topColorHex }}
                title={todayLook.faceFraming.topColorName}
              />
            </div>
            <span className="v2-hero-season">{todayLook.harmonyPalette.seasonName}</span>
            <span className="v2-metal-badge">{todayLook.faceFraming.metalLabel}</span>
          </div>

          <div className="v2-collar-callout">
            <strong>{t("atelier.whyThisTop")}</strong>
            <p>{todayLook.faceFraming.makeupAdjustment}</p>
          </div>

          <div className="v2-hero-actions">
            <button
              type="button"
              className="v2-btn-primary"
              onClick={() => onOpenStudio(todayLook)}
            >
              <span>{t("atelier.openTodayLookBtn")}</span>
              <ArrowRightIcon />
            </button>
            <button type="button" className="v2-btn-plum-ghost" onClick={onRefreshTodayLook}>
              <ReloadIcon />
              <span>{t("atelier.generateCustomBtn")}</span>
            </button>
          </div>
        </div>

        <div className="v2-hero-collage" aria-label={t("studio.moodboardTitle")}>
          {moodboardSkus.map((sku) => {
            const price = formatMarketPrice(sku, market).primary;
            return (
              <button
                key={sku.id}
                type="button"
                className="v2-collage-tile"
                onClick={() => onSelectSku(sku)}
              >
                <ProductImage
                  src={sku.imageUrl}
                  alt={sku.name}
                  fallbackColor={sku.color}
                  label={sku.shade}
                  className="v2-collage-img"
                />
                <div className="v2-collage-meta">
                  <small>{formatBrandName(sku.brand, locale)}</small>
                  <strong>{locale === "en-US" ? sku.shade : sku.shadeZh || sku.shade}</strong>
                  <span className="v2-num">{price}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="v2-section-block">
        <div className="v2-section-head">
          <div>
            <h2>{t("atelier.curatedBeautyTitle")}</h2>
            <p>{t("atelier.curatedBeautySub", { market: market === "US" ? "US $" : "CN ¥" })}</p>
          </div>
        </div>
        <div className="v2-product-grid">
          {topBeautyPicks.map((sku) => (
            <ProductCard
              key={sku.id}
              sku={sku}
              styleDNA={dna}
              market={market}
              vanityItems={db.vanityItems}
              savedProductIds={db.savedProductIds}
              feedback={db.feedback}
              onSelectSku={onSelectSku}
              onToggleSave={onToggleSave}
              onToggleVanity={onToggleVanity}
              onFindLocalDupe={onFindLocalDupe}
            />
          ))}
        </div>
      </section>

      <section className="v2-section-block">
        <div className="v2-section-head">
          <div>
            <h2>{t("atelier.curatedAccentTitle")}</h2>
            <p>{t("atelier.curatedAccentSub")}</p>
          </div>
        </div>
        <div className="v2-product-grid is-three-col">
          {topAccentPicks.map((sku) => (
            <ProductCard
              key={sku.id}
              sku={sku}
              styleDNA={dna}
              market={market}
              vanityItems={db.vanityItems}
              savedProductIds={db.savedProductIds}
              feedback={db.feedback}
              onSelectSku={onSelectSku}
              onToggleSave={onToggleSave}
              onToggleVanity={onToggleVanity}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
