"use client";

import { useMemo, useState } from "react";
import { MagnifyingGlassIcon, MixIcon } from "@radix-ui/react-icons";
import {
  compareTwoShades,
  findShadeAlternatives,
  getOfferForMarket,
  type AccentCategoryId,
  type BeautyCategoryId,
  type BrandOriginFilter,
  type CatalogCategoryId,
  type CatalogSku,
  type PriceTier,
  type SkinProfile,
} from "../../../../../packages/domain";
import { products, skuById, tutorials } from "../../catalog-data";
import type { LocalDb } from "../../local-db";
import { useI18n } from "../../i18n";
import { ProductCard } from "../../components/ProductCard";
import { SwatchEyedropper } from "../../components/SwatchEyedropper";
import { formatBrandName, formatBrandOrigin, SuitabilityBadge, TutorialCard } from "../../components/ui";

export type CatalogSubTab = "beauty" | "accents" | "shade-lab";

const BEAUTY_CATEGORIES: BeautyCategoryId[] = [
  "primer",
  "concealer",
  "base",
  "powder",
  "contour",
  "brow",
  "eye",
  "blush",
  "lip",
];

const ACCENT_CATEGORIES: AccentCategoryId[] = ["earring", "necklace", "hairwear", "eyewear", "bag"];

type SubCategoryFilter =
  | "all"
  | "liquid-foundation"
  | "cushion-foundation"
  | "tinted-moisturizer"
  | "loose-powder"
  | "pressed-powder"
  | "setting-spray"
  | "bronzer-contour"
  | "highlighter"
  | "brow-pencil"
  | "brow-gel"
  | "brow-powder"
  | "eyeshadow-palette"
  | "single-glitter"
  | "eyeliner"
  | "mascara-lash"
  | "liquid-blush"
  | "powder-blush"
  | "lip-stick"
  | "lip-gloss"
  | "lip-tint"
  | "lip-balm"
  | "ear-stud"
  | "ear-hoop"
  | "ear-drop"
  | "collarbone-chain"
  | "pendant-necklace"
  | "choker-collar"
  | "headband"
  | "hair-clip"
  | "hair-tie"
  | "optical-frame"
  | "sunglasses"
  | "tote-bag"
  | "shoulder-bag";

const SUB_FILTERS_BY_CATEGORY: Partial<Record<CatalogCategoryId, Array<{ id: SubCategoryFilter; labelKey: string }>>> = {
  base: [
    { id: "all", labelKey: "subCategory.all" },
    { id: "liquid-foundation", labelKey: "subCategory.liquidFoundation" },
    { id: "cushion-foundation", labelKey: "subCategory.cushionFoundation" },
    { id: "tinted-moisturizer", labelKey: "subCategory.tintedMoisturizer" },
  ],
  powder: [
    { id: "all", labelKey: "subCategory.all" },
    { id: "loose-powder", labelKey: "subCategory.loosePowder" },
    { id: "pressed-powder", labelKey: "subCategory.pressedPowder" },
    { id: "setting-spray", labelKey: "subCategory.settingSpray" },
  ],
  contour: [
    { id: "all", labelKey: "subCategory.all" },
    { id: "bronzer-contour", labelKey: "subCategory.bronzerContour" },
    { id: "highlighter", labelKey: "subCategory.highlighter" },
  ],
  brow: [
    { id: "all", labelKey: "subCategory.all" },
    { id: "brow-pencil", labelKey: "subCategory.browPencil" },
    { id: "brow-gel", labelKey: "subCategory.browGel" },
    { id: "brow-powder", labelKey: "subCategory.browPowder" },
  ],
  eye: [
    { id: "all", labelKey: "subCategory.all" },
    { id: "eyeshadow-palette", labelKey: "subCategory.eyeshadowPalette" },
    { id: "single-glitter", labelKey: "subCategory.singleGlitter" },
    { id: "eyeliner", labelKey: "subCategory.eyeliner" },
    { id: "mascara-lash", labelKey: "subCategory.mascaraLash" },
  ],
  blush: [
    { id: "all", labelKey: "subCategory.all" },
    { id: "liquid-blush", labelKey: "subCategory.liquidBlush" },
    { id: "powder-blush", labelKey: "subCategory.powderBlush" },
  ],
  lip: [
    { id: "all", labelKey: "subCategory.all" },
    { id: "lip-stick", labelKey: "subCategory.lipStick" },
    { id: "lip-gloss", labelKey: "subCategory.lipGloss" },
    { id: "lip-tint", labelKey: "subCategory.lipTint" },
    { id: "lip-balm", labelKey: "subCategory.lipBalm" },
  ],
  earring: [
    { id: "all", labelKey: "subCategory.all" },
    { id: "ear-stud", labelKey: "subCategory.earStud" },
    { id: "ear-hoop", labelKey: "subCategory.earHoop" },
    { id: "ear-drop", labelKey: "subCategory.earDrop" },
  ],
  necklace: [
    { id: "all", labelKey: "subCategory.all" },
    { id: "collarbone-chain", labelKey: "subCategory.collarboneChain" },
    { id: "pendant-necklace", labelKey: "subCategory.pendantNecklace" },
    { id: "choker-collar", labelKey: "subCategory.chokerCollar" },
  ],
  hairwear: [
    { id: "all", labelKey: "subCategory.all" },
    { id: "headband", labelKey: "subCategory.headband" },
    { id: "hair-clip", labelKey: "subCategory.hairClip" },
    { id: "hair-tie", labelKey: "subCategory.hairTie" },
  ],
  eyewear: [
    { id: "all", labelKey: "subCategory.all" },
    { id: "optical-frame", labelKey: "subCategory.opticalFrame" },
    { id: "sunglasses", labelKey: "subCategory.sunglasses" },
  ],
  bag: [
    { id: "all", labelKey: "subCategory.all" },
    { id: "tote-bag", labelKey: "subCategory.toteBag" },
    { id: "shoulder-bag", labelKey: "subCategory.shoulderBag" },
  ],
};

export function CatalogView({
  db,
  hideHeader = false,
  activeSubTab,
  onChangeSubTab,
  refSkuId,
  onChangeRefSkuId,
  localDupesOnly,
  onChangeLocalDupesOnly,
  compareLeftId,
  onChangeCompareLeftId,
  compareRightId,
  onChangeCompareRightId,
  onSelectSku,
  onToggleSave,
  onToggleVanity,
  onFindLocalDupe,
}: {
  db: LocalDb;
  hideHeader?: boolean;
  activeSubTab: CatalogSubTab;
  onChangeSubTab: (tab: CatalogSubTab) => void;
  refSkuId: number;
  onChangeRefSkuId: (id: number) => void;
  localDupesOnly: boolean;
  onChangeLocalDupesOnly: (val: boolean) => void;
  compareLeftId: number;
  onChangeCompareLeftId: (id: number) => void;
  compareRightId: number;
  onChangeCompareRightId: (id: number) => void;
  onSelectSku: (sku: CatalogSku) => void;
  onToggleSave: (skuId: number) => void;
  onToggleVanity: (skuId: number) => void;
  onFindLocalDupe: (sku: CatalogSku) => void;
}) {
  const { t, locale } = useI18n();
  const market = db.settings.market;
  const dna = db.styleDNA;

  const [categoryFilter, setCategoryFilter] = useState<"all" | CatalogCategoryId>("all");
  const [subCategoryFilter, setSubCategoryFilter] = useState<SubCategoryFilter>("all");
  const [search, setSearch] = useState("");
  const [brandOrigin, setBrandOrigin] = useState<BrandOriginFilter>("全部品牌");
  const [skinFilter, setSkinFilter] = useState<"all" | Exclude<SkinProfile, "unknown">>("all");
  const [priceTier, setPriceTier] = useState<PriceTier>("all");
  const [localOnly, setLocalOnly] = useState(false);

  const beautySkus = useMemo(() => products.filter((s) => s.domain === "beauty"), []);
  const [crossBrandOnly, setCrossBrandOnly] = useState<boolean>(true);

  const { filteredSpuReps, filteredShadeCount } = useMemo(() => {
    if (activeSubTab === "shade-lab") return { filteredSpuReps: [] as CatalogSku[], filteredShadeCount: 0 };
    const domain = activeSubTab === "accents" ? "accent" : "beauty";
    const query = search.trim().toLowerCase();

    const matchingSkus = products.filter((sku) => {
      if (sku.domain !== domain) return false;
      if (categoryFilter !== "all" && sku.categoryId !== categoryFilter) return false;
      if (subCategoryFilter !== "all") {
        const sub = String(sku.subCategory ?? "").toLowerCase();
        if (subCategoryFilter === "mascara-lash") {
          if (sub !== "mascara" && sub !== "lash-primer") return false;
        } else if (sub !== subCategoryFilter) {
          return false;
        }
      }
      if (brandOrigin !== "全部品牌" && sku.brandOrigin !== brandOrigin) return false;
      if (skinFilter !== "all" && !sku.skinTags.includes(skinFilter)) return false;
      if (priceTier !== "all" && sku.priceTier !== priceTier) return false;
      if (localOnly && getOfferForMarket(sku, market).availability !== "local-official") return false;
      if (query) {
        const hay = `${sku.brand} ${sku.name} ${sku.nameZh} ${sku.shade} ${sku.shadeZh} ${sku.tone}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const seenSpu = new Set<string>();
    const out: CatalogSku[] = [];
    for (const sku of matchingSkus) {
      if (seenSpu.has(sku.spuId)) continue;
      seenSpu.add(sku.spuId);
      out.push(sku);
    }
    return { filteredSpuReps: out, filteredShadeCount: matchingSkus.length };
  }, [activeSubTab, categoryFilter, subCategoryFilter, brandOrigin, skinFilter, priceTier, localOnly, market, search]);

  const refSku = skuById.get(refSkuId) ?? beautySkus[0];
  const dupeMatches = useMemo(() => {
    if (!refSku) return [];
    return findShadeAlternatives(refSku, products, dna, {
      localOnly: localDupesOnly,
      crossBrandOnly,
      limit: 6,
      vanityMap: db.vanityItems,
      feedback: db.feedback,
      locale,
    });
  }, [refSku, dna, localDupesOnly, crossBrandOnly, db.vanityItems, db.feedback, locale]);

  const leftSku = skuById.get(compareLeftId) ?? beautySkus[0];
  const rightSku = skuById.get(compareRightId) ?? beautySkus[1] ?? beautySkus[0];
  const splitComparison = useMemo(() => {
    if (!leftSku || !rightSku) return null;
    return compareTwoShades(leftSku, rightSku, dna, db.vanityItems, db.feedback, products, locale);
  }, [leftSku, rightSku, dna, db.vanityItems, db.feedback, locale]);

  const relevantTutorials = useMemo(() => {
    if (categoryFilter === "all") return tutorials.slice(0, 6);
    const matched = tutorials.filter((tut) => tut.categoryIds.includes(categoryFilter));
    return matched.length ? matched : tutorials.slice(0, 4);
  }, [categoryFilter]);

  return (
    <div className="v2-view-stack">
      <section className={`v2-page-header ${hideHeader ? "is-tabs-only" : ""}`}>
        {!hideHeader ? (
          <div>
            <h1>{t("catalog.title")}</h1>
            <p>{t("catalog.subtitle")}</p>
          </div>
        ) : null}

        <div className="v2-subtabs" role="tablist">
          <button
            type="button"
            role="tab"
            data-catalog-tab="beauty"
            aria-selected={activeSubTab === "beauty"}
            className={`v2-subtab-btn ${activeSubTab === "beauty" ? "is-active" : ""}`}
            onClick={() => {
              setCategoryFilter("all");
              setSubCategoryFilter("all");
              onChangeSubTab("beauty");
            }}
          >
            {t("catalog.tabBeauty")}
          </button>
          <button
            type="button"
            role="tab"
            data-catalog-tab="accents"
            aria-selected={activeSubTab === "accents"}
            className={`v2-subtab-btn ${activeSubTab === "accents" ? "is-active" : ""}`}
            onClick={() => {
              setCategoryFilter("all");
              setSubCategoryFilter("all");
              onChangeSubTab("accents");
            }}
          >
            {t("catalog.tabAccents")}
          </button>
          <button
            type="button"
            role="tab"
            data-catalog-tab="shade-lab"
            aria-selected={activeSubTab === "shade-lab"}
            className={`v2-subtab-btn ${activeSubTab === "shade-lab" ? "is-active" : ""}`}
            onClick={() => {
              setCategoryFilter("all");
              setSubCategoryFilter("all");
              onChangeSubTab("shade-lab");
            }}
          >
            <MixIcon />
            <span>{t("catalog.tabShadeLab")}</span>
          </button>
        </div>
      </section>

      {activeSubTab !== "shade-lab" ? (
        <>
          <section className="v2-filter-panel">
            <div className="v2-category-rail">
              <button
                type="button"
                className={`v2-pill-btn ${categoryFilter === "all" ? "is-active" : ""}`}
                onClick={() => {
                  setCategoryFilter("all");
                  setSubCategoryFilter("all");
                }}
              >
                {t("common.all")}
              </button>
              {(activeSubTab === "accents" ? ACCENT_CATEGORIES : BEAUTY_CATEGORIES).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  data-cat-pill={cat}
                  className={`v2-pill-btn ${categoryFilter === cat ? "is-active" : ""}`}
                  onClick={() => {
                    setCategoryFilter(cat);
                    setSubCategoryFilter("all");
                  }}
                >
                  {t(`category.${cat}`)}
                </button>
              ))}
            </div>

            {categoryFilter !== "all" && SUB_FILTERS_BY_CATEGORY[categoryFilter]?.length ? (
              <div className="v2-subcategory-rail" data-subcategory-rail>
                {SUB_FILTERS_BY_CATEGORY[categoryFilter]!.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    data-subcat-pill={sub.id}
                    className={`v2-pill-btn ${subCategoryFilter === sub.id ? "is-active" : ""}`}
                    onClick={() => setSubCategoryFilter(sub.id)}
                  >
                    {t(sub.labelKey)}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="v2-filter-controls">
              <div className="v2-search-box">
                <MagnifyingGlassIcon />
                <input
                  type="search"
                  value={search}
                  placeholder={t("common.searchPlaceholder")}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                aria-label={t("catalog.brandOrigin")}
                value={brandOrigin}
                onChange={(e) => setBrandOrigin(e.target.value as BrandOriginFilter)}
              >
                <option value="全部品牌">{t("catalog.allBrands")}</option>
                <option value="欧美">{t("catalog.originWestern")}</option>
                <option value="日韩">{t("catalog.originJPKR")}</option>
                <option value="国货">{t("catalog.originChinese")}</option>
              </select>

              <select
                aria-label={t("profile.skin")}
                value={skinFilter}
                onChange={(e) => setSkinFilter(e.target.value as "all" | Exclude<SkinProfile, "unknown">)}
              >
                <option value="all">{t("common.all")}</option>
                <option value="dry">{t("profile.skinDry")}</option>
                <option value="combination">{t("profile.skinCombo")}</option>
                <option value="oily">{t("profile.skinOily")}</option>
                <option value="normal">{t("profile.skinNormal")}</option>
              </select>

              <select
                aria-label={t("profile.budget")}
                value={priceTier}
                onChange={(e) => setPriceTier(e.target.value as PriceTier)}
              >
                <option value="all">{t("profile.budgetAll")}</option>
                <option value="budget">{t("profile.budgetBudget")}</option>
                <option value="mid">{t("profile.budgetMid")}</option>
                <option value="prestige">{t("profile.budgetPrestige")}</option>
              </select>

              <label className="v2-checkbox-pill">
                <input
                  type="checkbox"
                  checked={localOnly}
                  onChange={(e) => setLocalOnly(e.target.checked)}
                />
                <span>{t("catalog.localOfficialOnly")}</span>
              </label>
            </div>

            <p className="v2-filter-count v2-num">
              {t("catalog.countLabel", { spus: filteredSpuReps.length, shades: filteredShadeCount })}
            </p>
          </section>

          {filteredSpuReps.length === 0 ? (
            <div className="v2-empty-card">{t("common.empty")}</div>
          ) : (
            <div className="v2-product-grid">
              {filteredSpuReps.map((sku) => (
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
          )}
        </>
      ) : (
        <div className="v2-shade-lab-stack">
          <section className="v2-lab-card">
            <div className="v2-section-head">
              <div>
                <h2>{t("shadeLab.title")}</h2>
                <p>{t("shadeLab.subtitle")}</p>
              </div>
            </div>

            <div className="v2-lab-controls">
              <div className="v2-field-group">
                <label htmlFor="shade-lab-ref">{t("shadeLab.referenceLabel")}</label>
                <select
                  id="shade-lab-ref"
                  value={refSku?.id ?? 1}
                  onChange={(e) => onChangeRefSkuId(Number(e.target.value))}
                >
                  {beautySkus.map((sku) => (
                    <option key={sku.id} value={sku.id}>
                      {formatBrandName(sku.brand, locale)} · {locale === "en-US" ? sku.name : sku.nameZh} —{" "}
                      {locale === "en-US" ? sku.shade : sku.shadeZh || sku.shade}
                    </option>
                  ))}
                </select>
              </div>

              <div className="v2-lab-toggles">
                <label className="v2-checkbox-pill">
                  <input
                    type="checkbox"
                    checked={localDupesOnly}
                    onChange={(e) => onChangeLocalDupesOnly(e.target.checked)}
                  />
                  <span>{t("shadeLab.localDupesOnly")}</span>
                </label>

                <label className="v2-checkbox-pill">
                  <input
                    type="checkbox"
                    checked={crossBrandOnly}
                    onChange={(e) => setCrossBrandOnly(e.target.checked)}
                  />
                  <span>{t("shadeLab.crossBrandOnly")}</span>
                </label>
              </div>
            </div>

            {refSku ? (
              <div className="v2-ref-banner">
                <span className="v2-swatch-block" style={{ backgroundColor: refSku.color }} />
                <div>
                  <strong>
                    {formatBrandName(refSku.brand, locale)} ·{" "}
                    {locale === "en-US" ? refSku.name : refSku.nameZh} (
                    {locale === "en-US" ? refSku.shade : refSku.shadeZh || refSku.shade})
                  </strong>
                  <small className="v2-num">
                    {refSku.color.toUpperCase()} · L*{refSku.colorLab.l} a*{refSku.colorLab.a} b*{refSku.colorLab.b} ·{" "}
                    {getOfferForMarket(refSku, market).priceDisplay}
                  </small>
                </div>
              </div>
            ) : null}

            {dupeMatches.length === 0 ? (
              <div className="v2-empty-card">{t("shadeLab.noDupesFound")}</div>
            ) : (
              <div className="v2-dupe-grid">
                {dupeMatches.map((match) => (
                  <div key={match.sku.id} className="v2-dupe-card">
                    <div className="v2-dupe-card-top">
                      <span className="v2-swatch-block" style={{ backgroundColor: match.sku.color }} />
                      <div>
                        <small>
                          {formatBrandName(match.sku.brand, locale)} · {formatBrandOrigin(match.sku.brandOrigin, locale)}
                        </small>
                        <strong>{locale === "en-US" ? match.sku.name : match.sku.nameZh}</strong>
                        <span>{locale === "en-US" ? match.sku.shade : match.sku.shadeZh || match.sku.shade}</span>
                      </div>
                      <div className="v2-dupe-delta v2-num">
                        <strong>{t("drawer.deltaE", { value: match.deltaE.toFixed(1) })}</strong>
                        <span>{match.similarityScore}%</span>
                      </div>
                    </div>

                    <p className="v2-dupe-note">{match.colorDiffNote}</p>

                    <div className="v2-dupe-foot">
                      <div className="v2-num">
                        <strong>{match.suitability.offer.priceDisplay}</strong>
                        {match.priceSavingsPercent && match.priceSavingsPercent > 0 ? (
                          <em className="v2-save-badge">
                            {t("drawer.savingsPct", { pct: match.priceSavingsPercent })}
                          </em>
                        ) : null}
                      </div>
                      <div className="v2-dupe-btns">
                        <button
                          type="button"
                          className="v2-btn-secondary"
                          onClick={() => {
                            if (refSku) onChangeCompareLeftId(refSku.id);
                            onChangeCompareRightId(match.sku.id);
                          }}
                        >
                          {t("drawer.compareShadeBtn")}
                        </button>
                        <button
                          type="button"
                          className="v2-btn-primary"
                          onClick={() => onSelectSku(match.sku)}
                        >
                          {t("product.viewDetail")}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="v2-lab-card" data-split-compare>
            <div className="v2-section-head">
              <div>
                <h2>{t("shadeLab.splitCompareTitle")}</h2>
                <p>{t("shadeLab.splitCompareSub")}</p>
              </div>
            </div>

            <div className="v2-split-selectors">
              <div>
                <label htmlFor="split-left">{t("shadeLab.leftShade")}</label>
                <select
                  id="split-left"
                  value={compareLeftId}
                  onChange={(e) => onChangeCompareLeftId(Number(e.target.value))}
                >
                  {beautySkus.map((sku) => (
                    <option key={sku.id} value={sku.id}>
                      {formatBrandName(sku.brand, locale)} · {locale === "en-US" ? sku.name : sku.nameZh} —{" "}
                      {locale === "en-US" ? sku.shade : sku.shadeZh || sku.shade}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="split-right">{t("shadeLab.rightShade")}</label>
                <select
                  id="split-right"
                  value={compareRightId}
                  onChange={(e) => onChangeCompareRightId(Number(e.target.value))}
                >
                  {beautySkus.map((sku) => (
                    <option key={sku.id} value={sku.id}>
                      {formatBrandName(sku.brand, locale)} · {locale === "en-US" ? sku.name : sku.nameZh} —{" "}
                      {locale === "en-US" ? sku.shade : sku.shadeZh || sku.shade}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {splitComparison ? (
              <div className="v2-split-stage">
                <div className="v2-split-swatch-seam">
                  <div
                    className="v2-split-half"
                    style={{ backgroundColor: splitComparison.skuA.color }}
                  >
                    <span>
                      {formatBrandName(splitComparison.skuA.brand, locale)} ·{" "}
                      {locale === "en-US"
                        ? splitComparison.skuA.shade
                        : splitComparison.skuA.shadeZh || splitComparison.skuA.shade}
                    </span>
                    <small className="v2-num">{splitComparison.skuA.color.toUpperCase()}</small>
                  </div>
                  <div
                    className="v2-split-half"
                    style={{ backgroundColor: splitComparison.skuB.color }}
                  >
                    <span>
                      {formatBrandName(splitComparison.skuB.brand, locale)} ·{" "}
                      {locale === "en-US"
                        ? splitComparison.skuB.shade
                        : splitComparison.skuB.shadeZh || splitComparison.skuB.shade}
                    </span>
                    <small className="v2-num">{splitComparison.skuB.color.toUpperCase()}</small>
                  </div>
                </div>

                <div className="v2-split-metrics">
                  <div className="v2-split-side-stat">
                    <small>{t("shadeLab.verdictSideA")}</small>
                    <SuitabilityBadge
                      verdict={splitComparison.suitabilityA.verdict}
                      score={splitComparison.suitabilityA.score}
                    />
                  </div>

                  <div className="v2-split-center-stat">
                    <strong className="v2-num">
                      {t("drawer.deltaE", { value: splitComparison.deltaE.toFixed(1) })} · {splitComparison.similarityScore}%
                    </strong>
                    <p>{splitComparison.colorDiffNote}</p>
                    <small>{splitComparison.priceDiffNote}</small>
                  </div>

                  <div className="v2-split-side-stat">
                    <small>{t("shadeLab.verdictSideB")}</small>
                    <SuitabilityBadge
                      verdict={splitComparison.suitabilityB.verdict}
                      score={splitComparison.suitabilityB.score}
                    />
                  </div>
                </div>
              </div>
            ) : null}
          </section>

          <section className="v2-lab-card" data-swatch-lab-card>
            <SwatchEyedropper
              market={market}
              styleDNA={dna}
              mode="shade-lab"
              onSelectSku={onSelectSku}
            />
          </section>
        </div>
      )}

      <section className="v2-section-block">
        <div className="v2-section-head">
          <div>
            <h2>{t("catalog.tutorialsTitle")}</h2>
            <p>{t("catalog.tutorialsSub")}</p>
          </div>
        </div>
        <div className="v2-tutorial-grid">
          {relevantTutorials.map((tut) => (
            <TutorialCard
              key={tut.id}
              platform={tut.platform}
              title={locale === "en-US" ? tut.titleEn : tut.title}
              creator={tut.creator}
              tags={tut.tags}
              url={tut.url}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
