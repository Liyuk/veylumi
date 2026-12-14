"use client";

import {
  formatMarketPrice,
  resolveEffectiveSkuId,
  type CatalogSku,
  type LocaleCode,
  type LookbookRecord,
  type MarketCode,
} from "../../../../packages/domain";

function escapeXml(value: string): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&apos;",
    };
    return map[char] ?? char;
  });
}

export function buildDirectionPreviewSvg(look: LookbookRecord, locale: LocaleCode): string {
  const palette = look.harmonyPalette.makeupColors.slice(0, 3);
  const topHex = look.harmonyPalette.topColorHex;
  const title = escapeXml(look.title);
  const season = escapeXml(look.harmonyPalette.seasonName);
  const subtitle = escapeXml(look.subtitle);
  const disclosure =
    locale === "zh-CN"
      ? "非照片级试妆示意 · 保留真实容貌 · 仅供色彩与落笔参考"
      : "Non-photorealistic color & placement guide · Not a try-on guarantee";

  const dots = [...palette, topHex]
    .map(
      (hex, index) =>
        `<circle cx="${356 + index * 38}" cy="290" r="13" fill="${escapeXml(hex)}" stroke="#fffdfc" stroke-width="2.5"/>`,
    )
    .join("");

  const contrastLabel = escapeXml(
    locale === "zh-CN"
      ? `脸部轮廓：${look.observation.faceShape} · 局部落笔与留白区示意图`
      : `Zones: ${look.observation.faceShape} · Eye / Cheek / Lip Placement`,
  );
  const eyeCallout = locale === "zh-CN" ? "眼部消肿落点" : "Eye Taper";
  const cheekCallout = locale === "zh-CN" ? "面中腮红区" : "Cheek Flush";
  const lipCallout = locale === "zh-CN" ? "唇心晕染" : "Lip Blend";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" role="img" aria-label="${title}">
  <defs>
    <linearGradient id="bgLook" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#faf7f4"/>
      <stop offset="100%" stop-color="#ead7cc"/>
    </linearGradient>
    <radialGradient id="faceGlow" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#fff8f2"/>
      <stop offset="100%" stop-color="#e8bba5"/>
    </radialGradient>
  </defs>
  <rect width="640" height="420" rx="22" fill="url(#bgLook)"/>
  <circle cx="176" cy="200" r="118" fill="${escapeXml(palette[0] ?? "#d78b78")}" opacity=".18"/>
  <path d="M176 92c-50 0-78 44-78 100 0 68 35 112 78 112s78-44 78-112c0-56-28-100-78-100Z" fill="url(#faceGlow)" stroke="#9e6656" stroke-width="3.2"/>
  <ellipse cx="144" cy="212" rx="18" ry="10" fill="${escapeXml(palette[0] ?? "#d78b78")}" opacity=".55"/>
  <ellipse cx="208" cy="212" rx="18" ry="10" fill="${escapeXml(palette[0] ?? "#d78b78")}" opacity=".55"/>
  <path d="M132 162c15-14 31-18 45-12M194 150c14-6 30-2 45 12" fill="none" stroke="#634036" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M140 186c11 8 22 8 33 0M195 186c11 8 22 8 33 0" fill="none" stroke="${escapeXml(palette[1] ?? "#8c5749")}" stroke-width="4" stroke-linecap="round"/>
  <path d="M152 246c15 11 33 11 48 0" fill="none" stroke="${escapeXml(palette[1] ?? "#a85f5e")}" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M110 356c16-32 38-46 66-46s50 14 66 46H110Z" fill="${escapeXml(topHex)}" opacity=".88"/>
  <line x1="234" y1="184" x2="294" y2="168" stroke="#b7654d" stroke-dasharray="3,3" stroke-width="1.2"/>
  <text x="296" y="164" font-family="Arial,sans-serif" font-size="10" font-weight="600" fill="#7d4739">${eyeCallout}</text>
  <line x1="226" y1="212" x2="294" y2="212" stroke="#b7654d" stroke-dasharray="3,3" stroke-width="1.2"/>
  <text x="296" y="208" font-family="Arial,sans-serif" font-size="10" font-weight="600" fill="#7d4739">${cheekCallout}</text>
  <line x1="202" y1="248" x2="294" y2="248" stroke="#b7654d" stroke-dasharray="3,3" stroke-width="1.2"/>
  <text x="296" y="244" font-family="Arial,sans-serif" font-size="10" font-weight="600" fill="#7d4739">${lipCallout}</text>
  <text x="336" y="76" font-family="Arial,sans-serif" font-size="11" font-weight="700" letter-spacing="2" fill="#b7654d">LOOK DIRECTION GUIDE</text>
  <text x="336" y="114" font-family="Georgia,serif" font-size="22" font-weight="700" fill="#24211f">${title.slice(0, 26)}</text>
  <text x="336" y="148" font-family="Arial,sans-serif" font-size="14" fill="#746d68">${season.slice(0, 32)}</text>
  <text x="336" y="182" font-family="Arial,sans-serif" font-size="13" fill="#806f67">${subtitle.slice(0, 34)}</text>
  <text x="336" y="206" font-family="Arial,sans-serif" font-size="11" fill="#5e6576">${contrastLabel.slice(0, 44)}</text>
  <line x1="336" y1="220" x2="584" y2="220" stroke="#e7e0da"/>
  <text x="336" y="256" font-family="Arial,sans-serif" font-size="11" font-weight="600" fill="#806f67">${locale === "zh-CN" ? "妆容与领口和谐色板" : "HARMONY PALETTE"}</text>
  ${dots}
  <text x="336" y="366" font-family="Arial,sans-serif" font-size="11" fill="#806f67">${disclosure}</text>
</svg>`;
}

export function directionSvgDataUrl(look: LookbookRecord, locale: LocaleCode): string {
  const svg = buildDirectionPreviewSvg(look, locale);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function formatLookMarkdown(
  look: LookbookRecord,
  skuById: Map<number, CatalogSku>,
  market: MarketCode,
  locale: LocaleCode,
): string {
  const lines: string[] = [];
  lines.push(`# ${look.title}`);
  lines.push(`${look.subtitle} · ${look.harmonyPalette.seasonName}`);
  lines.push("");
  lines.push(locale === "zh-CN" ? "## 妆容步骤与推荐色号" : "## Makeup Routine & Matched Shades");

  for (const step of look.makeupPlan) {
    const skuId = resolveEffectiveSkuId(step.id, step.primarySkuId, step.candidateSkuIds, look.slotOverrides);
    const sku = skuById.get(skuId);
    const price = sku ? formatMarketPrice(sku, market).primary : "";
    lines.push(
      `- **${String(step.order).padStart(2, "0")}. ${step.title}**: ${step.action} (${sku ? `${sku.brand} · ${sku.shade} · ${price}` : ""})`,
    );
  }

  lines.push("");
  lines.push(locale === "zh-CN" ? "## 脸部周边呼应（上衣色 + 配饰）" : "## Face-Framing Harmony");
  lines.push(`- ${locale === "zh-CN" ? "今日领口色" : "Top neckline"}: ${look.faceFraming.topColorName} (${look.faceFraming.topColorHex})`);
  lines.push(`- ${locale === "zh-CN" ? "金属色调" : "Metal tone"}: ${look.faceFraming.metalLabel}`);
  for (const slot of look.faceFraming.slots) {
    const skuId = resolveEffectiveSkuId(slot.slot, slot.primarySkuId, slot.candidateSkuIds, look.slotOverrides);
    const sku = skuById.get(skuId);
    if (sku) {
      const price = formatMarketPrice(sku, market).primary;
      lines.push(`- ${slot.title}: ${sku.brand} · ${sku.name} (${sku.shade} · ${price}) — ${sku.url}`);
    }
  }

  lines.push("");
  lines.push(`> ${locale === "zh-CN" ? "Generated by Veylumi · 色号与上身效果请以品牌官方为准" : "Generated by Veylumi · Verify exact shades on official brand pages."}`);
  return lines.join("\n");
}

export async function exportLookCardPng(
  look: LookbookRecord,
  skuById: Map<number, CatalogSku>,
  market: MarketCode,
  locale: LocaleCode,
): Promise<boolean> {
  if (typeof document === "undefined") return false;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  // Style 2 Ice-Porcelain canvas
  ctx.fillStyle = "#F8F9FC";
  ctx.fillRect(0, 0, 1080, 1350);

  // Dewy Sakura-Slate header banner with rounded corners
  const bannerGrad = ctx.createLinearGradient(60, 60, 1020, 350);
  bannerGrad.addColorStop(0, "#332B3A");
  bannerGrad.addColorStop(1, "#5E384D");
  ctx.fillStyle = bannerGrad;
  ctx.beginPath();
  ctx.roundRect(60, 60, 960, 290, 24);
  ctx.fill();

  // Mini Luminous Veil jewel emblem inside header
  const markGrad = ctx.createLinearGradient(104, 96, 152, 144);
  markGrad.addColorStop(0, "#F2B4C8");
  markGrad.addColorStop(0.55, "#D67393");
  markGrad.addColorStop(1, "#8D3E5E");
  ctx.fillStyle = markGrad;
  ctx.beginPath();
  ctx.roundRect(104, 96, 48, 48, 13);
  ctx.fill();

  // Emblem Veil V + specular glint
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(115.2, 111.5);
  ctx.lineTo(121.4, 111.5);
  ctx.lineTo(128.0, 133.6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(253, 234, 242, 0.78)";
  ctx.beginPath();
  ctx.moveTo(127.4, 132.0);
  ctx.lineTo(137.0, 111.5);
  ctx.lineTo(141.0, 111.5);
  ctx.lineTo(128.0, 133.6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#FFF9FB";
  ctx.beginPath();
  ctx.moveTo(128.8, 106.0);
  ctx.lineTo(131.6, 111.2);
  ctx.lineTo(128.8, 116.4);
  ctx.lineTo(126.0, 111.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#F2B4C8";
  ctx.font = "600 21px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("VEYLUMI · LOOKBOOK CARD", 168, 128);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 42px Georgia, serif";
  ctx.fillText(look.title.slice(0, 28), 104, 204);

  ctx.fillStyle = "#F4E2EA";
  ctx.font = "400 23px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(`${look.harmonyPalette.seasonName} · ${look.subtitle}`.slice(0, 56), 104, 254);

  ctx.fillStyle = "#D4BAC6";
  ctx.font = "400 20px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(`${market} · ${look.faceFraming.metalLabel}`, 104, 300);

  // Harmony Palette strip
  ctx.fillStyle = "#232630";
  ctx.font = "700 24px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(locale === "zh-CN" ? "专属色彩和谐盘" : "HARMONY PALETTE", 64, 412);

  const swatches = [...look.harmonyPalette.makeupColors, look.harmonyPalette.topColorHex];
  swatches.forEach((hex, idx) => {
    const x = 64 + idx * 242;
    ctx.fillStyle = hex;
    ctx.fillRect(x, 434, 224, 110);
    ctx.strokeStyle = "#E5E9F2";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 434, 224, 110);
    ctx.fillStyle = "#626878";
    ctx.font = "500 18px monospace";
    ctx.fillText(hex.toUpperCase(), x, 572);
  });

  // Core SKUs list
  ctx.fillStyle = "#232630";
  ctx.font = "700 24px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(locale === "zh-CN" ? "核心推荐清单" : "CURATED SHADE & ACCENT PICKS", 64, 636);

  const slotPairs: Array<[string, number, string]> = [
    ...look.makeupPlan
      .filter((s) => ["foundation", "eye", "blush", "lip"].includes(s.id))
      .map((s): [string, number, string] => [
        s.title,
        resolveEffectiveSkuId(s.id, s.primarySkuId, s.candidateSkuIds, look.slotOverrides),
        s.productCategoryId,
      ]),
    ...look.faceFraming.slots.map((s): [string, number, string] => [
      s.title,
      resolveEffectiveSkuId(s.slot, s.primarySkuId, s.candidateSkuIds, look.slotOverrides),
      s.slot,
    ]),
  ];

  slotPairs.slice(0, 6).forEach(([slotTitle, skuId], idx) => {
    const sku = skuById.get(skuId);
    const y = 668 + idx * 96;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(64, y, 952, 82);
    ctx.strokeStyle = "#E5E9F2";
    ctx.strokeRect(64, y, 952, 82);

    if (sku) {
      ctx.fillStyle = sku.color;
      ctx.beginPath();
      ctx.arc(108, y + 41, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#626878";
      ctx.font = "600 17px -apple-system, sans-serif";
      ctx.fillText(`${slotTitle} · ${sku.brand}`, 152, y + 32);

      ctx.fillStyle = "#232630";
      ctx.font = "600 22px -apple-system, sans-serif";
      ctx.fillText(`${sku.nameZh} (${sku.shade})`.slice(0, 38), 152, y + 63);

      const price = formatMarketPrice(sku, market).primary;
      ctx.fillStyle = "#C36381";
      ctx.font = "700 22px monospace";
      ctx.fillText(price, 830, y + 50);
    }
  });

  // Footer
  ctx.fillStyle = "#626878";
  ctx.font = "400 18px -apple-system, sans-serif";
  ctx.fillText(
    locale === "zh-CN"
      ? "Veylumi Personal Beauty & Shade Intelligence · 建议购买前查看官方试色"
      : "Veylumi Personal Beauty & Shade Intelligence · Verify shades before purchase",
    64,
    1292,
  );

  const link = document.createElement("a");
  link.download = `veylumi-look-${look.id.slice(-8)}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  return true;
}
