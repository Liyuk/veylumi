"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Theme } from "@radix-ui/themes";
import {
  generateCompleteLook,
  type CatalogSku,
  type FeedbackKind,
  type LocaleCode,
  type LookbookRecord,
  type MarketCode,
  type OccasionId,
  type PriceTier,
  type SeasonId,
  type StyleAnchor,
  type StyleDNA,
  type TopNecklineColorId,
  type VanityItemStatus,
} from "../../../packages/domain";
import { products } from "./catalog-data";
import { I18nProvider, createTranslator } from "./i18n";
import {
  applyLocalOperation,
  createDefaultDb,
  getLatestCheckIn,
  seedColdStartData,
  type LocalDb,
  type StateOperation,
  type UserSettings,
} from "./local-db";
import { applyStateOperation, fetchDb, startPhotoAnalysis } from "./server-api";
import type { SamplePersona } from "./lib/assets";
import { Shell, type AppSectionId } from "./components/Shell";
import { OnboardingModal } from "./components/OnboardingModal";
import { ProductDetailDrawer } from "./components/ProductDetailDrawer";
import { AtelierView } from "./features/atelier/AtelierView";
import { LookStudioView } from "./features/studio/LookStudioView";
import { CatalogView, type CatalogSubTab } from "./features/catalog/CatalogView";
import { MySpaceView, type MySpaceSubTab } from "./features/my-space/MySpaceView";
import { SettingsDialog } from "./features/settings/SettingsDialog";

function buildInitialSsrDb(): LocalDb {
  return seedColdStartData({ ...createDefaultDb(), onboardingCompleted: true }, products, "zh-CN");
}

export default function HomePage() {
  const [db, setDb] = useState<LocalDb>(() => buildInitialSsrDb());
  const dbRef = useRef<LocalDb>(db);

  useEffect(() => {
    dbRef.current = db;
  }, [db]);

  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<AppSectionId>("atelier");
  const [catalogSubTab, setCatalogSubTab] = useState<CatalogSubTab>("beauty");
  const [mySpaceSubTab, setMySpaceSubTab] = useState<MySpaceSubTab>("vanity");

  const [selectedSku, setSelectedSku] = useState<CatalogSku | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [studioLookId, setStudioLookId] = useState<string | null>(null);
  const [anchorSku, setAnchorSku] = useState<CatalogSku | null>(null);

  const [shadeLabRefId, setShadeLabRefId] = useState<number>(1);
  const [shadeLabLocalOnly, setShadeLabLocalOnly] = useState(false);
  const [compareLeftId, setCompareLeftId] = useState<number>(1);
  const [compareRightId, setCompareRightId] = useState<number>(8);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Hydrate strictly once on mount — prevents P0 race where language switches re-trigger fetchDb
  useEffect(() => {
    let active = true;
    void fetchDb()
      .then((loaded) => {
        if (!active) return;
        const normalized =
          loaded.onboardingCompleted && loaded.lookbooks.length === 0
            ? seedColdStartData(loaded, products, loaded.settings.language)
            : loaded;
        dbRef.current = normalized;
        setDb(normalized);
        if (normalized.lookbooks[0]) {
          setStudioLookId(normalized.lookbooks[0].id);
        }
        setHydrated(true);
      })
      .catch(() => {
        if (!active) return;
        setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const dispatchOp = useCallback(async (op: StateOperation) => {
    const previous = dbRef.current;
    const optimistic = applyLocalOperation(previous, op);
    dbRef.current = optimistic;
    setDb(optimistic);
    try {
      const persisted = await applyStateOperation(op, previous.revision);
      dbRef.current = persisted;
      setDb(persisted);
      return persisted;
    } catch {
      return optimistic;
    }
  }, []);

  const locale = db.settings.language;
  const market = db.settings.market;
  const t = useMemo(() => createTranslator(locale), [locale]);

  const [atelierSalt, setAtelierSalt] = useState(0);
  const todayLook = useMemo<LookbookRecord>(() => {
    const matchedSaved = db.lookbooks.find(
      (look) =>
        look.topColorId === db.styleDNA.defaultTopColor &&
        look.market === db.settings.market &&
        look.styleAnchor === db.styleDNA.styleAnchor,
    );
    if (matchedSaved && atelierSalt === 0) {
      return matchedSaved;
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
      if (found) return found;
    }
    return db.lookbooks[0] ?? todayLook;
  }, [db.lookbooks, studioLookId, todayLook]);

  const handleChangeLanguage = (nextLang: LocaleCode) => {
    void dispatchOp({ operation: "updateSettings", settings: { language: nextLang } });
  };

  const handleChangeMarket = (nextMarket: MarketCode) => {
    void dispatchOp({ operation: "updateSettings", settings: { market: nextMarket } });
  };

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

  const handleCompleteOnboarding = (payload: {
    market: MarketCode;
    language: LocaleCode;
    styleDNA: Partial<StyleDNA>;
    seedVanity: Record<number, VanityItemStatus>;
  }) => {
    const current = dbRef.current;
    const nextDna: StyleDNA = { ...current.styleDNA, ...payload.styleDNA, market: payload.market };
    const seededPreview = seedColdStartData(
      {
        ...current,
        onboardingCompleted: true,
        styleDNA: nextDna,
        vanityItems: { ...current.vanityItems, ...payload.seedVanity },
        settings: { ...current.settings, market: payload.market, language: payload.language },
      },
      products,
      payload.language,
    );

    void dispatchOp({
      operation: "completeOnboarding",
      styleDNA: nextDna,
      settings: { market: payload.market, language: payload.language },
      seedVanity: seededPreview.vanityItems,
      seedSavedIds: seededPreview.savedProductIds,
      seedLookbook: seededPreview.lookbooks[0] ?? null,
    }).then((persisted) => {
      if (persisted.lookbooks[0]) {
        setStudioLookId(persisted.lookbooks[0].id);
      }
    });
  };

  const handleSkipOnboarding = () => {
    const current = dbRef.current;
    const seededPreview = seedColdStartData(
      { ...current, onboardingCompleted: true },
      products,
      current.settings.language,
    );
    void dispatchOp({
      operation: "completeOnboarding",
      seedVanity: seededPreview.vanityItems,
      seedSavedIds: seededPreview.savedProductIds,
      seedLookbook: seededPreview.lookbooks[0] ?? null,
    }).then((persisted) => {
      if (persisted.lookbooks[0]) setStudioLookId(persisted.lookbooks[0].id);
    });
  };

  const handleGenerateNoPhotoLook = (config: {
    occasion: OccasionId;
    season: SeasonId;
    styleAnchor: StyleAnchor;
    topColorId: TopNecklineColorId;
    budgetTier: PriceTier;
    anchorSku: CatalogSku | null;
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
    onStatus?: (s: "queued" | "running" | "completed") => void;
  }) => {
    try {
      const res = await startPhotoAnalysis(params);
      setDb(res.db);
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

  const handleUpdateLook = (lookId: string, patch: Partial<LookbookRecord>) => {
    void dispatchOp({ operation: "updateLookbook", id: lookId, patch });
  };

  const handleAddFeedback = (kind: FeedbackKind, analysisId: string) => {
    void dispatchOp({
      operation: "addFeedback",
      feedback: { analysisId, kind, note: kind },
    });
    showToast(
      locale === "zh-CN"
        ? "已记录避雷信号，后续生成与推荐将自动绕开。"
        : "Feedback logged; future looks will adapt.",
    );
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

  const handleBuildLookWithSku = (sku: CatalogSku) => {
    setAnchorSku(sku);
    setActiveTab("studio");
  };

  return (
    <Theme appearance="light" accentColor="tomato" grayColor="sand" radius="medium">
      <I18nProvider locale={locale}>
        <Shell
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          market={market}
          onChangeMarket={handleChangeMarket}
          language={locale}
          onChangeLanguage={handleChangeLanguage}
          photos={db.photos}
          vanityCount={db.ownedProductIds.length}
          displayName={db.user.displayName}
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
              db={db}
              activeLook={activeStudioLook}
              anchorSku={anchorSku}
              onClearAnchorSku={() => setAnchorSku(null)}
              onGenerateNoPhoto={handleGenerateNoPhotoLook}
              onRunPhotoLook={handleRunPhotoLook}
              onUpdateLook={handleUpdateLook}
              onAddFeedback={handleAddFeedback}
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

          <OnboardingModal
            open={hydrated && !db.onboardingCompleted}
            initialDna={db.styleDNA}
            initialMarket={market}
            initialLanguage={locale}
            allSkus={products}
            onSwitchLanguage={handleChangeLanguage}
            onComplete={handleCompleteOnboarding}
            onSkip={handleSkipOnboarding}
          />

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
            onBuildLookWithSku={handleBuildLookWithSku}
          />

          <SettingsDialog
            key={settingsOpen ? "open" : "closed"}
            open={settingsOpen}
            db={db}
            onClose={() => setSettingsOpen(false)}
            onUpdateSettings={(patch: Partial<UserSettings>) =>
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
