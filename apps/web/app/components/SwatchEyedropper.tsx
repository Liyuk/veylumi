"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckIcon, Cross2Icon, LockClosedIcon, PlusIcon, UploadIcon } from "@radix-ui/react-icons";
import {
  findClosestSkusByHex,
  getDefaultPaoMonths,
  hexToLab,
  inferSwatchUndertone,
  type BeautyCategoryId,
  type CatalogSku,
  type CustomVanityItem,
  type LabColor,
  type MarketCode,
  type StyleDNA,
  type VanitySuitabilityTag,
} from "../../../../packages/domain";
import { products } from "../catalog-data";
import { useI18n } from "../i18n";
import { sampleCanvasPatchHex } from "../lib/canvas-color";
import { formatBrandName, formatBrandOrigin } from "./ui";

type SampledPick = {
  id: string;
  xPct: number;
  yPct: number;
  hex: string;
  lab: LabColor;
};

const BEAUTY_CATEGORIES: BeautyCategoryId[] = [
  "lip",
  "blush",
  "eye",
  "concealer",
  "base",
  "contour",
  "brow",
  "powder",
  "primer",
];

function normalizeHex(raw: string): string | null {
  const clean = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toLowerCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean
      .split("")
      .map((c) => c + c)
      .join("")
      .toLowerCase()}`;
  }
  return null;
}

export function SwatchEyedropper({
  market,
  styleDNA,
  mode,
  onSelectSku,
  onAddCatalogToVanity,
  onSaveCustomItem,
  onNotify,
}: {
  market: MarketCode;
  styleDNA: StyleDNA;
  mode: "vanity" | "shade-lab";
  onSelectSku: (sku: CatalogSku) => void;
  onAddCatalogToVanity?: (skuId: number, suitability: VanitySuitabilityTag) => void;
  onSaveCustomItem?: (item: CustomVanityItem) => void;
  onNotify?: (msg: string) => void;
}) {
  const { t, locale, pick } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [hasPhoto, setHasPhoto] = useState(false);
  const [picks, setPicks] = useState<SampledPick[]>([]);
  const [activePickId, setActivePickId] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState<BeautyCategoryId | "all">("lip");
  const [selectedHex, setSelectedHex] = useState<string>("#c86b6c");
  const [hexDraft, setHexDraft] = useState<string>("#c86b6c");

  // Custom vanity item form state
  const [brand, setBrand] = useState("");
  const [name, setName] = useState("");
  const [shade, setShade] = useState("");
  const [finish, setFinish] = useState("");
  const [suitability, setSuitability] = useState<VanitySuitabilityTag>("suited");
  const [openedAt, setOpenedAt] = useState("");
  const [paoOverride, setPaoOverride] = useState<number | null>(null);

  const resolvedCategory: BeautyCategoryId = categoryId === "all" ? "lip" : categoryId;
  const defaultPaoMonths = getDefaultPaoMonths(resolvedCategory, null, finish);
  const effectivePaoMonths = paoOverride ?? defaultPaoMonths;

  const targetLab = useMemo(() => hexToLab(selectedHex), [selectedHex]);
  const inferredUndertone = useMemo(() => inferSwatchUndertone(selectedHex), [selectedHex]);

  const closestMatches = useMemo(
    () =>
      findClosestSkusByHex(selectedHex, products, {
        categoryId,
        market: market ?? styleDNA.market,
        limit: 4,
        locale,
      }),
    [selectedHex, categoryId, market, styleDNA.market, locale],
  );

  const clearPhoto = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setHasPhoto(false);
    setPicks([]);
    setActivePickId(null);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    return () => {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, []);

  const handlePhotoUpload = (file: File | null) => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const maxWidth = 720;
        const scale = Math.min(1, maxWidth / Math.max(1, img.width));
        canvas.width = Math.max(48, Math.round(img.width * scale));
        canvas.height = Math.max(48, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setHasPhoto(true);
          setPicks([]);
          setActivePickId(null);
        }
      }
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      onNotify?.(pick("图片加载失败，请换一张 JPG/PNG/WEBP 图片。", "Failed to read image file."));
    };
    img.src = objectUrl;
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !hasPhoto) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const relX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const relY = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    const cx = relX * canvas.width;
    const cy = relY * canvas.height;
    const sampled = sampleCanvasPatchHex(ctx, cx, cy, 4);

    const pickItem: SampledPick = {
      id: `pick_${Date.now()}_${picks.length + 1}`,
      xPct: Number((relX * 100).toFixed(1)),
      yPct: Number((relY * 100).toFixed(1)),
      hex: sampled.hex,
      lab: sampled.lab,
    };

    setPicks((prev) => [...prev.slice(-7), pickItem]);
    setActivePickId(pickItem.id);
    setSelectedHex(sampled.hex);
    setHexDraft(sampled.hex);
  };

  const selectHex = (next: string) => {
    const valid = normalizeHex(next);
    setHexDraft(next);
    if (valid) {
      setSelectedHex(valid);
    }
  };

  const handleSaveCustom = () => {
    if (!onSaveCustomItem) return;
    const topMatch = closestMatches[0] ?? null;
    const customItem: CustomVanityItem = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      brand: brand.trim() || pick("自用单品", "Personal"),
      name:
        name.trim() ||
        pick(`${t(`category.${resolvedCategory}`)}试色色号`, `Custom ${t(`category.${resolvedCategory}`)}`),
      shade: shade.trim() || selectedHex.toUpperCase(),
      categoryId: resolvedCategory,
      subCategory: resolvedCategory === "lip" ? (finish.includes("釉") || finish.includes("蜜") ? "lip-gloss" : "lip-stick") : null,
      finish: finish.trim() || undefined,
      color: selectedHex,
      colorLab: targetLab,
      status: suitability === "avoid" ? "too-deep" : suitability === "suited" ? "holy-grail" : "owned",
      suitability,
      openedAt: openedAt.trim() || null,
      paoMonths: effectivePaoMonths,
      matchedSkuId: topMatch ? topMatch.sku.id : null,
      note: "",
      createdAt: new Date().toISOString(),
    };
    onSaveCustomItem(customItem);
    setName("");
    setShade("");
    onNotify?.(t("vanity.customSavedToast"));
  };

  return (
    <div className="v2-swatch-eyedropper" data-swatch-eyedropper>
      <div className="v2-swatch-head">
        <div>
          <h3>{t("swatch.title")}</h3>
          <p>{t("swatch.subtitle")}</p>
        </div>
        <span className="v2-channel-pill is-local">
          <LockClosedIcon />
          <span>{t("swatch.privacyNote")}</span>
        </span>
      </div>

      <div className="v2-swatch-workspace">
        <div className="v2-swatch-canvas-col">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            data-swatch-photo-input
            className="v2-sr-only"
            onChange={(e) => handlePhotoUpload(e.target.files?.[0] ?? null)}
          />

          <div className="v2-swatch-toolbar">
            <button
              type="button"
              className="v2-btn-secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadIcon />
              <span>{t("swatch.choosePhoto")}</span>
            </button>
            {hasPhoto ? (
              <button
                type="button"
                data-swatch-clear-photo
                className="v2-btn-ghost"
                onClick={clearPhoto}
              >
                <Cross2Icon />
                <span>{t("swatch.clearPhoto")}</span>
              </button>
            ) : null}
          </div>

          <div className={`v2-swatch-canvas-stage ${hasPhoto ? "has-photo" : ""}`}>
            <canvas
              ref={canvasRef}
              data-swatch-canvas
              onClick={handleCanvasClick}
              className={hasPhoto ? "v2-swatch-canvas" : "v2-sr-only"}
            />
            {hasPhoto ? (
              <>
                {picks.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Sample ${idx + 1} ${item.hex}`}
                    className={`v2-swatch-pin ${activePickId === item.id ? "is-active" : ""}`}
                    style={{
                      left: `${item.xPct}%`,
                      top: `${item.yPct}%`,
                      backgroundColor: item.hex,
                    }}
                    onClick={() => {
                      setActivePickId(item.id);
                      setSelectedHex(item.hex);
                      setHexDraft(item.hex);
                    }}
                  >
                    {idx + 1}
                  </button>
                ))}
                <p className="v2-hint-text">{t("swatch.tapHint")}</p>
              </>
            ) : (
              <button
                type="button"
                className="v2-swatch-empty-drop"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadIcon />
                <span>{t("swatch.tapHint")}</span>
              </button>
            )}
          </div>

          {picks.length > 0 ? (
            <div className="v2-swatch-picks-tray">
              <small>{t("swatch.pickedColors")}:</small>
              <div className="v2-pill-row">
                {picks.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`v2-drape-chip ${activePickId === item.id ? "is-active" : ""}`}
                    onClick={() => {
                      setActivePickId(item.id);
                      setSelectedHex(item.hex);
                      setHexDraft(item.hex);
                    }}
                  >
                    <span className="v2-drape-swatch" style={{ backgroundColor: item.hex }} />
                    <span className="v2-num">
                      #{idx + 1} {item.hex.toUpperCase()}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="v2-swatch-manual-row">
            <div>
              <label htmlFor={`swatch-cat-${mode}`}>{t("swatch.categoryLabel")}</label>
              <select
                id={`swatch-cat-${mode}`}
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value as BeautyCategoryId | "all");
                  setPaoOverride(null);
                }}
              >
                <option value="all">{t("common.all")}</option>
                {BEAUTY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`category.${cat}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={`swatch-hex-${mode}`}>{t("swatch.hexLabel")}</label>
              <div className="v2-swatch-color-inputs">
                <input
                  type="color"
                  data-swatch-color-input
                  aria-label={t("swatch.hexLabel")}
                  value={selectedHex}
                  onChange={(e) => selectHex(e.target.value)}
                />
                <input
                  id={`swatch-hex-${mode}`}
                  type="text"
                  value={hexDraft}
                  onChange={(e) => selectHex(e.target.value)}
                  maxLength={7}
                  className="v2-num"
                />
              </div>
            </div>
          </div>

          <div className="v2-ref-banner v2-swatch-neutral-banner">
            <span className="v2-swatch-block" style={{ backgroundColor: selectedHex }} />
            <div>
              <strong className="v2-num">{selectedHex.toUpperCase()}</strong>
              <small className="v2-num">
                L*{targetLab.l} a*{targetLab.a} b*{targetLab.b} ·{" "}
                {inferredUndertone === "warm"
                  ? t("profile.undertoneWarm")
                  : inferredUndertone === "cool"
                    ? t("profile.undertoneCool")
                    : t("profile.undertoneNeutral")}
              </small>
            </div>
          </div>
        </div>

        <div className="v2-swatch-results-col">
          <h4>{t("swatch.matchesHeading")}</h4>
          <div className="v2-swatch-matches-list" data-swatch-matches>
            {closestMatches.map((match) => (
              <div key={match.sku.id} className="v2-swatch-match-row">
                <div className="v2-swatch-seam-pair" aria-hidden="true">
                  <span style={{ backgroundColor: selectedHex }} />
                  <span style={{ backgroundColor: match.sku.color }} />
                </div>
                <div className="v2-swatch-match-info">
                  <small>
                    {formatBrandName(match.sku.brand, locale)} · {formatBrandOrigin(match.sku.brandOrigin, locale)}
                  </small>
                  <strong>{locale === "en-US" ? match.sku.name : match.sku.nameZh}</strong>
                  <span>{locale === "en-US" ? match.sku.shade : match.sku.shadeZh || match.sku.shade}</span>
                  <em className="v2-num">
                    ΔE {match.deltaE.toFixed(1)} · {match.similarityScore}% · {match.offer.priceDisplay}
                  </em>
                </div>
                <div className="v2-swatch-match-actions">
                  <button
                    type="button"
                    className="v2-btn-secondary"
                    onClick={() => onSelectSku(match.sku)}
                  >
                    {t("product.viewDetail")}
                  </button>
                  {onAddCatalogToVanity ? (
                    <button
                      type="button"
                      data-swatch-save-catalog={match.sku.id}
                      className="v2-btn-primary"
                      onClick={() => onAddCatalogToVanity(match.sku.id, suitability)}
                    >
                      <CheckIcon />
                      <span>{t("swatch.addCatalogBtn")}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {mode === "vanity" && onSaveCustomItem ? (
            <div className="v2-swatch-custom-form" data-custom-vanity-form>
              <h4>{t("swatch.saveCustomHeading")}</h4>
              <div className="v2-swatch-form-grid">
                <input
                  type="text"
                  data-custom-brand
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder={t("swatch.brandPlaceholder")}
                />
                <input
                  type="text"
                  data-custom-name
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("swatch.namePlaceholder")}
                />
                <input
                  type="text"
                  data-custom-shade
                  value={shade}
                  onChange={(e) => setShade(e.target.value)}
                  placeholder={t("swatch.shadePlaceholder")}
                />
                <input
                  type="text"
                  data-custom-finish
                  value={finish}
                  onChange={(e) => setFinish(e.target.value)}
                  placeholder={t("swatch.finishPlaceholder")}
                />
              </div>

              <div className="v2-swatch-form-meta">
                <div className="v2-pill-row">
                  {(
                    [
                      ["suited", t("vanity.suitabilitySuited")],
                      ["neutral", t("vanity.suitabilityNeutral")],
                      ["avoid", t("vanity.suitabilityAvoid")],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`v2-pill-btn ${suitability === val ? "is-active" : ""}`}
                      onClick={() => setSuitability(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="v2-swatch-pao-inputs">
                  <label>
                    <span>{t("vanity.openedAtLabel")}</span>
                    <input
                      type="month"
                      data-custom-opened-at
                      value={openedAt}
                      onChange={(e) => setOpenedAt(e.target.value)}
                    />
                  </label>
                  <label>
                    <span>{t("swatch.paoMonthsLabel")}</span>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={effectivePaoMonths}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        setPaoOverride(Number.isFinite(n) && n > 0 ? n : null);
                      }}
                    />
                  </label>
                </div>
              </div>

              <button
                type="button"
                data-custom-save-btn
                className="v2-btn-primary"
                onClick={handleSaveCustom}
              >
                <PlusIcon />
                <span>{t("swatch.saveCustomBtn")}</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
