import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import Ajv from "ajv";
import { createPreviewStore } from "./preview-store.mjs";
import { renderPreviewSvg } from "./preview-svg.mjs";
import { normalizeMakeupPlan } from "./plan-normalize.mjs";

const previewStore = createPreviewStore();
const schemaPath = new URL("./local-analysis.schema.json", import.meta.url).pathname;
const analysisSchema = JSON.parse(readFileSync(schemaPath, "utf8"));
const ajv = new Ajv({ allErrors: true, strict: false });
const validateAnalysis = ajv.compile(analysisSchema);

function sanitizeBaseUrl(value) {
  const raw = String(value ?? process.env.VEYLUMI_OPENAI_BASE_URL ?? "https://api.openai.com/v1").trim();
  const parsed = new URL(raw);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("无效的模型接口协议");
  }
  return raw.replace(/\/+$/, "");
}

function buildVisionPrompt() {
  return [
    "You are Veylumi's objective beauty observation assistant.",
    "Analyze the attached single-person front-facing photo and output ONLY a valid JSON object matching the schema.",
    "Include concrete localized technique notes inside skinObservation.areas covering: eye crease visibility (hooded/monolid/double), brow density, midface proportion, under-eye shadow depth, and cheek redness — so tutorials match the user's real facial zones first.",
    "STRICT GUARDRAIL: Do NOT invent or recommend brand names, SKU codes, or shopping links. Only provide facial/color/skin observations, 3 style directions, an 8-step technique plan (using generic category IDs like primer, concealer, base, powder, contour, brow, eye, blush, lip), and previewPrompt.",
    "Never infer ethnicity, nationality, age, health/medical conditions, or personality. Keep caveats cautious and objective.",
  ].join(" ");
}

function extractJsonObject(text) {
  const trimmed = String(text ?? "").trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("视觉模型返回内容不是有效 JSON");
  }
}

export async function analyzeWithOpenAiVision({
  imageData,
  filename,
  mimeType,
  size,
  jobId,
  byok = null,
  fetchImpl = fetch,
}) {
  const apiKey = String(byok?.apiKey ?? process.env.OPENAI_API_KEY ?? "").trim();
  if (!apiKey) {
    throw new Error("未配置 OpenAI-compatible API Key（请在设置中填入 BYOK 密钥或配置服务端环境变量）");
  }
  if (typeof imageData !== "string" || !/^data:image\/[a-z0-9.+-]+;base64,/i.test(imageData)) {
    throw new Error("需要提供有效的图片 Data URL");
  }

  const baseUrl = sanitizeBaseUrl(byok?.baseUrl);
  const model = String(byok?.model ?? process.env.VEYLUMI_VISION_MODEL ?? "gpt-4.1-mini").trim();
  const timeoutMs = Number(process.env.VEYLUMI_VISION_TIMEOUT_MS ?? 60000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  let payload;
  try {
    response = await fetchImpl(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: buildVisionPrompt(),
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "请基于图片返回完整的 JSON 美妆观察与 8 步技术方案（中文输出，ID 与 previewPrompt.prompt 用英文）。",
              },
              {
                type: "image_url",
                image_url: { url: imageData, detail: "low" },
              },
            ],
          },
        ],
      }),
      signal: controller.signal,
    });
    payload = await response.json().catch(() => ({}));
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("视觉分析请求超时");
    throw new Error("视觉分析网络请求失败");
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(`视觉分析服务返回错误状态（${response.status}）`);
  }

  const rawContent = payload.choices?.[0]?.message?.content;
  const parsed = extractJsonObject(rawContent);
  if (!validateAnalysis(parsed)) {
    throw new Error("视觉模型返回结构不符合 Veylumi 分析格式");
  }

  const normalized = {
    ...parsed,
    makeupPlan: normalizeMakeupPlan(parsed.makeupPlan),
    caveats: Array.isArray(parsed.caveats) ? parsed.caveats : [],
  };

  const { previewImageUrl } = await previewStore.write(
    jobId ?? `vision_${randomUUID()}`,
    Buffer.from(renderPreviewSvg(normalized), "utf8"),
    "svg",
  );

  return {
    provider: byok?.apiKey ? "byok-vision" : "openai-vision",
    model,
    traceId: `vision_${randomUUID()}`,
    inspection: {
      faceCount: 1,
      isHumanPhoto: true,
      isFrontal: true,
      quality: "pass",
      reasons: ["OpenAI-compatible Vision 模型已完成面部与色彩观察（商品由本地 SKU 引擎匹配）"],
      confidence: Number(normalized.confidence ?? 88),
    },
    analysis: normalized,
    previewImageUrl,
    input: {
      filename: filename ?? "upload",
      mimeType: mimeType ?? "image/jpeg",
      size: Number(size ?? 0),
    },
  };
}
