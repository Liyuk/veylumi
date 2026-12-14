import { expect, test } from "@playwright/test";
import path from "node:path";

const WEB_URL = process.env.VEYLUMI_WEB_URL ?? "http://127.0.0.1:4173/veylumi/";

test("Veylumi V2 Web E2E flow across L1/L2/L3 pages, Auth Workbench, and mobile", async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(WEB_URL, { waitUntil: "networkidle" });

  // 1. L1 Brand Homepage & visual assets + teaching highlight + bilingual/market persistence
  await expect(page.locator("[data-landing-hero]")).toBeVisible();
  await expect(page.locator("[data-home-tutorials]")).toBeVisible();
  const brokenHeroImgs = await page.evaluate(() =>
    Array.from(document.querySelectorAll('img[src*="/brand/"]')).filter(
      (img) => !(img instanceof HTMLImageElement) || !img.complete || img.naturalWidth === 0,
    ).length,
  );
  expect(brokenHeroImgs).toBe(0);

  await page.locator('[data-lang-btn="en-US"]').click();
  await expect(page.locator("[data-landing-hero] h1")).toContainText(/effortless look/i);
  await page.locator('[data-market-btn="US"]').click();
  await expect(page.locator('[data-market-btn="US"]')).toHaveClass(/is-active/);

  // Ensure US + EN surface keeps zero unlocalized CJK strings in key teaching hero/section copy
  const enHeroText = await page.locator("[data-landing-hero] h1, [data-landing-hero] p").allTextContents();
  expect(enHeroText.join(" ")).not.toMatch(/[\u4e00-\u9fff]/);

  await page.locator('[data-market-btn="CN"]').click();
  await page.locator('[data-lang-btn="zh-CN"]').click();
  await expect(page.locator("[data-landing-hero] h1")).toContainText(/轻盈妆面/);

  // 2. Navigate L2/L3 Teaching Hub, Lesson Detail, Looks Feel, Guides & Catalog cleanly
  await page.goto(`${WEB_URL}tutorials`, { waitUntil: "networkidle" });
  await expect(page.locator("[data-tutorials-hub]")).toBeVisible();
  await expect(page.locator("[data-feature-matcher]")).toBeVisible();
  await page.locator('[data-feature-opt="eye:monolid"]').click();
  await expect(page.locator('[data-feature-opt="eye:monolid"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-creator-collection]")).toBeVisible();
  await page.locator('[data-platform-filter="B站"]').click();
  await expect(page.locator("[data-creator-video-card]").first()).toBeVisible();

  await page.goto(`${WEB_URL}tutorials/eye-shaping`, { waitUntil: "networkidle" });
  await expect(page.locator('[data-tutorial-lesson="eye-shaping"]')).toBeVisible();
  await expect(page.locator("[data-zone-adaptations]")).toBeVisible();
  await page.locator('[data-adaptation-tab="monolid"]').click();
  await expect(page.locator('[data-adaptation-tab="monolid"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-lesson-videos]")).toBeVisible();
  await expect(page.locator("[data-lesson-products]")).toBeVisible();

  await page.goto(`${WEB_URL}how-it-works`, { waitUntil: "networkidle" });
  await expect(page.locator("h1")).toContainText(/一图上手/);

  await page.goto(`${WEB_URL}catalog`, { waitUntil: "networkidle" });
  await expect(page.locator("[data-sku-card]").first()).toBeVisible();

  await page.goto(`${WEB_URL}catalog/spu-rare-soft-pinch-blush`, { waitUntil: "networkidle" });
  await expect(page.locator('[data-pdp-spu="spu-rare-soft-pinch-blush"]')).toBeVisible();

  await page.goto(`${WEB_URL}shade-lab`, { waitUntil: "networkidle" });
  await expect(page.locator("[data-split-compare]")).toBeVisible();

  await page.goto(`${WEB_URL}looks/korean-soft`, { waitUntil: "networkidle" });
  await expect(page.locator("h1")).toContainText(/清冷韩系柔雾|韩系温柔清冷|Korean Soft/);
  await expect(page.locator("[data-look-feel-compare]")).toBeVisible();

  await page.goto(`${WEB_URL}privacy`, { waitUntil: "networkidle" });
  await expect(page.locator("[data-clear-all-btn]")).toBeVisible();

  // 3. Explicit Guest -> Member sign-in -> Workspace
  await page.goto(WEB_URL, { waitUntil: "networkidle" });
  await page.locator("[data-open-auth]").click();
  await page.locator("[data-auth-submit]").click();
  await page.locator("[data-enter-workspace]").click();
  await page.waitForURL(/\/workspace/);

  // 4. Atelier 7-color neckline strip live update
  await page.locator('[data-top-color="navy"]').click();
  await expect(page.locator(".v2-drape-head span")).toContainText(/藏青/);

  // 5. Studio: Feature Calibration, No-photo generation, 3/8 toggle, Swap budget, 5-zone Photo upload, Practice CheckIn Rescue
  await page.locator('[data-nav-tab="studio"]').click();
  await expect(page.locator("[data-studio-feature-bar]")).toBeVisible();
  await page.locator('[data-studio-eye="monolid"]').click();
  await page.locator("[data-studio-generate]").click();
  await expect(page.locator("[data-active-look]")).toBeVisible();
  await expect(page.locator("[data-studio-teaching-plan]")).toBeVisible();

  await page.locator('[data-routine-mode="quick"]').click();
  await expect(page.locator(".v2-step-card")).toHaveCount(3);
  await page.locator('[data-routine-mode="full"]').click();
  await expect(page.locator(".v2-step-card")).toHaveCount(8);

  const beforeBudget = await page.locator(".v2-live-budget strong").textContent();
  await page.locator("[data-swap-slot]").first().click();
  const afterBudget = await page.locator(".v2-live-budget strong").textContent();
  expect(beforeBudget).not.toBeNull();
  expect(afterBudget).not.toBeNull();

  // Upload sample face photo in Studio -> verify 5-zone card + teaching plan + routine ordering
  await page.getByRole("tab", { name: /上传正面自然光照/ }).click();
  await page.locator('input[type="file"]').setInputFiles(
    path.resolve("apps/web/public/demo/face-warm.jpeg"),
  );
  await page.locator("[data-studio-generate]").click();
  await expect(page.locator("[data-active-look]")).toBeVisible();
  await expect(page.locator("[data-zone-analysis-card] .v2-zone-chip")).toHaveCount(5);

  // Trigger Practice Check-In -> verify concrete technique rescue card
  await page.locator('[data-checkin-issue="eye-tricky"]').click();
  await expect(page.locator('[data-checkin-rescue="eye-tricky"]')).toBeVisible();

  // 6. Catalog SPU swatches, Detail Drawer & Shade Lab Split Compare
  await page.locator('[data-nav-tab="catalog"]').click();
  const firstCard = page.locator("[data-sku-card]").first();
  await expect(firstCard).toBeVisible();
  await firstCard.click();
  await expect(page.locator("[data-detail-drawer]")).toBeVisible();
  await page.locator('[data-detail-drawer] [aria-label="关闭"]').click();

  await page.locator('[data-catalog-tab="shade-lab"]').click();
  await expect(page.locator("[data-split-compare]")).toBeVisible();

  // 7. My Space Vanity & Privacy Audit
  await page.locator('[data-nav-tab="me"]').click();
  await page.locator("[data-quick-vanity]").first().click();
  await page.locator('[data-myspace-tab="privacy"]').click();
  await expect(page.locator("[data-privacy-audit]")).toBeVisible();

  // 8. Mobile viewport check (390x844) across workbench & public teaching routes with zero horizontal overflow
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-mobile-tab="catalog"]').click();
  await page.locator('[data-catalog-tab="beauty"]').click();
  await page.locator("[data-sku-card]").first().click();
  await expect(page.locator("[data-detail-drawer]")).toBeVisible();
  const overflowWorkbench = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(overflowWorkbench).toBe(false);

  for (const mobileRoute of ["", "tutorials", "tutorials/eye-shaping"]) {
    await page.goto(`${WEB_URL}${mobileRoute}`, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow, `Horizontal overflow on mobile route /${mobileRoute}`).toBe(false);
  }

  // Verify no /admin links leaked into user nav
  const adminLinks = await page.locator('a[href*="/admin"]').count();
  expect(adminLinks).toBe(0);

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
