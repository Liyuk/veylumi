import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { hexToLab } from "./color-science.mjs";
import { BRAND_MANIFEST, CURATED_SPU_SEEDS, SPU_SEEDS } from "./sources.mjs";
import { V24_CURATED_BEAUTY_SEEDS, V24_SHOPIFY_BEAUTY_SEEDS } from "./seeds-v24-beauty.mjs";
import { V24_SHOPIFY_ACCENT_SEEDS } from "./seeds-v24-accents.mjs";

const USD_TO_CNY = 7.25;

function inferSubCategory(seed) {
  if (seed.subCategory) return seed.subCategory;
  const hay = `${seed.typeZh ?? ""} ${seed.nameZh ?? ""} ${seed.name ?? ""} ${seed.finish ?? ""}`;
  switch (seed.categoryId) {
    case "primer":
      return "primer-serum";
    case "concealer":
      return "liquid-concealer";
    case "base":
      return /素颜|保湿润色|tinted moisturizer|skin tint/i.test(hay)
        ? "tinted-moisturizer"
        : /气垫|cushion/i.test(hay)
          ? "cushion-foundation"
          : "liquid-foundation";
    case "powder":
      return /定妆喷雾|setting spray|mist/i.test(hay)
        ? "setting-spray"
        : /散粉|蜜粉|loose powder|setting powder/i.test(hay)
          ? "loose-powder"
          : "pressed-powder";
    case "contour":
      return /高光|highlighter/i.test(hay) ? "highlighter" : "bronzer-contour";
    case "brow":
      return /眉笔|pencil|brow pop/i.test(hay) ? "brow-pencil" : /眉粉/i.test(hay) ? "brow-powder" : "brow-gel";
    case "eye":
      return /睫毛膏|mascara/i.test(hay) ? "mascara" : "eyeshadow-palette";
    case "blush":
      return /液体|水光|水润|腮红膏|腮红棒|唇颊|cream|liquid|balm|gel/i.test(hay)
        ? "liquid-blush"
        : "powder-blush";
    case "lip":
      return /润唇膏|护唇|lip balm|lip butter|peptide lip/i.test(hay)
        ? "lip-balm"
        : /唇釉|唇蜜|果汁|镜光|水光唇釉|gloss|tint/i.test(hay)
          ? "lip-gloss"
          : "lip-stick";
    case "earring":
      return /耳钉|stud/i.test(hay) ? "ear-stud" : /耳圈|hoop/i.test(hay) ? "ear-hoop" : "ear-drop";
    case "necklace":
      return /choker|颈链|项圈/i.test(hay)
        ? "choker-collar"
        : /吊坠|pendant/i.test(hay)
          ? "pendant-necklace"
          : "collarbone-chain";
    case "hairwear":
      return /发箍|headband/i.test(hay)
        ? "headband"
        : /发圈|发绳|scrunchie|elastic/i.test(hay)
          ? "hair-tie"
          : "hair-clip";
    case "eyewear":
      return /太阳镜|墨镜|sunglass/i.test(hay) ? "sunglasses" : "optical-frame";
    case "bag":
      return /托特|菜篮|tote|work bag/i.test(hay) ? "tote-bag" : "shoulder-bag";
    default:
      return seed.categoryId;
  }
}

const CURATED_TUTORIALS = [
  {
    id: "tutorial-korean-daily",
    platform: "YouTube",
    creator: "Dear Peachie",
    title: "自然韩系通勤妆：低饱和眼妆与腮红定位",
    titleEn: "Soft Korean Daily Look: Low-Contrast Eye & Blush Placement",
    tags: "韩系 · 通勤 · 新手",
    url: "https://www.youtube.com/results?search_query=natural+korean+daily+makeup+placement",
    stepIds: ["prep", "eye", "finish"],
    categoryIds: ["primer", "eye", "blush"],
    skinTags: ["dry", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-oily-base",
    platform: "抖音",
    creator: "Veylumi 精选",
    title: "油皮/混油持妆底妆：八点拍打定妆不卡粉",
    titleEn: "Longwear Base for Oily & Combo Skin: 8-Zone Setting",
    tags: "油皮 · 底妆 · 持妆",
    url: "https://www.douyin.com/search/%E6%B2%B9%E7%9A%AE%E5%BA%95%E5%A6%86%E4%B8%8D%E5%8D%A1%E7%B2%89",
    stepIds: ["prep", "foundation", "set"],
    categoryIds: ["primer", "base", "powder"],
    skinTags: ["oily", "combination"],
    productIds: [1],
  },
  {
    id: "tutorial-dry-base",
    platform: "小红书",
    creator: "Veylumi 精选",
    title: "干皮奶油肌底妆：妆前保湿与湿粉扑手法",
    titleEn: "Dewy Base for Dry Skin: Hydration Prep & Damp Sponge",
    tags: "干皮 · 奶油肌 · 服帖",
    url: "https://www.xiaohongshu.com/search_result?keyword=%E5%B9%B2%E7%9A%AE%E5%BA%95%E5%A6%86%E4%B8%8D%E5%8D%A1%E7%B2%89",
    stepIds: ["prep", "conceal", "foundation"],
    categoryIds: ["primer", "concealer", "base"],
    skinTags: ["dry", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-conceal-teartrough",
    platform: "小红书",
    creator: "Veylumi 精选",
    title: "黑眼圈与泪沟精准提亮：先修色再填平凹陷",
    titleEn: "Under-Eye & Tear Trough Concealing Without Creasing",
    tags: "遮瑕 · 泪沟 · 结构提亮",
    url: "https://www.xiaohongshu.com/search_result?keyword=%E6%B3%AA%E6%B2%9F%E9%81%AE%E7%91%95%E6%8F%90%E4%BA%AE",
    stepIds: ["conceal", "highlight"],
    categoryIds: ["concealer"],
    skinTags: ["dry", "oily", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-contour-nose",
    platform: "YouTube",
    creator: "Minsco 민스코",
    title: "亚洲骨相自然鼻影与面部折叠度修饰",
    titleEn: "Natural Nose & Cheekbone Sculpting for Subtle Depth",
    tags: "修容 · 鼻影 · 骨相",
    url: "https://www.youtube.com/results?search_query=natural+nose+contour+korean+tutorial",
    stepIds: ["highlight", "sculpt"],
    categoryIds: ["contour"],
    skinTags: ["dry", "oily", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-brow-wild",
    platform: "YouTube",
    creator: "Lisa Eldridge",
    title: "自然原生野生眉：填补空隙与染眉定型",
    titleEn: "Feathered Natural Brows: Micro-Stroke & Brow Gel",
    tags: "眉妆 · 野生眉 · 通勤",
    url: "https://www.youtube.com/results?search_query=natural+feathered+brow+tutorial",
    stepIds: ["prep", "eye"],
    categoryIds: ["brow"],
    skinTags: ["dry", "oily", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-eye-puffy",
    platform: "小红书",
    creator: "Veylumi 精选",
    title: "肿眼泡消肿六模块：哑光铺底与眼尾后移",
    titleEn: "De-Puffing Hooded Eyes: Matte Shaping & Soft Wing",
    tags: "眼妆 · 消肿 · 新手",
    url: "https://www.xiaohongshu.com/search_result?keyword=%E8%82%BF%E7%9C%BC%E6%B3%A1%E6%B6%88%E8%82%BF%E7%9C%BC%E5%A6%86",
    stepIds: ["eye"],
    categoryIds: ["eye"],
    skinTags: ["dry", "oily", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-milktea",
    platform: "小红书",
    creator: "Veylumi 精选",
    title: "暖中性肤色奶茶妆：低饱和腮红与渐变唇",
    titleEn: "Warm-Neutral Milk Tea Makeup: Soft Blush & Gradient Lip",
    tags: "奶茶妆 · 中性偏暖 · 唇颊呼应",
    url: "https://www.xiaohongshu.com/search_result?keyword=%E5%A5%B6%E8%8C%B6%E5%A6%86",
    stepIds: ["finish"],
    categoryIds: ["blush", "lip"],
    skinTags: ["dry", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-clean-girl",
    platform: "YouTube",
    creator: "Hailey Bieber / Clean Girl Edit",
    title: "美式 Clean Girl 质感妆：清透润色与原生光泽",
    titleEn: "Clean Girl Minimalist Makeup: Skin Tint & Dewy Cheek",
    tags: "Clean Girl · 美式极简 · 早八速成",
    url: "https://www.youtube.com/results?search_query=clean+girl+everyday+makeup+tutorial",
    stepIds: ["foundation", "finish"],
    categoryIds: ["base", "blush", "brow"],
    skinTags: ["dry", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-chinese-elegance",
    platform: "抖音",
    creator: "Veylumi 精选",
    title: "智性新中式清雅妆：柔雾底妆、眉眼留白与木质豆沙唇",
    titleEn: "Modern Chinese Elegance: Soft Matte Canvas & Muted Rosewood Lip",
    tags: "新中式 · 留白 · 质感通勤",
    url: "https://www.douyin.com/search/%E6%96%B0%E4%B8%AD%E5%BC%8F%E6%B8%85%E5%86%B7%E5%A6%86",
    stepIds: ["foundation", "eye", "finish"],
    categoryIds: ["powder", "eye", "lip"],
    skinTags: ["oily", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-cool-olive",
    platform: "YouTube",
    creator: "Alexandra Anele",
    title: "冷调与橄榄皮选色指南：粉紫腮红与灰粉唇釉",
    titleEn: "Cool & Olive Undertone Color Matching: Mauve Blush & Lips",
    tags: "冷皮 · 橄榄皮 · 选色",
    url: "https://www.youtube.com/results?search_query=cool+olive+undertone+makeup+tutorial",
    stepIds: ["conceal", "finish"],
    categoryIds: ["blush", "lip", "contour"],
    skinTags: ["dry", "oily", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-color-drape",
    platform: "YouTube",
    creator: "Veylumi 精选",
    title: "上衣领口色彩与金属首饰：如何提亮面部气色",
    titleEn: "Top Neckline Color & Metal Tone Harmony for Your Complexion",
    tags: "色彩呼应 · 首饰冷暖 · 提气色",
    url: "https://www.youtube.com/results?search_query=seasonal+color+analysis+jewelry+gold+silver+makeup",
    stepIds: ["finish"],
    categoryIds: ["earring", "necklace", "bag", "lip"],
    skinTags: ["dry", "oily", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-aegyo-sal",
    platform: "小红书",
    creator: "Veylumi 精选",
    title: "日系清透卧蚕与眼下膨膨腮红画法",
    titleEn: "Subtle Aegyo-Sal & Dewy Under-Eye Blush Blending",
    tags: "日韩 · 卧蚕 · 膨胀色腮红",
    url: "https://www.xiaohongshu.com/search_result?keyword=%E6%B8%85%E9%80%8F%E5%8D%A7%E8%9A%95%E7%9C%BC%E4%B8%8B%E8%85%AE%E7%BA%A2",
    stepIds: ["eye", "finish"],
    categoryIds: ["eye", "blush"],
    skinTags: ["dry", "oily", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-dewy-glass-lip",
    platform: "YouTube",
    creator: "Minsco 민스코",
    title: "韩系水光镜面唇釉叠涂与唇周晕染技巧",
    titleEn: "Korean Dewy Glass Lip Layering & Soft Edge Blurring",
    tags: "韩系 · 水光唇 · 唇周晕染",
    url: "https://www.youtube.com/results?search_query=korean+dewy+lip+tint+application+tutorial",
    stepIds: ["finish"],
    categoryIds: ["lip"],
    skinTags: ["dry", "oily", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-hairwear-framing",
    platform: "小红书",
    creator: "Veylumi 精选",
    title: "发箍/鲨鱼夹/丝绒发圈：高颅顶头包脸与腮红配色",
    titleEn: "Hairwear Face Framing: Headbands, Claw Clips & Cheek Harmony",
    tags: "头饰 · 高颅顶 · 面部修饰",
    url: "https://www.xiaohongshu.com/search_result?keyword=%E9%AB%98%E9%A2%85%E9%A1%B6+%E5%8F%91%E7%AE%8D+%E6%B0%9B%E5%9B%B4%E6%84%9F%E5%A6%86%E5%AE%B9",
    stepIds: ["finish"],
    categoryIds: ["hairwear", "earring", "blush"],
    skinTags: ["dry", "oily", "combination", "normal"],
    productIds: [1],
  },
  {
    id: "tutorial-eyewear-brow-balance",
    platform: "YouTube",
    creator: "Veylumi 精选",
    title: "光学镜框/墨镜如何搭配眉型定妆与鼻托防脱妆",
    titleEn: "Glasses-Proof Brow & Setting Spray Balancing Guide",
    tags: "眼镜妆容 · 眉眼比例 · 防脱妆",
    url: "https://www.youtube.com/results?search_query=makeup+with+glasses+brow+setting+spray+tutorial",
    stepIds: ["brow", "set"],
    categoryIds: ["eyewear", "brow", "powder"],
    skinTags: ["dry", "oily", "combination", "normal"],
    productIds: [1],
  },
];

function roundPrice(num) {
  return Number.isInteger(num) ? num : Number(num.toFixed(2));
}

function formatUsd(amount) {
  const num = roundPrice(amount);
  return Number.isInteger(num) ? `$${num}` : `$${num.toFixed(2)}`;
}

function estimateCnyPrice(usdPrice, isCnLocal) {
  const rate = isCnLocal ? 6.8 : USD_TO_CNY;
  const raw = Math.round(usdPrice * rate);
  return Math.max(29, Math.round(raw / 5) * 5);
}

function computePriceTier(domain, usd) {
  if (domain === "accent") {
    if (usd < 95) return "budget";
    if (usd <= 250) return "mid";
    return "prestige";
  }
  if (usd < 20) return "budget";
  if (usd <= 36) return "mid";
  return "prestige";
}

function makeSkuCode(brandKey, spuIndex, variantIdx, shadeName) {
  const b = brandKey.slice(0, 4).toUpperCase();
  const s = shadeName.replace(/[^A-Za-z0-9]+/g, "").slice(0, 6).toUpperCase() || "STD";
  return `${b}-${String(spuIndex + 1).padStart(2, "0")}-${String(variantIdx + 1).padStart(2, "0")}-${s}`;
}

function skinLabelZh(skinTags) {
  const map = { dry: "干皮", oily: "油皮", combination: "混合皮", normal: "中性皮" };
  return skinTags.map((tag) => map[tag] ?? tag).join(" / ");
}

async function main() {
  const rawPath = path.resolve("packages/catalog/raw-snapshot.json");
  const rawSnapshot = JSON.parse(await readFile(rawPath, "utf8"));
  const rawMap = new Map(rawSnapshot.items.map((item) => [item.spuId, item]));

  const spus = [];
  const rawProducts = [];
  let nextDynamicId = 2;

  function appendShopifySeed(seed, spuIdx, forceLatest = false) {
    const brand = BRAND_MANIFEST[seed.brandKey];
    const fetched = rawMap.get(seed.spuId);
    if (!fetched) {
      throw new Error(`Missing fetched SPU in raw-snapshot.json: ${seed.spuId}`);
    }

    const fetchedVariants = new Map(fetched.variants.map((v) => [v.match, v]));
    const spuSkuIds = [];
    const subCategory = inferSubCategory(seed);

    seed.variants.forEach((vSeed, variantIdx) => {
      const fVariant = fetchedVariants.get(vSeed.match);
      if (!fVariant) {
        throw new Error(`Missing fetched variant "${vSeed.match}" for ${seed.spuId}`);
      }

      const id = vSeed.forceId ?? nextDynamicId++;
      spuSkuIds.push(id);

      const usdPrice = roundPrice(fVariant.priceUsd);
      const isCnLocal = brand.cnAvailability === "local-official";
      const cnyPrice = estimateCnyPrice(usdPrice, isCnLocal);
      const shadeName =
        vSeed.shadeEn ??
        (vSeed.match === "Default Title" || vSeed.match === "__first__" ? fetched.titleEn : vSeed.match);
      const skuCode = makeSkuCode(seed.brandKey, spuIdx, variantIdx, shadeName);
      const directVariantUrl = `${fetched.productUrl}?variant=${fVariant.externalVariantId}`;
      const cnUrl = brand.cnSearchBase
        ? `${brand.cnSearchBase}${encodeURIComponent(fetched.titleEn)}`
        : directVariantUrl;

      const colorLab = hexToLab(vSeed.color);
      const priceTier = computePriceTier(seed.domain, usdPrice);

      const usOffer = {
        market: "US",
        currency: "USD",
        priceAmount: usdPrice,
        priceDisplay: formatUsd(usdPrice),
        sourcePriceUsd: usdPrice,
        retailer: `${brand.brand} Official US`,
        url: directVariantUrl,
        linkKind: "direct",
        availability: "local-official",
        inStock: fVariant.available,
        verifiedAt: fetched.fetchedAt,
        affiliateNetwork: "direct-seed",
        trackingMeta: { brandKey: seed.brandKey, externalVariantId: fVariant.externalVariantId },
      };

      const cnOffer = {
        market: "CN",
        currency: "CNY",
        priceAmount: cnyPrice,
        priceDisplay: isCnLocal ? `¥${cnyPrice}` : `${formatUsd(usdPrice)} · 约 ¥${cnyPrice}`,
        sourcePriceUsd: isCnLocal ? null : usdPrice,
        retailer: brand.cnRetailer,
        url: cnUrl,
        linkKind: brand.cnLinkKind,
        availability: brand.cnAvailability,
        inStock: fVariant.available,
        verifiedAt: fetched.fetchedAt,
        affiliateNetwork: isCnLocal ? "cn-official-seed" : "cross-border-seed",
        trackingMeta: { brandKey: seed.brandKey, externalVariantId: fVariant.externalVariantId },
      };

      rawProducts.push({
        id,
        spuId: seed.spuId,
        skuCode,
        externalVariantId: fVariant.externalVariantId,
        externalSku: fVariant.externalSku,
        brand: brand.brand,
        brandKey: seed.brandKey,
        brandOrigin: brand.brandOrigin,
        region: brand.brandOrigin,
        domain: seed.domain,
        categoryId: seed.categoryId,
        subCategory,
        type: seed.typeZh,
        name: `${fetched.titleEn}${shadeName && vSeed.match !== "Default Title" && vSeed.match !== "__first__" ? ` · ${shadeName}` : ""}`,
        nameZh: seed.nameZh,
        shade: shadeName,
        shadeZh: vSeed.shadeZh,
        tone: vSeed.tone,
        finish: seed.finish,
        undertone: vSeed.undertone,
        shadeDepth: vSeed.shadeDepth ?? null,
        metalTone: vSeed.metalTone ?? null,
        color: vSeed.color,
        colorLab,
        imageUrl: fVariant.imageUrl ?? fetched.imageUrl ?? vSeed.imageUrl ?? seed.imageUrl ?? null,
        skin: skinLabelZh(seed.skinTags),
        skinTags: seed.skinTags,
        styles: seed.styles,
        occasions: seed.occasions,
        seasons: seed.seasons,
        price: formatUsd(usdPrice),
        priceAmount: usdPrice,
        currency: "USD",
        priceTier,
        latest: forceLatest || spuIdx % 3 === 0,
        url: directVariantUrl,
        inStock: fVariant.available,
        offers: [cnOffer, usOffer],
        source: {
          provider: "shopify-official-json",
          storeUrl: seed.storeUrl ?? brand.storeUrl,
          handle: seed.handle,
          fetchedAt: fetched.fetchedAt,
          verifiedAt: fetched.fetchedAt,
        },
      });
    });

    spus.push({
      spuId: seed.spuId,
      brand: brand.brand,
      brandKey: seed.brandKey,
      brandOrigin: brand.brandOrigin,
      domain: seed.domain,
      categoryId: seed.categoryId,
      subCategory,
      typeZh: seed.typeZh,
      name: fetched.titleEn,
      nameZh: seed.nameZh,
      finish: seed.finish,
      skinTags: seed.skinTags,
      styles: seed.styles,
      occasions: seed.occasions,
      seasons: seed.seasons,
      productUrl: fetched.productUrl,
      imageUrl: fetched.imageUrl ?? seed.imageUrl ?? null,
      skuIds: spuSkuIds,
    });
  }

  function appendCuratedSeed(seed, spuIdx) {
    const brand = BRAND_MANIFEST[seed.brandKey];
    const subCategory = inferSubCategory(seed);
    const verifiedAt = rawSnapshot.fetchedAt;
    const spuSkuIds = [];

    seed.variants.forEach((vSeed, variantIdx) => {
      const id = nextDynamicId++;
      spuSkuIds.push(id);

      const usdPrice = roundPrice(vSeed.priceUsd ?? seed.priceUsd);
      const isCnLocal = brand.cnAvailability === "local-official";
      const cnyPrice = estimateCnyPrice(usdPrice, isCnLocal);
      const shadeName = vSeed.shadeEn;
      const skuCode = makeSkuCode(seed.brandKey, spuIdx, variantIdx, shadeName);
      const externalVariantId = `${seed.spuId}-${variantIdx + 1}`;
      const cnUrl = brand.cnSearchBase
        ? `${brand.cnSearchBase}${encodeURIComponent(seed.name)}`
        : seed.productUrl;

      const colorLab = hexToLab(vSeed.color);
      const priceTier = computePriceTier(seed.domain, usdPrice);

      const usOffer = {
        market: "US",
        currency: "USD",
        priceAmount: usdPrice,
        priceDisplay: formatUsd(usdPrice),
        sourcePriceUsd: usdPrice,
        retailer: `${brand.brand} Official US`,
        url: seed.productUrl,
        linkKind: "direct",
        availability: "local-official",
        inStock: true,
        verifiedAt,
        affiliateNetwork: "curated-official",
        trackingMeta: { brandKey: seed.brandKey, externalVariantId },
      };

      const cnOffer = {
        market: "CN",
        currency: "CNY",
        priceAmount: cnyPrice,
        priceDisplay: isCnLocal ? `¥${cnyPrice}` : `${formatUsd(usdPrice)} · 约 ¥${cnyPrice}`,
        sourcePriceUsd: isCnLocal ? null : usdPrice,
        retailer: brand.cnRetailer,
        url: cnUrl,
        linkKind: brand.cnLinkKind,
        availability: brand.cnAvailability,
        inStock: true,
        verifiedAt,
        affiliateNetwork: isCnLocal ? "cn-official-seed" : "cross-border-seed",
        trackingMeta: { brandKey: seed.brandKey, externalVariantId },
      };

      rawProducts.push({
        id,
        spuId: seed.spuId,
        skuCode,
        externalVariantId,
        externalSku: null,
        brand: brand.brand,
        brandKey: seed.brandKey,
        brandOrigin: brand.brandOrigin,
        region: brand.brandOrigin,
        domain: seed.domain,
        categoryId: seed.categoryId,
        subCategory,
        type: seed.typeZh,
        name: `${seed.name} · ${shadeName}`,
        nameZh: seed.nameZh,
        shade: shadeName,
        shadeZh: vSeed.shadeZh,
        tone: vSeed.tone,
        finish: seed.finish,
        undertone: vSeed.undertone,
        shadeDepth: vSeed.shadeDepth ?? null,
        metalTone: vSeed.metalTone ?? null,
        color: vSeed.color,
        colorLab,
        imageUrl: vSeed.imageUrl ?? seed.imageUrl ?? null,
        skin: skinLabelZh(seed.skinTags),
        skinTags: seed.skinTags,
        styles: seed.styles,
        occasions: seed.occasions,
        seasons: seed.seasons,
        price: formatUsd(usdPrice),
        priceAmount: usdPrice,
        currency: "USD",
        priceTier,
        latest: true,
        url: seed.productUrl,
        inStock: true,
        offers: [cnOffer, usOffer],
        source: {
          provider: "curated-official-verified",
          storeUrl: brand.storeUrl,
          handle: seed.handle,
          fetchedAt: verifiedAt,
          verifiedAt,
        },
      });
    });

    spus.push({
      spuId: seed.spuId,
      brand: brand.brand,
      brandKey: seed.brandKey,
      brandOrigin: brand.brandOrigin,
      domain: seed.domain,
      categoryId: seed.categoryId,
      subCategory,
      typeZh: seed.typeZh,
      name: seed.name,
      nameZh: seed.nameZh,
      finish: seed.finish,
      skinTags: seed.skinTags,
      styles: seed.styles,
      occasions: seed.occasions,
      seasons: seed.seasons,
      productUrl: seed.productUrl,
      imageUrl: seed.imageUrl,
      skuIds: spuSkuIds,
    });
  }

  // Strictly preserve existing SKU IDs 1..191 before appending v2.4 expansions
  let spuCursor = 0;
  for (const seed of SPU_SEEDS) {
    appendShopifySeed(seed, spuCursor++, false);
  }
  for (const seed of CURATED_SPU_SEEDS) {
    appendCuratedSeed(seed, spuCursor++);
  }
  for (const seed of V24_SHOPIFY_BEAUTY_SEEDS) {
    appendShopifySeed(seed, spuCursor++, true);
  }
  for (const seed of V24_CURATED_BEAUTY_SEEDS) {
    appendCuratedSeed(seed, spuCursor++);
  }
  for (const seed of V24_SHOPIFY_ACCENT_SEEDS) {
    appendShopifySeed(seed, spuCursor++, true);
  }

  // Sort products by numeric id ascending so id=1 (Rare Beauty Hope) is first
  const products = rawProducts.sort((a, b) => a.id - b.id);

  // Link tutorial productIds to real SKUs in matching categories
  const tutorials = CURATED_TUTORIALS.map((tut) => {
    const matchedIds = products
      .filter((p) => tut.categoryIds.includes(p.categoryId))
      .slice(0, 6)
      .map((p) => p.id);
    return {
      ...tut,
      productIds: matchedIds.length ? matchedIds : [1],
    };
  });

  const brands = Object.entries(BRAND_MANIFEST).map(([key, info]) => ({
    key,
    name: info.brand,
    brandOrigin: info.brandOrigin,
    storeUrl: info.storeUrl,
    cnAvailability: info.cnAvailability,
  }));

  const catalog = {
    schemaVersion: 2,
    updatedAt: rawSnapshot.fetchedAt,
    exchangeRateReference: USD_TO_CNY,
    brands,
    spus,
    products,
    tutorials,
  };

  const byCategory = {};
  const bySubCategory = {};
  const byProvider = {};
  const byDomain = { beauty: 0, accent: 0 };
  const byOrigin = {};
  let cnLocalCount = 0;
  let usLocalCount = 0;
  let inStockCount = 0;
  let withImageCount = 0;

  for (const sku of products) {
    byCategory[sku.categoryId] = (byCategory[sku.categoryId] ?? 0) + 1;
    bySubCategory[sku.subCategory] = (bySubCategory[sku.subCategory] ?? 0) + 1;
    byProvider[sku.source.provider] = (byProvider[sku.source.provider] ?? 0) + 1;
    byDomain[sku.domain] = (byDomain[sku.domain] ?? 0) + 1;
    byOrigin[sku.brandOrigin] = (byOrigin[sku.brandOrigin] ?? 0) + 1;
    if (sku.inStock) inStockCount += 1;
    if (sku.imageUrl) withImageCount += 1;
    const cn = sku.offers.find((o) => o.market === "CN");
    const us = sku.offers.find((o) => o.market === "US");
    if (cn?.availability === "local-official") cnLocalCount += 1;
    if (us?.availability === "local-official") usLocalCount += 1;
  }

  const healthReport = {
    generatedAt: new Date().toISOString(),
    sourceFetchedAt: rawSnapshot.fetchedAt,
    schemaVersion: 2,
    totalBrands: brands.length,
    totalSpus: spus.length,
    totalSkus: products.length,
    totalTutorials: tutorials.length,
    byDomain,
    byCategory,
    bySubCategory,
    byProvider,
    byOrigin,
    coverage: {
      cnOffers: products.filter((p) => p.offers.some((o) => o.market === "CN")).length,
      usOffers: products.filter((p) => p.offers.some((o) => o.market === "US")).length,
      cnLocalOfficial: cnLocalCount,
      usLocalOfficial: usLocalCount,
      inStockCount,
      withOfficialImage: withImageCount,
    },
  };

  const catalogPath = path.resolve("packages/catalog/catalog.json");
  const reportPath = path.resolve("packages/catalog/health-report.json");
  await mkdir(path.dirname(catalogPath), { recursive: true });
  await writeFile(catalogPath, JSON.stringify(catalog, null, 2) + "\n", "utf8");
  await writeFile(reportPath, JSON.stringify(healthReport, null, 2) + "\n", "utf8");

  console.log(
    `[catalog:build] built schema v2: ${spus.length} SPUs, ${products.length} SKUs (beauty=${byDomain.beauty}, accent=${byDomain.accent}), ${tutorials.length} tutorials`,
  );
}

main().catch((error) => {
  console.error("[catalog:build] failed:", error);
  process.exit(1);
});
