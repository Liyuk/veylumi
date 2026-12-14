/**
 * Perceptual color science utilities for CIELAB Delta E shade matching.
 */

export function hexToRgb(hex) {
  const clean = String(hex ?? "#c89d8c").replace(/^#/, "").trim();
  const normalized = clean.length === 3
    ? clean.split("").map((ch) => ch + ch).join("")
    : clean.padEnd(6, "0").slice(0, 6);
  const num = Number.parseInt(normalized, 16);
  if (Number.isNaN(num)) return { r: 200, g: 157, b: 140 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function pivotRgb(value) {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function pivotXyz(value) {
  return value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116;
}

export function hexToLab(hex) {
  const { r, g, b } = hexToRgb(hex);
  const rl = pivotRgb(r);
  const gl = pivotRgb(g);
  const bl = pivotRgb(b);

  // sRGB D65 reference white
  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.0721750) / 1.0;
  const z = (rl * 0.0193339 + gl * 0.1191920 + bl * 0.9503041) / 1.08883;

  const fx = pivotXyz(x);
  const fy = pivotXyz(y);
  const fz = pivotXyz(z);

  return {
    l: Number((116 * fy - 16).toFixed(2)),
    a: Number((500 * (fx - fy)).toFixed(2)),
    b: Number((200 * (fy - fz)).toFixed(2)),
  };
}

export function deltaE76(labA, labB) {
  const dl = (labA?.l ?? 50) - (labB?.l ?? 50);
  const da = (labA?.a ?? 0) - (labB?.a ?? 0);
  const db = (labA?.b ?? 0) - (labB?.b ?? 0);
  return Number(Math.sqrt(dl * dl + da * da + db * db).toFixed(2));
}

export function colorSimilarityScore(labA, labB) {
  const de = deltaE76(labA, labB);
  return Math.max(5, Math.min(99, Math.round(100 - de * 2.1)));
}

export function metalToneForUndertone(undertone) {
  if (undertone === "warm") return "warm-gold";
  if (undertone === "cool") return "cool-silver";
  return "mixed-pearl-gold";
}
