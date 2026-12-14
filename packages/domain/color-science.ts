export type LabColor = {
  l: number;
  a: number;
  b: number;
};

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = String(hex ?? "#c89d8c").replace(/^#/, "").trim();
  const normalized =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = Number.parseInt(normalized, 16);
  if (Number.isNaN(num)) return { r: 200, g: 157, b: 140 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function pivotRgb(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function pivotXyz(value: number): number {
  return value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116;
}

export function rgbToLab(r: number, g: number, b: number): LabColor {
  const rl = pivotRgb(r);
  const gl = pivotRgb(g);
  const bl = pivotRgb(b);

  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175) / 1.0;
  const z = (rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041) / 1.08883;

  const fx = pivotXyz(x);
  const fy = pivotXyz(y);
  const fz = pivotXyz(z);

  return {
    l: Number((116 * fy - 16).toFixed(2)),
    a: Number((500 * (fx - fy)).toFixed(2)),
    b: Number((200 * (fy - fz)).toFixed(2)),
  };
}

export function hexToLab(hex: string): LabColor {
  const { r, g, b } = hexToRgb(hex);
  return rgbToLab(r, g, b);
}

export function deltaE76(labA: LabColor, labB: LabColor): number {
  const dl = labA.l - labB.l;
  const da = labA.a - labB.a;
  const db = labA.b - labB.b;
  return Number(Math.sqrt(dl * dl + da * da + db * db).toFixed(2));
}

export function colorSimilarityScore(labA: LabColor, labB: LabColor): number {
  const de = deltaE76(labA, labB);
  return Math.max(5, Math.min(99, Math.round(100 - de * 2.1)));
}

export function describeColorDifference(
  labRef: LabColor,
  labTarget: LabColor,
  locale: "zh-CN" | "en-US",
): string {
  const dl = labTarget.l - labRef.l;
  const da = labTarget.a - labRef.a;
  const db = labTarget.b - labRef.b;
  const parts: string[] = [];

  if (Math.abs(dl) >= 4) {
    parts.push(
      locale === "zh-CN"
        ? dl > 0
          ? "明度更浅"
          : "明度更深"
        : dl > 0
          ? "slightly lighter"
          : "slightly deeper",
    );
  }
  if (Math.abs(db) >= 4) {
    parts.push(
      locale === "zh-CN"
        ? db > 0
          ? "更偏暖黄/蜜桃"
          : "更偏冷粉/灰调"
        : db > 0
          ? "warmer/peachier"
          : "cooler/more muted",
    );
  }
  if (Math.abs(da) >= 5) {
    parts.push(
      locale === "zh-CN"
        ? da > 0
          ? "红粉调更明显"
          : "红调更收敛"
        : da > 0
          ? "rosier undertone"
          : "less rosy",
    );
  }

  if (!parts.length) {
    return locale === "zh-CN" ? "肉眼色相与明度极其接近" : "Perceptually very close in hue and depth";
  }
  return parts.join(locale === "zh-CN" ? " · " : " · ");
}
