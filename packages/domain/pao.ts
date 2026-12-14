import type { BeautyCategoryId } from "./v2";

export type PaoStatusState = "unknown" | "fresh" | "expiring-soon" | "expired";

export type PaoEvaluation = {
  state: PaoStatusState;
  paoMonths: number;
  monthsOpen: number | null;
  remainingMonths: number | null;
  expiresAtYm: string | null;
  isHighRiskEye: boolean;
};

export function getDefaultPaoMonths(
  categoryId: BeautyCategoryId,
  subCategory?: string | null,
  finish?: string | null,
): number {
  const sub = String(subCategory ?? "").toLowerCase();
  const fin = String(finish ?? "").toLowerCase();

  if (
    sub === "mascara" ||
    sub === "lash-primer" ||
    sub === "eyeliner" ||
    /睫毛|眼线|mascara|lash|liner/.test(`${sub} ${fin}`)
  ) {
    return 6;
  }

  if (
    categoryId === "base" ||
    categoryId === "concealer" ||
    categoryId === "primer" ||
    sub === "liquid-blush" ||
    sub === "lip-gloss" ||
    sub === "lip-tint" ||
    sub === "lip-balm" ||
    sub === "tinted-moisturizer" ||
    sub === "setting-spray" ||
    sub === "liquid-concealer" ||
    sub === "primer-serum" ||
    /spray|mist|balm|定妆喷雾/.test(`${sub} ${fin}`)
  ) {
    return 12;
  }

  if (categoryId === "lip") {
    return 18;
  }

  return 24;
}

export function evaluatePaoStatus(
  openedAt: string | null | undefined,
  paoMonths: number,
  now: Date = new Date(),
): PaoEvaluation {
  const normalizedPao = Math.max(1, Math.round(Number(paoMonths) || 12));
  const isHighRiskEye = normalizedPao <= 6;
  const raw = String(openedAt ?? "").trim();
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(raw);

  if (!match) {
    return {
      state: "unknown",
      paoMonths: normalizedPao,
      monthsOpen: null,
      remainingMonths: null,
      expiresAtYm: null,
      isHighRiskEye,
    };
  }

  const openYear = Number(match[1]);
  const openMonth = Number(match[2]);
  const nowYear = now.getFullYear();
  const nowMonth = now.getMonth() + 1;

  const rawMonthsOpen = (nowYear - openYear) * 12 + (nowMonth - openMonth);
  const monthsOpen = Math.max(0, rawMonthsOpen);
  const remainingMonths = normalizedPao - monthsOpen;

  const expTotalMonths = openYear * 12 + (openMonth - 1) + normalizedPao;
  const expYear = Math.floor(expTotalMonths / 12);
  const expMonth = (expTotalMonths % 12) + 1;
  const expiresAtYm = `${expYear}-${String(expMonth).padStart(2, "0")}`;

  let state: PaoStatusState = "fresh";
  if (monthsOpen >= normalizedPao) {
    state = "expired";
  } else if (remainingMonths <= 2) {
    state = "expiring-soon";
  }

  return {
    state,
    paoMonths: normalizedPao,
    monthsOpen,
    remainingMonths,
    expiresAtYm,
    isHighRiskEye,
  };
}
