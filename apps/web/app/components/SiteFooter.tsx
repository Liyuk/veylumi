"use client";

import { useI18n } from "../i18n";
import { appHref } from "../lib/assets";
import { VeylumiLogo } from "./BrandLogo";

export function SiteFooter() {
  const { t } = useI18n();

  return (
    <footer className="m2-footer">
      <div className="m2-footer-inner">
        <div className="m2-footer-brand">
          <a href={appHref("/")} className="m2-brand-pill">
            <VeylumiLogo size="lg" subtitle="DEWY SHADE ATELIER" />
          </a>
          <p>{t("footer.tagline")}</p>
        </div>

        <div className="m2-footer-cols">
          <div>
            <h4>{t("footer.colExplore")}</h4>
            <ul>
              <li>
                <a href={appHref("/")}>{t("nav.home")}</a>
              </li>
              <li>
                <a href={appHref("/tutorials")}>{t("nav.tutorials")}</a>
              </li>
              <li>
                <a href={appHref("/how-it-works")}>{t("nav.howItWorks")}</a>
              </li>
              <li>
                <a href={appHref("/looks/korean-soft")}>{t("style.koreanSoft")}</a>
              </li>
              <li>
                <a href={appHref("/looks/editorial-commute")}>{t("style.editorialCommute")}</a>
              </li>
            </ul>
          </div>

          <div>
            <h4>{t("footer.colTools")}</h4>
            <ul>
              <li>
                <a href={appHref("/studio")}>{t("nav.studio")}</a>
              </li>
              <li>
                <a href={appHref("/catalog")}>{t("nav.catalogPublic")}</a>
              </li>
              <li>
                <a href={appHref("/shade-lab")}>{t("nav.shadeLab")}</a>
              </li>
              <li>
                <a href={appHref("/dupes")}>{t("nav.dupes")}</a>
              </li>
              <li>
                <a href={appHref("/workspace")}>{t("nav.workspace")}</a>
              </li>
            </ul>
          </div>

          <div>
            <h4>{t("footer.colTrust")}</h4>
            <ul>
              <li>
                <a href={appHref("/privacy")}>{t("nav.privacy")}</a>
              </li>
              <li>
                <a href={appHref("/dupes/spu-fwee-pudding-pot")}>
                  fwee · Pudding Pot Dupe
                </a>
              </li>
              <li>
                <a href={appHref("/catalog/spu-rare-soft-pinch-blush")}>
                  Rare Beauty · Hope
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="m2-footer-bottom">
        <span>Veylumi Personal Beauty &amp; Shade Intelligence</span>
        <span>CN ¥ · US $ · CIELAB ΔE · Zero-Storage Privacy</span>
      </div>
    </footer>
  );
}
