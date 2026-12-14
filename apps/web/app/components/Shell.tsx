"use client";

import type { ReactNode } from "react";
import {
  ArchiveIcon,
  BackpackIcon,
  CameraIcon,
  GearIcon,
  LockClosedIcon,
  PersonIcon,
  SunIcon,
} from "@radix-ui/react-icons";
import type { LocaleCode, MarketCode, PhotoAsset } from "../../../../packages/domain";
import { useI18n } from "../i18n";

export type AppSectionId = "atelier" | "studio" | "catalog" | "me";

export function Shell({
  activeTab,
  onSelectTab,
  market,
  onChangeMarket,
  language,
  onChangeLanguage,
  photos,
  vanityCount,
  displayName,
  onOpenSettings,
  children,
}: {
  activeTab: AppSectionId;
  onSelectTab: (tab: AppSectionId) => void;
  market: MarketCode;
  onChangeMarket: (market: MarketCode) => void;
  language: LocaleCode;
  onChangeLanguage: (language: LocaleCode) => void;
  photos: PhotoAsset[];
  vanityCount: number;
  displayName: string;
  onOpenSettings: () => void;
  children: ReactNode;
}) {
  const { t, pick } = useI18n();
  const activeThumbs = photos.filter((p) => p.retention === "3d" && p.deletedAt === null).length;

  const navItems: Array<{ id: AppSectionId; label: string; icon: ReactNode }> = [
    { id: "atelier", label: t("nav.atelier"), icon: <SunIcon /> },
    { id: "studio", label: t("nav.studio"), icon: <CameraIcon /> },
    { id: "catalog", label: t("nav.catalog"), icon: <ArchiveIcon /> },
    { id: "me", label: t("nav.me"), icon: <PersonIcon /> },
  ];

  return (
    <div className="v2-app-shell">
      <aside className="v2-sidebar" aria-label={pick("主导航", "Primary Navigation")}>
        <div className="v2-brand-lockup">
          <div className="v2-brand-mark" aria-hidden="true">
            V
          </div>
          <div>
            <strong>{t("app.name")}</strong>
            <span>{pick("肤色与妆造工作台", "Shade & Look Studio")}</span>
          </div>
        </div>

        <nav className="v2-side-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              data-nav-tab={item.id}
              className={`v2-side-nav-btn ${activeTab === item.id ? "is-active" : ""}`}
              onClick={() => onSelectTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.id === "me" && vanityCount > 0 ? (
                <em className="v2-nav-count v2-num">{vanityCount}</em>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="v2-sidebar-foot">
          <div className="v2-sidebar-privacy">
            <LockClosedIcon />
            <div>
              <strong>{activeThumbs > 0 ? t("privacy.pillAutoPurge") : t("privacy.pillSafe")}</strong>
              <small>{t("privacy.noOriginalSaved")}</small>
            </div>
          </div>

          <button type="button" className="v2-profile-btn" onClick={onOpenSettings}>
            <BackpackIcon />
            <div>
              <strong>{displayName}</strong>
              <span>{t("nav.settings")}</span>
            </div>
            <GearIcon />
          </button>
        </div>
      </aside>

      <div className="v2-main-frame">
        <header className="v2-topbar">
          <div className="v2-topbar-left">
            <span className="v2-mobile-brand">{t("app.name")}</span>
            <button
              type="button"
              className={`v2-privacy-pill ${activeThumbs > 0 ? "is-retained" : ""}`}
              onClick={() => onSelectTab("me")}
              title={t("privacy.noOriginalSaved")}
            >
              <LockClosedIcon />
              <span>{activeThumbs > 0 ? t("privacy.pillAutoPurge") : t("privacy.pillSafe")}</span>
            </button>
          </div>

          <div className="v2-topbar-controls">
            <div className="v2-seg-switch" role="group" aria-label={pick("市场币种", "Country Market")}>
              <button
                type="button"
                data-market-btn="CN"
                className={market === "CN" ? "is-active" : ""}
                onClick={() => onChangeMarket("CN")}
              >
                CN ¥
              </button>
              <button
                type="button"
                data-market-btn="US"
                className={market === "US" ? "is-active" : ""}
                onClick={() => onChangeMarket("US")}
              >
                US $
              </button>
            </div>

            <div className="v2-seg-switch" role="group" aria-label={t("language.switchLabel")}>
              <button
                type="button"
                data-lang-btn="zh-CN"
                className={language === "zh-CN" ? "is-active" : ""}
                onClick={() => onChangeLanguage("zh-CN")}
              >
                中文
              </button>
              <button
                type="button"
                data-lang-btn="en-US"
                className={language === "en-US" ? "is-active" : ""}
                onClick={() => onChangeLanguage("en-US")}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              className="v2-topbar-settings-btn"
              aria-label={t("nav.settings")}
              onClick={onOpenSettings}
            >
              <GearIcon />
            </button>
          </div>
        </header>

        <main className="v2-page-body">{children}</main>
      </div>

      <nav className="v2-mobile-tabbar" aria-label={pick("移动端导航", "Mobile Navigation")}>
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            data-mobile-tab={item.id}
            className={`v2-mobile-tab ${activeTab === item.id ? "is-active" : ""}`}
            onClick={() => onSelectTab(item.id)}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
