"use client";

import { useState } from "react";
import { Dialog } from "@radix-ui/themes";
import { CheckIcon, Cross2Icon } from "@radix-ui/react-icons";
import {
  STYLE_ANCHOR_META,
  type CatalogSku,
  type LocaleCode,
  type MarketCode,
  type SkinProfile,
  type StyleAnchor,
  type StyleDNA,
  type Undertone,
  type VanityItemStatus,
} from "../../../../packages/domain";
import { useI18n } from "../i18n";

const ANCHOR_SUGGESTION_IDS = [99, 112, 124, 130, 132, 1, 33, 45];

export function OnboardingModal({
  open,
  initialDna,
  initialMarket,
  initialLanguage,
  allSkus,
  onSwitchLanguage,
  onComplete,
  onSkip,
}: {
  open: boolean;
  initialDna: StyleDNA;
  initialMarket: MarketCode;
  initialLanguage: LocaleCode;
  allSkus: CatalogSku[];
  onSwitchLanguage: (lang: LocaleCode) => void;
  onComplete: (payload: {
    market: MarketCode;
    language: LocaleCode;
    styleDNA: Partial<StyleDNA>;
    seedVanity: Record<number, VanityItemStatus>;
  }) => void;
  onSkip: () => void;
}) {
  const { t, pick } = useI18n();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [market, setMarket] = useState<MarketCode>(initialMarket);
  const [language, setLanguage] = useState<LocaleCode>(initialLanguage);
  const [undertone, setUndertone] = useState<Exclude<Undertone, "unknown">>(initialDna.undertone);
  const [skinProfile, setSkinProfile] = useState<Exclude<SkinProfile, "unknown">>(initialDna.skinProfile);
  const [styleAnchor, setStyleAnchor] = useState<StyleAnchor>(initialDna.styleAnchor);
  const [selectedAnchorIds, setSelectedAnchorIds] = useState<number[]>(initialDna.anchorProductIds.slice(0, 2));

  const starterSkus = allSkus.filter((s) => ANCHOR_SUGGESTION_IDS.includes(s.id)).slice(0, 8);

  const toggleAnchor = (id: number) => {
    setSelectedAnchorIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const finish = () => {
    const seedVanity: Record<number, VanityItemStatus> = {};
    selectedAnchorIds.forEach((id) => {
      seedVanity[id] = "holy-grail";
    });
    onComplete({
      market,
      language,
      styleDNA: {
        market,
        undertone,
        skinProfile,
        styleAnchor,
        anchorProductIds: selectedAnchorIds,
      },
      seedVanity,
    });
  };

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onSkip()}>
      <Dialog.Content className="v2-dialog v2-onboarding-dialog" aria-describedby="v2-onboarding-desc">
        <div className="v2-dialog-head">
          <div>
            <span className="v2-eyebrow">{t("onboarding.stepBadge", { current: step, total: 3 })}</span>
            <Dialog.Title className="v2-dialog-title">{t("onboarding.title")}</Dialog.Title>
          </div>
          <button type="button" className="v2-close-icon-btn" onClick={onSkip} aria-label={t("common.skip")}>
            <Cross2Icon />
          </button>
        </div>
        <p id="v2-onboarding-desc" className="v2-dialog-sub">
          {t("onboarding.subtitle")}
        </p>

        <div className="v2-step-dots" aria-hidden="true">
          {[1, 2, 3].map((idx) => (
            <span key={idx} className={step === idx ? "is-active" : step > idx ? "is-done" : ""} />
          ))}
        </div>

        {step === 1 ? (
          <div className="v2-onboard-section">
            <h3>{t("onboarding.stepMarketTitle")}</h3>
            <div className="v2-field-group">
              <label>{pick("当前所在国家/购买视角", "Buying Region")}</label>
              <div className="v2-chip-grid">
                <button
                  type="button"
                  className={`v2-choice-chip ${market === "CN" ? "is-active" : ""}`}
                  onClick={() => setMarket("CN")}
                >
                  <strong>{t("market.cn")}</strong>
                  <small>{pick("优先展示国货与本土官旗价格", "Prioritize CN official channels & CNY")}</small>
                </button>
                <button
                  type="button"
                  className={`v2-choice-chip ${market === "US" ? "is-active" : ""}`}
                  onClick={() => setMarket("US")}
                >
                  <strong>{t("market.us")}</strong>
                  <small>{pick("优先展示 Sephora / 品牌官网直邮", "Prioritize US official retail & USD")}</small>
                </button>
              </div>
            </div>

            <div className="v2-field-group">
              <label>{t("language.switchLabel")}</label>
              <div className="v2-pill-row">
                <button
                  type="button"
                  className={`v2-pill-btn ${language === "zh-CN" ? "is-active" : ""}`}
                  onClick={() => {
                    setLanguage("zh-CN");
                    onSwitchLanguage("zh-CN");
                  }}
                >
                  简体中文
                </button>
                <button
                  type="button"
                  className={`v2-pill-btn ${language === "en-US" ? "is-active" : ""}`}
                  onClick={() => {
                    setLanguage("en-US");
                    onSwitchLanguage("en-US");
                  }}
                >
                  English
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="v2-onboard-section">
            <h3>{t("onboarding.stepSkinTitle")}</h3>
            <div className="v2-field-group">
              <label>{t("profile.undertone")}</label>
              <div className="v2-pill-row">
                {(
                  [
                    ["warm", t("profile.undertoneWarm")],
                    ["neutral", t("profile.undertoneNeutral")],
                    ["cool", t("profile.undertoneCool")],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={`v2-pill-btn ${undertone === val ? "is-active" : ""}`}
                    onClick={() => setUndertone(val)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="v2-field-group">
              <label>{t("profile.skin")}</label>
              <div className="v2-pill-row">
                {(
                  [
                    ["dry", t("profile.skinDry")],
                    ["combination", t("profile.skinCombo")],
                    ["oily", t("profile.skinOily")],
                    ["normal", t("profile.skinNormal")],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={`v2-pill-btn ${skinProfile === val ? "is-active" : ""}`}
                    onClick={() => setSkinProfile(val)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="v2-field-group">
              <label>{t("profile.styleAnchor")}</label>
              <div className="v2-pill-row">
                {(Object.keys(STYLE_ANCHOR_META) as StyleAnchor[]).map((anchor) => (
                  <button
                    key={anchor}
                    type="button"
                    className={`v2-pill-btn ${styleAnchor === anchor ? "is-active" : ""}`}
                    onClick={() => setStyleAnchor(anchor)}
                  >
                    {language === "en-US" ? STYLE_ANCHOR_META[anchor].nameEn : STYLE_ANCHOR_META[anchor].nameZh}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="v2-onboard-section">
            <h3>{t("onboarding.stepAnchorTitle")}</h3>
            <p className="v2-hint-text">{t("onboarding.stepAnchorHint")}</p>
            <div className="v2-anchor-grid">
              {starterSkus.map((sku) => {
                const picked = selectedAnchorIds.includes(sku.id);
                return (
                  <button
                    key={sku.id}
                    type="button"
                    className={`v2-anchor-tile ${picked ? "is-active" : ""}`}
                    onClick={() => toggleAnchor(sku.id)}
                  >
                    <span className="v2-swatch-dot" style={{ backgroundColor: sku.color }} />
                    <div className="v2-anchor-copy">
                      <strong>{language === "en-US" ? sku.brand.replace(/\s*[\u4e00-\u9fff]+.*$/, "").trim() || sku.brand : sku.brand}</strong>
                      <span>{language === "en-US" ? sku.name : sku.nameZh}</span>
                      <small>{language === "en-US" ? sku.shade : sku.shadeZh || sku.shade}</small>
                    </div>
                    {picked ? <CheckIcon className="v2-check-mark" /> : null}
                  </button>
                );
              })}
            </div>
            <p className="v2-hint-text">{t("onboarding.anchorOptional")}</p>
          </div>
        ) : null}

        <div className="v2-dialog-foot">
          <button type="button" className="v2-btn-ghost" onClick={onSkip}>
            {t("onboarding.skipBtn")}
          </button>
          <div className="v2-foot-actions">
            {step > 1 ? (
              <button
                type="button"
                className="v2-btn-secondary"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              >
                {t("common.back")}
              </button>
            ) : null}
            {step < 3 ? (
              <button
                type="button"
                className="v2-btn-primary"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              >
                {t("common.next")}
              </button>
            ) : (
              <button type="button" data-onboarding-finish className="v2-btn-primary" onClick={finish}>
                {t("onboarding.startBtn")}
              </button>
            )}
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
