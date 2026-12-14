"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import zhCN from "../../../packages/i18n/locales/zh-CN.json";
import enUS from "../../../packages/i18n/locales/en-US.json";
import type { LocaleCode } from "../../../packages/domain";

export type TranslationMessages = Record<string, string>;

const DICTIONARIES: Record<LocaleCode, TranslationMessages> = {
  "zh-CN": zhCN,
  "en-US": enUS,
};

export function normalizeLocale(value: string | undefined | null): LocaleCode {
  return value === "en-US" || value === "English" ? "en-US" : "zh-CN";
}

export function getMessages(locale: LocaleCode): TranslationMessages {
  return DICTIONARIES[normalizeLocale(locale)];
}

export function createTranslator(locale: LocaleCode) {
  const dict = getMessages(locale);
  return function t(key: string, vars?: Record<string, string | number>): string {
    const raw = dict[key] ?? DICTIONARIES["en-US"][key] ?? key;
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (_, token: string) =>
      vars[token] !== undefined ? String(vars[token]) : `{${token}}`,
    );
  };
}

export function formatLocalDate(iso: string | undefined | null, locale: LocaleCode): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  try {
    return new Intl.DateTimeFormat(locale === "en-US" ? "en-US" : "zh-CN", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
}

export function pickLocalized(zh: string, en: string, locale: LocaleCode): string {
  return locale === "en-US" ? en : zh;
}

type I18nContextValue = {
  locale: LocaleCode;
  t: (key: string, vars?: Record<string, string | number>) => string;
  pick: (zh: string, en: string) => string;
  formatDate: (iso: string | undefined | null) => string;
};

const defaultContext: I18nContextValue = {
  locale: "zh-CN",
  t: createTranslator("zh-CN"),
  pick: (zh) => zh,
  formatDate: (iso) => formatLocalDate(iso, "zh-CN"),
};

const I18nContext = createContext<I18nContextValue>(defaultContext);

export function I18nProvider({ locale, children }: { locale: LocaleCode; children: ReactNode }) {
  const normalized = normalizeLocale(locale);
  const value = useMemo<I18nContextValue>(
    () => ({
      locale: normalized,
      t: createTranslator(normalized),
      pick: (zh: string, en: string) => (normalized === "en-US" ? en : zh),
      formatDate: (iso: string | undefined | null) => formatLocalDate(iso, normalized),
    }),
    [normalized],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
