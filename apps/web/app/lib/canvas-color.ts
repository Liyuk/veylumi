"use client";

import { rgbToLab } from "../../../../packages/domain";
import type { LocaleCode } from "../../../../packages/domain";

export type LocalColorEstimate = {
  sampledHex: string;
  undertone: "warm" | "neutral" | "cool";
  shadeDepth: number;
  lightingQuality: "good" | "dim" | "high-contrast";
  note: string;
};

function toHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, "0");
}

export async function estimateSkinToneFromImage(
  fileOrUrl: File | string,
  locale: LocaleCode = "zh-CN",
): Promise<LocalColorEstimate | null> {
  if (typeof document === "undefined") return null;

  let objectUrl: string | null = null;
  const src =
    typeof fileOrUrl === "string"
      ? fileOrUrl
      : ((objectUrl = URL.createObjectURL(fileOrUrl)), objectUrl);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.crossOrigin = "anonymous";
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("image load failed"));
      element.src = src;
    });

    const maxSize = 160;
    const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(24, Math.round((img.width || 160) * scale));
    const height = Math.max(24, Math.round((img.height || 160) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, width, height);

    const x0 = Math.floor(width * 0.34);
    const y0 = Math.floor(height * 0.28);
    const w = Math.max(8, Math.floor(width * 0.32));
    const h = Math.max(8, Math.floor(height * 0.34));
    const data = ctx.getImageData(x0, y0, w, h).data;

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let count = 0;
    const luminances: number[] = [];

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (lum < 35 || lum > 245) continue;
      sumR += r;
      sumG += g;
      sumB += b;
      count += 1;
      luminances.push(lum);
    }

    if (count < 10) return null;

    const avgR = sumR / count;
    const avgG = sumG / count;
    const avgB = sumB / count;
    const lab = rgbToLab(avgR, avgG, avgB);
    const sampledHex = `#${toHex(avgR)}${toHex(avgG)}${toHex(avgB)}`;

    // Warm/cool bias in CIELAB b* vs a* space
    const warmScore = lab.b - lab.a * 0.65;
    let undertone: "warm" | "neutral" | "cool" = "neutral";
    if (warmScore >= 11) undertone = "warm";
    else if (warmScore <= 5.5) undertone = "cool";

    const shadeDepth = Math.max(1, Math.min(6, Math.round((88 - lab.l) / 9)));
    const avgLum = luminances.reduce((acc, v) => acc + v, 0) / luminances.length;
    const variance =
      luminances.reduce((acc, v) => acc + (v - avgLum) ** 2, 0) / luminances.length;
    const stdDev = Math.sqrt(variance);

    let lightingQuality: "good" | "dim" | "high-contrast" = "good";
    if (avgLum < 82) lightingQuality = "dim";
    else if (stdDev > 48) lightingQuality = "high-contrast";

    const note =
      locale === "zh-CN"
        ? `本地色彩估算（${sampledHex} · L*=${Math.round(lab.l)}）${lightingQuality === "dim" ? "，光线偏暗可能拉深色号" : lightingQuality === "high-contrast" ? "，明暗对比偏强建议自然光复测" : ""}`
        : `Local color estimate (${sampledHex} · L*=${Math.round(lab.l)})${lightingQuality === "dim" ? ", dim lighting may read deeper" : lightingQuality === "high-contrast" ? ", strong contrast detected" : ""}`;

    return {
      sampledHex,
      undertone,
      shadeDepth,
      lightingQuality,
      note,
    };
  } catch {
    return null;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
