"use client";

import { rgbToLab } from "../../../../packages/domain";
import type {
  ContrastLevel,
  FacialZoneId,
  FacialZoneSample,
  LocaleCode,
} from "../../../../packages/domain";

export type LocalColorEstimate = {
  sampledHex: string;
  undertone: "warm" | "neutral" | "cool";
  shadeDepth: number;
  lightingQuality: "good" | "dim" | "high-contrast";
  contrastLevel: ContrastLevel;
  underEyeDeltaL: number;
  cheekRednessDeltaA: number;
  zones: FacialZoneSample[];
  zoneFindingsZh: string[];
  zoneFindingsEn: string[];
  note: string;
};

function toHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, "0");
}

function sampleRegion(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): { hex: string; l: number; a: number; b: number; stdDev: number; avgLum: number } | null {
  const x0 = Math.max(0, Math.min(width - 4, Math.floor(width * rx)));
  const y0 = Math.max(0, Math.min(height - 4, Math.floor(height * ry)));
  const w = Math.max(4, Math.min(width - x0, Math.floor(width * rw)));
  const h = Math.max(4, Math.min(height - y0, Math.floor(height * rh)));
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
    if (lum < 30 || lum > 248) continue;
    sumR += r;
    sumG += g;
    sumB += b;
    count += 1;
    luminances.push(lum);
  }

  if (count < 4) return null;

  const avgR = sumR / count;
  const avgG = sumG / count;
  const avgB = sumB / count;
  const lab = rgbToLab(avgR, avgG, avgB);
  const avgLum = luminances.reduce((acc, v) => acc + v, 0) / luminances.length;
  const variance =
    luminances.reduce((acc, v) => acc + (v - avgLum) ** 2, 0) / luminances.length;

  return {
    hex: `#${toHex(avgR)}${toHex(avgG)}${toHex(avgB)}`,
    l: lab.l,
    a: lab.a,
    b: lab.b,
    stdDev: Math.sqrt(variance),
    avgLum,
  };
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

    const centerSample = sampleRegion(ctx, width, height, 0.34, 0.28, 0.32, 0.34);
    if (!centerSample) return null;

    const zoneSpecs: Array<{
      zone: FacialZoneId;
      labelZh: string;
      labelEn: string;
      rx: number;
      ry: number;
      rw: number;
      rh: number;
    }> = [
      { zone: "forehead", labelZh: "额头 T 区", labelEn: "Forehead / T-Zone", rx: 0.36, ry: 0.16, rw: 0.28, rh: 0.12 },
      { zone: "cheeks", labelZh: "两颊苹果肌", labelEn: "Inner Cheeks", rx: 0.30, ry: 0.38, rw: 0.40, rh: 0.16 },
      { zone: "underEye", labelZh: "眼下三角区", labelEn: "Under-Eye Area", rx: 0.34, ry: 0.30, rw: 0.32, rh: 0.10 },
      { zone: "jawline", labelZh: "下颌边缘线", labelEn: "Jawline Perimeter", rx: 0.34, ry: 0.68, rw: 0.32, rh: 0.14 },
      { zone: "lipArea", labelZh: "唇周明暗区", labelEn: "Perioral / Lip Area", rx: 0.38, ry: 0.56, rw: 0.24, rh: 0.10 },
    ];

    const zones: FacialZoneSample[] = zoneSpecs.map((spec) => {
      const hit = sampleRegion(ctx, width, height, spec.rx, spec.ry, spec.rw, spec.rh) ?? centerSample;
      return {
        zone: spec.zone,
        labelZh: spec.labelZh,
        labelEn: spec.labelEn,
        hex: hit.hex,
        labL: Math.round(hit.l * 10) / 10,
        labA: Math.round(hit.a * 10) / 10,
        labB: Math.round(hit.b * 10) / 10,
      };
    });

    const sampledHex = centerSample.hex;
    const warmScore = centerSample.b - centerSample.a * 0.65;
    let undertone: "warm" | "neutral" | "cool" = "neutral";
    if (warmScore >= 11) undertone = "warm";
    else if (warmScore <= 5.5) undertone = "cool";

    const shadeDepth = Math.max(1, Math.min(6, Math.round((88 - centerSample.l) / 9)));
    let lightingQuality: "good" | "dim" | "high-contrast" = "good";
    if (centerSample.avgLum < 82) lightingQuality = "dim";
    else if (centerSample.stdDev > 48) lightingQuality = "high-contrast";

    const cheekSample = zones.find((z) => z.zone === "cheeks");
    const underEyeSample = zones.find((z) => z.zone === "underEye");
    const jawlineSample = zones.find((z) => z.zone === "jawline");
    const underEyeDeltaL = Number(
      ((cheekSample?.labL ?? centerSample.l) - (underEyeSample?.labL ?? centerSample.l)).toFixed(1),
    );
    const cheekRednessDeltaA = Number((cheekSample?.labA ?? centerSample.a).toFixed(1));
    const lRange =
      Math.max(...zones.map((z) => z.labL)) - Math.min(...zones.map((z) => z.labL));

    let contrastLevel: ContrastLevel = "medium-contrast";
    if (lRange >= 15 || centerSample.stdDev > 38) contrastLevel = "high-contrast";
    else if (lRange <= 8.5) contrastLevel = "low-contrast";

    const zoneFindingsZh: string[] = [];
    const zoneFindingsEn: string[] = [];

    if (underEyeDeltaL >= 3.2) {
      zoneFindingsZh.push(
        `眼下明度比苹果肌低 ${underEyeDeltaL.toFixed(1)} L*，适合「窄线提亮泪沟」而不是全眼下糊遮瑕。`,
      );
      zoneFindingsEn.push(
        `Under-eye reads ${underEyeDeltaL.toFixed(1)} L* deeper than cheeks — pinpoint the shadow crease instead of heavy triangles.`,
      );
    } else {
      zoneFindingsZh.push("眼下与苹果肌明度差柔和，清透遮瑕即可保留自然卧蚕空间。");
      zoneFindingsEn.push("Under-eye and cheek lightness sit close together — keep concealer sheer under the lash line.");
    }

    if (cheekRednessDeltaA >= 12.5) {
      zoneFindingsZh.push(
        `两颊红度 a*=${cheekRednessDeltaA.toFixed(1)}，粉底建议只薄拍面中并用低饱和腮红收窄落点。`,
      );
      zoneFindingsEn.push(
        `Cheek redness reads a*=${cheekRednessDeltaA.toFixed(1)} — press thin foundation at the center and keep blush muted.`,
      );
    } else {
      zoneFindingsZh.push("面颊红黄起伏平稳，适合「面中微提亮 + 下颌自然留白」。");
      zoneFindingsEn.push("Even cheek balance detected — lean into thin center-out base blending with clean jawline fade.");
    }

    if (jawlineSample && Math.abs((cheekSample?.labL ?? centerSample.l) - jawlineSample.labL) >= 4) {
      zoneFindingsZh.push("面中与下颌存在自然明暗落差，发际线与下颌只用粉扑余粉带过。");
      zoneFindingsEn.push("Natural mid-cheek to jawline gradient — blend only sponge residue along the perimeter.");
    }

    const contrastLabelZh =
      contrastLevel === "low-contrast"
        ? "低对比淡颜"
        : contrastLevel === "high-contrast"
          ? "高对比浓颜"
          : "中对比日常";
    const contrastLabelEn =
      contrastLevel === "low-contrast"
        ? "Low-Contrast"
        : contrastLevel === "high-contrast"
          ? "High-Contrast"
          : "Medium-Contrast";

    const note =
      locale === "zh-CN"
        ? `五区分区采样完成（${sampledHex} · L*=${Math.round(centerSample.l)} · ${contrastLabelZh}）${lightingQuality === "dim" ? "，光线偏暗可能拉深色号" : lightingQuality === "high-contrast" ? "，明暗对比偏强建议自然光复测" : ""}`
        : `5-zone local sampling complete (${sampledHex} · L*=${Math.round(centerSample.l)} · ${contrastLabelEn})${lightingQuality === "dim" ? ", dim lighting may read deeper" : lightingQuality === "high-contrast" ? ", strong contrast detected" : ""}`;

    return {
      sampledHex,
      undertone,
      shadeDepth,
      lightingQuality,
      contrastLevel,
      underEyeDeltaL,
      cheekRednessDeltaA,
      zones,
      zoneFindingsZh,
      zoneFindingsEn,
      note,
    };
  } catch {
    return null;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

export function sampleCanvasPatchHex(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius = 3,
): { hex: string; lab: { l: number; a: number; b: number } } {
  const cw = ctx.canvas.width || 1;
  const ch = ctx.canvas.height || 1;
  const x0 = Math.max(0, Math.min(cw - 1, Math.round(cx) - radius));
  const y0 = Math.max(0, Math.min(ch - 1, Math.round(cy) - radius));
  const x1 = Math.max(x0, Math.min(cw - 1, Math.round(cx) + radius));
  const y1 = Math.max(y0, Math.min(ch - 1, Math.round(cy) + radius));
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const data = ctx.getImageData(x0, y0, w, h).data;

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  let specR = 0;
  let specG = 0;
  let specB = 0;
  let specCount = 0;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 10) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    sumR += r;
    sumG += g;
    sumB += b;
    count += 1;
    if (!(r > 246 && g > 246 && b > 246)) {
      specR += r;
      specG += g;
      specB += b;
      specCount += 1;
    }
  }

  const useFiltered = specCount >= 3;
  const denom = useFiltered ? specCount : Math.max(1, count);
  const avgR = useFiltered ? specR / denom : sumR / denom;
  const avgG = useFiltered ? specG / denom : sumG / denom;
  const avgB = useFiltered ? specB / denom : sumB / denom;
  const hex = `#${toHex(avgR)}${toHex(avgG)}${toHex(avgB)}`.toLowerCase();
  return { hex, lab: rgbToLab(avgR, avgG, avgB) };
}

