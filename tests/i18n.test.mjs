import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import zhCN from "../packages/i18n/locales/zh-CN.json" with { type: "json" };
import enUS from "../packages/i18n/locales/en-US.json" with { type: "json" };

test("all supported locales expose the same translation keys", () => {
  assert.deepEqual(Object.keys(enUS).sort(), Object.keys(zhCN).sort());
  for (const key of Object.keys(zhCN)) {
    assert.notEqual(zhCN[key], "", `Chinese translation is empty: ${key}`);
    assert.notEqual(enUS[key], "", `English translation is empty: ${key}`);
  }
});

test("translation resources use semantic keys instead of source-language sentences", () => {
  for (const key of Object.keys(zhCN)) {
    assert.match(key, /^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)+$/);
  }
});

test("all V2 Web components call translations with existing semantic keys", async () => {
  const source = await Promise.all([
    readFile(new URL("../apps/web/app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/admin/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/how-it-works/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/tutorials/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/tutorials/TutorialsHubClient.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/tutorials/[lessonId]/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/tutorials/[lessonId]/TutorialLessonClient.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/catalog/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/catalog/CatalogPageClient.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/shade-lab/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/dupes/DupesHubClient.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/dupes/[spuId]/DupeDetailClient.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/privacy/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/catalog/[spuId]/SpuDetailClient.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/looks/[styleId]/LookStyleDetailClient.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/ui.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/Shell.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/SiteHeader.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/SiteFooter.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/AuthModal.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/WorkbenchClient.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/OnboardingModal.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/ProductCard.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/ProductDetailDrawer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/SwatchEyedropper.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/features/landing/LandingHomeView.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/features/atelier/AtelierView.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/features/studio/LookStudioView.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/features/catalog/CatalogView.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/features/my-space/MySpaceView.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/features/settings/SettingsDialog.tsx", import.meta.url), "utf8"),
  ]);
  const keys = [...source.join("\n").matchAll(/\bt\("([^"]+)"/g)].map((match) => match[1]);
  assert.ok(keys.length > 0);
  for (const key of keys) {
    assert.match(key, /^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)+$/, `non-semantic translation key: ${key}`);
    assert.ok(Object.hasOwn(zhCN, key), `missing zh-CN translation: ${key}`);
    assert.ok(Object.hasOwn(enUS, key), `missing en-US translation: ${key}`);
  }
});

test("Web design tokens and generated contracts are consistent", async () => {
  const [webTokens, clientContract, recContract, uiSpec, openapi, apiTypes] = await Promise.all([
    readFile(new URL("../apps/web/app/generated-tokens.css", import.meta.url), "utf8"),
    readFile(new URL("../packages/client-contract/generated.ts", import.meta.url), "utf8"),
    readFile(new URL("../packages/recommendation-contract/generated.ts", import.meta.url), "utf8"),
    readFile(new URL("../packages/ui-spec/components.json", import.meta.url), "utf8"),
    readFile(new URL("../packages/api-contract/openapi.yaml", import.meta.url), "utf8"),
    readFile(new URL("../packages/api-contract/generated/types.ts", import.meta.url), "utf8"),
  ]);
  assert.match(webTokens, /--veylumi-ink: #232630/);
  assert.match(webTokens, /--veylumi-canvas: #f8f9fc/);
  assert.match(clientContract, /"maxBytes": 10485760/);
  assert.match(recContract, /"undertone": 20/);

  const spec = JSON.parse(uiSpec);
  assert.equal(spec.components.card.radiusToken, "radius.card");
  assert.equal(spec.components.primaryAction.minimumTouchTarget, 44);

  assert.match(openapi, /patch:\n      summary: Apply one named user-state operation/);
  assert.match(openapi, /StateSnapshot:/);
  assert.match(apiTypes, /operation: "toggleSavedProduct"/);
  assert.match(apiTypes, /export type StateSnapshot/);
});

test("V2 Web navigation isolates /admin across Shell and public site chrome", async () => {
  const [shell, header, footer, landing, page] = await Promise.all([
    readFile(new URL("../apps/web/app/components/Shell.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/SiteHeader.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/components/SiteFooter.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/features/landing/LandingHomeView.tsx", import.meta.url), "utf8"),
    readFile(new URL("../apps/web/app/page.tsx", import.meta.url), "utf8"),
  ]);
  for (const navId of ["atelier", "studio", "catalog", "me"]) {
    assert.match(shell, new RegExp(`id:\\s*"${navId}"`));
  }
  for (const fileText of [shell, header, footer, landing, page]) {
    assert.doesNotMatch(fileText, /\/admin/);
  }
});
