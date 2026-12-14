"use client";

import { useEffect, useMemo, useState } from "react";
import { Theme } from "@radix-ui/themes";
import {
  generateCompleteLook,
  type CatalogSku,
  type FeedbackKind,
  type LookbookRecord,
  type OccasionId,
  type PriceTier,
  type SeasonId,
  type StyleAnchor,
  type TopNecklineColorId,
} from "../../../../packages/domain";
import { products, skuById } from "../catalog-data";
import { I18nProvider } from "../i18n";
import { getLatestCheckIn } from "../local-db";
import { startPhotoAnalysis } from "../server-api";
import type { SamplePersona } from "../lib/assets";
import { useVeylumiStore } from "../lib/use-veylumi-store";
import { Shell, type AppSectionId } from "./Shell";
import { AuthModal } from "./AuthModal";
import { ProductDetailDrawer } from "./ProductDetailDrawer";
import { AtelierView } from "../features/atelier/AtelierView";
import { LookStudioView } from "../features/studio/LookStudioView";
import { CatalogView, type CatalogSubTab } from "../features/catalog/CatalogView";
import { MySpaceView, type MySpaceSubTab } from "../features/my-space/MySpaceView";
import { SettingsDialog } from "../features/settings/SettingsDialog";

export function WorkbenchClient({
  defaultTab = "atelier",
}: {
  defaultTab?: AppSectionId;
}) {
  const {
    db,
    locale,
    market,
    t,
    toastMessage,
    showToast,
    dispatchOp,
    replaceDbDirect,
    setLanguage,
    setMarket,
    signInDemo,
    signOutDemo,
    completeCalibration,
  } = useVeylumiStore();

  const [activeTab, setActiveTab] = useState<AppSectionId>(defaultTab);
  const [catalogSubTab, setCatalogSubTab] = useState<CatalogSubTab>("beauty");
  const [mySpaceSubTab, setMySpaceSubTab] = useState<MySpaceSubTab>("vanity");

  const [selectedSku, setSelectedSku] = useState<CatalogSku | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const [studioLookId, setStudioLookId] = useState<string | null>(null);
  const [anchorSkuId, setAnchorSkuId] = useState<number | null>(null);
  const [studioInitialMode, setStudioInitialMode] = useState<"no-photo" | "persona" | "upload">("no-photo");
  const [studioInitialStyle, setStudioInitialStyle] = useState<StyleAnchor | null>(null);

  const [shadeLabRefId, setShadeLabRefId] = useState<number>(1);
  const [shadeLabLocalOnly, setShadeLabLocalOnly] = useState(false);
  const [compareLeftId, setCompareLeftId] = useState<number>(1);
  const [compareRightId, setCompareRightId] = useState<number>(8);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      const qs = new URLSearchParams(window.location.search);
      const qTab = qs.get("tab");
      if (qTab === "atelier" || qTab === "studio" || qTab === "catalog" || qTab === "me") {
        setActiveTab(qTab);
      }
      const qSub = qs.get("sub");
      if (qSub === "profile" || qSub === "vanity" || qSub === "wishlist" || qSub === "history" || qSub === "privacy") {
        setMySpaceSubTab(qSub);
      }
      const qMode = qs.get("mode");
      if (qMode === "upload" || qMode === "persona" || qMode === "no-photo") {
        setStudioInitialMode(qMode);
      }
      const qStyle = qs.get("style");
      if (
        qStyle === "editorial-commute" ||
        qStyle === "korean-soft" ||
        qStyle === "minimalist-western" ||
        qStyle === "romantic-french" ||
        qStyle === "modern-chinese"
      ) {
        setStudioInitialStyle(qStyle);
      }
      const qAnchor = Number(qs.get("anchor"));
      if (Number.isInteger(qAnchor) && qAnchor > 0) {
        setAnchorSkuId(qAnchor);
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const anchorSku = anchorSkuId ? skuById.get(anchorSkuId) ?? null : null;

  const projectLookForLocaleAndMarket = (raw: LookbookRecord): LookbookRecord => {
    const hasCjk = /[\u4e00-\u9fff]/.test(raw.title);
    const localeMismatch = hasCjk !== (locale === "zh-CN");
    const marketMismatch = raw.market !== market;
    if (!localeMismatch && !marketMismatch) {
      return raw;
    }
    const reprojected = generateCompleteLook({
      id: raw.id,
      userId: raw.userId,
      styleDNA: { ...db.styleDNA, market },
      occasion: raw.occasion,
      season: raw.season,
      styleAnchor: raw.styleAnchor,
      topColorId: raw.topColorId,
      budgetTier: raw.budgetTier,
      anchorSku: raw.sourceAnchorSkuId ? skuById.get(raw.sourceAnchorSkuId) ?? null : null,
      allSkus: products,
      vanityMap: db.vanityItems,
      feedback: db.feedback,
      lastPracticeCheckIn: getLatestCheckIn(db),
      photoAssetId: raw.photoAssetId,
      analysisJobId: raw.analysisJobId,
      provider: raw.provider,
      previewImageUrl: raw.previewImageUrl,
      imageProvider: raw.imageProvider,
      previewDisclosure: raw.previewDisclosure,
      locale,
    });
    return {
      ...reprojected,
      createdAt: raw.createdAt,
      slotOverrides: raw.slotOverrides,
      completedStepIds: raw.completedStepIds,
      practiceCheckIn: raw.practiceCheckIn,
      visibility: raw.visibility,
    };
  };

  const [atelierSalt, setAtelierSalt] = useState(0);
  const todayLook = useMemo<LookbookRecord>(() => {
    const matchedSaved = db.lookbooks.find(
      (look) =>
        look.topColorId === db.styleDNA.defaultTopColor &&
        look.market === db.settings.market &&
        look.styleAnchor === db.styleDNA.styleAnchor,
    );
    if (matchedSaved && atelierSalt === 0) {
      return projectLookForLocaleAndMarket(matchedSaved);
    }
    return generateCompleteLook({
      id: `look_today_${db.styleDNA.defaultTopColor}_${market}_${atelierSalt}`,
      userId: db.user.id,
      styleDNA: { ...db.styleDNA, market },
      occasion: "quick-commute",
      season: "spring-summer",
      styleAnchor: db.styleDNA.styleAnchor,
      topColorId: db.styleDNA.defaultTopColor,
      budgetTier: db.styleDNA.budgetTier,
      allSkus: products,
      vanityMap: db.vanityItems,
      feedback: db.feedback,
      lastPracticeCheckIn: getLatestCheckIn(db),
      locale,
    });
  }, [db, market, locale, atelierSalt]);

  const activeStudioLook = useMemo<LookbookRecord | null>(() => {
    if (studioLookId) {
      const found = db.lookbooks.find((item) => item.id === studioLookId);
      if (found) return projectLookForLocaleAndMarket(found);
    }
    const fallback = db.lookbooks[0] ?? todayLook;
    return fallback ? projectLookForLocaleAndMarket(fallback) : null;
  }, [db.lookbooks, studioLookId, todayLook, locale, market]);

  const handleChangeTopColor = (topColorId: TopNecklineColorId) => {
    setAtelierSalt(0);
    void dispatchOp({ operation: "updateStyleDNA", styleDNA: { defaultTopColor: topColorId } });
  };

  const handleRefreshTodayLook = () => {
    const generated = generateCompleteLook({
      id: `look_atelier_${Date.now()}`,
      userId: db.user.id,
      styleDNA: { ...db.styleDNA, market },
      occasion: "quick-commute",
      season: "spring-summer",
      styleAnchor: db.styleDNA.styleAnchor,
      topColorId: db.styleDNA.defaultTopColor,
      budgetTier: db.styleDNA.budgetTier,
      allSkus: products,
      vanityMap: db.vanityItems,
      feedback: db.feedback,
      lastPracticeCheckIn: getLatestCheckIn(db),
      locale,
    });
    setAtelierSalt((s) => s + 1);
    void dispatchOp({ operation: "saveLookbook", lookbook: generated }).then(() => {
      setStudioLookId(generated.id);
      showToast(locale === "zh-CN" ? "已按当前上衣与档案刷新今日妆容。" : "Refreshed today's look.");
    });
  };

  const handleGenerateNoPhotoLook = (config: {
    occasion: OccasionId;
    season: SeasonId;
    styleAnchor: StyleAnchor;
    topColorId: TopNecklineColorId;
    budgetTier: PriceTier;
    anchorSku: CatalogSku | null;
    prioritizeVanity?: boolean;
  }) => {
    const look = generateCompleteLook({
      id: `look_${Date.now()}`,
      userId: db.user.id,
      styleDNA: { ...db.styleDNA, market },
      occasion: config.occasion,
      season: config.season,
      styleAnchor: config.styleAnchor,
      topColorId: config.topColorId,
      budgetTier: config.budgetTier,
      anchorSku: config.anchorSku,
      allSkus: products,
      vanityMap: db.vanityItems,
      feedback: db.feedback,
      prioritizeVanity: config.prioritizeVanity,
      lastPracticeCheckIn: getLatestCheckIn(db),
      provider: "veylumi-look-engine-v2",
      locale,
    });
    void dispatchOp({ operation: "saveLookbook", lookbook: look }).then(() => {
      setStudioLookId(look.id);
      showToast(locale === "zh-CN" ? "已生成完整妆容卡与搭配建议。" : "Lookbook ready.");
    });
  };

  const handleRunPhotoLook = async (params: {
    file?: File | null;
    imageData?: string;
    fileName: string;
    mimeType: string;
    size: number;
    retain3d: boolean;
    occasion: OccasionId;
    season: SeasonId;
    styleAnchor: StyleAnchor;
    topColorId: TopNecklineColorId;
    budgetTier: PriceTier;
    anchorSkuId?: number | null;
    personaOverride?: SamplePersona | null;
    prioritizeVanity?: boolean;
    onStatus?: (s: "queued" | "running" | "completed") => void;
  }) => {
    try {
      const res = await startPhotoAnalysis(params);
      replaceDbDirect(res.db);
      setStudioLookId(res.lookbook.id);
      showToast(
        params.retain3d
          ? locale === "zh-CN"
            ? "已完成采样，已保存 3 天本地压缩缩略图。"
            : "Look generated; compressed thumbnail retained locally for 3 days."
          : locale === "zh-CN"
            ? "已完成采样，原图已立即丢弃。"
            : "Look generated; original image discarded.",
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Photo analysis failed");
    }
  };

  const handleFindLocalDupe = (sku: CatalogSku) => {
    setShadeLabRefId(sku.id);
    setShadeLabLocalOnly(true);
    setActiveTab("catalog");
    setCatalogSubTab("shade-lab");
  };

  const handleCompareShade = (sku: CatalogSku) => {
    setCompareLeftId(sku.id);
    const companion =
      products.find((s) => s.id !== sku.id && s.categoryId === sku.categoryId && s.domain === "beauty") ??
      products.find((s) => s.id !== sku.id && s.domain === "beauty");
    if (companion) setCompareRightId(companion.id);
    setActiveTab("catalog");
    setCatalogSubTab("shade-lab");
  };

  return (
    <Theme appearance="light" accentColor="pink" grayColor="slate" radius="large">
      <I18nProvider locale={locale}>
        <Shell
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          market={market}
          onChangeMarket={setMarket}
          language={locale}
          onChangeLanguage={setLanguage}
          photos={db.photos}
          vanityCount={
            db.ownedProductIds.length +
            db.customVanityItems.filter((item) => item.status === "owned" || item.status === "holy-grail").length
          }
          displayName={db.user.displayName}
          authenticated={db.authenticated}
          onOpenAuth={() => setAuthOpen(true)}
          onSignOut={() => void signOutDemo()}
          onOpenSettings={() => setSettingsOpen(true)}
        >
          {activeTab === "atelier" ? (
            <AtelierView
              db={db}
              todayLook={todayLook}
              onChangeTopColor={handleChangeTopColor}
              onRefreshTodayLook={handleRefreshTodayLook}
              onOpenStudio={(look) => {
                if (look) {
                  void dispatchOp({ operation: "saveLookbook", lookbook: look });
                  setStudioLookId(look.id);
                }
                setActiveTab("studio");
              }}
              onOpenEditProfile={() => {
                setMySpaceSubTab("profile");
                setActiveTab("me");
              }}
              onSelectSku={setSelectedSku}
              onToggleSave={(id) => void dispatchOp({ operation: "toggleSavedProduct", productId: id })}
              onToggleVanity={(id) => void dispatchOp({ operation: "toggleOwnedProduct", productId: id })}
              onFindLocalDupe={handleFindLocalDupe}
            />
          ) : null}

          {activeTab === "studio" ? (
            <LookStudioView
              key={`${studioInitialMode}_${studioInitialStyle ?? "default"}`}
              db={db}
              activeLook={activeStudioLook}
              anchorSku={anchorSku}
              initialMode={studioInitialMode}
              initialStyleAnchor={studioInitialStyle ?? undefined}
              onClearAnchorSku={() => setAnchorSkuId(null)}
              onGenerateNoPhoto={handleGenerateNoPhotoLook}
              onRunPhotoLook={handleRunPhotoLook}
              onUpdateLook={(lookId, patch) =>
                void dispatchOp({ operation: "updateLookbook", id: lookId, patch })
              }
              onUpdateStyleDNA={(patch) =>
                void dispatchOp({ operation: "updateStyleDNA", styleDNA: patch })
              }
              onAddFeedback={(kind: FeedbackKind, analysisId: string) => {
                void dispatchOp({
                  operation: "addFeedback",
                  feedback: { analysisId, kind, note: kind },
                });
                showToast(
                  locale === "zh-CN"
                    ? "已记录避雷信号，后续生成与推荐将自动绕开。"
                    : "Feedback logged; future looks will adapt.",
                );
              }}
              onSelectSku={setSelectedSku}
              onNotify={showToast}
            />
          ) : null}

          {activeTab === "catalog" ? (
            <CatalogView
              db={db}
              activeSubTab={catalogSubTab}
              onChangeSubTab={setCatalogSubTab}
              refSkuId={shadeLabRefId}
              onChangeRefSkuId={setShadeLabRefId}
              localDupesOnly={shadeLabLocalOnly}
              onChangeLocalDupesOnly={setShadeLabLocalOnly}
              compareLeftId={compareLeftId}
              onChangeCompareLeftId={setCompareLeftId}
              compareRightId={compareRightId}
              onChangeCompareRightId={setCompareRightId}
              onSelectSku={setSelectedSku}
              onToggleSave={(id) => void dispatchOp({ operation: "toggleSavedProduct", productId: id })}
              onToggleVanity={(id) => void dispatchOp({ operation: "toggleOwnedProduct", productId: id })}
              onFindLocalDupe={handleFindLocalDupe}
            />
          ) : null}

          {activeTab === "me" ? (
            <MySpaceView
              db={db}
              activeSubTab={mySpaceSubTab}
              onChangeSubTab={setMySpaceSubTab}
              onUpdateStyleDNA={(patch) => void dispatchOp({ operation: "updateStyleDNA", styleDNA: patch })}
              onSetVanityStatus={(productId, status) =>
                void dispatchOp({ operation: "setVanityItem", productId, status })
              }
              onSetVanityMeta={(productId, meta) =>
                void dispatchOp({ operation: "setVanityMeta", productId, meta })
              }
              onUpsertCustomVanity={(item) =>
                void dispatchOp({ operation: "upsertCustomVanityItem", item })
              }
              onDeleteCustomVanity={(id) =>
                void dispatchOp({ operation: "deleteCustomVanityItem", id })
              }
              onToggleSave={(id) => void dispatchOp({ operation: "toggleSavedProduct", productId: id })}
              onToggleVanity={(id) => void dispatchOp({ operation: "toggleOwnedProduct", productId: id })}
              onSelectSku={setSelectedSku}
              onFindLocalDupe={handleFindLocalDupe}
              onReopenLook={(look) => {
                setStudioLookId(look.id);
                setActiveTab("studio");
              }}
              onDeleteLook={(id) => void dispatchOp({ operation: "deleteLookbook", id })}
              onClearAllData={() => {
                void dispatchOp({ operation: "clearAllData" });
                showToast(t("privacy.clearedNotice"));
              }}
              onNotify={showToast}
            />
          ) : null}

          <ProductDetailDrawer
            sku={selectedSku}
            styleDNA={db.styleDNA}
            market={market}
            vanityItems={db.vanityItems}
            savedProductIds={db.savedProductIds}
            feedback={db.feedback}
            onClose={() => setSelectedSku(null)}
            onSwitchSku={setSelectedSku}
            onToggleSave={(id) => void dispatchOp({ operation: "toggleSavedProduct", productId: id })}
            onSetVanityStatus={(productId, status) =>
              void dispatchOp({ operation: "setVanityItem", productId, status })
            }
            onCompareShade={handleCompareShade}
            onBuildLookWithSku={(sku) => {
              setAnchorSkuId(sku.id);
              setActiveTab("studio");
            }}
          />

          <SettingsDialog
            key={settingsOpen ? "open" : "closed"}
            open={settingsOpen}
            db={db}
            onClose={() => setSettingsOpen(false)}
            onUpdateSettings={(patch) =>
              void dispatchOp({ operation: "updateSettings", settings: patch })
            }
            onResetDemo={() => {
              void dispatchOp({ operation: "resetDemoData" });
              showToast(t("common.reset"));
            }}
            onClearAll={() => {
              void dispatchOp({ operation: "clearAllData" });
              showToast(t("privacy.clearedNotice"));
            }}
            onNotify={showToast}
          />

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

          {toastMessage ? (
            <div className="v2-toast" role="status" aria-live="polite">
              {toastMessage}
            </div>
          ) : null}
        </Shell>
      </I18nProvider>
    </Theme>
  );
}
