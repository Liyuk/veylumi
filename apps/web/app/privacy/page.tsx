"use client";

import { useState } from "react";
import { Theme } from "@radix-ui/themes";
import { ArrowRightIcon, LockClosedIcon, TrashIcon } from "@radix-ui/react-icons";
import { products } from "../catalog-data";
import { I18nProvider } from "../i18n";
import { appHref } from "../lib/assets";
import { buildCollectionPageJsonLd } from "../lib/seo";
import { useVeylumiStore } from "../lib/use-veylumi-store";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { AuthModal } from "../components/AuthModal";
import { JsonLd } from "../components/JsonLd";

const PRIVACY_SCHEMA = buildCollectionPageJsonLd({
  path: "/privacy",
  name: "Veylumi Privacy, Local Compute & Anti-Hallucination Whitepaper",
  description:
    "In-memory canvas skin tone extraction, optional 3-day local thumbnail retention, tab-scoped BYOK keys, and strict catalog grounding.",
  breadcrumbs: [
    { name: "首页", path: "/" },
    { name: "隐私白皮书", path: "/privacy" },
  ],
});

export default function PrivacyPage() {
  const {
    db,
    locale,
    market,
    t,
    toastMessage,
    showToast,
    dispatchOp,
    setLanguage,
    setMarket,
    signInDemo,
    signOutDemo,
    completeCalibration,
  } = useVeylumiStore();

  const [authOpen, setAuthOpen] = useState(false);
  const pick = (zh: string, en: string) => (locale === "en-US" ? en : zh);
  const activeThumbs = db.photos.filter((p) => p.retention === "3d" && p.deletedAt === null).length;

  return (
    <Theme appearance="light" accentColor="pink" grayColor="slate" radius="large">
      <I18nProvider locale={locale}>
        <div className="m2-site-shell">
          <SiteHeader
            activeRoute="privacy"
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
              <span>{t("nav.privacy")}</span>
            </nav>

            <section className="m2-cta-banner">
              <div>
                <span className="v2-eyebrow">TRUST &amp; ANTI-HALLUCINATION</span>
                <h1>{t("privacyPage.title")}</h1>
                <p>{t("privacyPage.sub")}</p>
              </div>
              <div className="v2-pill-row">
                <span className="v2-privacy-pill">
                  <LockClosedIcon />
                  <span>
                    {activeThumbs > 0
                      ? t("privacy.pillAutoPurge")
                      : t("privacy.pillSafe")}
                  </span>
                </span>
              </div>
            </section>

            <section className="m2-privacy-grid">
              <article className="m2-privacy-step-card">
                <h3>{t("privacyPage.flowLocalTitle")}</h3>
                <p>{t("privacyPage.flowLocalDesc")}</p>
              </article>

              <article className="m2-privacy-step-card">
                <h3>{t("privacyPage.flowRetentionTitle")}</h3>
                <p>{t("privacyPage.flowRetentionDesc")}</p>
              </article>

              <article className="m2-privacy-step-card">
                <h3>{t("privacyPage.flowByokTitle")}</h3>
                <p>{t("privacyPage.flowByokDesc")}</p>
              </article>

              <article className="m2-privacy-step-card">
                <h3>{t("privacyPage.flowCatalogTitle")}</h3>
                <p>{t("privacyPage.flowCatalogDesc")}</p>
              </article>
            </section>

            <section className="v2-panel-card">
              <div className="v2-privacy-banner">
                <LockClosedIcon />
                <div>
                  <h3>{t("privacy.auditTitle")}</h3>
                  <p>
                    {pick(
                      `当前本地照片审计记录：${db.photos.length} 条；活跃 3 天缩略图：${activeThumbs} 张。`,
                      `Photo audit logs: ${db.photos.length}; Active 3-day local thumbnails: ${activeThumbs}.`,
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  data-clear-all-btn
                  className="v2-btn-danger"
                  onClick={() => {
                    void dispatchOp({ operation: "clearAllData" });
                    showToast(t("privacy.clearedNotice"));
                  }}
                >
                  <TrashIcon />
                  <span>{t("privacy.clearAllBtn")}</span>
                </button>
              </div>

              <div className="m2-hero-cta-row">
                <a href={appHref("/workspace?tab=me&sub=privacy")} className="v2-btn-primary">
                  <span>{pick("前往我的空间查看完整审计账本", "Open Full Audit Ledger in My Space")}</span>
                  <ArrowRightIcon />
                </a>
                <a href={appHref("/studio")} className="v2-btn-secondary">
                  <span>{t("nav.studio")}</span>
                </a>
              </div>
            </section>
          </main>

          <JsonLd id="jsonld-privacy" data={PRIVACY_SCHEMA} />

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
