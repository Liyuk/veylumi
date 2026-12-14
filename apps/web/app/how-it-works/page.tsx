"use client";

import { useState } from "react";
import { Theme } from "@radix-ui/themes";
import { ArrowRightIcon, CameraIcon, CheckCircledIcon, CrossCircledIcon, LockClosedIcon } from "@radix-ui/react-icons";
import { generateCompleteLook } from "../../../../packages/domain";
import { products } from "../catalog-data";
import { I18nProvider } from "../i18n";
import { appHref, BRAND_VISUALS, publicAssetUrl, SAMPLE_PERSONAS } from "../lib/assets";
import { buildCollectionPageJsonLd } from "../lib/seo";
import { useVeylumiStore } from "../lib/use-veylumi-store";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { AuthModal } from "../components/AuthModal";
import { JsonLd } from "../components/JsonLd";

const GUIDE_SCHEMA = buildCollectionPageJsonLd({
  path: "/how-it-works",
  name: "How Veylumi 1-Photo CIELAB Calibration Works",
  description:
    "How one sunlit window photo maps facial undertone, contrast, and 80% beauty + 20% face-framing harmony locally in the browser.",
  breadcrumbs: [
    { name: "首页", path: "/" },
    { name: "一图上手", path: "/how-it-works" },
  ],
});

export default function HowItWorksPage() {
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

  const [authOpen, setAuthOpen] = useState(false);
  const [selectedPersonaId, setSelectedPersonaId] = useState(SAMPLE_PERSONAS[0].id);

  const activePersona =
    SAMPLE_PERSONAS.find((p) => p.id === selectedPersonaId) ?? SAMPLE_PERSONAS[0];

  const sampleLook = generateCompleteLook({
    id: `guide_preview_${activePersona.id}_${market}`,
    styleDNA: {
      ...db.styleDNA,
      undertone: activePersona.undertone,
      skinProfile: activePersona.skinProfile,
      shadeDepth: activePersona.shadeDepth,
      styleAnchor: activePersona.styleAnchor,
      defaultTopColor: activePersona.topColorId,
      market,
    },
    occasion: "quick-commute",
    season: "spring-summer",
    styleAnchor: activePersona.styleAnchor,
    topColorId: activePersona.topColorId,
    allSkus: products,
    locale,
  });

  const pick = (zh: string, en: string) => (locale === "en-US" ? en : zh);

  return (
    <Theme appearance="light" accentColor="pink" grayColor="slate" radius="large">
      <I18nProvider locale={locale}>
        <div className="m2-site-shell">
          <SiteHeader
            activeRoute="how-it-works"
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
              <span>{t("nav.howItWorks")}</span>
            </nav>

            <section className="m2-page-hero">
              <div>
                <span className="v2-eyebrow">1-PHOTO WORKFLOW GUIDE</span>
                <h1>{t("guide.title")}</h1>
                <p>{t("guide.sub")}</p>
                <div className="m2-hero-cta-row" style={{ marginTop: 14 }}>
                  <a href={appHref("/studio?mode=upload")} className="v2-btn-primary">
                    <CameraIcon />
                    <span>{t("landing.ctaUpload")}</span>
                  </a>
                  <a href={appHref("/studio?mode=persona")} className="v2-btn-secondary">
                    <span>{t("landing.tryPersonaCta")}</span>
                    <ArrowRightIcon />
                  </a>
                </div>
              </div>
              <img
                src={publicAssetUrl(BRAND_VISUALS.guideOnePhoto)}
                alt="Natural light selfie and shade swatches setup"
                className="m2-page-hero-img"
              />
            </section>

            <section className="m2-checklist-grid">
              <div className="m2-checklist-card is-good">
                <h3>
                  <CheckCircledIcon style={{ marginRight: 6, color: "#2d6a4f" }} />
                  {t("guide.checklistGoodTitle")}
                </h3>
                <ul>
                  <li>
                    {pick(
                      "面向自然光窗边（阴天散射光更准），正面露出脸颊与脖颈交界。",
                      "Face a bright natural window (indirect daylight is ideal), showing both cheek and neck.",
                    )}
                  </li>
                  <li>
                    {pick(
                      "素颜或仅薄涂无润色防晒，关闭美颜滤镜和暖黄台灯补光。",
                      "Bare skin or untinted SPF with beauty filters and warm indoor lamps turned off.",
                    )}
                  </li>
                  <li>
                    {pick(
                      "可顺带穿上你常穿色调的上衣（如燕麦白、黑或藏青）看领口协调效果。",
                      "Wear a typical top tone you reach for daily to preview collar color balance.",
                    )}
                  </li>
                </ul>
              </div>

              <div className="m2-checklist-card">
                <h3>
                  <CrossCircledIcon style={{ marginRight: 6, color: "#9e2a2b" }} />
                  {t("guide.checklistAvoidTitle")}
                </h3>
                <ul>
                  <li>
                    {pick(
                      "逆光剪影或卫生间顶光，容易把偏中性肤色调偏成暗沉冷灰。",
                      "Strong backlighting or overhead bathroom bulbs that skew true undertone.",
                    )}
                  </li>
                  <li>
                    {pick(
                      "重度美颜磨皮/网红滤镜，会让系统误判你的明度与红血丝。",
                      "Heavy skin-smoothing or color-grading filters that mask natural chroma.",
                    )}
                  </li>
                  <li>
                    {pick(
                      "大浓妆状态（若只校准已有色号，直接免拍照进入工作台或 10 秒 Findation 校准更快）。",
                      "Full-glam foundation on — skip the selfie and use quick Findation anchor calibration instead.",
                    )}
                  </li>
                </ul>
              </div>
            </section>

            <section className="m2-section">
              <div className="m2-section-head">
                <div>
                  <h2>{t("guide.personaPreviewTitle")}</h2>
                  <p>
                    {pick(
                      "点击不同模特示例，立即观察不同底调下系统生成的色板、五金与妆面重点差异。",
                      "Switch personas below to see how undertone and contrast dynamically tune every recommendation.",
                    )}
                  </p>
                </div>
              </div>

              <div className="v2-persona-grid">
                {SAMPLE_PERSONAS.map((persona) => (
                  <button
                    key={persona.id}
                    type="button"
                    className={`v2-persona-card ${selectedPersonaId === persona.id ? "is-active" : ""}`}
                    onClick={() => setSelectedPersonaId(persona.id)}
                  >
                    <img
                      src={publicAssetUrl(persona.imagePath)}
                      alt={persona.name}
                      className="v2-persona-thumb"
                    />
                    <div>
                      <strong>{persona.name}</strong>
                      <small>{locale === "en-US" ? persona.summaryEn : persona.summaryZh}</small>
                    </div>
                  </button>
                ))}
              </div>

              <div className="v2-panel-card">
                <div className="v2-moodboard-head">
                  <div>
                    <span className="v2-eyebrow">{sampleLook.harmonyPalette.seasonName}</span>
                    <h3 style={{ margin: "4px 0" }}>{sampleLook.title}</h3>
                    <p className="v2-hint-text">{sampleLook.observation.skinObservation.summary}</p>
                  </div>
                  <div className="v2-palette-dots">
                    {sampleLook.harmonyPalette.makeupColors.map((hex) => (
                      <span key={hex} className="v2-harmony-dot" style={{ backgroundColor: hex }} />
                    ))}
                  </div>
                </div>
                <div className="v2-ff-top-note">
                  <span
                    className="v2-drape-swatch"
                    style={{ backgroundColor: sampleLook.faceFraming.topColorHex }}
                  />
                  <p>
                    <strong>{sampleLook.faceFraming.metalLabel}: </strong>
                    {sampleLook.faceFraming.makeupAdjustment}
                  </p>
                </div>
                <div className="m2-walkthrough-actions">
                  <a href={appHref(`/looks/${activePersona.styleAnchor}`)} className="v2-btn-secondary">
                    <span>{pick("查看这套妆风的 L3 完整教程页", "View Full Style Lookbook Page")}</span>
                    <ArrowRightIcon />
                  </a>
                  <a href={appHref("/privacy")} className="v2-btn-ghost">
                    <LockClosedIcon />
                    <span>{t("privacy.noOriginalSaved")}</span>
                  </a>
                </div>
              </div>
            </section>

            <section className="m2-section">
              <div className="m2-section-head">
                <div>
                  <h2>{t("guide.fiveZoneTitle")}</h2>
                  <p>{t("guide.fiveZoneSubtitle")}</p>
                </div>
                <a href={appHref("/tutorials")} className="v2-btn-primary">
                  <span>{t("guide.openTutorialsBtn")}</span>
                  <ArrowRightIcon />
                </a>
              </div>
            </section>

            <section className="m2-cta-banner">
              <div>
                <h2>{t("guide.balanceTitle")}</h2>
                <p>
                  {pick(
                    "先完成 5 区光照读数和眼脸局部手法匹配，再用 80% 真实在售彩妆 + 20% 领口耳饰协调把预算花在刀刃上。",
                    "Start with 5-zone light diagnosis and localized technique lessons, then finish with 80% verified shades + 20% collar harmony.",
                  )}
                </p>
              </div>
              <a href={appHref("/studio")} className="v2-btn-primary">
                <span>{t("nav.studio")}</span>
                <ArrowRightIcon />
              </a>
            </section>
          </main>

          <JsonLd id="jsonld-how-it-works" data={GUIDE_SCHEMA} />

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
