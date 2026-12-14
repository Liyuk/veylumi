"use client";

import { useMemo, useState } from "react";
import {
  BackpackIcon,
  CheckIcon,
  ClipboardCopyIcon,
  DownloadIcon,
  LockClosedIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  TrashIcon,
} from "@radix-ui/react-icons";
import {
  evaluatePaoStatus,
  getDefaultPaoMonths,
  STYLE_ANCHOR_META,
  TOP_NECKLINE_COLORS,
  type BrandOriginFilter,
  type CatalogSku,
  type CustomVanityItem,
  type LookbookRecord,
  type PriceTier,
  type SkinProfile,
  type StyleAnchor,
  type StyleDNA,
  type TopNecklineColorId,
  type Undertone,
  type VanityItemMeta,
  type VanityItemStatus,
  type VanitySuitabilityTag,
} from "../../../../../packages/domain";
import { products, skuById } from "../../catalog-data";
import { appHref } from "../../lib/assets";
import { exportLookCardPng, formatLookMarkdown } from "../../lib/look-preview-svg";
import { getPhotoThumbnail } from "../../lib/photo-storage";
import type { LocalDb } from "../../local-db";
import { useI18n } from "../../i18n";
import { ProductCard } from "../../components/ProductCard";
import { SwatchEyedropper } from "../../components/SwatchEyedropper";
import { formatBrandName, formatBrandOrigin, ProductImage } from "../../components/ui";

export type MySpaceSubTab = "profile" | "vanity" | "wishlist" | "history" | "privacy";

const QUICK_VANITY_IDS = [99, 112, 124, 130, 132, 8, 58, 1, 5, 27, 33, 45];

const VANITY_STATUSES: Array<{ value: VanityItemStatus; labelKey: string }> = [
  { value: "holy-grail", labelKey: "vanityStatus.holyGrail" },
  { value: "owned", labelKey: "vanityStatus.owned" },
  { value: "too-yellow", labelKey: "vanityStatus.tooYellow" },
  { value: "too-dry", labelKey: "vanityStatus.tooDry" },
  { value: "too-deep", labelKey: "vanityStatus.tooDeep" },
];

type VanityFilterMode = "all" | "suited" | "alert" | "custom";

export function MySpaceView({
  db,
  activeSubTab,
  onChangeSubTab,
  onUpdateStyleDNA,
  onSetVanityStatus,
  onSetVanityMeta,
  onUpsertCustomVanity,
  onDeleteCustomVanity,
  onToggleSave,
  onToggleVanity,
  onSelectSku,
  onFindLocalDupe,
  onReopenLook,
  onDeleteLook,
  onClearAllData,
  onNotify,
}: {
  db: LocalDb;
  activeSubTab: MySpaceSubTab;
  onChangeSubTab: (tab: MySpaceSubTab) => void;
  onUpdateStyleDNA: (patch: Partial<StyleDNA>) => void;
  onSetVanityStatus: (skuId: number, status: VanityItemStatus | null) => void;
  onSetVanityMeta: (skuId: number, meta: Partial<VanityItemMeta> | null) => void;
  onUpsertCustomVanity: (item: CustomVanityItem) => void;
  onDeleteCustomVanity: (id: string) => void;
  onToggleSave: (skuId: number) => void;
  onToggleVanity: (skuId: number) => void;
  onSelectSku: (sku: CatalogSku) => void;
  onFindLocalDupe: (sku: CatalogSku) => void;
  onReopenLook: (look: LookbookRecord) => void;
  onDeleteLook: (lookId: string) => void;
  onClearAllData: () => void;
  onNotify: (msg: string) => void;
}) {
  const { t, locale, formatDate, pick } = useI18n();
  const market = db.settings.market;
  const dna = db.styleDNA;

  const [dnaDraft, setDnaDraft] = useState<StyleDNA>(dna);
  const [vanityQuery, setVanityQuery] = useState("");
  const [vanityFilter, setVanityFilter] = useState<VanityFilterMode>("all");
  const [showSwatchTool, setShowSwatchTool] = useState<boolean>(false);

  const quickVanitySkus = products.filter((s) => QUICK_VANITY_IDS.includes(s.id));
  const vanitySearchResults = useMemo(() => {
    const q = vanityQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((sku) => {
        const hay = `${sku.brand} ${sku.name} ${sku.nameZh} ${sku.shade} ${sku.shadeZh} ${sku.tone}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 12);
  }, [vanityQuery]);

  const vanityEntries = useMemo(
    () =>
      Object.entries(db.vanityItems)
        .map(([id, status]) => {
          const sku = skuById.get(Number(id));
          if (!sku) return null;
          const meta = db.vanityMeta[sku.id] ?? {};
          const paoMonths =
            meta.paoMonths ??
            getDefaultPaoMonths(
              sku.domain === "beauty" ? (sku.categoryId as Parameters<typeof getDefaultPaoMonths>[0]) : "powder",
              sku.subCategory,
              sku.finish,
            );
          const pao = evaluatePaoStatus(meta.openedAt, paoMonths);
          const suitability: VanitySuitabilityTag =
            meta.suitability ??
            (status === "holy-grail" ? "suited" : status === "owned" ? "neutral" : "avoid");
          return { sku, status, meta, paoMonths, pao, suitability };
        })
        .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry)),
    [db.vanityItems, db.vanityMeta],
  );

  const customEntries = useMemo(
    () =>
      db.customVanityItems.map((item) => {
        const paoMonths =
          item.paoMonths || getDefaultPaoMonths(item.categoryId, item.subCategory, item.finish);
        const pao = evaluatePaoStatus(item.openedAt, paoMonths);
        const matchedSku = item.matchedSkuId ? skuById.get(item.matchedSkuId) ?? null : null;
        return { item, paoMonths, pao, matchedSku };
      }),
    [db.customVanityItems],
  );

  const vanityHealthStats = useMemo(() => {
    const total = vanityEntries.length + customEntries.length;
    const suitedCount =
      vanityEntries.filter((e) => e.suitability === "suited").length +
      customEntries.filter((e) => e.item.suitability === "suited").length;
    const alertCount =
      vanityEntries.filter(
        (e) => e.pao.state === "expired" || e.pao.state === "expiring-soon" || e.pao.isHighRiskEye,
      ).length +
      customEntries.filter(
        (e) => e.pao.state === "expired" || e.pao.state === "expiring-soon" || e.pao.isHighRiskEye,
      ).length;
    return { total, suitedCount, alertCount };
  }, [vanityEntries, customEntries]);

  const savedSkus = db.savedProductIds
    .map((id) => skuById.get(id))
    .filter((s): s is CatalogSku => Boolean(s));

  return (
    <div className="v2-view-stack">
      <section className="v2-page-header">
        <div>
          <h1>{t("mySpace.title")}</h1>
          <p>{t("mySpace.subtitle")}</p>
        </div>

        <div className="v2-subtabs" role="tablist">
          {(
            [
              ["profile", t("mySpace.tabProfile")],
              ["vanity", `${t("mySpace.tabVanity")} (${vanityHealthStats.total})`],
              ["wishlist", `${t("mySpace.tabWishlist")} (${savedSkus.length})`],
              ["history", `${t("mySpace.tabHistory")} (${db.lookbooks.length})`],
              ["privacy", t("mySpace.tabPrivacy")],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              data-myspace-tab={id}
              aria-selected={activeSubTab === id}
              className={`v2-subtab-btn ${activeSubTab === id ? "is-active" : ""}`}
              onClick={() => onChangeSubTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {activeSubTab === "profile" ? (
        <section className="v2-panel-card">
          <div className="v2-config-grid">
            <div className="v2-field-group">
              <label>{t("profile.undertone")}</label>
              <div className="v2-pill-row">
                {(
                  [
                    ["warm", t("profile.undertoneWarm")],
                    ["neutral", t("profile.undertoneNeutral")],
                    ["cool", t("profile.undertoneCool")],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={`v2-pill-btn ${dnaDraft.undertone === val ? "is-active" : ""}`}
                    onClick={() => setDnaDraft({ ...dnaDraft, undertone: val as Exclude<Undertone, "unknown"> })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="v2-field-group">
              <label>{t("profile.skin")}</label>
              <div className="v2-pill-row">
                {(
                  [
                    ["dry", t("profile.skinDry")],
                    ["combination", t("profile.skinCombo")],
                    ["oily", t("profile.skinOily")],
                    ["normal", t("profile.skinNormal")],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={`v2-pill-btn ${dnaDraft.skinProfile === val ? "is-active" : ""}`}
                    onClick={() =>
                      setDnaDraft({ ...dnaDraft, skinProfile: val as Exclude<SkinProfile, "unknown"> })
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="v2-field-group">
              <label>{t("profile.styleAnchor")}</label>
              <div className="v2-pill-row">
                {(Object.keys(STYLE_ANCHOR_META) as StyleAnchor[]).map((anchor) => (
                  <button
                    key={anchor}
                    type="button"
                    className={`v2-pill-btn ${dnaDraft.styleAnchor === anchor ? "is-active" : ""}`}
                    onClick={() => setDnaDraft({ ...dnaDraft, styleAnchor: anchor })}
                  >
                    {locale === "en-US" ? STYLE_ANCHOR_META[anchor].nameEn : STYLE_ANCHOR_META[anchor].nameZh}
                  </button>
                ))}
              </div>
            </div>

            <div className="v2-field-group-inline">
              <div>
                <label>{t("profile.budget")}</label>
                <div className="v2-pill-row">
                  {(
                    [
                      ["all", t("profile.budgetAll")],
                      ["budget", t("profile.budgetBudget")],
                      ["mid", t("profile.budgetMid")],
                      ["prestige", t("profile.budgetPrestige")],
                    ] as const
                  ).map(([tier, label]) => (
                    <button
                      key={tier}
                      type="button"
                      className={`v2-pill-btn ${dnaDraft.budgetTier === tier ? "is-active" : ""}`}
                      onClick={() => setDnaDraft({ ...dnaDraft, budgetTier: tier as PriceTier })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label>{t("catalog.brandOrigin")}</label>
                <div className="v2-pill-row">
                  {(["全部品牌", "欧美", "日韩", "国货"] as BrandOriginFilter[]).map((origin) => (
                    <button
                      key={origin}
                      type="button"
                      className={`v2-pill-btn ${dnaDraft.preferredOrigin === origin ? "is-active" : ""}`}
                      onClick={() => setDnaDraft({ ...dnaDraft, preferredOrigin: origin })}
                    >
                      {origin === "全部品牌" ? t("catalog.allBrands") : formatBrandOrigin(origin, locale)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="v2-field-group">
              <label>{t("topColor.stripLabel")}</label>
              <div className="v2-drape-swatches">
                {TOP_NECKLINE_COLORS.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    className={`v2-drape-chip ${dnaDraft.defaultTopColor === color.id ? "is-active" : ""}`}
                    onClick={() =>
                      setDnaDraft({ ...dnaDraft, defaultTopColor: color.id as TopNecklineColorId })
                    }
                  >
                    <span className="v2-drape-swatch" style={{ backgroundColor: color.hex }} />
                    <span>{locale === "en-US" ? color.nameEn : color.nameZh}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="v2-panel-foot">
            <button
              type="button"
              className="v2-btn-primary"
              onClick={() => {
                onUpdateStyleDNA(dnaDraft);
                onNotify(pick("已更新肤色与偏好档案，推荐已同步刷新。", "Beauty DNA updated."));
              }}
            >
              <CheckIcon />
              <span>{t("common.apply")}</span>
            </button>
          </div>
        </section>
      ) : null}

      {activeSubTab === "vanity" ? (
        <div className="v2-view-stack">
          <section className="v2-panel-card v2-vanity-health-bar" data-vanity-health>
            <div className="v2-vanity-health-stats">
              <div className="v2-vanity-stat">
                <small>{t("vanity.healthTotal")}</small>
                <strong className="v2-num">{vanityHealthStats.total}</strong>
              </div>
              <div className="v2-vanity-stat is-good">
                <small>{t("vanity.healthSuited")}</small>
                <strong className="v2-num">{vanityHealthStats.suitedCount}</strong>
              </div>
              <div className="v2-vanity-stat is-warn">
                <small>{t("vanity.healthAlert")}</small>
                <strong className="v2-num">{vanityHealthStats.alertCount}</strong>
              </div>
            </div>

            <div className="v2-vanity-health-actions">
              <div className="v2-pill-row">
                {(
                  [
                    ["all", t("vanity.filterAll")],
                    ["suited", t("vanity.filterSuited")],
                    ["alert", t("vanity.filterAlert")],
                    ["custom", t("vanity.filterCustom")],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    data-vanity-filter={mode}
                    className={`v2-pill-btn ${vanityFilter === mode ? "is-active" : ""}`}
                    onClick={() => setVanityFilter(mode)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                data-toggle-swatch-eyedropper
                className="v2-btn-primary"
                onClick={() => setShowSwatchTool((prev) => !prev)}
              >
                <PlusIcon />
                <span>{t("vanity.customToggleBtn")}</span>
              </button>
            </div>
          </section>

          {showSwatchTool ? (
            <section className="v2-panel-card" data-vanity-custom-panel>
              <SwatchEyedropper
                market={market}
                styleDNA={dna}
                mode="vanity"
                onSelectSku={onSelectSku}
                onAddCatalogToVanity={(skuId, suit) => {
                  const status: VanityItemStatus =
                    suit === "suited" ? "holy-grail" : suit === "avoid" ? "too-deep" : "owned";
                  onSetVanityStatus(skuId, status);
                  onSetVanityMeta(skuId, { suitability: suit });
                }}
                onSaveCustomItem={(item) => {
                  onUpsertCustomVanity(item);
                }}
                onNotify={onNotify}
              />
            </section>
          ) : null}

          <section className="v2-panel-card">
            <h3>{t("mySpace.quickVanityTitle")}</h3>
            <p className="v2-hint-text">{t("mySpace.quickVanitySub")}</p>

            <div className="v2-vanity-search-row">
              <div className="v2-search-box">
                <MagnifyingGlassIcon />
                <input
                  type="search"
                  data-vanity-search
                  value={vanityQuery}
                  onChange={(e) => setVanityQuery(e.target.value)}
                  placeholder={t("mySpace.vanitySearchPlaceholder", { count: products.length })}
                />
              </div>

              {vanityQuery.trim() ? (
                vanitySearchResults.length === 0 ? (
                  <p className="v2-hint-text">{t("mySpace.vanitySearchNoMatch")}</p>
                ) : (
                  <div className="v2-anchor-grid" data-vanity-search-results>
                    {vanitySearchResults.map((sku) => {
                      const status = db.vanityItems[sku.id];
                      const active = Boolean(status);
                      return (
                        <button
                          key={sku.id}
                          type="button"
                          data-search-vanity={sku.id}
                          className={`v2-anchor-tile ${active ? "is-active" : ""}`}
                          onClick={() => onSetVanityStatus(sku.id, active ? null : "owned")}
                        >
                          <span className="v2-swatch-dot" style={{ backgroundColor: sku.color }} />
                          <div className="v2-anchor-copy">
                            <strong>{formatBrandName(sku.brand, locale)}</strong>
                            <span>{locale === "en-US" ? sku.name : sku.nameZh}</span>
                            <small>{locale === "en-US" ? sku.shade : sku.shadeZh || sku.shade}</small>
                          </div>
                          {active ? <CheckIcon className="v2-check-mark" /> : null}
                        </button>
                      );
                    })}
                  </div>
                )
              ) : null}
            </div>

            <div className="v2-anchor-grid">
              {quickVanitySkus.map((sku) => {
                const status = db.vanityItems[sku.id];
                const active = Boolean(status);
                return (
                  <button
                    key={sku.id}
                    type="button"
                    data-quick-vanity={sku.id}
                    className={`v2-anchor-tile ${active ? "is-active" : ""}`}
                    onClick={() => onSetVanityStatus(sku.id, active ? null : "owned")}
                  >
                    <span className="v2-swatch-dot" style={{ backgroundColor: sku.color }} />
                    <div className="v2-anchor-copy">
                      <strong>{formatBrandName(sku.brand, locale)}</strong>
                      <span>{locale === "en-US" ? sku.name : sku.nameZh}</span>
                      <small>{locale === "en-US" ? sku.shade : sku.shadeZh || sku.shade}</small>
                    </div>
                    {active ? <CheckIcon className="v2-check-mark" /> : null}
                  </button>
                );
              })}
            </div>
          </section>

          {vanityHealthStats.total === 0 ? (
            <div className="v2-empty-card">{t("mySpace.vanityEmpty")}</div>
          ) : (
            <div className="v2-vanity-list">
              {vanityFilter !== "custom"
                ? vanityEntries
                    .filter((entry) => {
                      if (vanityFilter === "suited") return entry.suitability === "suited";
                      if (vanityFilter === "alert") {
                        return (
                          entry.pao.state === "expired" ||
                          entry.pao.state === "expiring-soon" ||
                          entry.pao.isHighRiskEye
                        );
                      }
                      return true;
                    })
                    .map(({ sku, status, meta, paoMonths, pao, suitability }) => {
                      const showRefill =
                        pao.state === "expired" || pao.state === "expiring-soon" || pao.isHighRiskEye;
                      const paoBadgeText =
                        pao.state === "expired"
                          ? t("vanity.paoExpired", { pao: pao.paoMonths })
                          : pao.state === "expiring-soon"
                            ? t("vanity.paoExpiringSoon", { months: pao.remainingMonths ?? 0 })
                            : pao.state === "fresh"
                              ? t("vanity.paoFresh", { months: pao.remainingMonths ?? 0 })
                              : pao.isHighRiskEye
                                ? t("vanity.paoUnknownEye", { pao: pao.paoMonths })
                                : t("vanity.paoUnknown", { pao: pao.paoMonths });
                      const paoTone =
                        pao.state === "expired"
                          ? "is-risk"
                          : pao.state === "expiring-soon" || pao.isHighRiskEye
                            ? "is-warn"
                            : pao.state === "fresh"
                              ? "is-good"
                              : "is-neutral";

                      return (
                        <article key={sku.id} className="v2-vanity-row" data-vanity-row={sku.id}>
                          <button type="button" className="v2-vanity-sku-link" onClick={() => onSelectSku(sku)}>
                            <ProductImage
                              src={sku.imageUrl}
                              alt={sku.name}
                              fallbackColor={sku.color}
                              label={sku.shade}
                              className="v2-step-sku-thumb"
                            />
                            <div>
                              <small>
                                {formatBrandName(sku.brand, locale)} · {t(`category.${sku.categoryId}`)}
                              </small>
                              <strong>{locale === "en-US" ? sku.name : sku.nameZh}</strong>
                              <span>{locale === "en-US" ? sku.shade : sku.shadeZh || sku.shade}</span>
                            </div>
                          </button>

                          <div className="v2-vanity-row-controls">
                            <div className="v2-vanity-pao-row">
                              <span className={`v2-pao-pill ${paoTone}`} data-pao-state={pao.state}>
                                {paoBadgeText}
                              </span>
                              <label className="v2-vanity-month-input">
                                <span>{t("vanity.openedAtLabel")}</span>
                                <input
                                  type="month"
                                  data-vanity-opened-at={sku.id}
                                  value={meta.openedAt ?? ""}
                                  onChange={(e) =>
                                    onSetVanityMeta(sku.id, {
                                      openedAt: e.target.value || null,
                                      paoMonths,
                                    })
                                  }
                                />
                              </label>
                              {showRefill ? (
                                <>
                                  <button
                                    type="button"
                                    data-vanity-refill-btn={sku.id}
                                    className="v2-btn-secondary"
                                    onClick={() => onFindLocalDupe(sku)}
                                  >
                                    {t("vanity.findDupeAction")}
                                  </button>
                                  <a
                                    href={appHref(`/dupes/${sku.spuId}`)}
                                    className="v2-btn-ghost"
                                  >
                                    {t("dupes.openDupeGuide")}
                                  </a>
                                </>
                              ) : null}
                            </div>

                            <div className="v2-vanity-status-pills">
                              {(
                                [
                                  ["suited", t("vanity.suitabilitySuited")],
                                  ["neutral", t("vanity.suitabilityNeutral")],
                                  ["avoid", t("vanity.suitabilityAvoid")],
                                ] as const
                              ).map(([val, label]) => (
                                <button
                                  key={val}
                                  type="button"
                                  data-vanity-suitability={`${sku.id}-${val}`}
                                  className={`v2-pill-btn ${suitability === val ? "is-active" : ""}`}
                                  onClick={() => {
                                    onSetVanityMeta(sku.id, { suitability: val });
                                    if (val === "suited") onSetVanityStatus(sku.id, "holy-grail");
                                    else if (val === "avoid") onSetVanityStatus(sku.id, "too-deep");
                                    else if (status !== "owned") onSetVanityStatus(sku.id, "owned");
                                  }}
                                >
                                  {label}
                                </button>
                              ))}

                              {VANITY_STATUSES.map((entry) => (
                                <button
                                  key={entry.value}
                                  type="button"
                                  className={`v2-pill-btn ${status === entry.value ? "is-active" : ""}`}
                                  onClick={() => onSetVanityStatus(sku.id, entry.value)}
                                >
                                  <BackpackIcon />
                                  <span>{t(entry.labelKey)}</span>
                                </button>
                              ))}
                              <button
                                type="button"
                                className="v2-btn-ghost"
                                onClick={() => onSetVanityStatus(sku.id, null)}
                                aria-label={t("common.delete")}
                              >
                                <TrashIcon />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })
                : null}

              {customEntries
                .filter(({ item, pao }) => {
                  if (vanityFilter === "suited") return item.suitability === "suited";
                  if (vanityFilter === "alert") {
                    return pao.state === "expired" || pao.state === "expiring-soon" || pao.isHighRiskEye;
                  }
                  return true;
                })
                .map(({ item, pao, matchedSku }) => {
                  const paoBadgeText =
                    pao.state === "expired"
                      ? t("vanity.paoExpired", { pao: pao.paoMonths })
                      : pao.state === "expiring-soon"
                        ? t("vanity.paoExpiringSoon", { months: pao.remainingMonths ?? 0 })
                        : pao.state === "fresh"
                          ? t("vanity.paoFresh", { months: pao.remainingMonths ?? 0 })
                          : pao.isHighRiskEye
                            ? t("vanity.paoUnknownEye", { pao: pao.paoMonths })
                            : t("vanity.paoUnknown", { pao: pao.paoMonths });
                  const paoTone =
                    pao.state === "expired"
                      ? "is-risk"
                      : pao.state === "expiring-soon" || pao.isHighRiskEye
                        ? "is-warn"
                        : pao.state === "fresh"
                          ? "is-good"
                          : "is-neutral";

                  return (
                    <article key={item.id} className="v2-vanity-row is-custom" data-custom-vanity-row={item.id}>
                      <div className="v2-vanity-sku-link">
                        <span className="v2-custom-swatch-frame" style={{ backgroundColor: item.color }} />
                        <div>
                          <small>
                            <em className="v2-tag-chip">{t("vanity.customBadge")}</em> {item.brand} ·{" "}
                            {t(`category.${item.categoryId}`)}
                          </small>
                          <strong>{item.name}</strong>
                          <span className="v2-num">
                            {item.shade} ({item.color.toUpperCase()})
                          </span>
                          {matchedSku ? (
                            <button
                              type="button"
                              className="v2-custom-matched-link"
                              onClick={() => onSelectSku(matchedSku)}
                            >
                              {t("vanity.customMatchedPrefix")} {formatBrandName(matchedSku.brand, locale)} ·{" "}
                              {locale === "en-US" ? matchedSku.shade : matchedSku.shadeZh || matchedSku.shade}
                            </button>
                          ) : null}
                        </div>
                      </div>

                      <div className="v2-vanity-row-controls">
                        <div className="v2-vanity-pao-row">
                          <span className={`v2-pao-pill ${paoTone}`}>{paoBadgeText}</span>
                          <label className="v2-vanity-month-input">
                            <span>{t("vanity.openedAtLabel")}</span>
                            <input
                              type="month"
                              value={item.openedAt ?? ""}
                              onChange={(e) =>
                                onUpsertCustomVanity({
                                  ...item,
                                  openedAt: e.target.value || null,
                                })
                              }
                            />
                          </label>
                          {matchedSku && (pao.state === "expired" || pao.state === "expiring-soon" || pao.isHighRiskEye) ? (
                            <button
                              type="button"
                              className="v2-btn-secondary"
                              onClick={() => onFindLocalDupe(matchedSku)}
                            >
                              {t("vanity.findDupeAction")}
                            </button>
                          ) : null}
                        </div>

                        <div className="v2-vanity-status-pills">
                          {(
                            [
                              ["suited", t("vanity.suitabilitySuited")],
                              ["neutral", t("vanity.suitabilityNeutral")],
                              ["avoid", t("vanity.suitabilityAvoid")],
                            ] as const
                          ).map(([val, label]) => (
                            <button
                              key={val}
                              type="button"
                              className={`v2-pill-btn ${item.suitability === val ? "is-active" : ""}`}
                              onClick={() =>
                                onUpsertCustomVanity({
                                  ...item,
                                  suitability: val,
                                  status: val === "suited" ? "holy-grail" : val === "avoid" ? "too-deep" : "owned",
                                })
                              }
                            >
                              {label}
                            </button>
                          ))}
                          <button
                            type="button"
                            className="v2-btn-ghost"
                            aria-label={t("common.delete")}
                            onClick={() => onDeleteCustomVanity(item.id)}
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
            </div>
          )}
        </div>
      ) : null}

      {activeSubTab === "wishlist" ? (
        savedSkus.length === 0 ? (
          <div className="v2-empty-card">{t("mySpace.wishlistEmpty")}</div>
        ) : (
          <div className="v2-product-grid">
            {savedSkus.map((sku) => (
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
        )
      ) : null}

      {activeSubTab === "history" ? (
        db.lookbooks.length === 0 ? (
          <div className="v2-empty-card">{t("mySpace.historyEmpty")}</div>
        ) : (
          <div className="v2-history-list">
            {db.lookbooks.map((look) => (
              <article key={look.id} className="v2-history-card">
                <div className="v2-history-info">
                  <div className="v2-moodboard-tags">
                    <span className="v2-tag-chip">{look.harmonyPalette.seasonName}</span>
                    <span className="v2-tag-chip v2-num">{formatDate(look.createdAt)}</span>
                    {look.practiceCheckIn ? (
                      <span className="v2-checkin-badge">{look.practiceCheckIn}</span>
                    ) : null}
                  </div>
                  <h3>{look.title}</h3>
                  <p>{look.subtitle}</p>
                  <div className="v2-palette-dots">
                    {look.harmonyPalette.makeupColors.map((hex) => (
                      <span key={hex} className="v2-harmony-dot" style={{ backgroundColor: hex }} />
                    ))}
                  </div>
                </div>

                <div className="v2-history-actions">
                  <button type="button" className="v2-btn-primary" onClick={() => onReopenLook(look)}>
                    {t("mySpace.reopenLook")}
                  </button>
                  <button
                    type="button"
                    className="v2-btn-secondary"
                    onClick={async () => {
                      await navigator.clipboard.writeText(formatLookMarkdown(look, skuById, market, locale));
                      onNotify(t("common.copied"));
                    }}
                  >
                    <ClipboardCopyIcon />
                    <span>{t("common.copy")}</span>
                  </button>
                  <button
                    type="button"
                    className="v2-btn-secondary"
                    onClick={() => void exportLookCardPng(look, skuById, market, locale)}
                  >
                    <DownloadIcon />
                    <span>PNG</span>
                  </button>
                  <button
                    type="button"
                    className="v2-btn-ghost"
                    aria-label={t("common.delete")}
                    onClick={() => onDeleteLook(look.id)}
                  >
                    <TrashIcon />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      ) : null}

      {activeSubTab === "privacy" ? (
        <section className="v2-panel-card" data-privacy-audit>
          <div className="v2-privacy-banner">
            <LockClosedIcon />
            <div>
              <h3>{t("privacy.auditTitle")}</h3>
              <p>{t("mySpace.retentionPolicyCopy")}</p>
            </div>
            <button type="button" data-clear-all-btn className="v2-btn-danger" onClick={onClearAllData}>
              <TrashIcon />
              <span>{t("privacy.clearAllBtn")}</span>
            </button>
          </div>

          {db.photos.length === 0 ? (
            <div className="v2-empty-card">{t("mySpace.auditEmpty")}</div>
          ) : (
            <div className="v2-audit-table-wrap">
              <table className="v2-audit-table">
                <thead>
                  <tr>
                    <th>{t("mySpace.auditTableTime")}</th>
                    <th>{t("mySpace.auditTableAction")}</th>
                    <th>{t("mySpace.auditTableTarget")}</th>
                  </tr>
                </thead>
                <tbody>
                  {db.photos.map((photo) => {
                    const thumb = getPhotoThumbnail(photo.id);
                    return (
                      <tr key={photo.id}>
                        <td className="v2-num">{formatDate(photo.createdAt)}</td>
                        <td>
                          <span className={`v2-channel-pill ${photo.deletedAt ? "is-local" : "is-cross"}`}>
                            {photo.deletedAt
                              ? pick("原图已丢弃 / 已清除", "Original Discarded")
                              : pick("3天本地缩略图留存中", "3-Day Local Thumb Active")}
                          </span>
                        </td>
                        <td>
                          <div className="v2-audit-target-cell">
                            {thumb ? <img src={thumb} alt={photo.name} className="v2-audit-thumb" /> : null}
                            <span>
                              {photo.name} ({Math.round(photo.size / 1024)} KB)
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
