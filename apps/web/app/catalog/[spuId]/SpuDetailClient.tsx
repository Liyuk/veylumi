"use client";

import { useState } from "react";
import { Theme } from "@radix-ui/themes";
import {
  ArrowLeftIcon,
  ArrowTopRightIcon,
  BackpackIcon,
  HeartFilledIcon,
  HeartIcon,
  MagicWandIcon,
  MixIcon,
} from "@radix-ui/react-icons";
import {
  evaluateSkuSuitability,
  findShadeAlternatives,
  formatMarketPrice,
  getOfferForMarket,
  type VanityItemStatus,
} from "../../../../../packages/domain";
import { products, skusBySpuId, spuById, tutorials } from "../../catalog-data";
import { I18nProvider } from "../../i18n";
import { appHref } from "../../lib/assets";
import { buildSpuSeoBundle } from "../../lib/seo";
import { useVeylumiStore } from "../../lib/use-veylumi-store";
import { SiteHeader } from "../../components/SiteHeader";
import { SiteFooter } from "../../components/SiteFooter";
import { AuthModal } from "../../components/AuthModal";
import { JsonLd } from "../../components/JsonLd";
import {
  formatBrandName,
  formatBrandOrigin,
  formatRetailerLabel,
  formatSkuFinish,
  formatSkuToneSummary,
  MarketPriceTag,
  ProductImage,
  SuitabilityBadge,
  TutorialCard,
} from "../../components/ui";

const VANITY_STATUSES: Array<{ value: VanityItemStatus; labelKey: string }> = [
  { value: "holy-grail", labelKey: "vanityStatus.holyGrail" },
  { value: "owned", labelKey: "vanityStatus.owned" },
  { value: "too-yellow", labelKey: "vanityStatus.tooYellow" },
  { value: "too-dry", labelKey: "vanityStatus.tooDry" },
  { value: "too-deep", labelKey: "vanityStatus.tooDeep" },
];

export function SpuDetailClient({ spuId }: { spuId: string }) {
  const {
    db,
    locale,
    market,
    t,
    toastMessage,
    dispatchOp,
    setLanguage,
    setMarket,
    signInDemo,
    signOutDemo,
    completeCalibration,
  } = useVeylumiStore();

  const [authOpen, setAuthOpen] = useState(false);

  const spu = spuById.get(spuId) ?? null;
  const siblings = spu ? skusBySpuId.get(spu.spuId) ?? [] : [];
  const [selectedSkuId, setSelectedSkuId] = useState<number>(() => siblings[0]?.id ?? products[0].id);

  if (!spu || !siblings.length) {
    return null;
  }

  const activeSku = siblings.find((item) => item.id === selectedSkuId) ?? siblings[0];
  const activeDna = db.styleDNA.market === market ? db.styleDNA : { ...db.styleDNA, market };

  const suit = evaluateSkuSuitability(activeSku, activeDna, db.vanityItems, db.feedback, products, locale);
  const cnOffer = getOfferForMarket(activeSku, "CN");
  const usOffer = getOfferForMarket(activeSku, "US");
  const dupes =
    activeSku.domain === "beauty"
      ? findShadeAlternatives(activeSku, products, activeDna, {
          localOnly: false,
          crossBrandOnly: true,
          limit: 3,
          vanityMap: db.vanityItems,
          feedback: db.feedback,
          locale,
        })
      : [];

  const matchedTutorials = tutorials
    .filter((tut) => tut.categoryIds.includes(activeSku.categoryId))
    .slice(0, 3);

  const isSaved = db.savedProductIds.includes(activeSku.id);
  const currentVanity = db.vanityItems[activeSku.id] ?? null;
  const seoBundle = buildSpuSeoBundle(spu.spuId);

  return (
    <Theme appearance="light" accentColor="pink" grayColor="slate" radius="large">
      <I18nProvider locale={locale}>
        <div className="m2-site-shell">
          <SiteHeader
            activeRoute="catalog"
            market={market}
            onChangeMarket={setMarket}
            language={locale}
            onChangeLanguage={setLanguage}
            authenticated={db.authenticated}
            displayName={db.user.displayName}
            onOpenAuth={() => setAuthOpen(true)}
            onSignOut={() => void signOutDemo()}
          />

          <main className="m2-main">
            <nav className="m2-breadcrumb" aria-label="Breadcrumb">
              <a href={appHref("/")}>{t("nav.home")}</a>
              <span>/</span>
              <a href={appHref("/catalog")}>{t("nav.catalogPublic")}</a>
              <span>/</span>
              <span>{t(`category.${activeSku.categoryId}`)}</span>
              <span>/</span>
              <span>
                {formatBrandName(activeSku.brand, locale)} · {locale === "en-US" ? activeSku.name : activeSku.nameZh}
              </span>
            </nav>

            <section className="m2-pdp-layout" data-pdp-spu={spu.spuId}>
              <div className="m2-pdp-gallery">
                <ProductImage
                  src={activeSku.imageUrl}
                  alt={`${formatBrandName(activeSku.brand, locale)} ${activeSku.name}`}
                  fallbackColor={activeSku.color}
                  label={activeSku.shade}
                  className="m2-pdp-img"
                />
                <div className="v2-lab-chip v2-num">
                  <span className="v2-swatch-block" style={{ backgroundColor: activeSku.color }} />
                  <div>
                    <strong>
                      {activeSku.color.toUpperCase()} · {formatSkuToneSummary(activeSku, locale)}
                    </strong>
                    <small>
                      CIELAB L* {activeSku.colorLab.l} · a* {activeSku.colorLab.a} · b* {activeSku.colorLab.b}
                    </small>
                  </div>
                </div>
              </div>

              <div className="m2-pdp-info">
                <div>
                  <span className="v2-eyebrow">
                    {formatBrandName(activeSku.brand, locale)} · {formatBrandOrigin(activeSku.brandOrigin, locale)} ·{" "}
                    {t(`category.${activeSku.categoryId}`)}
                  </span>
                  <h1>{locale === "en-US" ? activeSku.name : activeSku.nameZh}</h1>
                  <p className="v2-shade-name" style={{ marginTop: 6 }}>
                    <span className="v2-swatch-mini" style={{ backgroundColor: activeSku.color }} />
                    <strong>
                      {locale === "en-US" ? activeSku.shade : activeSku.shadeZh || activeSku.shade}
                    </strong>
                    <span className="v2-tag-chip">{formatSkuFinish(activeSku, locale)}</span>
                  </p>
                </div>

                <div>
                  <SuitabilityBadge verdict={suit.verdict} score={suit.score} />
                  <p className="v2-suit-reason" style={{ marginTop: 8 }}>
                    {suit.summary}
                  </p>
                  {suit.negativeHint ? (
                    <p className="v2-negative-hint" style={{ marginTop: 6 }}>
                      {suit.negativeHint}
                    </p>
                  ) : null}
                </div>

                {siblings.length > 1 ? (
                  <div className="v2-drawer-section">
                    <h4>{t("pdp.shadeSelector")}</h4>
                    <div className="v2-pill-row">
                      {siblings.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`v2-shade-select-pill ${item.id === activeSku.id ? "is-active" : ""}`}
                          onClick={() => setSelectedSkuId(item.id)}
                        >
                          <span className="v2-swatch-mini" style={{ backgroundColor: item.color }} />
                          <span>{locale === "en-US" ? item.shade : item.shadeZh || item.shade}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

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

                <div className="v2-drawer-section">
                  <h4>{t("drawer.vanityStatusLabel")}</h4>
                  <div className="v2-pill-row">
                    {VANITY_STATUSES.map((entry) => {
                      const active = currentVanity === entry.value;
                      return (
                        <button
                          key={entry.value}
                          type="button"
                          className={`v2-pill-btn ${active ? "is-active" : ""}`}
                          onClick={() =>
                            void dispatchOp({
                              operation: "setVanityItem",
                              productId: activeSku.id,
                              status: active ? null : entry.value,
                            })
                          }
                        >
                          <BackpackIcon />
                          <span>{t(entry.labelKey)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="m2-hero-cta-row">
                  <button
                    type="button"
                    className={`v2-btn-secondary ${isSaved ? "is-saved" : ""}`}
                    onClick={() =>
                      void dispatchOp({ operation: "toggleSavedProduct", productId: activeSku.id })
                    }
                  >
                    {isSaved ? <HeartFilledIcon /> : <HeartIcon />}
                    <span>{isSaved ? t("common.saved") : t("common.save")}</span>
                  </button>

                  {activeSku.domain === "beauty" ? (
                    <>
                      <a href={appHref(`/dupes/${spu.spuId}`)} className="v2-btn-secondary">
                        <span>{t("seo.pdpOpenDupePage")}</span>
                      </a>
                      <a href={appHref(`/shade-lab?left=${activeSku.id}`)} className="v2-btn-secondary">
                        <MixIcon />
                        <span>{t("drawer.compareShadeBtn")}</span>
                      </a>
                    </>
                  ) : null}

                  <a href={appHref(`/studio?anchor=${activeSku.id}`)} className="v2-btn-primary">
                    <MagicWandIcon />
                    <span>{t("drawer.buildLookBtn")}</span>
                  </a>
                </div>
              </div>
            </section>

            {dupes.length > 0 ? (
              <section className="m2-section">
                <div className="m2-section-head">
                  <div>
                    <h2>{t("pdp.dupesHeading")}</h2>
                    <p>{t("shadeLab.subtitle")}</p>
                  </div>
                  <div className="m2-hero-cta-row">
                    <a href={appHref(`/dupes/${spu.spuId}`)} className="v2-btn-secondary">
                      {t("seo.pdpOpenDupePage")}
                    </a>
                    <a href={appHref(`/shade-lab?ref=${activeSku.id}`)} className="v2-btn-secondary">
                      {t("nav.shadeLab")}
                    </a>
                  </div>
                </div>
                <div className="v2-dupe-grid">
                  {dupes.map((match) => (
                    <a
                      key={match.sku.id}
                      href={appHref(`/catalog/${match.sku.spuId}`)}
                      className="v2-dupe-card"
                      style={{ textDecoration: "none", color: "inherit" }}
                    >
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
                          <strong>{formatMarketPrice(match.sku, market, locale).primary}</strong>
                          {match.priceSavingsPercent && match.priceSavingsPercent > 0 ? (
                            <em className="v2-save-badge">
                              {t("drawer.savingsPct", { pct: match.priceSavingsPercent })}
                            </em>
                          ) : null}
                        </div>
                        <span className="m2-inline-cta">
                          {t("pdp.openFullPage")} <ArrowTopRightIcon />
                        </span>
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            ) : null}

            {matchedTutorials.length > 0 ? (
              <section className="m2-section">
                <div className="m2-section-head">
                  <div>
                    <h2>{t("pdp.relatedTutorials")}</h2>
                  </div>
                  <a href={appHref("/catalog")} className="v2-btn-ghost">
                    <ArrowLeftIcon />
                    <span>{t("pdp.backToCatalog")}</span>
                  </a>
                </div>
                <div className="v2-tutorial-grid">
                  {matchedTutorials.map((tut) => (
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
            ) : null}

            {seoBundle ? (
              <section className="m2-section" data-aeo-faq>
                <div className="m2-section-head">
                  <h2>{t("seo.pdpFaqTitle")}</h2>
                </div>
                <div className="m2-faq-grid">
                  {seoBundle.faqs.map((faq, idx) => (
                    <details key={idx} className="m2-faq-card" open={idx === 0}>
                      <summary>{locale === "en-US" ? faq.questionEn : faq.questionZh}</summary>
                      <p>{locale === "en-US" ? faq.answerEn : faq.answerZh}</p>
                    </details>
                  ))}
                </div>
              </section>
            ) : null}
          </main>

          {seoBundle ? <JsonLd id={`jsonld-spu-${spu.spuId}`} data={seoBundle.schemas} /> : null}

          <SiteFooter />

          <AuthModal
            key={authOpen ? "open" : "closed"}
            open={authOpen}
            onClose={() => setAuthOpen(false)}
            initialDna={db.styleDNA}
            initialMarket={market}
            initialLanguage={locale}
            initialDisplayName={db.user.displayName}
            allSkus={products}
            onInstantSignIn={async (name) => {
              await signInDemo(name);
            }}
            onCompleteCalibration={async (payload) => {
              await completeCalibration(payload);
            }}
          />

          {toastMessage ? <div className="v2-toast">{toastMessage}</div> : null}
        </div>
      </I18nProvider>
    </Theme>
  );
}
