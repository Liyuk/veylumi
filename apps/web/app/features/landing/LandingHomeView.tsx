"use client";

import { useMemo, useState } from "react";
import { ArrowRightIcon, CameraIcon, CheckCircledIcon, LockClosedIcon, MagicWandIcon } from "@radix-ui/react-icons";
import {
  evaluateSkuSuitability,
  FEATURE_LABELS,
  matchLocalTechniques,
  normalizeFeatureProfile,
  STYLE_ANCHOR_META,
  type AccentCategoryId,
  type BeautyCategoryId,
  type CatalogSku,
  type EyeType,
  type StyleAnchor,
} from "../../../../../packages/domain";
import { creatorRoster, curriculumLessons, curriculumStats, healthReport, products } from "../../catalog-data";
import { useI18n } from "../../i18n";
import { appHref, BRAND_VISUALS, publicAssetUrl } from "../../lib/assets";
import type { LocalDb } from "../../local-db";
import { ProductCard } from "../../components/ProductCard";
import { JsonLd } from "../../components/JsonLd";
import { BEAUTY_SPUS, buildHomeJsonLd, HOME_FAQ_ITEMS } from "../../lib/seo";

const HOME_JSON_LD = buildHomeJsonLd();

const SHOWCASE_CATEGORIES: Array<BeautyCategoryId | AccentCategoryId> = [
  "blush",
  "lip",
  "base",
  "eye",
  "earring",
  "hairwear",
];

const LOOK_COLORS: Record<StyleAnchor, string[]> = {
  "editorial-commute": ["#d78b78", "#ba8c71", "#8c4844", "#e8dfd2"],
  "korean-soft": ["#e6a8b8", "#b66e80", "#9db4c4", "#e4c2c7"],
  "minimalist-western": ["#c9967a", "#9c705d", "#6e4e44", "#232122"],
  "romantic-french": ["#d98f92", "#9e3a42", "#75353c", "#f3e8e1"],
  "modern-chinese": ["#dfa292", "#9c564a", "#6e443d", "#28384e"],
};

export function LandingHomeView({
  db,
  onSelectSku,
  onToggleSave,
  onToggleVanity,
  onOpenAuth,
}: {
  db: LocalDb;
  onSelectSku: (sku: CatalogSku) => void;
  onToggleSave: (skuId: number) => void;
  onToggleVanity: (skuId: number) => void;
  onOpenAuth: () => void;
}) {
  const { t, locale, pick } = useI18n();
  const market = db.settings.market;
  const dna = db.styleDNA;

  const [activeGuideStep, setActiveGuideStep] = useState<1 | 2 | 3>(1);
  const [heroEyeType, setHeroEyeType] = useState<EyeType>(
    normalizeFeatureProfile(dna.featureProfile).eyeType,
  );
  const [showcaseCat, setShowcaseCat] = useState<BeautyCategoryId | AccentCategoryId>("blush");

  const homeMatchedLessons = useMemo(
    () =>
      matchLocalTechniques({
        styleDNA: {
          ...dna,
          featureProfile: {
            ...normalizeFeatureProfile(dna.featureProfile),
            eyeType: heroEyeType,
          },
        },
        lessons: curriculumLessons,
        limit: 4,
      }),
    [dna, heroEyeType],
  );

  const featuredSpus = useMemo(() => {
    const pool = products
      .filter((sku) => sku.categoryId === showcaseCat)
      .map((sku) => ({
        sku,
        suit: evaluateSkuSuitability(sku, { ...dna, market }, db.vanityItems, db.feedback, products, locale),
      }))
      .sort((a, b) => b.suit.score - a.suit.score || a.sku.id - b.sku.id);

    const seenSpu = new Set<string>();
    const out: CatalogSku[] = [];
    for (const item of pool) {
      if (seenSpu.has(item.sku.spuId)) continue;
      seenSpu.add(item.sku.spuId);
      out.push(item.sku);
      if (out.length >= 3) break;
    }
    return out;
  }, [showcaseCat, dna, market, db.vanityItems, db.feedback, locale]);

  const guideSteps: Array<{ step: 1 | 2 | 3; title: string; desc: string }> = [
    { step: 1, title: t("landing.stepOneTitle"), desc: t("landing.stepOneDesc") },
    { step: 2, title: t("landing.stepTwoTitle"), desc: t("landing.stepTwoDesc") },
    { step: 3, title: t("landing.stepThreeTitle"), desc: t("landing.stepThreeDesc") },
  ];

  return (
    <div className="m2-main">
      {/* Section 1: Airy Sunlit Beauty Editorial Hero */}
      <section className="m2-hero" data-landing-hero>
        <div className="m2-hero-copy">
          <span className="m2-hero-pill">{t("landing.heroEyebrow")}</span>
          <h1>{t("landing.heroTitle")}</h1>
          <p>{t("landing.heroSub")}</p>

          <div className="m2-hero-cta-row">
            <a href={appHref("/studio?mode=upload")} className="v2-btn-primary">
              <CameraIcon />
              <span>{t("landing.ctaUpload")}</span>
            </a>
            <a href={appHref("/tutorials")} className="v2-btn-secondary">
              <span>{t("landing.ctaGuide")}</span>
              <ArrowRightIcon />
            </a>
            <a href={appHref("/catalog")} className="v2-btn-ghost">
              {t("landing.ctaExplore")}
            </a>
          </div>

          <div className="m2-hero-stats">
            <span>
              <CheckCircledIcon />
              {pick(
                `${healthReport.totalSpus} 品牌款 / ${healthReport.totalSkus} 官网真实现货色号`,
                `${healthReport.totalSpus} SPUs / ${healthReport.totalSkus} Verified Official Shades`,
              )}
            </span>
            <span>
              <LockClosedIcon />
              {t("privacy.pillSafe")}
            </span>
          </div>
        </div>

        <div className="m2-hero-visual-wrap">
          <img
            src={publicAssetUrl(BRAND_VISUALS.heroPortrait)}
            alt="Veylumi sunlit effortless makeup portrait"
            className="m2-hero-img"
          />
          <div className="m2-hero-float-card">
            <div className="m2-hero-float-dots">
              <span style={{ backgroundColor: "#f2f4f8" }} />
              <span style={{ backgroundColor: "#e79eb3" }} />
              <span style={{ backgroundColor: "#d48283" }} />
              <span style={{ backgroundColor: "#c77f94" }} />
            </div>
            <div>
              <strong>{t("landing.heroFloatTitle")}</strong>
              <small>{t("landing.heroFloatSub")}</small>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Interactive 1-Photo How-It-Works Walkthrough */}
      <section className="m2-section" data-one-photo-section>
        <div className="m2-section-head">
          <div>
            <span className="v2-eyebrow">{t("landing.onePhotoEyebrow")}</span>
            <h2>{t("landing.onePhotoTitle")}</h2>
            <p>{t("landing.onePhotoSub")}</p>
          </div>
          <a href={appHref("/how-it-works")} className="v2-btn-secondary">
            <span>{t("nav.howItWorks")}</span>
            <ArrowRightIcon />
          </a>
        </div>

        <div className="m2-walkthrough-grid">
          <img
            src={publicAssetUrl(BRAND_VISUALS.guideOnePhoto)}
            alt="One sunlit natural-light photo vanity setup"
            className="m2-guide-photo"
          />

          <div className="m2-walkthrough-steps">
            {guideSteps.map((item) => (
              <button
                key={item.step}
                type="button"
                className={`m2-step-tab-btn ${activeGuideStep === item.step ? "is-active" : ""}`}
                onClick={() => setActiveGuideStep(item.step)}
              >
                <strong>{item.title}</strong>
                <p>{item.desc}</p>
              </button>
            ))}

            <div className="m2-walkthrough-actions">
              <a href={appHref("/studio?mode=persona")} className="v2-btn-primary">
                <MagicWandIcon />
                <span>{t("landing.tryPersonaCta")}</span>
              </a>
              <a href={appHref("/privacy")} className="v2-btn-secondary">
                <LockClosedIcon />
                <span>{t("nav.privacy")}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2.5: Teaching-First Tutorials & Creator Collections Highlight */}
      <section className="m2-section m2-home-tutorials-card" data-home-tutorials>
        <div className="m2-section-head">
          <div>
            <span className="v2-eyebrow">{t("tutorials.eyebrow")}</span>
            <h2>{t("tutorials.title")}</h2>
            <p>
              {pick(
                `先把手法练稳，再去对比产品：覆盖 ${curriculumStats.totalLessons} 节分区课、${curriculumStats.totalCreators} 位创作者（毛戈平、程十安、Jung Saem Mool 等）${curriculumStats.totalVideos} 条视频精华。`,
                `Practice technique before shopping: ${curriculumStats.totalLessons} structured lessons paired with ${curriculumStats.totalVideos} video breakdowns across ${curriculumStats.totalCreators} core creators.`,
              )}
            </p>
          </div>
          <a href={appHref("/tutorials")} className="v2-btn-primary">
            <span>{t("guide.openTutorialsBtn")}</span>
            <ArrowRightIcon />
          </a>
        </div>

        <div className="m2-pill-row" role="group" aria-label={t("features.eyeLabel")} style={{ marginBottom: 16 }}>
          <strong style={{ fontSize: 13 }}>{t("features.eyeLabel")}:</strong>
          {(Object.keys(FEATURE_LABELS.eyeType) as EyeType[]).map((key) => (
            <button
              key={key}
              type="button"
              data-home-eye={key}
              className={`v2-filter-pill ${heroEyeType === key ? "is-active" : ""}`}
              onClick={() => setHeroEyeType(key)}
            >
              {pick(FEATURE_LABELS.eyeType[key].zh, FEATURE_LABELS.eyeType[key].en)}
            </button>
          ))}
        </div>

        <div className="m2-tutorials-grid">
          {homeMatchedLessons.map((rec) => {
            const topVid = rec.rankedVideos[0];
            const cr = creatorRoster.find((c) => c.id === topVid?.creatorId);
            return (
              <article key={rec.lesson.id} className="m2-tut-lesson-card">
                <div className="m2-tut-lesson-top">
                  <span className="m2-tut-order v2-num">
                    LESSON 0{rec.lesson.order} · {rec.lesson.zone.toUpperCase()}
                  </span>
                  <span className="v2-tag-chip v2-num">
                    {t("tutorials.lessonMinutes", { minutes: rec.lesson.durationMinutes })}
                  </span>
                </div>
                <h3>
                  <a href={appHref(`/tutorials/${rec.lesson.id}`)}>
                    {pick(rec.lesson.titleZh, rec.lesson.titleEn)}
                  </a>
                </h3>
                <div className="m2-tut-match-reason">
                  {pick(rec.featureMatchReasonsZh[0], rec.featureMatchReasonsEn[0])}
                </div>
                {topVid ? (
                  <p className="m2-tut-summary">
                    <strong>{cr ? pick(cr.nameZh, cr.nameEn) : topVid.creatorName}:</strong>{" "}
                    {pick(topVid.titleZh, topVid.titleEn)} ({topVid.focusTimestamp})
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 3: Core Beauty Bento Grid (L2 Entries) */}
      <section className="m2-section">
        <div className="m2-section-head">
          <div>
            <h2>{t("landing.bentoTitle")}</h2>
            <p>{t("landing.bentoSub")}</p>
          </div>
        </div>

        <div className="m2-bento-grid">
          <a href={appHref("/studio")} className="m2-bento-card is-tinted">
            <img
              src={publicAssetUrl(BRAND_VISUALS.heroStillLife)}
              alt="AI Look Studio flatlay"
              className="m2-bento-media"
            />
            <div>
              <h3>{t("nav.studio")}</h3>
              <p>
                {pick(
                  "无图档案直出 / 3 位模特示例 / 真实自然光自拍，一键切换极速 3 步与完整 8 步，支持单槽位换款与实时算价。",
                  "Generate routines with zero photo, sample personas, or sunlit selfies. Toggle 3-step quick vs 8-step full and swap shades live.",
                )}
              </p>
            </div>
            <span className="m2-inline-cta">
              {pick("进入 AI 妆造台", "Open Look Studio")} <ArrowRightIcon />
            </span>
          </a>

          <a href={appHref("/shade-lab")} className="m2-bento-card">
            <img
              src={publicAssetUrl(BRAND_VISUALS.heroSwatches)}
              alt="CIELAB swatches lab"
              className="m2-bento-media"
            />
            <div>
              <h3>{t("nav.shadeLab")}</h3>
              <p>
                {pick(
                  "拒绝靠想象挑色：在 CIELAB 色彩坐标里查找本国官旗平替，并把两个色号零缝隙并排对比暖红差与明暗差。",
                  "Search cross-brand local-official dupes in CIELAB ΔE space and place any two shades seam-to-seam for depth comparison.",
                )}
              </p>
            </div>
            <span className="m2-inline-cta">
              {pick("打开 ΔE 平替与拼色比对", "Open Shade & Dupe Lab")} <ArrowRightIcon />
            </span>
          </a>

          <a href={appHref("/workspace")} className="m2-bento-card">
            <div>
              <span className="v2-eyebrow">80% BEAUTY + 20% FACE-FRAMING</span>
              <h3>{t("nav.workspace")}</h3>
              <p>
                {pick(
                  "按「今日上衣领口颜色」微调唇颊饱和度并推荐金/银耳饰与包袋色块，再记住化妆包里偏黄或踩雷的单品。",
                  "Dial makeup warmth for today's collar color, pair matching jewelry metals, and track holy-grail or dud shades in your Vanity.",
                )}
              </p>
            </div>
            <span className="m2-inline-cta">
              {pick("进入我的个人画室", "Open My Atelier")} <ArrowRightIcon />
            </span>
          </a>

          <a href={appHref("/privacy")} className="m2-bento-card is-tinted">
            <div>
              <span className="v2-eyebrow">ZERO-STORAGE PRIVACY</span>
              <h3>{t("nav.privacy")}</h3>
              <p>
                {pick(
                  "静态模式下图片只经过浏览器 Canvas 内存采样，从不写入远程服务器；可选连接仅存于 sessionStorage 的自备视觉模型。",
                  "Images sample inside browser memory only with zero server retention, plus optional session-only BYOK vision support.",
                )}
              </p>
            </div>
            <span className="m2-inline-cta">
              {pick("查看隐私与反幻觉原理", "Read Privacy Architecture")} <ArrowRightIcon />
            </span>
          </a>
        </div>
      </section>

      {/* Section 4: Five Breeze Aesthetics Lookbooks (L3 Entry Gallery) */}
      <section className="m2-section">
        <div className="m2-section-head">
          <div>
            <h2>{t("landing.looksTitle")}</h2>
            <p>{t("landing.looksSub")}</p>
          </div>
        </div>

        <div className="m2-looks-rail">
          {(Object.keys(STYLE_ANCHOR_META) as StyleAnchor[]).map((anchor) => {
            const meta = STYLE_ANCHOR_META[anchor];
            return (
              <a
                key={anchor}
                href={appHref(`/looks/${anchor}`)}
                className="m2-look-style-card"
                data-look-card={anchor}
              >
                <div>
                  <div className="v2-palette-dots" style={{ marginBottom: 10 }}>
                    {LOOK_COLORS[anchor].map((hex) => (
                      <span key={hex} className="v2-harmony-dot" style={{ backgroundColor: hex }} />
                    ))}
                  </div>
                  <h3>{locale === "en-US" ? meta.nameEn : meta.nameZh}</h3>
                  <p>{locale === "en-US" ? meta.descEn : meta.descZh}</p>
                </div>
                <span className="m2-inline-cta">
                  {pick("看整套步骤与色号", "Explore Look")} <ArrowRightIcon />
                </span>
              </a>
            );
          })}
        </div>
      </section>

      {/* Section 5: Dual-Market Curated Shade Shelf */}
      <section className="m2-section">
        <div className="m2-section-head">
          <div>
            <h2>{t("landing.catalogTitle")}</h2>
            <p>{t("landing.catalogSub")}</p>
          </div>
          <div className="m2-hero-cta-row">
            <a href={appHref("/dupes")} className="v2-btn-secondary">
              <span>{t("landing.heroDupeCta", { count: BEAUTY_SPUS.length })}</span>
            </a>
            <a href={appHref("/catalog")} className="v2-btn-primary">
              <span>{t("landing.catalogViewAll", { spus: healthReport.totalSpus, skus: healthReport.totalSkus })}</span>
              <ArrowRightIcon />
            </a>
          </div>
        </div>

        <div className="v2-pill-row">
          {SHOWCASE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`v2-pill-btn ${showcaseCat === cat ? "is-active" : ""}`}
              onClick={() => setShowcaseCat(cat)}
            >
              {t(`category.${cat}`)}
            </button>
          ))}
        </div>

        <div className="v2-product-grid">
          {featuredSpus.map((sku) => (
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
              onFindLocalDupe={(clicked) => {
                window.location.href = appHref(`/shade-lab?ref=${clicked.id}&local=1`);
              }}
            />
          ))}
        </div>
      </section>

      {/* Section 6: Clean Member Sign-In vs Workspace Separation Banner */}
      <section className="m2-cta-banner">
        <div>
          <span className="v2-eyebrow">
            {db.authenticated ? t("auth.memberBadge") : t("auth.guestBadge")}
          </span>
          <h2>{t("landing.ctaBannerTitle")}</h2>
          <p>{t("landing.ctaBannerSub")}</p>
        </div>

        <div className="v2-hero-actions">
          {db.authenticated ? (
            <a href={appHref("/workspace")} className="v2-btn-primary">
              <span>{t("landing.ctaBannerEnter")}</span>
              <ArrowRightIcon />
            </a>
          ) : (
            <button type="button" className="v2-btn-primary" onClick={onOpenAuth}>
              <MagicWandIcon />
              <span>{t("nav.signIn")}</span>
            </button>
          )}
          <a href={appHref("/studio")} className="v2-btn-secondary">
            <span>{t("nav.studio")}</span>
          </a>
        </div>
      </section>

      {/* Section 7: Visible AEO FAQ matching FAQPage JSON-LD */}
      <section className="m2-section" data-home-faq data-aeo-faq>
        <div className="m2-section-head">
          <div>
            <span className="v2-eyebrow">{t("seo.homeFaqEyebrow")}</span>
            <h2>{t("seo.homeFaqTitle")}</h2>
          </div>
          <a href={appHref("/dupes")} className="v2-btn-secondary">
            <span>{t("dupes.hubBreadcrumb")}</span>
            <ArrowRightIcon />
          </a>
        </div>

        <div className="m2-faq-grid">
          {HOME_FAQ_ITEMS.map((faq, idx) => (
            <details key={idx} className="m2-faq-card" open={idx < 2}>
              <summary>{locale === "en-US" ? faq.questionEn : faq.questionZh}</summary>
              <p>{locale === "en-US" ? faq.answerEn : faq.answerZh}</p>
            </details>
          ))}
        </div>
      </section>

      <JsonLd id="jsonld-home" data={HOME_JSON_LD} />
    </div>
  );
}
