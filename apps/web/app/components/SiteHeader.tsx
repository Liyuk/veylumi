"use client";

import { useState } from "react";
import { HamburgerMenuIcon, Cross1Icon, PersonIcon, LockClosedIcon } from "@radix-ui/react-icons";
import type { LocaleCode, MarketCode } from "../../../../packages/domain";
import { useI18n } from "../i18n";
import { appHref } from "../lib/assets";
import { VeylumiLogo } from "./BrandLogo";

export type PublicRouteKey =
  | "home"
  | "tutorials"
  | "how-it-works"
  | "catalog"
  | "shade-lab"
  | "dupes"
  | "looks"
  | "privacy";

export function SiteHeader({
  activeRoute,
  market,
  onChangeMarket,
  language,
  onChangeLanguage,
  authenticated,
  displayName,
  onOpenAuth,
  onSignOut,
}: {
  activeRoute: PublicRouteKey;
  market: MarketCode;
  onChangeMarket: (m: MarketCode) => void;
  language: LocaleCode;
  onChangeLanguage: (l: LocaleCode) => void;
  authenticated: boolean;
  displayName: string;
  onOpenAuth: () => void;
  onSignOut?: () => void;
}) {
  const { t, pick } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks: Array<{ key: PublicRouteKey; href: string; label: string }> = [
    { key: "home", href: appHref("/"), label: t("nav.home") },
    { key: "tutorials", href: appHref("/tutorials"), label: t("nav.tutorials") },
    { key: "looks", href: appHref("/looks/korean-soft"), label: t("nav.looks") },
    { key: "how-it-works", href: appHref("/how-it-works"), label: t("nav.howItWorks") },
    { key: "catalog", href: appHref("/catalog"), label: t("nav.catalogPublic") },
    { key: "shade-lab", href: appHref("/shade-lab"), label: t("nav.shadeLab") },
    { key: "dupes", href: appHref("/dupes"), label: t("nav.dupes") },
    { key: "privacy", href: appHref("/privacy"), label: t("nav.privacy") },
  ];

  return (
    <header className="m2-header">
      <div className="m2-header-inner">
        <div className="m2-header-brand-row">
          <a href={appHref("/")} className="m2-brand-pill" data-brand-home>
            <VeylumiLogo size="md" />
          </a>

          <nav className="m2-desktop-nav" aria-label={pick("全站导航", "Site Navigation")}>
            {navLinks.map((item) => (
              <a
                key={item.key}
                href={item.href}
                className={`m2-nav-link ${activeRoute === item.key ? "is-active" : ""}`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="m2-header-actions">
          <div className="v2-seg-switch" role="group" aria-label={pick("国家市场", "Market")}>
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

          {authenticated ? (
            <div className="m2-auth-group">
              <a href={appHref("/workspace")} className="m2-workspace-btn" data-enter-workspace>
                <PersonIcon />
                <span>
                  {displayName} · {t("nav.workspace")}
                </span>
              </a>
              {onSignOut ? (
                <button
                  type="button"
                  className="m2-signout-link"
                  onClick={onSignOut}
                  title={t("nav.signOut")}
                >
                  {t("nav.signOut")}
                </button>
              ) : null}
            </div>
          ) : (
            <button
              type="button"
              className="m2-signin-btn"
              data-open-auth
              onClick={onOpenAuth}
            >
              <LockClosedIcon />
              <span>{t("nav.signIn")}</span>
            </button>
          )}

          <button
            type="button"
            className="m2-hamburger-btn"
            aria-label={pick("切换菜单", "Toggle navigation menu")}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <Cross1Icon /> : <HamburgerMenuIcon />}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <nav className="m2-mobile-drawer" aria-label={pick("移动端全站菜单", "Mobile Navigation")}>
          {navLinks.map((item) => (
            <a
              key={item.key}
              href={item.href}
              className={`m2-mobile-nav-link ${activeRoute === item.key ? "is-active" : ""}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              {item.label}
            </a>
          ))}
          <a
            href={appHref("/studio")}
            className="m2-mobile-nav-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            {t("nav.studio")}
          </a>
        </nav>
      ) : null}
    </header>
  );
}
