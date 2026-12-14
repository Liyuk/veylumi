# Dual-Market (CN / US) Official Catalog & CIELAB ΔE Sourcing Architecture

## 1. Taxonomy & Coverage

Veylumi V2 structures its catalog as **40 SPUs / 98 SKUs** across **11 categories**, separating core cosmetic matching from lightweight face-framing accents:

- **Beauty (9 Categories, 81 SKUs)**: `primer`, `concealer`, `base`, `powder`, `contour`, `brow`, `eye`, `blush`, `lip`.
- **Face-Framing Accents (2 Categories, 17 SKUs)**: `jewelry` (with `metalTone`: `warm-gold | cool-silver | mixed-pearl-gold`) and `bag` (focused on neckline/cheek color echo, zero sizing forms).

Brand origin mix spans Western (`欧美`, 50 SKUs), JP/KR (`日韩`, 19 SKUs), and C-Beauty (`国货`, 29 SKUs).

---

## 2. Official-Site Data Ingestion (`scripts/catalog/`)

1. **`scripts/catalog/sources.mjs`**: curated list of brand official Shopify product JSON endpoints alongside curated beauty/accent SPU-SKU definitions.
2. **`scripts/catalog/fetch.mjs`** (`npm run catalog:fetch`): retrieves official storefront JSON (`variants`, real `externalVariantId`, official `imageUrl`, prices, stock state) into `packages/catalog/raw-snapshot.json`.
3. **`scripts/catalog/build.mjs`** (`npm run catalog:build`):
   - Computes CIELAB coordinates (`colorLab: { l, a, b }`) from each SKU hex swatch via `scripts/catalog/color-science.mjs`.
   - Generates dual-market `offers` (`market: "CN"` and `market: "US"`) with explicit `availability: "local-official" | "cross-border"`.
   - Emits `packages/catalog/catalog.json` (schemaVersion 2) and `packages/catalog/health-report.json`.
4. **`scripts/catalog/verify.mjs`** (`npm run catalog:verify` / `--check-links`): validates SPU-SKU referential integrity, CIELAB coordinates, dual-market offer completeness, image URLs, and optional live HTTP 200 status checks.
5. **`.github/workflows/catalog-check.yml`**: weekly scheduled GitHub Actions workflow running `scripts/catalog/verify.mjs --check-links` to detect dead product links or stale inventory.

---

## 3. Honest Dual-Market Pricing & Cross-Border UX

Rather than faking CNY retail figures for brands without official Mainland China flagships, Veylumi distinguishes local retail from cross-border references:

- **US (`US $`)**: displays official USD store price (`retailer`, `linkKind: "direct"`, `availability: "local-official"`).
- **CN (`CN ¥`)**:
  - When a brand operates an official China retail channel (e.g., C-Beauty & localized JP/KR flagships), displays local CNY price and badges it **本地官方在售 / Local Official**.
  - When a brand has no official Mainland store (e.g., US-only direct lines), shows `$XX · 约 ¥YY` (using `exchangeRateReference: 7.25`), badges it **跨境参考 / Cross-Border Ref**, and exposes a 1-click **Look for Local Dupe / 看本地平替** action on cards.

---

## 4. CIELAB ΔE Shade Matching & Zero-Gap Split Compare

- **Color Space**: sRGB → XYZ (D65) → CIELAB (`L*` lightness, `a*` red-green, `b*` yellow-blue).
- **Perceptual Distance**: $\Delta E_{76} = \sqrt{(L_1-L_2)^2 + (a_1-a_2)^2 + (b_1-b_2)^2}$.
- **Dupe Ranking (`findShadeAlternatives`)**: combines perceptual color similarity (`similarityScore`) with user-specific `evaluateSkuSuitability` score (`undertone`, `skinProfile`, `vanityItems`, `feedback`, and optional `localOnly` market filter).
- **Split Compare (`compareTwoShades`)**: renders two swatches seamlessly side-by-side (`gap: 0`) so warmth bias (`b*` vs `a*`) and brightness delta (`L*`) are immediately verifiable.
