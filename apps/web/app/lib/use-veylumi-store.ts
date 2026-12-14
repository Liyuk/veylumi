"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type LocaleCode,
  type MarketCode,
  type StyleDNA,
  type VanityItemStatus,
} from "../../../../packages/domain";
import { products } from "../catalog-data";
import { createTranslator } from "../i18n";
import {
  applyLocalOperation,
  createDefaultDb,
  seedColdStartData,
  type LocalDb,
  type StateOperation,
} from "../local-db";
import { applyStateOperation, fetchDb } from "../server-api";

export function buildSsrSnapshotDb(): LocalDb {
  return seedColdStartData(
    { ...createDefaultDb(), authenticated: false, onboardingCompleted: false },
    products,
    "zh-CN",
  );
}

export function useVeylumiStore() {
  const [db, setDb] = useState<LocalDb>(() => buildSsrSnapshotDb());
  const dbRef = useRef<LocalDb>(db);

  useEffect(() => {
    dbRef.current = db;
  }, [db]);

  const [hydrated, setHydrated] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    let active = true;
    void fetchDb()
      .then((loaded) => {
        if (!active) return;
        const seeded =
          loaded.lookbooks.length === 0
            ? seedColdStartData(loaded, products, loaded.settings.language)
            : loaded;
        dbRef.current = seeded;
        setDb(seeded);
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

  const replaceDbDirect = useCallback((nextDb: LocalDb) => {
    dbRef.current = nextDb;
    setDb(nextDb);
  }, []);

  const locale = db.settings.language;
  const market = db.settings.market;
  const t = useMemo(() => createTranslator(locale), [locale]);

  const setLanguage = useCallback(
    (nextLang: LocaleCode) => {
      void dispatchOp({ operation: "updateSettings", settings: { language: nextLang } });
    },
    [dispatchOp],
  );

  const setMarket = useCallback(
    (nextMarket: MarketCode) => {
      void dispatchOp({ operation: "updateSettings", settings: { market: nextMarket } });
    },
    [dispatchOp],
  );

  const signInDemo = useCallback(
    async (displayName?: string) => {
      const next = await dispatchOp({
        operation: "setAuthenticated",
        authenticated: true,
        displayName,
      });
      if (!next.onboardingCompleted) {
        const seeded = seedColdStartData(next, products, next.settings.language);
        return dispatchOp({
          operation: "completeOnboarding",
          seedVanity: seeded.vanityItems,
          seedSavedIds: seeded.savedProductIds,
          seedLookbook: seeded.lookbooks[0] ?? null,
        });
      }
      return next;
    },
    [dispatchOp],
  );

  const signOutDemo = useCallback(async () => {
    return dispatchOp({ operation: "setAuthenticated", authenticated: false });
  }, [dispatchOp]);

  const completeCalibration = useCallback(
    async (payload: {
      market: MarketCode;
      language: LocaleCode;
      styleDNA: Partial<StyleDNA>;
      seedVanity: Record<number, VanityItemStatus>;
    }) => {
      const current = dbRef.current;
      const nextDna: StyleDNA = {
        ...current.styleDNA,
        ...payload.styleDNA,
        market: payload.market,
      };
      const seeded = seedColdStartData(
        {
          ...current,
          authenticated: true,
          onboardingCompleted: true,
          styleDNA: nextDna,
          vanityItems: { ...current.vanityItems, ...payload.seedVanity },
          settings: { ...current.settings, market: payload.market, language: payload.language },
        },
        products,
        payload.language,
      );
      return dispatchOp({
        operation: "completeOnboarding",
        styleDNA: nextDna,
        settings: { market: payload.market, language: payload.language },
        seedVanity: seeded.vanityItems,
        seedSavedIds: seeded.savedProductIds,
        seedLookbook: seeded.lookbooks[0] ?? null,
      });
    },
    [dispatchOp],
  );

  return {
    db,
    hydrated,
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
  };
}
