"use client";

import { useMemo, useState } from "react";
import { Theme } from "@radix-ui/themes";
import { ArrowRightIcon, ArrowTopRightIcon, MixIcon } from "@radix-ui/react-icons";
import { formatMarketPrice } from "../../../../../packages/domain";
import { products, skusBySpuId } from "../../catalog-data";
import { I18nProvider } from "../../i18n";
import { appHref } from "../../lib/assets";
import {
  BEAUTY_SPUS,
  buildDupePageBundle,
  formatProductNameEn,
  formatProductNameZh,
} from "../../lib/seo";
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
  ProductImage,
  SuitabilityBadge,
} from "../../components/ui";

export function DupeDetailClient({ spuId }: { spuId: string }) {
  const {
    db,
    locale,
    market,
    t,
    toastMessage,
    setLanguage,
    setMarket,
    signInDemo,
    signOutDemo,
    completeCalibration,
  } = useVeylumiStore();

  const [selectedSkuId, setSelectedSkuId] = useState<number | undefined>(undefined);
  const [localOnly, setLocalOnly] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const pick = (zh: string, en: string) => (locale === "en-US" ? en : zh);

  const bundle = useMemo(
    () => buildDupePageBundle(spuId, selectedSkuId, localOnly, market, locale),
    [spuId, selectedSkuId, localOnly, market, locale],
  );

  if (!bundle) {
    return null;
  }

  const { spu, siblings, activeSku, matches, bestMatch, faqs, schemas } = bundle;
  const relatedDupes = BEAUTY_SPUS.filter(
    (item) => item.categoryId === spu.categoryId && item.spuId !== spu.spuId,
  ).slice(0, 4);

  const refPrice = formatMarketPrice(activeSku, market, locale);

  return (
    <Theme appearance="light" accentColor="pink" grayColor="slate" radius="large">
      <I18nProvider locale={locale}>
        <div className="m2-site-shell">
          <SiteHeader
            activeRoute="dupes"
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
              <a href={appHref("/dupes")}>{t("nav.dupes")}</a>
              <span>/</span>
              <span>{t(`category.${spu.categoryId}`)}</span>
              <span>/</span>
              <span>
                {formatBrandName(spu.brand, locale)} · {locale === "en-US" ? spu.name : spu.nameZh}
              </span>
            </nav>

            {/* AEO Direct Answer Banner */}
            <section className="m2-aeo-summary" data-aeo-summary>
              <div className="m2-aeo-summary-grid">
                <div className="m2-aeo-summary-copy">
                  <span className="v2-eyebrow">{t("dupes.directAnswerLabel")}</span>
                  <h1>
                    {locale === "en-US"
                      ? `${formatProductNameEn(spu.brand, spu.name)} — Shades & Top Dupes`
                      : `${formatProductNameZh(spu.brand, spu.nameZh)} 平替色号与 CIELAB ΔE 对比`}
                  </h1>
                  <p className="m2-aeo-answer-text">
                    {locale === "en-US" ? bundle.directSummaryEn : bundle.directSummaryZh}
                  </p>
                  <div className="m2-hero-cta-row">
                    <a href={appHref(`/catalog/${spu.spuId}`)} className="v2-btn-secondary">
                      <span>{t("dupes.openCatalogSpu")}</span>
                      <ArrowRightIcon />
                    </a>
                    <a href={appHref(`/shade-lab?left=${activeSku.id}`)} className="v2-btn-primary">
                      <MixIcon />
                      <span>{t("dupes.openInShadeLab")}</span>
                    </a>
                  </div>
                </div>

                <div className="m2-aeo-compare-card">
                  <div className="m2-aeo-compare-pair">
                    <div className="m2-aeo-sku-pill">
                      <ProductImage
                        src={activeSku.imageUrl}
                        alt={activeSku.name}
                        fallbackColor={activeSku.color}
                        label={activeSku.shade}
                        className="m2-aeo-sku-img"
                      />
                      <div>
                        <small>{pick("参考原色", "REFERENCE")}</small>
                        <strong>
                          {formatBrandName(activeSku.brand, locale)}{" "}
                          {locale === "en-US" ? activeSku.shade : activeSku.shadeZh || activeSku.shade}
                        </strong>
                        <span className="v2-num">{refPrice.primary}</span>
                      </div>
                    </div>

                    {bestMatch ? (
                      <div className="m2-aeo-sku-pill is-dupe">
                        <span
                          className="v2-swatch-block"
                          style={{ backgroundColor: bestMatch.sku.color }}
                        />
                        <div>
                          <small className="v2-num">
                            #{1} DUPE · {bestMatch.similarityScore}% ·{" "}
                            {t("drawer.deltaE", { value: bestMatch.deltaE.toFixed(1) })}
                          </small>
                          <strong>
                            {formatBrandName(bestMatch.sku.brand, locale)}{" "}
                            {locale === "en-US"
                              ? bestMatch.sku.shade
                              : bestMatch.sku.shadeZh || bestMatch.sku.shade}
                          </strong>
                          <span className="v2-num">
                            {formatMarketPrice(bestMatch.sku, market, locale).primary}
                          </span>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </section>

            {/* Controls: Reference Shade Switcher & Local-Official Toggle */}
            <section className="v2-panel-card">
              <div className="m2-dupe-controls-row">
                <div>
                  <h2 style={{ fontSize: 16, margin: "0 0 8px" }}>{t("dupes.siblingSelectTitle")}</h2>
                  <div className="v2-pill-row">
                    {siblings.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        data-dupe-shade-btn={item.id}
                        className={`v2-shade-select-pill ${item.id === activeSku.id ? "is-active" : ""}`}
                        onClick={() => setSelectedSkuId(item.id)}
                      >
                        <span className="v2-swatch-mini" style={{ backgroundColor: item.color }} />
                        <span>{locale === "en-US" ? item.shade : item.shadeZh || item.shade}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label className="v2-check-chip">
                  <input
                    type="checkbox"
                    checked={localOnly}
                    onChange={(e) => setLocalOnly(e.target.checked)}
                  />
                  <span>{t("dupes.onlyLocalFilter")}</span>
                </label>
              </div>
            </section>

            {/* Semantic Comparison Table */}
            <section className="m2-section">
              <div className="m2-section-head">
                <div>
                  <h2>{t("dupes.matrixHeading")}</h2>
                  <p>{t("dupes.matrixSub")}</p>
                </div>
              </div>

              {matches.length === 0 ? (
                <div className="v2-panel-card">
                  <p>{t("dupes.emptyLocal")}</p>
                </div>
              ) : (
                <div className="m2-dupe-table-wrap">
                  <table className="m2-dupe-table">
                    <thead>
                      <tr>
                        <th>{t("dupes.colBrandProduct")}</th>
                        <th>{t("dupes.colShade")}</th>
                        <th>{t("dupes.colDeltaE")}</th>
                        <th>{t("dupes.colChannelPrice")}</th>
                        <th>{t("dupes.colNote")}</th>
                        <th>{t("dupes.colAction")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {matches.map((match) => {
                        const mOffer = formatMarketPrice(match.sku, market, locale);
                        return (
                          <tr key={match.sku.id}>
                            <td>
                              <div className="m2-dupe-table-brand">
                                <span
                                  className="v2-swatch-block"
                                  style={{ backgroundColor: match.sku.color }}
                                />
                                <div>
                                  <small>
                                    {formatBrandName(match.sku.brand, locale)} ·{" "}
                                    {formatBrandOrigin(match.sku.brandOrigin, locale)}
                                  </small>
                                  <a href={appHref(`/catalog/${match.sku.spuId}`)}>
                                    {locale === "en-US" ? match.sku.name : match.sku.nameZh}
                                  </a>
                                </div>
                              </div>
                            </td>
                            <td>
                              <strong>
                                {locale === "en-US"
                                  ? match.sku.shade
                                  : match.sku.shadeZh || match.sku.shade}
                              </strong>
                              <small style={{ display: "block", color: "#686f82" }}>
                                {formatSkuFinish(match.sku, locale)} · {formatSkuToneSummary(match.sku, locale)}
                              </small>
                            </td>
                            <td className="v2-num">
                              <strong>{t("drawer.deltaE", { value: match.deltaE.toFixed(1) })}</strong>
                              <span className="v2-tag-chip" style={{ display: "inline-block", marginLeft: 6 }}>
                                {match.similarityScore}%
                              </span>
                            </td>
                            <td className="v2-num">
                              <div>
                                <strong>{mOffer.primary}</strong>
                                {match.priceSavingsPercent && match.priceSavingsPercent > 0 ? (
                                  <em className="v2-save-badge" style={{ marginLeft: 6 }}>
                                    -{match.priceSavingsPercent}%
                                  </em>
                                ) : null}
                              </div>
                              <small style={{ display: "block", color: "#686f82" }}>
                                {formatRetailerLabel(match.suitability.offer.retailer, market, locale)} ·{" "}
                                {match.isLocalOfficial
                                  ? pick("本土官旗", "Local Official")
                                  : pick("跨境官方", "Cross-Border")}
                              </small>
                            </td>
                            <td>
                              <SuitabilityBadge
                                verdict={match.suitability.verdict}
                                score={match.suitability.score}
                              />
                              <small style={{ display: "block", marginTop: 4, color: "#5e6576" }}>
                                {match.colorDiffNote}
                              </small>
                            </td>
                            <td>
                              <div className="m2-dupe-table-links">
                                <a
                                  href={appHref(`/shade-lab?left=${activeSku.id}&right=${match.sku.id}`)}
                                  className="v2-link-inline"
                                >
                                  <span>{pick("双色对比", "Split Compare")}</span>
                                </a>
                                <a
                                  href={match.suitability.offer.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="v2-link-inline"
                                >
                                  <span>{t("drawer.officialLink")}</span>
                                  <ArrowTopRightIcon />
                                </a>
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

            {/* Related Dupes */}
            {relatedDupes.length > 0 ? (
              <section className="m2-section">
                <div className="m2-section-head">
                  <h2>{t("dupes.relatedHeading")}</h2>
                  <a href={appHref("/dupes")} className="v2-btn-ghost">
                    <span>{t("dupes.hubBreadcrumb")}</span>
                    <ArrowRightIcon />
                  </a>
                </div>
                <div className="m2-looks-rail">
                  {relatedDupes.map((rel) => {
                    const leadSku = skusBySpuId.get(rel.spuId)?.[0];
                    return (
                      <a
                        key={rel.spuId}
                        href={appHref(`/dupes/${rel.spuId}`)}
                        className="m2-look-style-card"
                      >
                        <div>
                          <small style={{ color: "#808799", fontSize: 12 }}>
                            {formatBrandName(rel.brand, locale)} · {formatBrandOrigin(rel.brandOrigin, locale)}
                          </small>
                          <h3>{locale === "en-US" ? rel.name : rel.nameZh}</h3>
                          <p>{leadSku ? formatSkuFinish(leadSku, locale) : rel.finish}</p>
                        </div>
                        <span className="m2-inline-cta">
                          {t("dupes.openDupeGuide")} <ArrowRightIcon />
                        </span>
                      </a>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Visible AEO FAQ */}
            <section className="m2-section" data-aeo-faq>
              <div className="m2-section-head">
                <h2>{t("dupes.faqHeading")}</h2>
              </div>
              <div className="m2-faq-grid">
                {faqs.map((faq, idx) => (
                  <details key={idx} className="m2-faq-card" open={idx === 0}>
                    <summary>{locale === "en-US" ? faq.questionEn : faq.questionZh}</summary>
                    <p>{locale === "en-US" ? faq.answerEn : faq.answerZh}</p>
                  </details>
                ))}
              </div>
            </section>
          </main>

          <JsonLd id={`jsonld-dupe-${spu.spuId}`} data={schemas} />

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
