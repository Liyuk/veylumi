"use client";

import { useMemo, useState } from "react";
import { Theme } from "@radix-ui/themes";
import { ArrowRightIcon, MagnifyingGlassIcon, MixIcon } from "@radix-ui/react-icons";
import { getOfferForMarket, type BeautyCategoryId } from "../../../../packages/domain";
import { products } from "../catalog-data";
import { I18nProvider } from "../i18n";
import { appHref, BRAND_VISUALS, publicAssetUrl } from "../lib/assets";
import {
  BEAUTY_SPUS,
  buildCollectionPageJsonLd,
  buildDupePageBundle,
  canonicalUrl,
  formatProductNameEn,
  formatProductNameZh,
} from "../lib/seo";
import { useVeylumiStore } from "../lib/use-veylumi-store";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { AuthModal } from "../components/AuthModal";
import { JsonLd } from "../components/JsonLd";
import { formatBrandName, formatBrandOrigin, ProductImage } from "../components/ui";

const BEAUTY_CATEGORIES: BeautyCategoryId[] = [
  "blush",
  "lip",
  "base",
  "eye",
  "powder",
  "concealer",
  "contour",
  "brow",
  "primer",
];

const HUB_SCHEMA = [
  ...buildCollectionPageJsonLd({
    path: "/dupes",
    name: `Veylumi ${BEAUTY_SPUS.length}-SPU Beauty Dupe Matrix Index`,
    description: `Programmatic directory of ${BEAUTY_SPUS.length} beauty lines with cross-brand CIELAB ΔE76 dupe rankings and dual-market CN/US prices.`,
    breadcrumbs: [
      { name: "首页", path: "/" },
      { name: "平替实验室", path: "/shade-lab" },
      { name: "全品牌平替索引", path: "/dupes" },
    ],
  }),
  {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${canonicalUrl("/dupes")}#spu-list`,
    numberOfItems: BEAUTY_SPUS.length,
    itemListElement: BEAUTY_SPUS.map((spu, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: `${formatProductNameZh(spu.brand, spu.nameZh)} (${formatProductNameEn(spu.brand, spu.name)})`,
      url: canonicalUrl(`/dupes/${spu.spuId}`),
    })),
  },
];

export function DupesHubClient() {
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

  const [category, setCategory] = useState<BeautyCategoryId | "all">("all");
  const [query, setQuery] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const pick = (zh: string, en: string) => (locale === "en-US" ? en : zh);

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BEAUTY_SPUS.filter((spu) => category === "all" || spu.categoryId === category)
      .map((spu) => buildDupePageBundle(spu.spuId, undefined, false, market, locale))
      .filter((bundle): bundle is NonNullable<typeof bundle> => Boolean(bundle))
      .filter((bundle) => {
        if (!q) return true;
        const haystack = [
          bundle.spu.brand,
          bundle.spu.name,
          bundle.spu.nameZh,
          bundle.activeSku.shade,
          bundle.activeSku.shadeZh,
          ...bundle.siblings.map((s) => `${s.shade} ${s.shadeZh}`),
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      });
  }, [category, query, market, locale]);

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
              <a href={appHref("/shade-lab")}>{t("nav.shadeLab")}</a>
              <span>/</span>
              <span>{t("dupes.hubBreadcrumb")}</span>
            </nav>

            <section className="m2-page-hero">
              <div>
                <span className="v2-eyebrow">{t("dupes.hubEyebrow", { count: BEAUTY_SPUS.length })}</span>
                <h1>{t("dupes.hubTitle")}</h1>
                <p>{t("dupes.hubSubtitle")}</p>
                <div className="m2-hero-cta-row">
                  <a href={appHref("/shade-lab")} className="v2-btn-secondary">
                    <MixIcon />
                    <span>{t("nav.shadeLab")}</span>
                  </a>
                  <a href={appHref("/catalog")} className="v2-btn-ghost">
                    <span>{t("nav.catalogPublic")}</span>
                  </a>
                </div>
              </div>
              <img
                src={publicAssetUrl(BRAND_VISUALS.heroSwatches)}
                alt="Curated beauty swatches for cross-brand dupe comparison"
                className="m2-page-hero-img"
              />
            </section>

            <section className="v2-panel-card">
              <div className="m2-dupe-hub-toolbar">
                <div className="v2-pill-row">
                  <button
                    type="button"
                    className={`v2-pill-btn ${category === "all" ? "is-active" : ""}`}
                    onClick={() => setCategory("all")}
                  >
                    {t("dupes.filterAll", { count: BEAUTY_SPUS.length })}
                  </button>
                  {BEAUTY_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`v2-pill-btn ${category === cat ? "is-active" : ""}`}
                      onClick={() => setCategory(cat)}
                    >
                      {t(`category.${cat}`)}
                    </button>
                  ))}
                </div>

                <label className="m2-search-box">
                  <MagnifyingGlassIcon />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("dupes.searchPlaceholder")}
                  />
                </label>
              </div>
            </section>

            <section className="m2-section">
              <div className="m2-dupe-hub-grid">
                {entries.map(({ spu, siblings, activeSku, bestMatch, bestLocalMatch }) => {
                  const refOffer = getOfferForMarket(activeSku, market);
                  return (
                    <article key={spu.spuId} className="m2-dupe-hub-card">
                      <div className="m2-dupe-hub-top">
                        <ProductImage
                          src={spu.imageUrl ?? activeSku.imageUrl}
                          alt={`${formatBrandName(spu.brand, locale)} ${spu.name}`}
                          fallbackColor={activeSku.color}
                          label={activeSku.shade}
                          className="m2-dupe-hub-thumb"
                        />
                        <div>
                          <small>
                            {formatBrandName(spu.brand, locale)} · {formatBrandOrigin(spu.brandOrigin, locale)} ·{" "}
                            {t(`category.${spu.categoryId}`)}
                          </small>
                          <h2>{locale === "en-US" ? spu.name : spu.nameZh}</h2>
                          <div className="v2-num" style={{ fontSize: 12, color: "#646b7c" }}>
                            <span
                              className="v2-swatch-mini"
                              style={{ backgroundColor: activeSku.color, marginRight: 6 }}
                            />
                            {locale === "en-US" ? activeSku.shade : activeSku.shadeZh || activeSku.shade} ·{" "}
                            {pick(`${siblings.length} 个色号`, `${siblings.length} shades`)} ·{" "}
                            {locale === "en-US"
                              ? refOffer.priceDisplay.replace(/·\s*约\s*¥/g, "· ~¥")
                              : refOffer.priceDisplay}
                          </div>
                        </div>
                      </div>

                      {bestMatch ? (
                        <div className="m2-dupe-highlight-box">
                          <div className="m2-dupe-badge-row v2-num">
                            <span className="v2-tag-chip">
                              {t("dupes.bestMatchBadge", { score: bestMatch.similarityScore })}
                            </span>
                            <span className="v2-tag-chip">
                              {t("drawer.deltaE", { value: bestMatch.deltaE.toFixed(1) })}
                            </span>
                            {bestLocalMatch?.priceSavingsPercent && bestLocalMatch.priceSavingsPercent > 0 ? (
                              <span className="v2-save-badge">
                                {t("dupes.localSavingsBadge", { pct: bestLocalMatch.priceSavingsPercent })}
                              </span>
                            ) : null}
                          </div>
                          <p>
                            <span
                              className="v2-swatch-mini"
                              style={{ backgroundColor: bestMatch.sku.color, marginRight: 6 }}
                            />
                            <strong>
                              {locale === "en-US"
                                ? formatProductNameEn(bestMatch.sku.brand, bestMatch.sku.name)
                                : formatProductNameZh(bestMatch.sku.brand, bestMatch.sku.nameZh)}
                            </strong>{" "}
                            · {locale === "en-US" ? bestMatch.sku.shade : bestMatch.sku.shadeZh || bestMatch.sku.shade}
                          </p>
                        </div>
                      ) : null}

                      <div className="m2-dupe-hub-actions">
                        <a href={appHref(`/dupes/${spu.spuId}`)} className="v2-btn-primary">
                          <span>{t("dupes.openDupeGuide")}</span>
                          <ArrowRightIcon />
                        </a>
                        <a href={appHref(`/catalog/${spu.spuId}`)} className="v2-btn-ghost">
                          {t("dupes.openCatalogSpu")}
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </main>

          <JsonLd id="jsonld-dupes-hub" data={HUB_SCHEMA} />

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
