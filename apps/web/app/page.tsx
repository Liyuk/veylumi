"use client";

import { useState } from "react";
import { Theme } from "@radix-ui/themes";
import type { CatalogSku } from "../../../packages/domain";
import { products } from "./catalog-data";
import { I18nProvider } from "./i18n";
import { appHref } from "./lib/assets";
import { useVeylumiStore } from "./lib/use-veylumi-store";
import { SiteHeader } from "./components/SiteHeader";
import { SiteFooter } from "./components/SiteFooter";
import { AuthModal } from "./components/AuthModal";
import { ProductDetailDrawer } from "./components/ProductDetailDrawer";
import { LandingHomeView } from "./features/landing/LandingHomeView";

export default function HomePage() {
  const {
    db,
    locale,
    market,
    toastMessage,
    dispatchOp,
    setLanguage,
    setMarket,
    signInDemo,
    signOutDemo,
    completeCalibration,
  } = useVeylumiStore();

  const [selectedSku, setSelectedSku] = useState<CatalogSku | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <Theme appearance="light" accentColor="tomato" grayColor="sand" radius="medium">
      <I18nProvider locale={locale}>
        <div className="m2-site-shell">
          <SiteHeader
            activeRoute="home"
            market={market}
            onChangeMarket={setMarket}
            language={locale}
            onChangeLanguage={setLanguage}
            authenticated={db.authenticated}
            displayName={db.user.displayName}
            onOpenAuth={() => setAuthOpen(true)}
            onSignOut={() => void signOutDemo()}
          />

          <LandingHomeView
            db={db}
            onSelectSku={setSelectedSku}
            onToggleSave={(id) => void dispatchOp({ operation: "toggleSavedProduct", productId: id })}
            onToggleVanity={(id) => void dispatchOp({ operation: "toggleOwnedProduct", productId: id })}
            onOpenAuth={() => setAuthOpen(true)}
          />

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
              window.location.href = appHref(`/shade-lab?left=${sku.id}`);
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

          {toastMessage ? (
            <div className="v2-toast" role="status" aria-live="polite">
              {toastMessage}
            </div>
          ) : null}
        </div>
      </I18nProvider>
    </Theme>
  );
}
