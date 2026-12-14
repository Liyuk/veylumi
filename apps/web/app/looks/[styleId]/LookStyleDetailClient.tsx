"use client";

import { useMemo, useState } from "react";
import { Theme } from "@radix-ui/themes";
import { ArrowRightIcon, ArrowTopRightIcon, MagicWandIcon } from "@radix-ui/react-icons";
import {
  formatMarketPrice,
  generateCompleteLook,
  resolveEffectiveSkuId,
  STYLE_ANCHOR_META,
  TOP_NECKLINE_COLORS,
  type StyleAnchor,
  type TopNecklineColorId,
} from "../../../../../packages/domain";
import { creatorRoster, creatorVideos, products, skuById } from "../../catalog-data";
import { I18nProvider } from "../../i18n";
import { appHref, BRAND_VISUALS, publicAssetUrl } from "../../lib/assets";
import { buildStyleLookSeoBundle } from "../../lib/seo";
import { useVeylumiStore } from "../../lib/use-veylumi-store";
import { SiteHeader } from "../../components/SiteHeader";
import { SiteFooter } from "../../components/SiteFooter";
import { AuthModal } from "../../components/AuthModal";
import { JsonLd } from "../../components/JsonLd";
import { formatBrandName, ProductImage } from "../../components/ui";

export function LookStyleDetailClient({ styleId }: { styleId: StyleAnchor }) {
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

  const validAnchor: StyleAnchor =
    styleId in STYLE_ANCHOR_META ? styleId : "editorial-commute";
  const styleMeta = STYLE_ANCHOR_META[validAnchor];
  const initialTopColor: TopNecklineColorId =
    validAnchor === "korean-soft"
      ? "soft-pink"
      : validAnchor === "minimalist-western"
        ? "black"
        : validAnchor === "romantic-french"
          ? "navy"
          : validAnchor === "modern-chinese"
            ? "warm-brown"
            : "oatmeal";

  const [authOpen, setAuthOpen] = useState(false);
  const [topColorId, setTopColorId] = useState<TopNecklineColorId>(initialTopColor);

  const look = useMemo(
    () =>
      generateCompleteLook({
        id: `editorial_look_${validAnchor}_${topColorId}_${market}`,
        styleDNA: { ...db.styleDNA, market, styleAnchor: validAnchor, defaultTopColor: topColorId },
        occasion: "quick-commute",
        season: "spring-summer",
        styleAnchor: validAnchor,
        topColorId,
        allSkus: products,
        vanityMap: db.vanityItems,
        feedback: db.feedback,
        locale,
      }),
    [validAnchor, topColorId, market, db.styleDNA, db.vanityItems, db.feedback, locale],
  );

  const pick = (zh: string, en: string) => (locale === "en-US" ? en : zh);
  const otherStyles = (Object.keys(STYLE_ANCHOR_META) as StyleAnchor[]).filter(
    (item) => item !== validAnchor,
  );
  const seoBundle = buildStyleLookSeoBundle(validAnchor);

  return (
    <Theme appearance="light" accentColor="pink" grayColor="slate" radius="large">
      <I18nProvider locale={locale}>
        <div className="m2-site-shell">
          <SiteHeader
            activeRoute="looks"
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
              <span>{t("nav.looks")}</span>
              <span>/</span>
              <span>{locale === "en-US" ? styleMeta.nameEn : styleMeta.nameZh}</span>
            </nav>

            <section className="m2-page-hero">
              <div>
                <span className="v2-eyebrow">{look.harmonyPalette.seasonName}</span>
                <h1>{locale === "en-US" ? styleMeta.nameEn : styleMeta.nameZh}</h1>
                <p>{locale === "en-US" ? styleMeta.descEn : styleMeta.descZh}</p>

                <div className="v2-harmony-row" style={{ marginTop: 14 }}>
                  <div className="v2-palette-dots">
                    {look.harmonyPalette.makeupColors.map((hex) => (
                      <span key={hex} className="v2-harmony-dot" style={{ backgroundColor: hex }} />
                    ))}
                    <span
                      className="v2-harmony-dot is-top-ring"
                      style={{ backgroundColor: look.harmonyPalette.topColorHex }}
                    />
                  </div>
                  <span className="v2-metal-badge">{look.faceFraming.metalLabel}</span>
                </div>

                <div className="m2-hero-cta-row">
                  <a href={appHref(`/studio?style=${validAnchor}`)} className="v2-btn-primary">
                    <MagicWandIcon />
                    <span>{t("looks.applyInStudio")}</span>
                  </a>
                  <a href={appHref("/")} className="v2-btn-secondary">
                    <span>{t("looks.backHome")}</span>
                  </a>
                </div>
              </div>

              <img
                src={publicAssetUrl(BRAND_VISUALS.heroStillLife)}
                alt={styleMeta.nameEn}
                className="m2-page-hero-img"
              />
            </section>

            <section className="v2-drape-strip">
              <div className="v2-drape-head">
                <strong>{t("looks.drapeTryTitle")}</strong>
                <span>{look.faceFraming.topColorName}</span>
              </div>
              <div className="v2-drape-swatches">
                {TOP_NECKLINE_COLORS.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    className={`v2-drape-chip ${topColorId === color.id ? "is-active" : ""}`}
                    onClick={() => setTopColorId(color.id)}
                  >
                    <span className="v2-drape-swatch" style={{ backgroundColor: color.hex }} />
                    <span>{locale === "en-US" ? color.nameEn : color.nameZh}</span>
                  </button>
                ))}
              </div>
              <div className="v2-ff-top-note" style={{ marginTop: 12, marginBottom: 0 }}>
                <span className="v2-drape-swatch" style={{ backgroundColor: look.faceFraming.topColorHex }} />
                <p>{look.faceFraming.makeupAdjustment}</p>
              </div>
            </section>

            {/* Look Feel & Creator Walkthroughs Before Product Picks */}
            {(() => {
              const feelMeta: Record<
                StyleAnchor,
                {
                  contrastZh: string;
                  contrastEn: string;
                  focusZh: string;
                  focusEn: string;
                  fitZh: string;
                  fitEn: string;
                  zone: string;
                }
              > = {
                "korean-soft": {
                  contrastZh: "中低对比 · 清透伪素颜呼吸感",
                  contrastEn: "Soft-Low Contrast · Airy Skin-First Glow",
                  focusZh: "眼颊留白 + 膨胀色提亮面中",
                  focusEn: "Diffused lids + inner-cheek lift",
                  fitZh: "适合淡颜、窄内双、中庭偏长想减龄修饰的人",
                  fitEn: "Flatters low-contrast, hooded lids, and longer midfaces",
                  zone: "eye",
                },
                "editorial-commute": {
                  contrastZh: "低对比柔和骨相 · 耐看知性通勤感",
                  contrastEn: "Muted Neutral Structure · Calm Editorial",
                  focusZh: "野生雾眉 + 面中灰棕微轮廓",
                  focusEn: "Feathered brow structure + subtle neutral contour",
                  fitZh: "适合圆短脸、全天盯屏不易花妆的职场日常",
                  fitEn: "Great for structured balance and 8-hour workday longevity",
                  zone: "brow",
                },
                "modern-chinese": {
                  contrastZh: "中对比净透雾面 · 眉眼有神不艳俗",
                  contrastEn: "Refined Contrast · Velvet Canvas & Crisp Brows",
                  focusZh: "眉尾轮廓 + 低饱和豆沙木质唇",
                  focusEn: "Extended brow tail + velvet rosewood focal lip",
                  fitZh: "适合下颌清晰、喜欢东方留白质感与显白唇色的人",
                  fitEn: "Complements structured jawlines and refined matte contrast",
                  zone: "base",
                },
                "romantic-french": {
                  contrastZh: "明暗对比明显 · 弱化眼妆、唇瓣做主角",
                  contrastEn: "Lip-Led Contrast · Minimal Lids, Rich Lip Blur",
                  focusZh: "一根干净内眼线 + 糊边玫瑰莓果唇",
                  focusEn: "Tight-lined lashes + blurred berry-rose focal lip",
                  fitZh: "适合高对比浓颜、没时间画复杂眼影的松弛派",
                  fitEn: "Suits high-contrast features or minimal-eye speed routines",
                  zone: "lip",
                },
                "minimalist-western": {
                  contrastZh: "光泽雕塑感 · 野生眉配膏状水光颊",
                  contrastEn: "Radiant Sculpted Minimalism · Balm Glow",
                  focusZh: "向上定型野生眉 + 高颧位水润腮红",
                  focusEn: "Lifted soap brows + high-cheekbone balm flush",
                  fitZh: "适合偏好少粉感、保留原生皮肤质感与阳光立体感的人",
                  fitEn: "Built for low-powder bare skin glow and natural sun bounce",
                  zone: "cheek",
                },
              };
              const info = feelMeta[validAnchor];
              const lookVideos = creatorVideos
                .filter((v) => v.zone === info.zone || v.zone === "base")
                .slice(0, 3);
              const creatorMap = new Map(creatorRoster.map((c) => [c.id, c]));

              return (
                <section className="m2-section m2-look-feel-card" data-look-feel-compare>
                  <div className="m2-section-head">
                    <div>
                      <h2>{t("looks.feelTitle")}</h2>
                      <p>{t("looks.feelSubtitle")}</p>
                    </div>
                    <a href={appHref("/tutorials")} className="v2-btn-ghost">
                      <span>{t("guide.openTutorialsBtn")}</span>
                      <ArrowRightIcon />
                    </a>
                  </div>

                  <div className="m2-feel-metrics-grid">
                    <div className="m2-feel-metric">
                      <small>{pick("光感与对比度", "Contrast & Finish")}</small>
                      <strong>{pick(info.contrastZh, info.contrastEn)}</strong>
                    </div>
                    <div className="m2-feel-metric">
                      <small>{pick("全脸核心发力点", "Focal Weight")}</small>
                      <strong>{pick(info.focusZh, info.focusEn)}</strong>
                    </div>
                    <div className="m2-feel-metric">
                      <small>{pick("适配局部特征", "Best Suited Features")}</small>
                      <strong>{pick(info.fitZh, info.fitEn)}</strong>
                    </div>
                  </div>

                  <div className="m2-feel-videos-block">
                    <h3>{t("looks.feelCreatorsTitle")}</h3>
                    <div className="m2-creator-videos-grid">
                      {lookVideos.map((vid) => {
                        const cr = creatorMap.get(vid.creatorId);
                        return (
                          <article key={vid.id} className="m2-creator-video-card">
                            <div className="m2-creator-video-head">
                              <span className="v2-tag-chip">
                                {locale === "en-US" && vid.platform === "B站"
                                  ? "Bilibili"
                                  : locale === "en-US" && vid.platform === "小红书"
                                    ? "Xiaohongshu"
                                    : vid.platform}
                              </span>
                              <span className="v2-num m2-creator-time">{vid.focusTimestamp}</span>
                            </div>
                            <strong className="m2-creator-byline">
                              {cr ? pick(cr.nameZh, cr.nameEn) : vid.creatorName}
                            </strong>
                            <h4>{pick(vid.titleZh, vid.titleEn)}</h4>
                            <p className="m2-creator-takeaway">{pick(vid.takeawayZh, vid.takeawayEn)}</p>
                            <div className="m2-creator-video-actions">
                              <a
                                href={vid.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="v2-btn-ghost"
                              >
                                <span>{pick("看博主演示", "Watch Demo")}</span>
                                <ArrowTopRightIcon />
                              </a>
                              {vid.lessonId ? (
                                <a href={appHref(`/tutorials/${vid.lessonId}`)} className="m2-inline-lesson-link">
                                  {t("tutorials.lessonStartBtn")}
                                </a>
                              ) : null}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })()}

            <section className="m2-section">
              <div className="m2-section-head">
                <div>
                  <h2>{t("looks.stepChecklist")}</h2>
                </div>
              </div>

              <div className="v2-step-list">
                {look.makeupPlan.map((step) => {
                  const skuId = resolveEffectiveSkuId(step.id, step.primarySkuId, step.candidateSkuIds, {});
                  const sku = skuById.get(skuId);
                  return (
                    <article key={step.id} className="v2-step-card">
                      <div className="v2-step-main">
                        <div className="v2-step-check">
                          <span className="v2-step-num v2-num">
                            {String(step.order).padStart(2, "0")}
                          </span>
                          <strong>{step.title}</strong>
                        </div>
                        <p className="v2-step-action">{step.action}</p>
                        <div className="v2-step-meta-pills">
                          <span>{step.amount}</span>
                          <span>{step.texture}</span>
                        </div>
                        <p className="v2-step-avoid">{step.avoid}</p>
                      </div>

                      {sku ? (
                        <div className="v2-step-sku-box">
                          <a
                            href={appHref(`/catalog/${sku.spuId}`)}
                            className="v2-step-sku-btn"
                            style={{ textDecoration: "none" }}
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
                              <strong>{locale === "en-US" ? sku.name : sku.nameZh}</strong>
                              <span>
                                <i className="v2-swatch-mini" style={{ backgroundColor: sku.color }} />
                                {locale === "en-US" ? sku.shade : sku.shadeZh || sku.shade}
                              </span>
                              <em className="v2-num">{formatMarketPrice(sku, market).primary}</em>
                            </div>
                          </a>
                          <a
                            href={appHref(`/catalog/${sku.spuId}`)}
                            className="v2-btn-secondary v2-swap-btn"
                          >
                            <span>{t("pdp.openFullPage")}</span>
                            <ArrowTopRightIcon />
                          </a>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="v2-face-framing-card">
              <div className="v2-ff-head">
                <div>
                  <h3>{t("studio.faceFramingTitle")}</h3>
                  <p>{t("studio.faceFramingSub")}</p>
                </div>
                <span className="v2-tag-chip">{look.faceFraming.metalLabel}</span>
              </div>

              <div className="v2-ff-slots">
                {look.faceFraming.slots.map((slot) => {
                  const sku = skuById.get(slot.primarySkuId);
                  return (
                    <div key={slot.slot} className="v2-ff-slot-card">
                      <div className="v2-ff-slot-copy">
                        <strong>{slot.title}</strong>
                        <p>{slot.rationale}</p>
                        <small>{slot.tip}</small>
                      </div>
                      {sku ? (
                        <a
                          href={appHref(`/catalog/${sku.spuId}`)}
                          className="v2-step-sku-btn"
                          style={{ textDecoration: "none" }}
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
                            <strong>{locale === "en-US" ? sku.name : sku.nameZh}</strong>
                            <em className="v2-num">{formatMarketPrice(sku, market).primary}</em>
                          </div>
                        </a>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="m2-section">
              <div className="m2-section-head">
                <h2>{t("looks.otherLooks")}</h2>
              </div>
              <div className="m2-looks-rail">
                {otherStyles.map((anchor) => {
                  const meta = STYLE_ANCHOR_META[anchor];
                  return (
                    <a
                      key={anchor}
                      href={appHref(`/looks/${anchor}`)}
                      className="m2-look-style-card"
                    >
                      <div>
                        <h3>{locale === "en-US" ? meta.nameEn : meta.nameZh}</h3>
                        <p>{locale === "en-US" ? meta.descEn : meta.descZh}</p>
                      </div>
                      <span className="m2-inline-cta">
                        {pick("切换这套", "Explore")} <ArrowRightIcon />
                      </span>
                    </a>
                  );
                })}
              </div>
            </section>
            <section className="m2-section" data-aeo-faq>
              <div className="m2-section-head">
                <h2>{t("seo.lookFaqTitle")}</h2>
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
          </main>

          <JsonLd id={`jsonld-look-${validAnchor}`} data={seoBundle.schemas} />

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
