"use client";

import { useMemo, useState } from "react";
import { Theme } from "@radix-ui/themes";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircledIcon,
  ExclamationTriangleIcon,
  ExternalLinkIcon,
  LayersIcon,
  PlayIcon,
  MagicWandIcon,
} from "@radix-ui/react-icons";
import {
  evaluateSkuSuitability,
  formatMarketPrice,
  normalizeFeatureProfile,
  type CatalogSku,
  type CurriculumLesson,
} from "../../../../../packages/domain";
import {
  creatorRoster,
  curriculumLessons,
  lessonById,
  products,
  skuById,
} from "../../catalog-data";
import { I18nProvider } from "../../i18n";
import { appHref } from "../../lib/assets";
import { buildTutorialLessonSeoBundle } from "../../lib/seo";
import { useVeylumiStore } from "../../lib/use-veylumi-store";
import { SiteHeader } from "../../components/SiteHeader";
import { SiteFooter } from "../../components/SiteFooter";
import { AuthModal } from "../../components/AuthModal";
import { JsonLd } from "../../components/JsonLd";
import { ProductDetailDrawer } from "../../components/ProductDetailDrawer";
import { formatBrandName, ProductImage, SuitabilityBadge } from "../../components/ui";

const CREATOR_BY_ID = new Map(creatorRoster.map((c) => [c.id, c]));

function LessonZoneSvg({ zone, featureKey }: { zone: string; featureKey: string }) {
  const isEye = zone === "eye";
  const isBrow = zone === "brow";
  const isCheek = zone === "cheek";
  const isLip = zone === "lip";
  const highlight = "#D67393";
  const soft = "#F3E5EC";

  return (
    <svg
      viewBox="0 0 240 220"
      className="m2-lesson-zone-svg"
      role="img"
      aria-label={`${zone} placement diagram for ${featureKey}`}
    >
      <rect width="240" height="220" rx="18" fill="#FAF7FA" stroke="#E4DCE8" />
      <path
        d="M120 26c-38 0-60 32-60 76 0 54 27 88 60 88s60-34 60-88c0-44-22-76-60-76Z"
        fill="#FFFBF9"
        stroke="#A4868E"
        strokeWidth="2.2"
      />
      {/* Brows */}
      <path
        d="M84 82c12-7 22-7 30-3M126 79c8-4 18-4 30 3"
        fill="none"
        stroke={isBrow ? highlight : "#6A545B"}
        strokeWidth={isBrow ? "4.5" : "2.8"}
        strokeLinecap="round"
      />
      {/* Eyes + lids */}
      <ellipse
        cx="97"
        cy="98"
        rx="15"
        ry="7"
        fill={isEye ? soft : "none"}
        stroke={isEye ? highlight : "#7D686F"}
        strokeWidth={isEye ? "2.8" : "1.8"}
      />
      <ellipse
        cx="143"
        cy="98"
        rx="15"
        ry="7"
        fill={isEye ? soft : "none"}
        stroke={isEye ? highlight : "#7D686F"}
        strokeWidth={isEye ? "2.8" : "1.8"}
      />
      {/* Under-eye / concealer highlight */}
      {zone === "concealer" || zone === "base" ? (
        <>
          <path d="M84 114c10 4 20 3 26-2" stroke={highlight} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M130 112c6 5 16 6 26 2" stroke={highlight} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      ) : null}
      {/* Cheeks */}
      <ellipse
        cx="84"
        cy="126"
        rx="16"
        ry="10"
        fill={isCheek ? highlight : "#E8A6B8"}
        opacity={isCheek ? 0.45 : 0.14}
      />
      <ellipse
        cx="156"
        cy="126"
        rx="16"
        ry="10"
        fill={isCheek ? highlight : "#E8A6B8"}
        opacity={isCheek ? 0.45 : 0.14}
      />
      {/* Lips */}
      <path
        d="M102 152c12 7 24 7 36 0"
        fill="none"
        stroke={isLip ? highlight : "#A56B77"}
        strokeWidth={isLip ? "5.2" : "3"}
        strokeLinecap="round"
      />
      <text x="120" y="206" textAnchor="middle" fontSize="11" fill="#5D5163" fontWeight="600">
        {zone.toUpperCase()} · {featureKey}
      </text>
    </svg>
  );
}

export function TutorialLessonClient({ lessonId }: { lessonId: string }) {
  const {
    db,
    locale,
    market,
    t,
    toastMessage,
    dispatchOp,
    showToast,
    setLanguage,
    setMarket,
    signInDemo,
    signOutDemo,
    completeCalibration,
  } = useVeylumiStore();

  const [authOpen, setAuthOpen] = useState(false);
  const [selectedSku, setSelectedSku] = useState<CatalogSku | null>(null);
  const pick = (zh: string, en: string) => (locale === "en-US" ? en : zh);

  const lesson: CurriculumLesson = lessonById.get(lessonId) ?? curriculumLessons[0];
  const seoBundle = useMemo(() => buildTutorialLessonSeoBundle(lesson.id), [lesson.id]);

  const featureProfile = normalizeFeatureProfile(db.styleDNA.featureProfile);
  const defaultAdaptationKey = useMemo(() => {
    const activeSet = new Set<string>([
      featureProfile.eyeType,
      featureProfile.faceProportion,
      featureProfile.browDensity,
      featureProfile.lipProfile,
      featureProfile.contrastLevel,
      db.styleDNA.skinProfile === "dry" ? "dry-skin" : "oily-skin",
    ]);
    return (
      lesson.zoneAdaptations.find((a) => activeSet.has(a.featureKey))?.featureKey ??
      lesson.zoneAdaptations[0]?.featureKey ??
      ""
    );
  }, [db.styleDNA.skinProfile, featureProfile, lesson.zoneAdaptations]);

  const [selectedFeatureKey, setSelectedFeatureKey] = useState<string>(defaultAdaptationKey);
  const activeAdaptation =
    lesson.zoneAdaptations.find((a) => a.featureKey === selectedFeatureKey) ??
    lesson.zoneAdaptations[0];

  const ownedSet = useMemo(() => {
    const set = new Set<number>(db.ownedProductIds);
    for (const [id, status] of Object.entries(db.vanityItems)) {
      if (status === "owned" || status === "holy-grail") set.add(Number(id));
    }
    return set;
  }, [db.ownedProductIds, db.vanityItems]);

  const vanityFirstSkus = useMemo(() => {
    const skus = lesson.recommendedProductIds
      .map((id) => skuById.get(id))
      .filter((s): s is CatalogSku => Boolean(s));

    return [...skus].sort((a, b) => {
      const aOwned = ownedSet.has(a.id) ? 1 : 0;
      const bOwned = ownedSet.has(b.id) ? 1 : 0;
      if (bOwned !== aOwned) return bOwned - aOwned;
      const aSuit = evaluateSkuSuitability(a, db.styleDNA, db.vanityItems, db.feedback, products, locale).score;
      const bSuit = evaluateSkuSuitability(b, db.styleDNA, db.vanityItems, db.feedback, products, locale).score;
      return bSuit - aSuit;
    });
  }, [db.feedback, db.styleDNA, db.vanityItems, lesson.recommendedProductIds, locale, ownedSet]);

  const siblingLessons = useMemo(() => {
    const idx = curriculumLessons.findIndex((item) => item.id === lesson.id);
    return {
      prev: idx > 0 ? curriculumLessons[idx - 1] : null,
      next: idx >= 0 && idx < curriculumLessons.length - 1 ? curriculumLessons[idx + 1] : null,
    };
  }, [lesson.id]);

  const formatPlatform = (platform: string) => {
    if (locale === "en-US") {
      if (platform === "B站") return "Bilibili";
      if (platform === "小红书") return "Xiaohongshu";
    }
    return platform;
  };

  return (
    <Theme appearance="light" accentColor="crimson" grayColor="slate" radius="large">
      <I18nProvider locale={locale}>
        <div className="m2-page" data-tutorial-lesson={lesson.id}>
          <SiteHeader
            activeRoute="tutorials"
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
            <section className="m2-section m2-lesson-hero">
              <a href={appHref("/tutorials")} className="m2-back-link">
                <ArrowLeftIcon />
                <span>{t("lesson.backToHub")}</span>
              </a>

              <div className="m2-tut-lesson-top" style={{ marginTop: 14 }}>
                <span className="m2-eyebrow">
                  LESSON 0{lesson.order} · {lesson.zone.toUpperCase()}
                </span>
                <span className="v2-pill v2-num">
                  {t("tutorials.lessonMinutes", { minutes: lesson.durationMinutes })}
                </span>
              </div>

              <h1>{pick(lesson.titleZh, lesson.titleEn)}</h1>
              <p className="m2-sub">{pick(lesson.summaryZh, lesson.summaryEn)}</p>

              <div className="m2-lesson-tools-box">
                <strong>{t("lesson.toolsHeading")}:</strong>
                <div className="m2-pill-row">
                  {(locale === "en-US" ? lesson.toolsEn : lesson.toolsZh).map((tool, i) => (
                    <span key={i} className="v2-tag-chip">
                      {tool}
                    </span>
                  ))}
                </div>
              </div>

              <div className="m2-hero-ctas" style={{ marginTop: 18 }}>
                <a href={appHref("/studio")} className="v2-btn-primary">
                  <MagicWandIcon />
                  <span>{t("lesson.tryStudioBtn")}</span>
                </a>
              </div>
            </section>

            {/* Step-by-Step Technique Breakdown */}
            <section className="m2-section" data-lesson-steps>
              <h2>{t("lesson.stepsHeading")}</h2>
              <div className="m2-lesson-steps-grid">
                {lesson.steps.map((step, idx) => (
                  <article key={idx} className="m2-lesson-step-card">
                    <div className="m2-lesson-step-head">
                      <span className="v2-step-num v2-num">STEP 0{idx + 1}</span>
                      <span className="v2-tag-chip">{pick(step.amountZh, step.amountEn)}</span>
                    </div>
                    <h3>{pick(step.titleZh, step.titleEn)}</h3>
                    <p>{pick(step.techniqueZh, step.techniqueEn)}</p>
                  </article>
                ))}
              </div>
            </section>

            {/* Interactive Local Feature Adaptations */}
            <section className="m2-section m2-adaptations-panel" data-zone-adaptations>
              <div className="m2-adaptations-copy">
                <h2>{t("lesson.adaptationsHeading")}</h2>
                <p className="m2-sub">{t("lesson.adaptationsSubtitle")}</p>

                <div className="m2-pill-row" role="group" aria-label={t("lesson.adaptationsHeading")}>
                  {lesson.zoneAdaptations.map((adapt) => (
                    <button
                      key={adapt.featureKey}
                      type="button"
                      data-adaptation-tab={adapt.featureKey}
                      aria-pressed={activeAdaptation?.featureKey === adapt.featureKey}
                      className={`v2-filter-pill ${activeAdaptation?.featureKey === adapt.featureKey ? "is-active" : ""}`}
                      onClick={() => setSelectedFeatureKey(adapt.featureKey)}
                    >
                      {pick(adapt.labelZh, adapt.labelEn)}
                    </button>
                  ))}
                </div>

                {activeAdaptation ? (
                  <div className="m2-adaptation-detail">
                    <h3>{pick(activeAdaptation.labelZh, activeAdaptation.labelEn)}</h3>
                    <p className="m2-adaptation-place">
                      <CheckCircledIcon />
                      <span>{pick(activeAdaptation.placementZh, activeAdaptation.placementEn)}</span>
                    </p>
                    <p className="m2-adaptation-avoid">
                      <ExclamationTriangleIcon />
                      <span>
                        <strong>{t("lesson.avoidLabel")}</strong>{" "}
                        {pick(activeAdaptation.avoidZh, activeAdaptation.avoidEn)}
                      </span>
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="m2-adaptations-visual">
                <LessonZoneSvg
                  zone={lesson.zone}
                  featureKey={activeAdaptation?.featureKey ?? "oval"}
                />
              </div>
            </section>

            {/* Common Mistakes & Immediate Rescue */}
            <section className="m2-section" data-lesson-mistakes>
              <h2>{t("lesson.mistakesHeading")}</h2>
              <div className="m2-mistakes-grid">
                {lesson.commonMistakes.map((mistake, idx) => (
                  <article key={idx} className="m2-mistake-card">
                    <h3>{pick(mistake.symptomZh, mistake.symptomEn)}</h3>
                    <p className="m2-mistake-why">{pick(mistake.whyZh, mistake.whyEn)}</p>
                    <div className="m2-mistake-rescue">
                      <strong>{t("lesson.rescueLabel")}</strong>{" "}
                      <span>{pick(mistake.rescueFixZh, mistake.rescueFixEn)}</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Creator Walkthrough Playlist */}
            <section className="m2-section" data-lesson-videos>
              <h2>{t("lesson.videosHeading")}</h2>
              <div className="m2-creator-videos-grid">
                {lesson.creatorVideos.map((video) => {
                  const creator = CREATOR_BY_ID.get(video.creatorId);
                  return (
                    <article key={video.id} className="m2-creator-video-card">
                      <div className="m2-creator-video-head">
                        <span className="v2-tag-chip">{formatPlatform(video.platform)}</span>
                        <span className="v2-num m2-creator-time">
                          <PlayIcon /> {video.focusTimestamp} · {video.durationLabel}
                        </span>
                      </div>
                      <strong className="m2-creator-byline">
                        {creator ? pick(creator.nameZh, creator.nameEn) : video.creatorName}
                      </strong>
                      <h4>{pick(video.titleZh, video.titleEn)}</h4>
                      <p className="m2-creator-takeaway">{pick(video.takeawayZh, video.takeawayEn)}</p>
                      <div className="m2-creator-video-actions">
                        <a
                          href={video.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="v2-btn-ghost"
                        >
                          <span>{pick("去原平台看教学", "Watch Video")}</span>
                          <ExternalLinkIcon />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Vanity-First Optional Product Bridge */}
            <section className="m2-section" data-lesson-products>
              <div className="m2-section-head">
                <h2>{t("lesson.productsHeading")}</h2>
                <p>{t("lesson.productsSubtitle")}</p>
              </div>
              <div className="m2-lesson-products-grid">
                {vanityFirstSkus.slice(0, 6).map((sku) => {
                  const suit = evaluateSkuSuitability(
                    sku,
                    db.styleDNA,
                    db.vanityItems,
                    db.feedback,
                    products,
                    locale,
                  );
                  const isOwned = ownedSet.has(sku.id);
                  const price = formatMarketPrice(sku, market, locale);
                  return (
                    <article key={sku.id} className="m2-lesson-sku-card">
                      <div className="m2-lesson-sku-top">
                        {isOwned ? (
                          <span className="v2-owned-ready-badge" data-owned-ready>
                            <LayersIcon /> {t("studio.ownedReadyBadge")}
                          </span>
                        ) : (
                          <SuitabilityBadge verdict={suit.verdict} score={suit.score} />
                        )}
                        <span className="v2-num m2-lesson-sku-price">{price.primary}</span>
                      </div>

                      <button
                        type="button"
                        className="m2-lesson-sku-btn"
                        onClick={() => setSelectedSku(sku)}
                      >
                        <ProductImage
                          src={sku.imageUrl}
                          alt={sku.name}
                          fallbackColor={sku.color}
                          label={sku.shade}
                          className="v2-step-sku-thumb"
                        />
                        <div>
                          <small>{formatBrandName(sku.brand, locale)}</small>
                          <strong>{pick(sku.nameZh || sku.name, sku.name)}</strong>
                          <span>
                            <i className="v2-swatch-mini" style={{ backgroundColor: sku.color }} />
                            {pick(sku.shadeZh || sku.shade, sku.shade)}
                          </span>
                        </div>
                      </button>

                      <div className="m2-lesson-sku-links">
                        <a href={appHref(`/catalog/${sku.spuId}`)} className="m2-inline-lesson-link">
                          {t("product.viewDetail")}
                        </a>
                        {sku.domain === "beauty" ? (
                          <a href={appHref(`/dupes/${sku.spuId}`)} className="m2-inline-lesson-link">
                            {t("nav.dupes")}
                          </a>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Prev/Next Navigation */}
            <section className="m2-section m2-lesson-pager">
              {siblingLessons.prev ? (
                <a href={appHref(`/tutorials/${siblingLessons.prev.id}`)} className="v2-btn-ghost">
                  <ArrowLeftIcon />
                  <span>{pick(siblingLessons.prev.titleZh, siblingLessons.prev.titleEn)}</span>
                </a>
              ) : (
                <span />
              )}
              {siblingLessons.next ? (
                <a href={appHref(`/tutorials/${siblingLessons.next.id}`)} className="v2-btn-primary">
                  <span>{pick(siblingLessons.next.titleZh, siblingLessons.next.titleEn)}</span>
                  <ArrowRightIcon />
                </a>
              ) : (
                <span />
              )}
            </section>

            <section className="m2-section" data-aeo-faq>
              <h2>{pick("本课翻车快问快答", "Lesson Troubleshooting FAQ")}</h2>
              <div className="m2-faq-grid">
                {(seoBundle?.faqs ?? []).map((faq, idx) => (
                  <article key={idx} className="m2-faq-card">
                    <h3>{pick(faq.questionZh, faq.questionEn)}</h3>
                    <p>{pick(faq.answerZh, faq.answerEn)}</p>
                  </article>
                ))}
              </div>
            </section>
          </main>

          {seoBundle ? <JsonLd id={`jsonld-lesson-${lesson.id}`} data={seoBundle.schemas} /> : null}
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
            onSetVanityStatus={(id, status) =>
              void dispatchOp({ operation: "setVanityItem", productId: id, status })
            }
            onCompareShade={() => {
              showToast(pick("已前往平替实验室", "Opening Shade Lab"));
              window.location.href = appHref("/shade-lab");
            }}
            onBuildLookWithSku={() => {
              window.location.href = appHref("/studio");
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
