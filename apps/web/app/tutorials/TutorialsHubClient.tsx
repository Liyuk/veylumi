"use client";

import { useMemo, useState } from "react";
import { Theme } from "@radix-ui/themes";
import {
  ArrowRightIcon,
  CheckIcon,
  ExternalLinkIcon,
  PlayIcon,
  MagicWandIcon,
  VideoIcon,
} from "@radix-ui/react-icons";
import {
  FEATURE_LABELS,
  matchLocalTechniques,
  normalizeFeatureProfile,
  type BrowDensity,
  type ContrastLevel,
  type EyeType,
  type FaceProportion,
  type LipProfile,
  type LocalFeatureProfile,
} from "../../../../packages/domain";
import {
  creatorRoster,
  creatorVideos,
  curriculumLessons,
  curriculumStats,
  products,
} from "../catalog-data";
import { I18nProvider } from "../i18n";
import { appHref } from "../lib/assets";
import { buildTutorialsHubSeoBundle } from "../lib/seo";
import { useVeylumiStore } from "../lib/use-veylumi-store";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { AuthModal } from "../components/AuthModal";
import { JsonLd } from "../components/JsonLd";

const HUB_BUNDLE = buildTutorialsHubSeoBundle();
const CREATOR_BY_ID = new Map(creatorRoster.map((c) => [c.id, c]));
const LESSON_BY_ID = new Map(curriculumLessons.map((l) => [l.id, l]));

const ZONE_FILTERS: Array<{ id: string; labelKey: string }> = [
  { id: "all", labelKey: "tutorials.zoneAll" },
  { id: "base", labelKey: "tutorials.zoneBase" },
  { id: "concealer", labelKey: "tutorials.zoneConcealer" },
  { id: "brow", labelKey: "tutorials.zoneBrow" },
  { id: "eye", labelKey: "tutorials.zoneEye" },
  { id: "cheek", labelKey: "tutorials.zoneCheek" },
  { id: "lip", labelKey: "tutorials.zoneLip" },
];

const PLATFORM_FILTERS: Array<{ id: string; zh: string; en: string }> = [
  { id: "all", zh: "全部平台", en: "All Platforms" },
  { id: "B站", zh: "B站", en: "Bilibili" },
  { id: "小红书", zh: "小红书", en: "Xiaohongshu" },
  { id: "YouTube", zh: "YouTube", en: "YouTube" },
];

export function TutorialsHubClient() {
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
  const [zoneFilter, setZoneFilter] = useState<string>("all");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [creatorFilter, setCreatorFilter] = useState<string>("all");
  const pick = (zh: string, en: string) => (locale === "en-US" ? en : zh);

  const featureProfile = normalizeFeatureProfile(db.styleDNA.featureProfile);

  const updateFeature = (patch: Partial<LocalFeatureProfile>) => {
    const next = normalizeFeatureProfile({ ...featureProfile, ...patch });
    void dispatchOp({
      operation: "updateStyleDNA",
      styleDNA: { featureProfile: next },
    });
  };

  const rankedRecommendations = useMemo(
    () =>
      matchLocalTechniques({
        styleDNA: { ...db.styleDNA, featureProfile },
        lessons: curriculumLessons,
        zone: zoneFilter,
      }),
    [db.styleDNA, featureProfile, zoneFilter],
  );

  const filteredVideos = useMemo(() => {
    const activeTags = new Set<string>([
      featureProfile.eyeType,
      featureProfile.faceProportion,
      featureProfile.browDensity,
      featureProfile.lipProfile,
      featureProfile.contrastLevel,
      db.styleDNA.skinProfile === "dry" ? "dry-skin" : "oily-skin",
    ]);
    if (featureProfile.eyeType === "inner-double") activeTags.add("hooded");

    return creatorVideos
      .filter((video) => {
        if (platformFilter !== "all" && video.platform !== platformFilter) return false;
        if (creatorFilter !== "all" && video.creatorId !== creatorFilter) return false;
        if (zoneFilter !== "all" && video.zone !== zoneFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const scoreA = a.targetFeatures.filter((tag) => activeTags.has(tag)).length;
        const scoreB = b.targetFeatures.filter((tag) => activeTags.has(tag)).length;
        return scoreB - scoreA;
      });
  }, [creatorFilter, db.styleDNA.skinProfile, featureProfile, platformFilter, zoneFilter]);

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
        <div className="m2-page" data-tutorials-hub>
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
            <section className="m2-section m2-tutorials-hero">
              <span className="m2-eyebrow">{t("tutorials.eyebrow")}</span>
              <h1>{t("tutorials.title")}</h1>
              <p className="m2-sub">{t("tutorials.subtitle")}</p>

              <div className="m2-tutorials-stats v2-num">
                <span className="v2-pill">{curriculumStats.totalLessons} {pick("节分区结构课", "Zone Lessons")}</span>
                <span className="v2-pill">{curriculumStats.totalCreators} {pick("位核心博主", "Core Creators")}</span>
                <span className="v2-pill">{curriculumStats.totalVideos} {pick("条手法切片", "Curated Video Clips")}</span>
                <span className="v2-pill">{curriculumStats.totalAdaptations} {pick("条眼脸局部适配", "Local Feature Rules")}</span>
              </div>

              <div className="m2-hero-ctas" style={{ marginTop: 18 }}>
                <a href={appHref("/studio")} className="v2-btn-primary">
                  <MagicWandIcon />
                  <span>{t("tutorials.bridgeStudioBtn")}</span>
                </a>
                <a href={appHref("/looks/korean-soft")} className="v2-btn-ghost">
                  <span>{t("nav.looks")}</span>
                  <ArrowRightIcon />
                </a>
              </div>
            </section>

            {/* Stage 1: Interactive Local Feature Matcher */}
            <section className="m2-section m2-feature-matcher" data-feature-matcher>
              <div className="m2-feature-matcher-head">
                <div>
                  <h2>{t("tutorials.matcherTitle")}</h2>
                  <p>{t("tutorials.matcherSubtitle")}</p>
                </div>
                <button
                  type="button"
                  className="v2-btn-ghost"
                  onClick={() => {
                    updateFeature(featureProfile);
                    showToast(t("tutorials.matcherSyncedNote"));
                  }}
                >
                  <CheckIcon />
                  <span>{t("tutorials.matcherSyncBtn")}</span>
                </button>
              </div>

              <div className="m2-feature-groups">
                <div className="m2-feature-group" data-feature-group="eyeType">
                  <span>{t("features.eyeLabel")}</span>
                  <div className="m2-pill-row">
                    {(Object.keys(FEATURE_LABELS.eyeType) as EyeType[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        data-feature-opt={`eye:${key}`}
                        aria-pressed={featureProfile.eyeType === key}
                        className={`v2-filter-pill ${featureProfile.eyeType === key ? "is-active" : ""}`}
                        onClick={() => updateFeature({ eyeType: key })}
                      >
                        {pick(FEATURE_LABELS.eyeType[key].zh, FEATURE_LABELS.eyeType[key].en)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="m2-feature-group" data-feature-group="faceProportion">
                  <span>{t("features.faceLabel")}</span>
                  <div className="m2-pill-row">
                    {(Object.keys(FEATURE_LABELS.faceProportion) as FaceProportion[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        data-feature-opt={`face:${key}`}
                        aria-pressed={featureProfile.faceProportion === key}
                        className={`v2-filter-pill ${featureProfile.faceProportion === key ? "is-active" : ""}`}
                        onClick={() => updateFeature({ faceProportion: key })}
                      >
                        {pick(FEATURE_LABELS.faceProportion[key].zh, FEATURE_LABELS.faceProportion[key].en)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="m2-feature-group" data-feature-group="browDensity">
                  <span>{t("features.browLabel")}</span>
                  <div className="m2-pill-row">
                    {(Object.keys(FEATURE_LABELS.browDensity) as BrowDensity[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        data-feature-opt={`brow:${key}`}
                        aria-pressed={featureProfile.browDensity === key}
                        className={`v2-filter-pill ${featureProfile.browDensity === key ? "is-active" : ""}`}
                        onClick={() => updateFeature({ browDensity: key })}
                      >
                        {pick(FEATURE_LABELS.browDensity[key].zh, FEATURE_LABELS.browDensity[key].en)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="m2-feature-group" data-feature-group="lipProfile">
                  <span>{t("features.lipLabel")}</span>
                  <div className="m2-pill-row">
                    {(Object.keys(FEATURE_LABELS.lipProfile) as LipProfile[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        data-feature-opt={`lip:${key}`}
                        aria-pressed={featureProfile.lipProfile === key}
                        className={`v2-filter-pill ${featureProfile.lipProfile === key ? "is-active" : ""}`}
                        onClick={() => updateFeature({ lipProfile: key })}
                      >
                        {pick(FEATURE_LABELS.lipProfile[key].zh, FEATURE_LABELS.lipProfile[key].en)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="m2-feature-group" data-feature-group="contrastLevel">
                  <span>{t("features.contrastLabel")}</span>
                  <div className="m2-pill-row">
                    {(Object.keys(FEATURE_LABELS.contrastLevel) as ContrastLevel[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        data-feature-opt={`contrast:${key}`}
                        aria-pressed={featureProfile.contrastLevel === key}
                        className={`v2-filter-pill ${featureProfile.contrastLevel === key ? "is-active" : ""}`}
                        onClick={() => updateFeature({ contrastLevel: key })}
                      >
                        {pick(FEATURE_LABELS.contrastLevel[key].zh, FEATURE_LABELS.contrastLevel[key].en)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Stage 2: Ranked 8-Lesson Curriculum */}
            <section className="m2-section" data-tutorials-lessons>
              <div className="m2-zone-filter-bar" role="group" aria-label={pick("按分区分组", "Filter by Facial Zone")}>
                {ZONE_FILTERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-zone-filter={item.id}
                    className={`v2-filter-pill ${zoneFilter === item.id ? "is-active" : ""}`}
                    onClick={() => setZoneFilter(item.id)}
                  >
                    {t(item.labelKey)}
                  </button>
                ))}
              </div>

              <div className="m2-tutorials-grid">
                {rankedRecommendations.map((rec, idx) => {
                  const { lesson } = rec;
                  return (
                    <article
                      key={lesson.id}
                      className="m2-tut-lesson-card"
                      data-lesson-card={lesson.id}
                    >
                      <div className="m2-tut-lesson-top">
                        <span className="m2-tut-order v2-num">
                          #{idx + 1} · {lesson.zone.toUpperCase()}
                        </span>
                        <span className="v2-tag-chip v2-num">
                          {t("tutorials.lessonMinutes", { minutes: lesson.durationMinutes })}
                        </span>
                      </div>

                      <h3>
                        <a href={appHref(`/tutorials/${lesson.id}`)}>
                          {pick(lesson.titleZh, lesson.titleEn)}
                        </a>
                      </h3>

                      <p className="m2-tut-summary">{pick(lesson.summaryZh, lesson.summaryEn)}</p>

                      <div className="m2-tut-match-reason">
                        {pick(rec.featureMatchReasonsZh[0], rec.featureMatchReasonsEn[0])}
                      </div>

                      <div className="m2-tut-meta-row v2-num">
                        <span>{t("tutorials.lessonStepsCount", { count: lesson.steps.length })}</span>
                        <span>{t("tutorials.lessonVideosCount", { count: lesson.creatorVideos.length })}</span>
                        <span>{t("tutorials.lessonProductsCount", { count: lesson.recommendedProductIds.length })}</span>
                      </div>

                      <a href={appHref(`/tutorials/${lesson.id}`)} className="v2-btn-primary">
                        <span>{t("tutorials.lessonStartBtn")}</span>
                        <ArrowRightIcon />
                      </a>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Stage 3: Core Beauty Creator Collections */}
            <section className="m2-section" data-creator-collection>
              <div className="m2-section-head">
                <h2>{t("tutorials.collectionTitle")}</h2>
                <p>{t("tutorials.collectionSubtitle")}</p>
              </div>

              <div className="m2-creator-controls">
                <div className="m2-pill-row" role="group" aria-label={pick("平台筛选", "Filter Platform")}>
                  {PLATFORM_FILTERS.map((plat) => (
                    <button
                      key={plat.id}
                      type="button"
                      data-platform-filter={plat.id}
                      className={`v2-filter-pill ${platformFilter === plat.id ? "is-active" : ""}`}
                      onClick={() => setPlatformFilter(plat.id)}
                    >
                      {pick(plat.zh, plat.en)}
                    </button>
                  ))}
                </div>

                <div className="m2-pill-row" role="group" aria-label={pick("博主筛选", "Filter Creator")}>
                  <button
                    type="button"
                    data-creator-filter="all"
                    className={`v2-filter-pill ${creatorFilter === "all" ? "is-active" : ""}`}
                    onClick={() => setCreatorFilter("all")}
                  >
                    {t("tutorials.creatorAll")}
                  </button>
                  {creatorRoster.map((creator) => (
                    <button
                      key={creator.id}
                      type="button"
                      data-creator-filter={creator.id}
                      className={`v2-filter-pill ${creatorFilter === creator.id ? "is-active" : ""}`}
                      onClick={() => setCreatorFilter(creator.id)}
                    >
                      {pick(creator.nameZh, creator.nameEn)} ({creator.videoCount})
                    </button>
                  ))}
                </div>
              </div>

              <div className="m2-creator-videos-grid">
                {filteredVideos.map((video) => {
                  const creator = CREATOR_BY_ID.get(video.creatorId);
                  const lesson = video.lessonId ? LESSON_BY_ID.get(video.lessonId) : undefined;
                  return (
                    <article
                      key={video.id}
                      className="m2-creator-video-card"
                      data-creator-video-card={video.id}
                    >
                      <div className="m2-creator-video-head">
                        <span className="v2-tag-chip">{formatPlatform(video.platform)}</span>
                        <span className="v2-num m2-creator-time">
                          <PlayIcon /> {video.focusTimestamp} · {video.durationLabel}
                        </span>
                      </div>

                      <div className="m2-creator-byline">
                        <VideoIcon />
                        <strong>{creator ? pick(creator.nameZh, creator.nameEn) : video.creatorName}</strong>
                      </div>

                      <h4>{pick(video.titleZh, video.titleEn)}</h4>
                      <p className="m2-creator-takeaway">{pick(video.takeawayZh, video.takeawayEn)}</p>

                      <div className="m2-creator-video-actions">
                        <a
                          href={video.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="v2-btn-ghost"
                        >
                          <span>{pick("去原平台看教学", "Watch Segment")}</span>
                          <ExternalLinkIcon />
                        </a>
                        {lesson ? (
                          <a href={appHref(`/tutorials/${lesson.id}`)} className="m2-inline-lesson-link">
                            {pick(lesson.titleZh, lesson.titleEn)}
                          </a>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Stage 4: Bridge to Vanity & Products */}
            <section className="m2-section m2-tutorials-bridge">
              <div>
                <h2>{t("tutorials.bridgeTitle")}</h2>
                <p>{t("tutorials.bridgeSubtitle")}</p>
              </div>
              <div className="m2-hero-ctas">
                <a href={appHref("/studio")} className="v2-btn-primary">
                  <span>{t("tutorials.bridgeStudioBtn")}</span>
                  <ArrowRightIcon />
                </a>
                <a href={appHref("/catalog")} className="v2-btn-ghost">
                  <span>{t("tutorials.bridgeCatalogBtn")}</span>
                </a>
              </div>
            </section>

            <section className="m2-section" data-aeo-faq>
              <h2>{pick("教学路线常见问题", "Curriculum & Creator Playlist FAQ")}</h2>
              <div className="m2-faq-grid">
                {HUB_BUNDLE.faqs.map((faq, idx) => (
                  <article key={idx} className="m2-faq-card">
                    <h3>{pick(faq.questionZh, faq.questionEn)}</h3>
                    <p>{pick(faq.answerZh, faq.answerEn)}</p>
                  </article>
                ))}
              </div>
            </section>
          </main>

          <JsonLd id="jsonld-tutorials-hub" data={HUB_BUNDLE.schemas} />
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
