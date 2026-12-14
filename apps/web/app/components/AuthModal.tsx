"use client";

import { useState } from "react";
import { Dialog } from "@radix-ui/themes";
import { CheckIcon, Cross2Icon, MagicWandIcon, PersonIcon } from "@radix-ui/react-icons";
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
import { VeylumiMark } from "./BrandLogo";

const ANCHOR_SUGGESTION_IDS = [99, 112, 124, 130, 132, 1, 33, 45];

export function AuthModal({
  open,
  onClose,
  initialDna,
  initialMarket,
  initialLanguage,
  initialDisplayName,
  allSkus,
  onInstantSignIn,
  onCompleteCalibration,
}: {
  open: boolean;
  onClose: () => void;
  initialDna: StyleDNA;
  initialMarket: MarketCode;
  initialLanguage: LocaleCode;
  initialDisplayName: string;
  allSkus: CatalogSku[];
  onInstantSignIn: (displayName: string) => Promise<void> | void;
  onCompleteCalibration: (payload: {
    market: MarketCode;
    language: LocaleCode;
    styleDNA: Partial<StyleDNA>;
    seedVanity: Record<number, VanityItemStatus>;
  }) => Promise<void> | void;
}) {
  const { t, locale, pick } = useI18n();
  const [mode, setMode] = useState<"instant" | "calibrate">("instant");
  const [nameInput, setNameInput] = useState(initialDisplayName || "Yuki");

  const [market, setMarket] = useState<MarketCode>(initialMarket);
  const [language, setLanguage] = useState<LocaleCode>(initialLanguage);
  const [undertone, setUndertone] = useState<Exclude<Undertone, "unknown">>(initialDna.undertone);
  const [skinProfile, setSkinProfile] = useState<Exclude<SkinProfile, "unknown">>(initialDna.skinProfile);
  const [styleAnchor, setStyleAnchor] = useState<StyleAnchor>(initialDna.styleAnchor);
  const [selectedAnchorIds, setSelectedAnchorIds] = useState<number[]>(
    initialDna.anchorProductIds.slice(0, 2),
  );

  const starterSkus = allSkus.filter((s) => ANCHOR_SUGGESTION_IDS.includes(s.id)).slice(0, 8);

  const toggleAnchor = (id: number) => {
    setSelectedAnchorIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Content className="v2-dialog m2-auth-dialog" aria-describedby="m2-auth-desc">
        <div className="v2-dialog-head">
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
            <VeylumiMark size={30} />
            <div>
              <span className="v2-eyebrow">VEYLUMI MEMBER ATELIER</span>
              <Dialog.Title className="v2-dialog-title">{t("auth.modalTitle")}</Dialog.Title>
            </div>
          </div>
          <button type="button" className="v2-close-icon-btn" onClick={onClose} aria-label={t("common.close")}>
            <Cross2Icon />
          </button>
        </div>

        <p id="m2-auth-desc" className="v2-dialog-sub">
          {t("auth.modalSub")}
        </p>

        <div className="v2-mode-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "instant"}
            className={`v2-mode-tab ${mode === "instant" ? "is-active" : ""}`}
            onClick={() => setMode("instant")}
          >
            <PersonIcon />
            <span>{t("auth.tabInstant")}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "calibrate"}
            className={`v2-mode-tab ${mode === "calibrate" ? "is-active" : ""}`}
            onClick={() => setMode("calibrate")}
          >
            <MagicWandIcon />
            <span>{t("auth.tabCalibrate")}</span>
          </button>
        </div>

        {mode === "instant" ? (
          <div className="m2-auth-instant-box">
            <h3>{t("auth.instantTitle")}</h3>
            <p className="v2-hint-text">{t("auth.instantDesc")}</p>
            <label className="m2-name-field">
              <span>{t("auth.nameLabel")}</span>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Yuki"
              />
            </label>
            <div className="v2-dialog-foot">
              <button type="button" className="v2-btn-ghost" onClick={onClose}>
                {t("common.skip")}
              </button>
              <button
                type="button"
                data-auth-submit
                className="v2-btn-primary"
                onClick={async () => {
                  await onInstantSignIn(nameInput.trim() || "Yuki");
                  onClose();
                }}
              >
                <span>{t("auth.instantBtn", { name: nameInput.trim() || "Yuki" })}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="v2-onboard-section">
            <div className="v2-field-group-inline">
              <div>
                <label>{pick("当前国家购买视角", "Buying Region")}</label>
                <div className="v2-pill-row">
                  <button
                    type="button"
                    className={`v2-pill-btn ${market === "CN" ? "is-active" : ""}`}
                    onClick={() => setMarket("CN")}
                  >
                    CN ¥
                  </button>
                  <button
                    type="button"
                    className={`v2-pill-btn ${market === "US" ? "is-active" : ""}`}
                    onClick={() => setMarket("US")}
                  >
                    US $
                  </button>
                </div>
              </div>
              <div>
                <label>{t("language.switchLabel")}</label>
                <div className="v2-pill-row">
                  <button
                    type="button"
                    className={`v2-pill-btn ${language === "zh-CN" ? "is-active" : ""}`}
                    onClick={() => setLanguage("zh-CN")}
                  >
                    中文
                  </button>
                  <button
                    type="button"
                    className={`v2-pill-btn ${language === "en-US" ? "is-active" : ""}`}
                    onClick={() => setLanguage("en-US")}
                  >
                    EN
                  </button>
                </div>
              </div>
            </div>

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
                    {locale === "en-US" ? STYLE_ANCHOR_META[anchor].nameEn : STYLE_ANCHOR_META[anchor].nameZh}
                  </button>
                ))}
              </div>
            </div>

            <div className="v2-field-group">
              <label>{t("onboarding.stepAnchorTitle")}</label>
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
                        <strong>{locale === "en-US" ? sku.brand.replace(/\s*[\u4e00-\u9fff]+.*$/, "").trim() || sku.brand : sku.brand}</strong>
                        <span>{locale === "en-US" ? sku.name : sku.nameZh}</span>
                        <small>{locale === "en-US" ? sku.shade : sku.shadeZh || sku.shade}</small>
                      </div>
                      {picked ? <CheckIcon className="v2-check-mark" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="v2-dialog-foot">
              <button type="button" className="v2-btn-ghost" onClick={onClose}>
                {t("common.cancel")}
              </button>
              <button
                type="button"
                className="v2-btn-primary"
                onClick={async () => {
                  const seedVanity: Record<number, VanityItemStatus> = {};
                  selectedAnchorIds.forEach((id) => {
                    seedVanity[id] = "holy-grail";
                  });
                  await onCompleteCalibration({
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
                  onClose();
                }}
              >
                {t("onboarding.startBtn")}
              </button>
            </div>
          </div>
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}
