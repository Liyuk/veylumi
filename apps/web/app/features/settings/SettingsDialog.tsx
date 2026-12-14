"use client";

import { useState } from "react";
import { Dialog } from "@radix-ui/themes";
import { Cross2Icon, LockClosedIcon, ReloadIcon, TrashIcon } from "@radix-ui/react-icons";
import type { LocaleCode, MarketCode } from "../../../../../packages/domain";
import {
  clearByokSession,
  readByokSession,
  saveByokSession,
  type ByokSessionConfig,
  type LocalDb,
  type UserSettings,
} from "../../local-db";
import { useI18n } from "../../i18n";

export function SettingsDialog({
  open,
  db,
  onClose,
  onUpdateSettings,
  onResetDemo,
  onClearAll,
  onNotify,
}: {
  open: boolean;
  db: LocalDb;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onResetDemo: () => void;
  onClearAll: () => void;
  onNotify: (msg: string) => void;
}) {
  const { t, pick } = useI18n();
  const [byok, setByok] = useState<ByokSessionConfig>(() => readByokSession());

  const handleSaveByok = () => {
    saveByokSession(byok);
    onNotify(byok.apiKey.trim() ? t("settings.byokReady") : t("settings.byokUnconfigured"));
  };

  const handleClearByok = () => {
    clearByokSession();
    setByok(readByokSession());
    onNotify(t("settings.byokUnconfigured"));
  };

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Content className="v2-dialog v2-settings-dialog" aria-describedby="v2-settings-desc">
        <div className="v2-dialog-head">
          <div>
            <span className="v2-eyebrow">Veylumi V2</span>
            <Dialog.Title className="v2-dialog-title">{t("settings.title")}</Dialog.Title>
          </div>
          <button type="button" className="v2-close-icon-btn" onClick={onClose} aria-label={t("common.close")}>
            <Cross2Icon />
          </button>
        </div>
        <p id="v2-settings-desc" className="v2-dialog-sub">
          {t("settings.subtitle")}
        </p>

        <div className="v2-settings-stack">
          <section className="v2-settings-section">
            <h4>{t("settings.sectionPrefs")}</h4>
            <div className="v2-field-group-inline">
              <div>
                <label>{pick("当前购买国家视角", "Buying Market")}</label>
                <div className="v2-pill-row">
                  {(["CN", "US"] as MarketCode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`v2-pill-btn ${db.settings.market === m ? "is-active" : ""}`}
                      onClick={() => onUpdateSettings({ market: m })}
                    >
                      {m === "CN" ? t("market.cn") : t("market.us")}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label>{t("language.switchLabel")}</label>
                <div className="v2-pill-row">
                  {(["zh-CN", "en-US"] as LocaleCode[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      className={`v2-pill-btn ${db.settings.language === lang ? "is-active" : ""}`}
                      onClick={() => onUpdateSettings({ language: lang })}
                    >
                      {lang === "zh-CN" ? "简体中文" : "English"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="v2-checkbox-row">
              <input
                type="checkbox"
                checked={db.settings.savePhotosForThreeDays}
                onChange={(e) => onUpdateSettings({ savePhotosForThreeDays: e.target.checked })}
              />
              <span>{t("studio.retain3DaysLabel")}</span>
            </label>
          </section>

          <section className="v2-settings-section">
            <h4>{t("settings.sectionByok")}</h4>
            <p className="v2-byok-disclosure">
              <LockClosedIcon />
              <span>{t("settings.byokDisclosure")}</span>
            </p>

            <div className="v2-form-stack">
              <label>
                <span>{t("settings.byokEndpoint")}</span>
                <input
                  type="url"
                  value={byok.baseUrl}
                  onChange={(e) => setByok({ ...byok, baseUrl: e.target.value })}
                  placeholder="https://api.openai.com/v1"
                />
              </label>

              <label>
                <span>{t("settings.byokModel")}</span>
                <input
                  type="text"
                  value={byok.model}
                  onChange={(e) => setByok({ ...byok, model: e.target.value })}
                  placeholder="gpt-4o-mini"
                />
              </label>

              <label>
                <span>{t("settings.byokApiKey")}</span>
                <input
                  type="password"
                  value={byok.apiKey}
                  onChange={(e) => setByok({ ...byok, apiKey: e.target.value })}
                  placeholder="sk-..."
                  autoComplete="off"
                />
              </label>
            </div>

            <p className="v2-hint-text">{t("settings.byokSessionHint")}</p>

            <div className="v2-foot-actions">
              <button type="button" className="v2-btn-primary" onClick={handleSaveByok}>
                {t("settings.byokTestBtn")}
              </button>
              <button type="button" className="v2-btn-secondary" onClick={handleClearByok}>
                {t("settings.byokClearBtn")}
              </button>
            </div>
          </section>

          <section className="v2-settings-section">
            <h4>{t("settings.sectionData")}</h4>
            <div className="v2-foot-actions">
              <button
                type="button"
                className="v2-btn-secondary"
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
              >
                <ReloadIcon />
                <span>{t("settings.resetDemoBtn")}</span>
              </button>
              <button
                type="button"
                className="v2-btn-danger"
                onClick={() => {
                  onClearAll();
                  onClose();
                }}
              >
                <TrashIcon />
                <span>{t("settings.clearAllBtn")}</span>
              </button>
            </div>
          </section>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
