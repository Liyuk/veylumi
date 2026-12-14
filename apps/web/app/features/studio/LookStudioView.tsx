"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CameraIcon,
  CheckCircledIcon,
  ClipboardCopyIcon,
  Cross2Icon,
  DownloadIcon,
  FaceIcon,
  LayersIcon,
  LockClosedIcon,
  MagicWandIcon,
  MixerHorizontalIcon,
  ReloadIcon,
  UploadIcon,
} from "@radix-ui/react-icons";
import {
  FEATURE_LABELS,
  formatMarketPrice,
  getPracticeTroubleshooting,
  matchLocalTechniques,
  normalizeFeatureProfile,
  resolveEffectiveSkuId,
  STYLE_ANCHOR_META,
  TOP_NECKLINE_COLORS,
  type BrowDensity,
  type CatalogSku,
  type ContrastLevel,
  type EyeType,
  type FaceProportion,
  type FeedbackKind,
  type LipProfile,
  type LocalFeatureProfile,
  type LookbookRecord,
  type OccasionId,
  type PracticeCheckIn,
  type PriceTier,
  type SeasonId,
  type StyleAnchor,
  type StyleDNA,
  type TopNecklineColorId,
} from "../../../../../packages/domain";
import { creatorRoster, curriculumLessons, skuById, tutorials } from "../../catalog-data";
import { appHref, SAMPLE_PERSONAS, publicAssetUrl, type SamplePersona } from "../../lib/assets";
import { directionSvgDataUrl, exportLookCardPng, formatLookMarkdown } from "../../lib/look-preview-svg";
import { getPhotoThumbnail } from "../../lib/photo-storage";
import type { LocalDb } from "../../local-db";
import { useI18n } from "../../i18n";
import { ConfidencePill, formatBrandName, ProductImage, TutorialCard } from "../../components/ui";

type InputMode = "no-photo" | "persona" | "upload";

const OCCASION_OPTIONS: Array<{ id: OccasionId; labelKey: string }> = [
  { id: "quick-commute", labelKey: "occasion.commute" },
  { id: "office-meeting", labelKey: "occasion.interview" },
  { id: "soft-date", labelKey: "occasion.date" },
  { id: "photo-ready", labelKey: "occasion.camera" },
  { id: "evening-social", labelKey: "occasion.nightOut" },
  { id: "weekend-travel", labelKey: "occasion.weekend" },
];

const FEEDBACK_CHIPS: Array<{ kind: FeedbackKind; labelKey: string }> = [
  { kind: "too-yellow", labelKey: "feedback.tooYellow" },
  { kind: "too-deep", labelKey: "feedback.tooDeep" },
  { kind: "too-dry", labelKey: "feedback.tooDry" },
  { kind: "too-bold", labelKey: "feedback.tooBold" },
  { kind: "over-budget", labelKey: "feedback.overBudget" },
  { kind: "not-for-me", labelKey: "feedback.notForMe" },
];

const CHECKIN_OPTIONS: Array<{ value: PracticeCheckIn; labelKey: string }> = [
  { value: "nailed-it", labelKey: "studio.checkInSmooth" },
  { value: "eye-tricky", labelKey: "studio.checkInEyeHard" },
  { value: "base-cakey", labelKey: "studio.checkInCakey" },
  { value: "shade-off", labelKey: "studio.checkInTooYellow" },
];

export function LookStudioView({
  db,
  activeLook,
  anchorSku,
  initialMode = "no-photo",
  initialStyleAnchor,
  onClearAnchorSku,
  onGenerateNoPhoto,
  onRunPhotoLook,
  onUpdateLook,
  onUpdateStyleDNA,
  onAddFeedback,
  onSelectSku,
  onNotify,
}: {
  db: LocalDb;
  activeLook: LookbookRecord | null;
  anchorSku: CatalogSku | null;
  initialMode?: InputMode;
  initialStyleAnchor?: StyleAnchor;
  onClearAnchorSku: () => void;
  onGenerateNoPhoto: (config: {
    occasion: OccasionId;
    season: SeasonId;
    styleAnchor: StyleAnchor;
    topColorId: TopNecklineColorId;
    budgetTier: PriceTier;
    anchorSku: CatalogSku | null;
    prioritizeVanity?: boolean;
  }) => void;
  onRunPhotoLook: (params: {
    file?: File | null;
    imageData?: string;
    fileName: string;
    mimeType: string;
    size: number;
    retain3d: boolean;
    occasion: OccasionId;
    season: SeasonId;
    styleAnchor: StyleAnchor;
    topColorId: TopNecklineColorId;
    budgetTier: PriceTier;
    anchorSkuId?: number | null;
    personaOverride?: SamplePersona | null;
    prioritizeVanity?: boolean;
    onStatus?: (s: "queued" | "running" | "completed") => void;
  }) => Promise<void>;
  onUpdateLook: (lookId: string, patch: Partial<LookbookRecord>) => void;
  onUpdateStyleDNA?: (patch: Partial<StyleDNA>) => void;
  onAddFeedback: (kind: FeedbackKind, analysisId: string) => void;
  onSelectSku: (sku: CatalogSku) => void;
  onNotify: (msg: string) => void;
}) {
  const { t, locale, pick } = useI18n();
  const market = db.settings.market;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const featureProfile = normalizeFeatureProfile(db.styleDNA.featureProfile);
  const creatorById = useMemo(() => new Map(creatorRoster.map((c) => [c.id, c])), []);

  const updateFeatureField = (patch: Partial<LocalFeatureProfile>) => {
    const next = normalizeFeatureProfile({ ...featureProfile, ...patch });
    onUpdateStyleDNA?.({ featureProfile: next });
  };

  const [inputMode, setInputMode] = useState<InputMode>(initialMode);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>(SAMPLE_PERSONAS[0].id);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);
  const [retain3d, setRetain3d] = useState<boolean>(db.settings.savePhotosForThreeDays);
  const [prioritizeVanity, setPrioritizeVanity] = useState<boolean>(false);
  const [jobStage, setJobStage] = useState<string | null>(null);

  const ownedIdSet = useMemo(() => {
    const ids = new Set<number>(db.ownedProductIds);
    for (const [rawId, status] of Object.entries(db.vanityItems)) {
      if (status === "owned" || status === "holy-grail") ids.add(Number(rawId));
    }
    return ids;
  }, [db.ownedProductIds, db.vanityItems]);

  const currentLookKey = activeLook?.id ?? "none";
  const [configDraft, setConfigDraft] = useState<{
    forLookKey: string;
    occasion?: OccasionId;
    season?: SeasonId;
    styleAnchor?: StyleAnchor;
    topColorId?: TopNecklineColorId;
    budgetTier?: PriceTier;
  }>({ forLookKey: currentLookKey });

  const occasion =
    (configDraft.forLookKey === currentLookKey ? configDraft.occasion : undefined) ??
    activeLook?.occasion ??
    "quick-commute";
  const season =
    (configDraft.forLookKey === currentLookKey ? configDraft.season : undefined) ??
    activeLook?.season ??
    "spring-summer";
  const styleAnchor =
    (configDraft.forLookKey === currentLookKey ? configDraft.styleAnchor : undefined) ??
    initialStyleAnchor ??
    activeLook?.styleAnchor ??
    db.styleDNA.styleAnchor;
  const topColorId =
    (configDraft.forLookKey === currentLookKey ? configDraft.topColorId : undefined) ??
    activeLook?.topColorId ??
    db.styleDNA.defaultTopColor;
  const budgetTier =
    (configDraft.forLookKey === currentLookKey ? configDraft.budgetTier : undefined) ??
    activeLook?.budgetTier ??
    db.styleDNA.budgetTier;

  const setOccasion = (next: OccasionId) =>
    setConfigDraft((prev) => ({
      ...(prev.forLookKey === currentLookKey ? prev : { forLookKey: currentLookKey }),
      occasion: next,
    }));
  const setSeason = (next: SeasonId) =>
    setConfigDraft((prev) => ({
      ...(prev.forLookKey === currentLookKey ? prev : { forLookKey: currentLookKey }),
      season: next,
    }));
  const setStyleAnchor = (next: StyleAnchor) =>
    setConfigDraft((prev) => ({
      ...(prev.forLookKey === currentLookKey ? prev : { forLookKey: currentLookKey }),
      styleAnchor: next,
    }));
  const setTopColorId = (next: TopNecklineColorId) =>
    setConfigDraft((prev) => ({
      ...(prev.forLookKey === currentLookKey ? prev : { forLookKey: currentLookKey }),
      topColorId: next,
    }));
  const setBudgetTier = (next: PriceTier) =>
    setConfigDraft((prev) => ({
      ...(prev.forLookKey === currentLookKey ? prev : { forLookKey: currentLookKey }),
      budgetTier: next,
    }));

  const [routineMode, setRoutineMode] = useState<"quick" | "full">("full");
  const [copiedMd, setCopiedMd] = useState(false);

  useEffect(() => {
    return () => {
      if (uploadedPreviewUrl && uploadedPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(uploadedPreviewUrl);
      }
    };
  }, [uploadedPreviewUrl]);

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    if (uploadedPreviewUrl && uploadedPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(uploadedPreviewUrl);
    }
    setUploadedFile(file);
    setUploadedPreviewUrl(URL.createObjectURL(file));
  };

  const handleGenerate = async () => {
    if (inputMode === "no-photo") {
      onGenerateNoPhoto({
        occasion,
        season,
        styleAnchor,
        topColorId,
        budgetTier,
        anchorSku,
        prioritizeVanity,
      });
      return;
    }

    if (inputMode === "persona") {
      const persona = SAMPLE_PERSONAS.find((p) => p.id === selectedPersonaId) ?? SAMPLE_PERSONAS[0];
      setJobStage(t("studio.detectingTone"));
      try {
        await onRunPhotoLook({
          imageData: publicAssetUrl(persona.imagePath),
          fileName: persona.imagePath,
          mimeType: persona.imagePath.endsWith(".svg") ? "image/svg+xml" : "image/jpeg",
          size: 42000,
          retain3d: false,
          occasion,
          season,
          styleAnchor,
          topColorId,
          budgetTier,
          anchorSkuId: anchorSku?.id ?? null,
          personaOverride: persona,
          prioritizeVanity,
          onStatus: (s) => setJobStage(s === "completed" ? null : t("studio.detectingTone")),
        });
      } finally {
        setJobStage(null);
      }
      return;
    }

    if (!uploadedFile) {
      onNotify(pick("请先选择一张正面自然光照片。", "Please pick a front-facing natural-light photo first."));
      return;
    }

    setJobStage(t("studio.detectingTone"));
    try {
      await onRunPhotoLook({
        file: uploadedFile,
        fileName: uploadedFile.name,
        mimeType: uploadedFile.type || "image/jpeg",
        size: uploadedFile.size,
        retain3d,
        occasion,
        season,
        styleAnchor,
        topColorId,
        budgetTier,
        anchorSkuId: anchorSku?.id ?? null,
        prioritizeVanity,
        onStatus: (s) => setJobStage(s === "completed" ? null : t("studio.detectingTone")),
      });
    } finally {
      setJobStage(null);
    }
  };

  const visibleSteps = useMemo(() => {
    if (!activeLook) return [];
    return routineMode === "quick"
      ? activeLook.makeupPlan.filter((step) => step.isQuickCore)
      : activeLook.makeupPlan;
  }, [activeLook, routineMode]);

  const liveBudget = useMemo(() => {
    if (!activeLook) {
      return { totalCny: 0, totalUsd: 0, needToBuyCny: 0, needToBuyUsd: 0, ownedCount: 0, count: 0 };
    }
    const uniqueIds = new Set<number>();
    for (const step of visibleSteps) {
      uniqueIds.add(
        resolveEffectiveSkuId(step.id, step.primarySkuId, step.candidateSkuIds, activeLook.slotOverrides),
      );
    }
    let totalCny = 0;
    let totalUsd = 0;
    let needToBuyCny = 0;
    let needToBuyUsd = 0;
    let ownedCount = 0;
    for (const id of uniqueIds) {
      const sku = skuById.get(id);
      if (!sku) continue;
      const meta = formatMarketPrice(sku, market);
      const offer = sku.offers.find((o) => o.market === market) ?? sku.offers[0];
      const owned = ownedIdSet.has(id);
      if (owned) ownedCount += 1;
      if (market === "CN") {
        const itemCny =
          meta.cnyApprox ??
          (offer?.currency === "CNY" ? offer.priceAmount : Math.round(sku.priceAmount * 7.25));
        totalCny += itemCny;
        if (!owned) needToBuyCny += itemCny;
      } else {
        const itemUsd = offer?.priceAmount ?? sku.priceAmount;
        totalUsd += itemUsd;
        if (!owned) needToBuyUsd += itemUsd;
      }
    }
    return {
      totalCny: Math.round(totalCny),
      totalUsd: Math.round(totalUsd),
      needToBuyCny: Math.round(needToBuyCny),
      needToBuyUsd: Math.round(needToBuyUsd),
      ownedCount,
      count: uniqueIds.size,
    };
  }, [activeLook, visibleSteps, market, ownedIdSet]);

  const activePersona = SAMPLE_PERSONAS.find((item) => item.id === selectedPersonaId) ?? SAMPLE_PERSONAS[0];
  const sideReferenceImage =
    uploadedPreviewUrl && inputMode === "upload"
      ? uploadedPreviewUrl
      : inputMode === "persona"
        ? publicAssetUrl(activePersona.imagePath)
        : activeLook?.photoAssetId
          ? getPhotoThumbnail(activeLook.photoAssetId)
          : null;

  const cycleSlotSku = (slotKey: string, defaultSkuId: number, candidates: number[]) => {
    if (!activeLook || candidates.length <= 1) return;
    const currentId = resolveEffectiveSkuId(slotKey, defaultSkuId, candidates, activeLook.slotOverrides);
    const idx = candidates.indexOf(currentId);
    const nextId = candidates[(idx + 1) % candidates.length] ?? candidates[0];
    onUpdateLook(activeLook.id, {
      slotOverrides: { ...activeLook.slotOverrides, [slotKey]: nextId },
    });
  };

  const toggleStepDone = (stepId: string) => {
    if (!activeLook) return;
    const done = activeLook.completedStepIds.includes(stepId);
    const nextCompleted = done
      ? activeLook.completedStepIds.filter((id) => id !== stepId)
      : [...activeLook.completedStepIds, stepId];
    onUpdateLook(activeLook.id, { completedStepIds: nextCompleted });
  };

  const handleCopyMarkdown = async () => {
    if (!activeLook) return;
    const md = formatLookMarkdown(activeLook, skuById, market, locale);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      onNotify(t("common.copied"));
      setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      onNotify(pick("请手动复制下方妆容清单。", "Clipboard blocked; copy directly from panel."));
    }
  };

  const handleExportPng = async () => {
    if (!activeLook) return;
    const ok = await exportLookCardPng(activeLook, skuById, market, locale);
    if (ok) onNotify(pick("已生成 1080×1350 高清妆容卡片并触发下载。", "Exported 1080×1350 PNG look card."));
  };

  const ownedSkusByCategory = useMemo(() => {
    const map = new Map<string, CatalogSku[]>();
    for (const id of db.ownedProductIds) {
      const sku = skuById.get(id);
      if (!sku) continue;
      const list = map.get(sku.categoryId) ?? [];
      list.push(sku);
      map.set(sku.categoryId, list);
    }
    return map;
  }, [db.ownedProductIds]);

  return (
    <div className="v2-view-stack">
      <section className="v2-page-header">
        <div>
          <h1>{t("studio.title")}</h1>
          <p>{t("studio.subtitle")}</p>
        </div>
      </section>

      <section className="v2-studio-config-card">
        <div className="v2-mode-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === "no-photo"}
            className={`v2-mode-tab ${inputMode === "no-photo" ? "is-active" : ""}`}
            onClick={() => setInputMode("no-photo")}
          >
            <MixerHorizontalIcon />
            <span>{t("studio.modeNoPhoto")}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === "persona"}
            className={`v2-mode-tab ${inputMode === "persona" ? "is-active" : ""}`}
            onClick={() => setInputMode("persona")}
          >
            <FaceIcon />
            <span>{t("studio.modePersona")}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === "upload"}
            className={`v2-mode-tab ${inputMode === "upload" ? "is-active" : ""}`}
            onClick={() => setInputMode("upload")}
          >
            <CameraIcon />
            <span>{t("studio.modeUpload")}</span>
          </button>
        </div>

        {inputMode === "persona" ? (
          <div className="v2-persona-strip">
            <span className="v2-field-label">{t("studio.samplePersonasTitle")}</span>
            <div className="v2-persona-grid">
              {SAMPLE_PERSONAS.map((persona) => (
                <button
                  key={persona.id}
                  type="button"
                  data-persona-id={persona.id}
                  className={`v2-persona-card ${selectedPersonaId === persona.id ? "is-active" : ""}`}
                  onClick={() => {
                    setSelectedPersonaId(persona.id);
                    setStyleAnchor(persona.styleAnchor);
                    setTopColorId(persona.topColorId);
                  }}
                >
                  <img src={publicAssetUrl(persona.imagePath)} alt={persona.name} className="v2-persona-thumb" />
                  <div>
                    <strong>{persona.name}</strong>
                    <small>{locale === "en-US" ? persona.summaryEn : persona.summaryZh}</small>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {inputMode === "upload" ? (
          <div className="v2-upload-zone">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="v2-sr-only"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
            />
            <div className="v2-upload-box" onClick={() => fileInputRef.current?.click()}>
              <UploadIcon />
              <div>
                <strong>{uploadedFile ? uploadedFile.name : t("studio.uploadDropHint")}</strong>
                <p>
                  <LockClosedIcon />
                  <span>{t("studio.uploadPrivacyNote")}</span>
                </p>
              </div>
              <button type="button" className="v2-btn-secondary">
                {pick("选择图片", "Choose Image")}
              </button>
            </div>
            <label className="v2-checkbox-row">
              <input
                type="checkbox"
                checked={retain3d}
                onChange={(e) => setRetain3d(e.target.checked)}
              />
              <span>{t("studio.retain3DaysLabel")}</span>
            </label>
          </div>
        ) : null}

        <div className="v2-config-grid">
          <div className="v2-field-group">
            <label>{pick("场合场景", "Occasion")}</label>
            <div className="v2-pill-row">
              {OCCASION_OPTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`v2-pill-btn ${occasion === item.id ? "is-active" : ""}`}
                  onClick={() => setOccasion(item.id)}
                >
                  {t(item.labelKey)}
                </button>
              ))}
            </div>
          </div>

          <div className="v2-field-group">
            <label>{t("profile.styleAnchor")}</label>
            <div className="v2-pill-row">
              {(Object.keys(STYLE_ANCHOR_META) as StyleAnchor[]).map((anchor) => (
                <button
                  key={anchor}
                  type="button"
                  className={`v2-pill-btn ${styleAnchor === anchor ? "is-active" : ""}`}
                  onClick={() => setStyleAnchor(anchor)}
                >
                  {locale === "en-US" ? STYLE_ANCHOR_META[anchor].nameEn : STYLE_ANCHOR_META[anchor].nameZh}
                </button>
              ))}
            </div>
          </div>

          <div className="v2-field-group-inline">
            <div>
              <label>{pick("季节持妆需求", "Season")}</label>
              <div className="v2-pill-row">
                <button
                  type="button"
                  className={`v2-pill-btn ${season === "spring-summer" ? "is-active" : ""}`}
                  onClick={() => setSeason("spring-summer")}
                >
                  {t("season.springSummer")}
                </button>
                <button
                  type="button"
                  className={`v2-pill-btn ${season === "autumn-winter" ? "is-active" : ""}`}
                  onClick={() => setSeason("autumn-winter")}
                >
                  {t("season.autumnWinter")}
                </button>
              </div>
            </div>

            <div>
              <label>{t("profile.budget")}</label>
              <div className="v2-pill-row">
                {(
                  [
                    ["all", t("profile.budgetAll")],
                    ["budget", t("profile.budgetBudget")],
                    ["mid", t("profile.budgetMid")],
                    ["prestige", t("profile.budgetPrestige")],
                  ] as const
                ).map(([tier, label]) => (
                  <button
                    key={tier}
                    type="button"
                    className={`v2-pill-btn ${budgetTier === tier ? "is-active" : ""}`}
                    onClick={() => setBudgetTier(tier)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="v2-field-group">
            <label>{t("topColor.stripLabel")}</label>
            <div className="v2-drape-swatches">
              {TOP_NECKLINE_COLORS.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  className={`v2-drape-chip ${topColorId === color.id ? "is-active" : ""}`}
                  onClick={() => setTopColorId(color.id)}
                >
                  <span className="v2-drape-swatch" style={{ backgroundColor: color.hex }} />
                  <span>{locale === "en-US" ? color.nameEn : color.nameZh}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="v2-studio-feature-bar" data-studio-feature-bar>
            <label className="v2-field-label">{t("studio.featureBarTitle")}</label>
            <div className="m2-feature-groups">
              <div className="m2-feature-group" data-studio-feature="eyeType">
                <span>{t("features.eyeLabel")}</span>
                <div className="m2-pill-row">
                  {(Object.keys(FEATURE_LABELS.eyeType) as EyeType[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      data-studio-eye={key}
                      aria-pressed={featureProfile.eyeType === key}
                      className={`v2-pill-btn ${featureProfile.eyeType === key ? "is-active" : ""}`}
                      onClick={() => updateFeatureField({ eyeType: key })}
                    >
                      {pick(FEATURE_LABELS.eyeType[key].zh, FEATURE_LABELS.eyeType[key].en)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="m2-feature-group" data-studio-feature="faceProportion">
                <span>{t("features.faceLabel")}</span>
                <div className="m2-pill-row">
                  {(Object.keys(FEATURE_LABELS.faceProportion) as FaceProportion[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      data-studio-face={key}
                      aria-pressed={featureProfile.faceProportion === key}
                      className={`v2-pill-btn ${featureProfile.faceProportion === key ? "is-active" : ""}`}
                      onClick={() => updateFeatureField({ faceProportion: key })}
                    >
                      {pick(FEATURE_LABELS.faceProportion[key].zh, FEATURE_LABELS.faceProportion[key].en)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="m2-feature-group" data-studio-feature="browLipContrast">
                <span>{t("features.browLabel")} / {t("features.contrastLabel")}</span>
                <div className="m2-pill-row">
                  {(Object.keys(FEATURE_LABELS.browDensity) as BrowDensity[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={featureProfile.browDensity === key}
                      className={`v2-pill-btn ${featureProfile.browDensity === key ? "is-active" : ""}`}
                      onClick={() => updateFeatureField({ browDensity: key })}
                    >
                      {pick(FEATURE_LABELS.browDensity[key].zh, FEATURE_LABELS.browDensity[key].en)}
                    </button>
                  ))}
                  {(Object.keys(FEATURE_LABELS.lipProfile) as LipProfile[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={featureProfile.lipProfile === key}
                      className={`v2-pill-btn ${featureProfile.lipProfile === key ? "is-active" : ""}`}
                      onClick={() => updateFeatureField({ lipProfile: key })}
                    >
                      {pick(FEATURE_LABELS.lipProfile[key].zh, FEATURE_LABELS.lipProfile[key].en)}
                    </button>
                  ))}
                  {(Object.keys(FEATURE_LABELS.contrastLevel) as ContrastLevel[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={featureProfile.contrastLevel === key}
                      className={`v2-pill-btn ${featureProfile.contrastLevel === key ? "is-active" : ""}`}
                      onClick={() => updateFeatureField({ contrastLevel: key })}
                    >
                      {pick(FEATURE_LABELS.contrastLevel[key].zh, FEATURE_LABELS.contrastLevel[key].en)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="v2-studio-generate-bar">
          {anchorSku ? (
            <div className="v2-anchor-pill">
              <span className="v2-swatch-mini" style={{ backgroundColor: anchorSku.color }} />
              <span>
                {t("studio.anchorSkuLabel")}:{" "}
                <strong>
                  {formatBrandName(anchorSku.brand, locale)} ·{" "}
                  {locale === "en-US" ? anchorSku.shade : anchorSku.shadeZh || anchorSku.shade}
                </strong>
              </span>
              <button type="button" onClick={onClearAnchorSku} aria-label={t("studio.clearAnchor")}>
                <Cross2Icon />
              </button>
            </div>
          ) : (
            <span className="v2-hint-text">
              {pick("可随时在产品库选定单品作为本套妆容核心灵感", "Tip: pick any Catalog item to build a look around it.")}
            </span>
          )}

          <div className="v2-studio-actions">
            <button
              type="button"
              data-prioritize-vanity
              aria-pressed={prioritizeVanity}
              className={`v2-pill-btn ${prioritizeVanity ? "is-active" : ""}`}
              onClick={() => setPrioritizeVanity((prev) => !prev)}
            >
              <span>
                {t("studio.prioritizeVanity")}
                {ownedIdSet.size > 0 ? ` (${ownedIdSet.size})` : ""}
              </span>
            </button>

            <button
              type="button"
              data-studio-generate
              className="v2-btn-primary"
              disabled={Boolean(jobStage)}
              onClick={() => void handleGenerate()}
            >
              <MagicWandIcon />
              <span>{jobStage ?? t("studio.generateBtn")}</span>
            </button>
          </div>
        </div>
      </section>

      {!activeLook ? (
        <div className="v2-empty-card">{t("studio.emptyLookHint")}</div>
      ) : (
        <div className="v2-look-result-stack" data-active-look={activeLook.id}>
          <section className="v2-moodboard-card">
            <span className="v2-studio-stage-label">{t("studio.stageOneTitle")}</span>
            <div className="v2-moodboard-head">
              <div>
                <div className="v2-moodboard-tags">
                  <ConfidencePill confidence={activeLook.observation.confidence} />
                  <span className="v2-tag-chip">{activeLook.harmonyPalette.seasonName}</span>
                  <span className="v2-tag-chip">{activeLook.faceFraming.metalLabel}</span>
                </div>
                <h2>{activeLook.title}</h2>
                <p>{activeLook.observation.skinObservation.summary}</p>
              </div>

              <div className="v2-export-actions">
                <button type="button" className="v2-btn-secondary" onClick={() => void handleCopyMarkdown()}>
                  <ClipboardCopyIcon />
                  <span>{copiedMd ? t("common.copied") : t("studio.copyMarkdown")}</span>
                </button>
                <button type="button" className="v2-btn-primary" onClick={() => void handleExportPng()}>
                  <DownloadIcon />
                  <span>{t("studio.downloadLookCard")}</span>
                </button>
              </div>
            </div>

            <div className="v2-palette-strip-row">
              <span>{t("studio.harmonyPalette")}:</span>
              <div className="v2-palette-chips">
                {activeLook.harmonyPalette.makeupColors.map((hex) => (
                  <div key={hex} className="v2-color-token v2-num">
                    <span style={{ backgroundColor: hex }} />
                    <code>{hex}</code>
                  </div>
                ))}
                <div className="v2-color-token v2-num is-top">
                  <span style={{ backgroundColor: activeLook.harmonyPalette.topColorHex }} />
                  <code>{activeLook.faceFraming.topColorName}</code>
                </div>
              </div>
            </div>

            <div className="v2-zone-analysis-card" data-zone-analysis-card>
              <div>
                <h3>{t("studio.zoneAnalysisTitle")}</h3>
                <p className="v2-hint-text">{t("studio.zoneAnalysisSub")}</p>
              </div>
              {activeLook.observation.zoneAnalysis ? (
                <>
                  <div className="v2-zone-samples-grid">
                    {activeLook.observation.zoneAnalysis.zones.map((z) => (
                      <div key={z.zone} className="v2-zone-chip">
                        <div className="v2-zone-chip-head">
                          <span className="v2-swatch-mini" style={{ backgroundColor: z.hex }} />
                          <span>{pick(z.labelZh, z.labelEn)}</span>
                        </div>
                        <code className="v2-num">{z.hex} · L*={Math.round(z.labL)}</code>
                      </div>
                    ))}
                  </div>
                  <ul className="v2-zone-findings-list">
                    {(locale === "zh-CN"
                      ? activeLook.observation.zoneAnalysis.zoneFindingsZh
                      : activeLook.observation.zoneAnalysis.zoneFindingsEn
                    ).map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="v2-hint-text">
                  {pick(
                    `当前使用档案读数（${FEATURE_LABELS.eyeType[featureProfile.eyeType].zh} · ${FEATURE_LABELS.faceProportion[featureProfile.faceProportion].zh} · ${FEATURE_LABELS.contrastLevel[featureProfile.contrastLevel].zh}）。上传正面自然光照即可展开 5 区精确采样。`,
                    `Profile mode active (${FEATURE_LABELS.eyeType[featureProfile.eyeType].en} · ${FEATURE_LABELS.faceProportion[featureProfile.faceProportion].en} · ${FEATURE_LABELS.contrastLevel[featureProfile.contrastLevel].en}). Upload a natural-light selfie for full 5-zone Canvas readings.`,
                  )}
                </p>
              )}
            </div>

            <div className="v2-side-by-side-panel">
              {sideReferenceImage ? (
                <div className="v2-side-panel-box">
                  <small>{pick("参考光照照片", "Reference Photo")}</small>
                  <img src={sideReferenceImage} alt="Look reference" className="v2-side-ref-photo" />
                </div>
              ) : null}
              <div className="v2-side-panel-box is-guide">
                <small>{t("studio.photoSideBySide")}</small>
                <img
                  src={directionSvgDataUrl(activeLook, locale)}
                  alt={activeLook.title}
                  className="v2-side-svg-guide"
                />
                <p className="v2-hint-text">{t("studio.svgDirectionNote")}</p>
              </div>
            </div>
          </section>

          {/* Stage 02: Localized Feature Teaching & Curated Creator Playlists */}
          {(() => {
            const matchedLessons = matchLocalTechniques({
              styleDNA: { ...db.styleDNA, featureProfile },
              lessons: curriculumLessons,
              styleAnchor: activeLook.styleAnchor,
              lastCheckInIssue: activeLook.practiceCheckIn,
              limit: 3,
            });
            return (
              <section className="v2-studio-teaching-card" data-studio-teaching-plan>
                <span className="v2-studio-stage-label">{t("studio.stageTwoTitle")}</span>
                <div>
                  <h3>{t("studio.teachingPlanTitle")}</h3>
                  <p className="v2-hint-text">{t("studio.teachingPlanSub")}</p>
                </div>
                <div className="v2-studio-teaching-grid">
                  {matchedLessons.map((rec) => {
                    const topVideo = rec.rankedVideos[0];
                    const topCreator = topVideo ? creatorById.get(topVideo.creatorId) : undefined;
                    return (
                      <article key={rec.lesson.id} className="v2-studio-teach-tile">
                        <h4>{pick(rec.lesson.titleZh, rec.lesson.titleEn)}</h4>
                        <p className="v2-studio-teach-reason">
                          {pick(rec.featureMatchReasonsZh[0], rec.featureMatchReasonsEn[0])}
                        </p>
                        {topVideo ? (
                          <a
                            href={topVideo.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="m2-inline-lesson-link"
                          >
                            {topCreator ? pick(topCreator.nameZh, topCreator.nameEn) : topVideo.creatorName} ·{" "}
                            {pick(topVideo.titleZh, topVideo.titleEn)} ({topVideo.focusTimestamp})
                          </a>
                        ) : null}
                        <a
                          href={appHref(`/tutorials/${rec.lesson.id}`)}
                          className="v2-btn-secondary"
                        >
                          {t("tutorials.lessonStartBtn")}
                        </a>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })()}

          <section className="v2-routine-section">
            <span className="v2-studio-stage-label">{t("studio.stageThreeTitle")}</span>
            <div className="v2-routine-header">
              <div>
                <h3>
                  {pick("妆容步骤与单品替换", "Makeup Routine & Live Swaps")} ({visibleSteps.length} {t("common.stepCount")})
                </h3>
                <p className="v2-live-budget v2-num">
                  {t("studio.liveBudgetLabel")}:{" "}
                  <strong>
                    {market === "CN"
                      ? locale === "zh-CN"
                        ? `约 ¥${liveBudget.totalCny}`
                        : `~¥${liveBudget.totalCny}`
                      : `$${liveBudget.totalUsd}`}
                  </strong>{" "}
                  ({liveBudget.count} {pick("件核心单品", "items")})
                  {liveBudget.ownedCount > 0 ? (
                    <span className="v2-live-budget-savings" data-live-budget-savings>
                      {liveBudget.ownedCount === liveBudget.count
                        ? t("studio.allOwnedBadge", { count: liveBudget.count })
                        : t("studio.needToBuyLabel", {
                            owned: liveBudget.ownedCount,
                            cost: market === "CN" ? `¥${liveBudget.needToBuyCny}` : `$${liveBudget.needToBuyUsd}`,
                          })}
                    </span>
                  ) : null}
                </p>
              </div>

              <div className="v2-seg-switch" role="group" aria-label={pick("步骤切换", "Routine Depth")}>
                <button
                  type="button"
                  data-routine-mode="quick"
                  className={routineMode === "quick" ? "is-active" : ""}
                  onClick={() => setRoutineMode("quick")}
                >
                  {t("studio.quickRoutineToggle")}
                </button>
                <button
                  type="button"
                  data-routine-mode="full"
                  className={routineMode === "full" ? "is-active" : ""}
                  onClick={() => setRoutineMode("full")}
                >
                  {t("studio.fullTutorialToggle")}
                </button>
              </div>
            </div>

            <div className="v2-step-list">
              {visibleSteps.map((step) => {
                const effId = resolveEffectiveSkuId(
                  step.id,
                  step.primarySkuId,
                  step.candidateSkuIds,
                  activeLook.slotOverrides,
                );
                const effSku = skuById.get(effId);
                const done = activeLook.completedStepIds.includes(step.id);
                const similarOwned = (ownedSkusByCategory.get(step.productCategoryId) ?? []).find(
                  (s) => s.id !== effId,
                );
                const linkedTuts = tutorials.filter((tut) =>
                  step.tutorialIds.some((tid) => tut.id === tid),
                );

                return (
                  <article key={step.id} className={`v2-step-card ${done ? "is-done" : ""}`}>
                    <div className="v2-step-main">
                      <label className="v2-step-check">
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => toggleStepDone(step.id)}
                        />
                        <span className="v2-step-num v2-num">{String(step.order).padStart(2, "0")}</span>
                        <strong>{step.title}</strong>
                      </label>

                      <p className="v2-step-action">{step.action}</p>

                      <div className="v2-step-meta-pills">
                        <span>{step.amount}</span>
                        <span>{step.texture}</span>
                      </div>

                      <p className="v2-step-avoid">{step.avoid}</p>

                      {similarOwned ? (
                        <p className="v2-vanity-similar-hint">
                          <LayersIcon />
                          <span>
                            {t("studio.similarInVanity")} {formatBrandName(similarOwned.brand, locale)} ·{" "}
                            {locale === "en-US" ? similarOwned.shade : similarOwned.shadeZh || similarOwned.shade}
                          </span>
                        </p>
                      ) : null}

                      {(() => {
                        const reusableCustom = db.customVanityItems.find(
                          (item) =>
                            item.categoryId === step.productCategoryId &&
                            item.suitability !== "avoid" &&
                            (item.suitability === "suited" ||
                              item.status === "owned" ||
                              item.status === "holy-grail"),
                        );
                        if (!reusableCustom) return null;
                        return (
                          <p className="v2-vanity-similar-hint" data-custom-step-hint={step.id}>
                            <LayersIcon />
                            <span>
                              {pick("化妆包自定义色可直接用：", "Custom vanity ready to reuse: ")}
                              {reusableCustom.brand} · {reusableCustom.name} ({reusableCustom.shade})
                            </span>
                          </p>
                        );
                      })()}

                      {linkedTuts.length > 0 ? (
                        <div className="v2-inline-tutorials">
                          {linkedTuts.slice(0, 2).map((tut) => (
                            <TutorialCard
                              key={tut.id}
                              platform={tut.platform}
                              title={locale === "en-US" ? tut.titleEn : tut.title}
                              creator={tut.creator}
                              tags={tut.tags}
                              url={tut.url}
                            />
                          ))}
                        </div>
                      ) : null}
                    </div>

                    {effSku ? (
                      <div className="v2-step-sku-box">
                        {ownedIdSet.has(effSku.id) ? (
                          <span className="v2-owned-ready-badge" data-owned-ready>
                            {t("studio.ownedReadyBadge")}
                          </span>
                        ) : null}
                        <button
                          type="button"
                          className="v2-step-sku-btn"
                          onClick={() => onSelectSku(effSku)}
                        >
                          <ProductImage
                            src={effSku.imageUrl}
                            alt={effSku.name}
                            fallbackColor={effSku.color}
                            label={effSku.shade}
                            className="v2-step-sku-thumb"
                          />
                          <div>
                            <small>{formatBrandName(effSku.brand, locale)}</small>
                            <strong>{locale === "en-US" ? effSku.name : effSku.nameZh}</strong>
                            <span>
                              <i className="v2-swatch-mini" style={{ backgroundColor: effSku.color }} />
                              {locale === "en-US" ? effSku.shade : effSku.shadeZh || effSku.shade}
                            </span>
                            <em className="v2-num">{formatMarketPrice(effSku, market).primary}</em>
                          </div>
                        </button>

                        {step.candidateSkuIds.length > 1 ? (
                          <button
                            type="button"
                            data-swap-slot={step.id}
                            className="v2-btn-secondary v2-swap-btn"
                            onClick={() => cycleSlotSku(step.id, step.primarySkuId, step.candidateSkuIds)}
                          >
                            <ReloadIcon />
                            <span>{t("studio.swapSlotBtn")}</span>
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </section>

          <section className="v2-face-framing-card">
            <div className="v2-ff-head">
              <div>
                <h3>{t("studio.faceFramingTitle")}</h3>
                <p>{t("studio.faceFramingSub")}</p>
              </div>
              <span className="v2-tag-chip">{activeLook.faceFraming.metalLabel}</span>
            </div>

            <div className="v2-ff-top-note">
              <span className="v2-drape-swatch" style={{ backgroundColor: activeLook.faceFraming.topColorHex }} />
              <p>
                <strong>{activeLook.faceFraming.topColorName}: </strong>
                {activeLook.faceFraming.makeupAdjustment}
              </p>
            </div>

            <div className="v2-ff-slots">
              {activeLook.faceFraming.slots.map((slot) => {
                const effId = resolveEffectiveSkuId(
                  slot.slot,
                  slot.primarySkuId,
                  slot.candidateSkuIds,
                  activeLook.slotOverrides,
                );
                const sku = skuById.get(effId);
                return (
                  <div key={slot.slot} className="v2-ff-slot-card">
                    <div className="v2-ff-slot-copy">
                      <strong>{slot.title}</strong>
                      <p>{slot.rationale}</p>
                      <small>{slot.tip}</small>
                    </div>
                    {sku ? (
                      <div className="v2-step-sku-box">
                        <button type="button" className="v2-step-sku-btn" onClick={() => onSelectSku(sku)}>
                          <ProductImage
                            src={sku.imageUrl}
                            alt={sku.name}
                            fallbackColor={sku.color}
                            label={sku.shade}
                            className="v2-step-sku-thumb"
                          />
                          <div>
                            <small>{formatBrandName(sku.brand, locale)}</small>
                            <strong>{locale === "en-US" ? sku.name : sku.nameZh}</strong>
                            <em className="v2-num">{formatMarketPrice(sku, market).primary}</em>
                          </div>
                        </button>
                        {slot.candidateSkuIds.length > 1 ? (
                          <button
                            type="button"
                            className="v2-btn-secondary v2-swap-btn"
                            onClick={() => cycleSlotSku(slot.slot, slot.primarySkuId, slot.candidateSkuIds)}
                          >
                            <ReloadIcon />
                            <span>{t("studio.swapSlotBtn")}</span>
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="v2-checkin-feedback-card">
            <div className="v2-checkin-block">
              <h4>
                <CheckCircledIcon />
                <span>{t("studio.practiceCheckInTitle")}</span>
              </h4>
              <div className="v2-pill-row">
                {CHECKIN_OPTIONS.map((item) => {
                  const active = activeLook.practiceCheckIn === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      data-checkin-issue={item.value}
                      className={`v2-pill-btn ${active ? "is-active" : ""}`}
                      onClick={() =>
                        onUpdateLook(activeLook.id, {
                          practiceCheckIn: active ? null : item.value,
                        })
                      }
                    >
                      {t(item.labelKey)}
                    </button>
                  );
                })}
              </div>

              {activeLook.practiceCheckIn
                ? (() => {
                    const rescue = getPracticeTroubleshooting({
                      issue: activeLook.practiceCheckIn,
                      styleDNA: { ...db.styleDNA, featureProfile },
                      lessons: curriculumLessons,
                    });
                    const rv = rescue.rescueVideo;
                    const rc = rv ? creatorById.get(rv.creatorId) : undefined;
                    return (
                      <div className="v2-checkin-rescue-card" data-checkin-rescue={rescue.issue}>
                        <div>
                          <span className="v2-studio-stage-label">{t("studio.rescueTitle")}</span>
                          <h4>{pick(rescue.zoneTitleZh, rescue.zoneTitleEn)}</h4>
                          <p className="v2-hint-text">{pick(rescue.rootCauseZh, rescue.rootCauseEn)}</p>
                        </div>
                        <ul className="v2-zone-findings-list">
                          {(locale === "zh-CN" ? rescue.stepsZh : rescue.stepsEn).map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ul>
                        {rv ? (
                          <div className="v2-checkin-rescue-video">
                            <span>
                              <strong>{rc ? pick(rc.nameZh, rc.nameEn) : rv.creatorName}</strong> ·{" "}
                              {pick(rv.titleZh, rv.titleEn)} ({rv.focusTimestamp})
                            </span>
                            <div className="m2-pill-row">
                              <a
                                href={rv.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="m2-inline-lesson-link"
                              >
                                {pick("看救场演示", "Watch Rescue")}
                              </a>
                              <a
                                href={appHref(`/tutorials/${rescue.lessonId}`)}
                                className="v2-btn-secondary"
                              >
                                {t("studio.rescueOpenLesson")}
                              </a>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })()
                : null}
            </div>

            <div className="v2-feedback-block">
              <h4>{t("studio.feedbackPrompt")}</h4>
              <div className="v2-pill-row">
                {FEEDBACK_CHIPS.map((chip) => (
                  <button
                    key={chip.kind}
                    type="button"
                    className="v2-pill-btn is-subtle"
                    onClick={() => onAddFeedback(chip.kind, activeLook.id)}
                  >
                    {t(chip.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
