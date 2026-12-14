"use client";

import { useEffect, useState } from "react";
import { Theme } from "@radix-ui/themes";
import { ArrowLeftIcon, CheckCircledIcon } from "@radix-ui/react-icons";
import { healthReport, type CatalogHealthReport } from "../catalog-data";
import { I18nProvider, createTranslator } from "../i18n";
import { baseAssetPrefix } from "../lib/assets";
import { fetchAdminLogs, fetchAdminMetrics } from "../server-api";

export default function AdminPage() {
  const t = createTranslator("zh-CN");
  const [mode, setMode] = useState<"static" | "server">("static");
  const [report, setReport] = useState<CatalogHealthReport>(healthReport);
  const [metrics, setMetrics] = useState<Record<string, unknown>>({});
  const [logs, setLogs] = useState<Array<Record<string, unknown>>>([]);
  const homeHref = baseAssetPrefix() ? `${baseAssetPrefix()}/` : "/";

  useEffect(() => {
    let active = true;
    void fetchAdminMetrics("local-admin")
      .then(async (res) => {
        if (!active) return;
        setMode(res.mode);
        setReport(res.catalogHealth);
        setMetrics(res.metrics);
        if (res.mode === "server") {
          const recentLogs = await fetchAdminLogs("local-admin", 30);
          if (active) setLogs(recentLogs);
        }
      })
      .catch(() => {
        if (!active) return;
        // Fallback smoothly to build-time snapshot without blocking error banner
        setMode("static");
        setReport(healthReport);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Theme appearance="light" accentColor="tomato" grayColor="sand" radius="medium">
      <I18nProvider locale="zh-CN">
        <div className="v2-admin-shell" data-admin-console>
          <header className="v2-admin-head">
            <div>
              <span className="v2-eyebrow">INTERNAL INSPECTOR · ISOLATED ROUTE</span>
              <h1>{t("admin.title")}</h1>
              <p>{t("admin.subtitle")}</p>
            </div>
            <a href={homeHref} className="v2-btn-secondary">
              <ArrowLeftIcon />
              <span>{t("admin.backToApp")}</span>
            </a>
          </header>

          {mode === "static" ? (
            <div className="v2-admin-notice">
              <CheckCircledIcon />
              <span>{t("admin.staticNotice")}</span>
            </div>
          ) : null}

          <section className="v2-admin-kpi-grid">
            <div className="v2-metric">
              <small>Total SPUs</small>
              <strong className="v2-num">{report.totalSpus}</strong>
              <span>{report.totalBrands} verified brands</span>
            </div>
            <div className="v2-metric">
              <small>Total Real SKUs</small>
              <strong className="v2-num">{report.totalSkus}</strong>
              <span>
                Beauty {report.byDomain.beauty} · Accents {report.byDomain.accent}
              </span>
            </div>
            <div className="v2-metric">
              <small>CN / US Coverage</small>
              <strong className="v2-num">
                {report.coverage.cnOffers} / {report.coverage.usOffers}
              </strong>
              <span>CN Local Official: {report.coverage.cnLocalOfficial}</span>
            </div>
            <div className="v2-metric">
              <small>Official Images & Tutorials</small>
              <strong className="v2-num">
                {report.coverage.withOfficialImage} / {report.totalSkus}
              </strong>
              <span>{report.totalTutorials} curated tutorials</span>
            </div>
          </section>

          <div className="v2-admin-two-col">
            <section className="v2-panel-card">
              <h3>{t("admin.categoryCoverage")}</h3>
              <div className="v2-admin-bars">
                {Object.entries(report.byCategory).map(([cat, count]) => (
                  <div key={cat} className="v2-admin-bar-row">
                    <span>{t(`category.${cat}`)}</span>
                    <div className="v2-admin-bar-track">
                      <div
                        className="v2-admin-bar-fill"
                        style={{ width: `${Math.min(100, (count / 20) * 100)}%` }}
                      />
                    </div>
                    <strong className="v2-num">{count}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="v2-panel-card">
              <h3>{t("admin.apiObservabilityTitle")}</h3>
              <p className="v2-hint-text">
                Mode: <strong>{mode}</strong> · Updated: <code>{report.sourceFetchedAt}</code>
              </p>
              <pre className="v2-admin-pre">{JSON.stringify({ originBreakdown: report.byOrigin, metrics }, null, 2)}</pre>
              {logs.length > 0 ? (
                <div className="v2-admin-logs">
                  <h4>Recent API Logs</h4>
                  <pre className="v2-admin-pre">{JSON.stringify(logs.slice(0, 8), null, 2)}</pre>
                </div>
              ) : null}
            </section>
          </div>
        </div>
      </I18nProvider>
    </Theme>
  );
}
