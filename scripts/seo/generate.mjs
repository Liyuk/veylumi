import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const SITE_URL = (process.env.VEYLUMI_SITE_URL ?? "https://liyuk.github.io/veylumi").replace(/\/+$/, "");

const STYLE_LOOKS = [
  {
    id: "korean-soft",
    nameZh: "清冷韩系柔雾",
    nameEn: "Korean Soft Mist",
    desc: "Translucent skin, muted rosy cheeks, and cool silver or mist-blue collar balance.",
  },
  {
    id: "editorial-commute",
    nameZh: "松弛编辑通勤",
    nameEn: "Editorial Commute",
    desc: "Low-contrast sculpted definition built around oatmeal creams and rose-tea lips.",
  },
  {
    id: "modern-chinese",
    nameZh: "智性新中式清雅",
    nameEn: "Modern Chinese Elegance",
    desc: "Velvet matte canvas, balanced proportions, and warm-neutral rosewood lips.",
  },
  {
    id: "romantic-french",
    nameZh: "温柔法式轻复古",
    nameEn: "Romantic French",
    desc: "Minimal undone eye makeup paired with diffused berry and rosewood focus lips.",
  },
  {
    id: "minimalist-western",
    nameZh: "美式极简 Clean Girl",
    nameEn: "Minimalist Clean Girl",
    desc: "Skin-like luminous cream blush, feathered brows, and satin glazed nude lips.",
  },
];

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function deltaE76(labA, labB) {
  const dl = labA.l - labB.l;
  const da = labA.a - labB.a;
  const db = labA.b - labB.b;
  return Number(Math.sqrt(dl * dl + da * da + db * db).toFixed(2));
}

function colorSimilarityScore(labA, labB) {
  const de = deltaE76(labA, labB);
  return Math.max(5, Math.min(99, Math.round(100 - de * 2.1)));
}

function canonicalUrl(routePath) {
  const trimmed = String(routePath ?? "/").trim();
  if (!trimmed || trimmed === "/") return `${SITE_URL}/`;
  const clean = (trimmed.startsWith("/") ? trimmed : `/${trimmed}`).replace(/\/+$/, "");
  return `${SITE_URL}${clean}`;
}

function getOffer(sku, market) {
  return (sku.offers ?? []).find((offer) => offer.market === market) ?? sku.offers?.[0] ?? null;
}

function formatBrandPureEn(brand) {
  const cleaned = brand.replace(/\s*[\u4e00-\u9fff]+.*$/, "").trim();
  return cleaned || brand;
}

function formatProductNameZh(brand, nameZh) {
  const b = String(brand ?? "").trim();
  const n = String(nameZh ?? "").trim();
  const pureEn = formatBrandPureEn(b);
  const zhBrand = b.match(/[\u4e00-\u9fff]+/)?.[0];
  if (
    n.toLowerCase().startsWith(b.toLowerCase()) ||
    n.toLowerCase().startsWith(pureEn.toLowerCase()) ||
    (zhBrand && n.startsWith(zhBrand))
  ) {
    return n;
  }
  return `${b} ${n}`;
}

function formatProductNameEn(brand, nameEn) {
  const pure = formatBrandPureEn(brand);
  const n = String(nameEn ?? "").trim();
  if (n.toLowerCase().startsWith(pure.toLowerCase())) {
    return n;
  }
  return `${pure} ${n}`;
}

function getDupeSubGroup(sku) {
  const sub = String(sku.subCategory ?? "").toLowerCase();
  if (sku.categoryId === "eye") {
    if (sub === "mascara" || sub === "lash-primer") return "lash";
    if (sub === "eyeliner") return "eyeliner";
    if (sub === "single-glitter") return "single-glitter";
    return "eyeshadow-palette";
  }
  if (sku.categoryId === "contour") {
    if (sub === "highlighter") return "highlighter";
    return "bronzer-contour";
  }
  if (sku.categoryId === "powder") {
    if (sub === "setting-spray") return "setting-spray";
    if (sub === "loose-powder") return "loose-powder";
    return "pressed-powder";
  }
  return null;
}

function findTopCrossBrandDupe(leadSku, allSkus) {
  const baseCandidates = allSkus
    .filter((cand) => cand.id !== leadSku.id)
    .filter((cand) => cand.categoryId === leadSku.categoryId)
    .filter((cand) => cand.spuId !== leadSku.spuId);
  const refSubGroup = getDupeSubGroup(leadSku);
  const subGrouped = refSubGroup
    ? baseCandidates.filter((cand) => getDupeSubGroup(cand) === refSubGroup)
    : baseCandidates;
  const pool = subGrouped.length > 0 ? subGrouped : baseCandidates;

  const candidates = pool
    .map((cand) => {
      const de = deltaE76(leadSku.colorLab, cand.colorLab);
      const similarityScore = colorSimilarityScore(leadSku.colorLab, cand.colorLab);
      const cnOffer = getOffer(cand, "CN");
      const isLocalCn = cnOffer?.availability === "local-official";
      const rank = similarityScore * 0.72 + (isLocalCn ? 4 : 0);
      return { sku: cand, deltaE: de, similarityScore, rank };
    })
    .sort((a, b) => b.rank - a.rank);

  return candidates[0] ?? null;
}

function buildRobotsTxt() {
  const aiCrawlers = [
    "OAI-SearchBot",
    "GPTBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-Web",
    "PerplexityBot",
    "Google-Extended",
    "bingbot",
    "Bytespider",
    "Applebot",
  ];

  const disallowBlock = [
    "Disallow: /admin",
    "Disallow: /veylumi/admin",
    "Disallow: /workspace",
    "Disallow: /veylumi/workspace",
    "Disallow: /studio",
    "Disallow: /veylumi/studio",
  ].join("\n");

  const crawlerBlocks = aiCrawlers
    .map((agent) => `User-agent: ${agent}\nAllow: /\n${disallowBlock}`)
    .join("\n\n");

  return [
    "# Veylumi Search & AI Answer-Engine Crawl Directives",
    "User-agent: *",
    "Allow: /",
    disallowBlock,
    "",
    crawlerBlocks,
    "",
    `Sitemap: ${canonicalUrl("/sitemap.xml")}`,
    `# LLMs Directory: ${canonicalUrl("/llms.txt")}`,
    `# LLMs Full Catalog: ${canonicalUrl("/llms-full.txt")}`,
    "",
  ].join("\n");
}

function buildSitemapXml({ spus, lessons, lastmod }) {
  const beautySpus = spus.filter((spu) => spu.domain === "beauty");

  const entries = [
    { path: "/", priority: "1.0", changefreq: "weekly" },
    { path: "/tutorials", priority: "0.95", changefreq: "weekly" },
    { path: "/how-it-works", priority: "0.9", changefreq: "monthly" },
    { path: "/catalog", priority: "0.9", changefreq: "weekly" },
    { path: "/shade-lab", priority: "0.9", changefreq: "weekly" },
    { path: "/dupes", priority: "0.9", changefreq: "weekly" },
    { path: "/privacy", priority: "0.7", changefreq: "monthly" },
    ...STYLE_LOOKS.map((look) => ({
      path: `/looks/${look.id}`,
      priority: "0.85",
      changefreq: "monthly",
    })),
    ...lessons.map((lesson) => ({
      path: `/tutorials/${lesson.id}`,
      priority: "0.85",
      changefreq: "monthly",
    })),
    ...spus.map((spu) => ({
      path: `/catalog/${spu.spuId}`,
      priority: "0.8",
      changefreq: "weekly",
    })),
    ...beautySpus.map((spu) => ({
      path: `/dupes/${spu.spuId}`,
      priority: "0.8",
      changefreq: "weekly",
    })),
  ];

  const urlNodes = entries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(canonicalUrl(entry.path))}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlNodes}
</urlset>
`;
}

function buildLlmsTxt({ catalog, curriculum, healthReport }) {
  const beautySpus = catalog.spus.filter((spu) => spu.domain === "beauty");
  const featuredIds = [
    "spu-fwee-pudding-pot",
    "spu-rare-soft-pinch-blush",
    "spu-romand-juicy-tint",
    "spu-tirtir-red-cushion",
    "spu-canmake-cream-cheek",
    "spu-flowerknows-blush",
    "spu-tower28-beachplease",
    "spu-kosas-revealer-foundation",
    "spu-clio-pro-eye",
    "spu-judydoll-contour-stick",
  ];
  const featuredSpus = featuredIds
    .map((id) => catalog.spus.find((spu) => spu.spuId === id))
    .filter(Boolean);

  return `# Veylumi — Personal Beauty & Shade Intelligence

> Teaching-first makeup coach, curated creator walkthroughs (${curriculum.lessons.length} lessons / ${curriculum.videos.length} segments), 5-zone local browser Canvas sampling, and CIELAB ΔE cross-brand dupe lab across ${healthReport.totalBrands} brands, ${healthReport.totalSpus} SPUs, and ${healthReport.totalSkus} dual-market (CN & US) shades with zero original photo uploads.

## Core Guides & Tools

- [Veylumi Home](${canonicalUrl("/")}): Teaching-first overview, 5-zone sampling flow, creator playlist highlights, lookbook previews, and FAQ.
- [Zone Tutorials & Creator Playlists](${canonicalUrl("/tutorials")}): Interactive local feature matcher + ${curriculum.lessons.length} zone lessons + ${curriculum.creators.length} core creators (${curriculum.videos.length} segments).
- [1-Photo Calibration Guide](${canonicalUrl("/how-it-works")}): 5-zone window daylight sampling and sample persona comparisons.
- [Verified Catalog (${healthReport.totalSpus} SPUs / ${healthReport.totalSkus} Shades)](${canonicalUrl("/catalog")}): Searchable CN & US official cosmetic and accessory catalog.
- [CIELAB ΔE Shade Dupe Lab](${canonicalUrl("/shade-lab")}): Real-time side-by-side color distance (ΔE76) comparator.
- [${beautySpus.length} Beauty Dupe Matrix Index](${canonicalUrl("/dupes")}): Complete programmatic directory of cross-brand dupe tables across all ${beautySpus.length} beauty lines.
- [Privacy & Anti-Hallucination Whitepaper](${canonicalUrl("/privacy")}): In-memory browser Canvas sampling, optional 72h thumbnail auto-purge, tab-scoped BYOK keys, and strict catalog grounding.
- [Complete Verified Knowledge Snapshot](${canonicalUrl("/llms-full.txt")}): Full Markdown catalog of all ${curriculum.lessons.length} lessons, ${healthReport.totalSpus} SPUs, ${healthReport.totalSkus} SKUs, CIELAB coordinates, dual-market offers, and top ΔE dupes.

## 5 Editorial Lookbooks

${STYLE_LOOKS.map((look) => `- [${look.nameZh} (${look.nameEn})](${canonicalUrl(`/looks/${look.id}`)}): ${look.desc}`).join("\n")}

## Featured Cross-Brand Dupe Guides (${beautySpus.length} Total in Index)

${featuredSpus
  .map(
    (spu) =>
      `- [${formatProductNameZh(spu.brand, spu.nameZh)} (${formatProductNameEn(spu.brand, spu.name)}) Dupes](${canonicalUrl(`/dupes/${spu.spuId}`)}) — [Product Page](${canonicalUrl(`/catalog/${spu.spuId}`)})`,
  )
  .join("\n")}
`;
}

function buildLlmsFullTxt({ catalog, curriculum, healthReport }) {
  const beautySpus = catalog.spus.filter((spu) => spu.domain === "beauty");
  const skusBySpu = new Map();
  for (const sku of catalog.products) {
    const arr = skusBySpu.get(sku.spuId) ?? [];
    arr.push(sku);
    skusBySpu.set(sku.spuId, arr);
  }

  const lines = [
    "# Veylumi — Complete Verified Teaching, Technique & Shade Knowledge Base",
    "",
    `- Canonical Site URL: ${canonicalUrl("/")}`,
    `- Catalog Schema Version: ${catalog.schemaVersion}`,
    `- Catalog Snapshot Verified At: ${healthReport.generatedAt}`,
    `- Curriculum: ${curriculum.lessons.length} structured zone lessons | ${curriculum.creators.length} core creators | ${curriculum.videos.length} curated video segments`,
    `- Totals: ${healthReport.totalBrands} brands | ${healthReport.totalSpus} SPUs (${beautySpus.length} beauty + ${healthReport.totalSpus - beautySpus.length} accent) | ${healthReport.totalSkus} SKUs | ${healthReport.totalTutorials} tutorials`,
    `- CN Official Stock Coverage: ${healthReport.coverage.cnLocalOfficial}/${healthReport.totalSkus} local-official SKUs`,
    `- US Official Stock Coverage: ${healthReport.coverage.usLocalOfficial}/${healthReport.totalSkus} local-official SKUs`,
    "",
    "## Methodology & Privacy Architecture",
    "",
    "1. **Teaching-First Flow**: Structured zone lessons (8 modules across base, concealer, brow, eye, cheek, lip) + 12 core beauty creators come before product recommendations.",
    "2. **5-Zone Local Sampling + Feature Matching**: Browser Canvas samples forehead, cheeks, under-eye, jawline, and lip zones without storing originals, pairing L*/a* insights with eye shape, facial proportion, and contrast level.",
    "3. **CIELAB ΔE76 Dupe Math & Vanity Reuse**: Every beauty SKU encodes (L*, a*, b*). ΔE76 < 5 indicates a close perceptual dupe on skin; owned Vanity SKUs always sort ahead of new purchases.",
    "4. **Strict Anti-Hallucination Grounding**: Zero invented SKUs or unverified prices.",
    "",
    `## ${curriculum.lessons.length} Zone Tutorials & Creator Playlists`,
    "",
    ...curriculum.lessons.map(
      (lesson) => `- **${lesson.titleZh} (${lesson.titleEn})** — ${canonicalUrl(`/tutorials/${lesson.id}`)}: ${lesson.summaryEn} (${lesson.steps.length} steps, ${lesson.creatorVideos.length} creator clips)`,
    ),
    "",
    "## 5 Lookbooks",
    "",
    ...STYLE_LOOKS.map(
      (look) => `- **${look.nameZh} / ${look.nameEn}** — ${canonicalUrl(`/looks/${look.id}`)}: ${look.desc}`,
    ),
    "",
    `## All Verified SPUs (${catalog.spus.length}) & Shades (${catalog.products.length})`,
    "",
  ];

  for (const spu of catalog.spus) {
    const spuSkus = skusBySpu.get(spu.spuId) ?? [];
    const leadSku = spuSkus[0];
    const topDupe =
      spu.domain === "beauty" && leadSku ? findTopCrossBrandDupe(leadSku, catalog.products) : null;

    lines.push(
      `### ${spu.brand} — ${formatProductNameZh(spu.brand, spu.nameZh)} (${formatProductNameEn(spu.brand, spu.name)})`,
    );
    lines.push(`- Product URL: ${canonicalUrl(`/catalog/${spu.spuId}`)}`);
    if (spu.domain === "beauty") {
      lines.push(`- Dupe Guide URL: ${canonicalUrl(`/dupes/${spu.spuId}`)}`);
    }
    lines.push(
      `- Domain: ${spu.domain} | Category: ${spu.categoryId} | Finish: ${spu.finish} | Skin Tags: ${(spu.skinTags ?? []).join(", ") || "all"}`,
    );
    if (topDupe) {
      lines.push(
        `- Top Cross-Brand Dupe (${leadSku.shade}): ${formatProductNameZh(topDupe.sku.brand, topDupe.sku.nameZh)} — ${topDupe.sku.shade} (ΔE ${topDupe.deltaE.toFixed(1)}, ${topDupe.similarityScore}% match, ${canonicalUrl(`/dupes/${spu.spuId}`)})`,
      );
    }
    lines.push("- Verified Shades:");
    for (const sku of spuSkus) {
      const cnOffer = getOffer(sku, "CN");
      const usOffer = getOffer(sku, "US");
      lines.push(
        `  - **${sku.shadeZh ? `${sku.shadeZh} (${sku.shade})` : sku.shade}** [${sku.skuCode}] | Color: ${sku.color.toUpperCase()} (Lab ${sku.colorLab.l}, ${sku.colorLab.a}, ${sku.colorLab.b}) | Undertone: ${sku.undertone} | CN: ${cnOffer?.priceDisplay ?? "N/A"} (${cnOffer?.availability ?? "N/A"}, ${cnOffer?.retailer ?? ""}) | US: ${usOffer?.priceDisplay ?? "N/A"} (${usOffer?.retailer ?? ""})`,
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}

async function main() {
  const catalogPath = path.resolve("packages/catalog/catalog.json");
  const reportPath = path.resolve("packages/catalog/health-report.json");
  const curriculumPath = path.resolve("packages/catalog/tutorials-curriculum.json");
  const publicDir = path.resolve("apps/web/public");

  const [catalogRaw, reportRaw, curriculumRaw] = await Promise.all([
    readFile(catalogPath, "utf8"),
    readFile(reportPath, "utf8"),
    readFile(curriculumPath, "utf8"),
  ]);

  const catalog = JSON.parse(catalogRaw);
  const healthReport = JSON.parse(reportRaw);
  const curriculum = JSON.parse(curriculumRaw);
  const lastmod = String(healthReport.generatedAt ?? new Date().toISOString()).slice(0, 10);

  await mkdir(publicDir, { recursive: true });

  const robotsTxt = buildRobotsTxt();
  const sitemapXml = buildSitemapXml({
    spus: catalog.spus,
    lessons: curriculum.lessons ?? [],
    lastmod,
  });
  const llmsTxt = buildLlmsTxt({ catalog, curriculum, healthReport });
  const llmsFullTxt = buildLlmsFullTxt({ catalog, curriculum, healthReport });

  await Promise.all([
    writeFile(path.join(publicDir, "robots.txt"), robotsTxt, "utf8"),
    writeFile(path.join(publicDir, "sitemap.xml"), sitemapXml, "utf8"),
    writeFile(path.join(publicDir, "llms.txt"), llmsTxt, "utf8"),
    writeFile(path.join(publicDir, "llms-full.txt"), llmsFullTxt, "utf8"),
  ]);

  const urlCount = (sitemapXml.match(/<url>/g) ?? []).length;
  console.log(
    `[seo:generate] wrote robots.txt, sitemap.xml (${urlCount} URLs, lastmod ${lastmod}), llms.txt, llms-full.txt (${catalog.products.length} SKUs, ${curriculum.lessons?.length ?? 0} lessons)`,
  );
}

main().catch((err) => {
  console.error("[seo:generate] failed:", err);
  process.exitCode = 1;
});
