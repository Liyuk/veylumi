"use client";

import { useState } from "react";
import { Theme } from "@radix-ui/themes";
import type { CatalogSku } from "../../../../packages/domain";
import { healthReport, products } from "../catalog-data";
import { I18nProvider } from "../i18n";
import { appHref, BRAND_VISUALS, publicAssetUrl } from "../lib/assets";
import { buildCollectionPageJsonLd } from "../lib/seo";
import { useVeylumiStore } from "../lib/use-veylumi-store";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { AuthModal } from "../components/AuthModal";
import { JsonLd } from "../components/JsonLd";
import { ProductDetailDrawer } from "../components/ProductDetailDrawer";
import { CatalogView, type CatalogSubTab } from "../features/catalog/CatalogView";

const CATALOG_SCHEMA = buildCollectionPageJsonLd({
  path: "/catalog",
  name: `Veylumi Verified Dual-Market Catalog (${healthReport.totalSpus} SPUs / ${healthReport.totalSkus} Shades)`,
  description: `Browse ${healthReport.totalSpus} verified beauty and face-framing SPUs and ${healthReport.totalSkus} shades across CN and US official channels with CIELAB coordinates and ΔE dupe links.`,
  breadcrumbs: [
    { name: "首页", path: "/" },
    { name: "产品库", path: "/catalog" },
  ],
});

export function CatalogPageClient() {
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

  const [subTab, setSubTab] = useState<CatalogSubTab>("beauty");
  const [refSkuId, setRefSkuId] = useState(1);
  const [localDupesOnly, setLocalDupesOnly] = useState(false);
  const [compareLeftId, setCompareLeftId] = useState(1);
  const [compareRightId, setCompareRightId] = useState(8);
  const [selectedSku, setSelectedSku] = useState<CatalogSku | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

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
              <span>{t("nav.catalogPublic")}</span>
            </nav>

            <section className="m2-page-hero">
              <div>
                <span className="v2-eyebrow">VERIFIED DUAL-MARKET SPUS · CN &amp; US</span>
                <h1>{t("catalog.title")}</h1>
                <p>{t("catalog.subtitle")}</p>
                <div className="m2-hero-cta-row">
                  <a href={appHref("/dupes")} className="v2-btn-secondary">
                    <span>{t("dupes.hubBreadcrumb")}</span>
                  </a>
                </div>
              </div>
              <img
                src={publicAssetUrl(BRAND_VISUALS.heroStillLife)}
                alt="Curated sunlit beauty flatlay"
                className="m2-page-hero-img"
              />
            </section>

            <CatalogView
              db={db}
              hideHeader
              activeSubTab={subTab}
              onChangeSubTab={setSubTab}
              refSkuId={refSkuId}
              onChangeRefSkuId={setRefSkuId}
              localDupesOnly={localDupesOnly}
              onChangeLocalDupesOnly={setLocalDupesOnly}
              compareLeftId={compareLeftId}
              onChangeCompareLeftId={setCompareLeftId}
              compareRightId={compareRightId}
              onChangeCompareRightId={setCompareRightId}
              onSelectSku={setSelectedSku}
              onToggleSave={(id) => void dispatchOp({ operation: "toggleSavedProduct", productId: id })}
              onToggleVanity={(id) => void dispatchOp({ operation: "toggleOwnedProduct", productId: id })}
              onFindLocalDupe={(sku) => {
                setRefSkuId(sku.id);
                setLocalDupesOnly(true);
                setSubTab("shade-lab");
              }}
            />
          </main>

          <JsonLd id="jsonld-catalog" data={CATALOG_SCHEMA} />

          <SiteFooter />

          <ProductDetailDrawer
            sku={selectedSku}
            styleDNA={db.styleDNA}
            market={market}
            vanityItems={db.vanityItems}
            savedProductIds={db.savedProductIds}
            feedback={db.feedback}
            onClose={() => setSelectedSku(null)}
            onSwitchSku={setSelectedSku}
            onToggleSave={(id) => void dispatchOp({ operation: "toggleSavedProduct", productId: id })}
            onSetVanityStatus={(productId, status) =>
              void dispatchOp({ operation: "setVanityItem", productId, status })
            }
            onCompareShade={(sku) => {
              setCompareLeftId(sku.id);
              setSubTab("shade-lab");
            }}
            onBuildLookWithSku={(sku) => {
              window.location.href = appHref(`/studio?anchor=${sku.id}`);
            }}
          />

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
