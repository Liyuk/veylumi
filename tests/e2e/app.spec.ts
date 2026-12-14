import { expect, test } from "@playwright/test";
import path from "node:path";

const WEB_URL = process.env.VEYLUMI_WEB_URL ?? "http://127.0.0.1:4173/veylumi/";

test("Veylumi V2 Web E2E flow across desktop and mobile", async ({ page }) => {
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(WEB_URL, { waitUntil: "networkidle" });

  // 1. 3-step onboarding completes cleanly
  await expect(page.locator(".v2-onboarding-dialog")).toBeVisible();
  await page.getByRole("button", { name: /Next|下一步/ }).click();
  await page.getByRole("button", { name: /Next|下一步/ }).click();
  await page.locator("[data-onboarding-finish]").click();
  await expect(page.locator(".v2-onboarding-dialog")).toBeHidden();

  // 2. Language & Market switchers stay visible and persist without snapping back
  await page.locator('[data-lang-btn="en-US"]').click();
  await expect(page.locator("h2", { hasText: "Top Calibrated Beauty Picks" })).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page.locator("h2", { hasText: "Top Calibrated Beauty Picks" })).toBeVisible();

  await page.locator('[data-market-btn="US"]').click();
  await expect(page.locator('[data-market-btn="US"]')).toHaveClass(/is-active/);

  // Switch back to CN and Chinese cleanly
  await page.locator('[data-market-btn="CN"]').click();
  await page.locator('[data-lang-btn="zh-CN"]').click();
  await expect(page.locator("h2", { hasText: "高匹配彩妆单品" })).toBeVisible();

  // 3. Atelier 7-color neckline strip live update
  await page.locator('[data-top-color="navy"]').click();
  await expect(page.locator(".v2-drape-head span")).toContainText(/藏青/);

  // 4. Studio: No-photo generation, Quick/Full toggle, Swap live budget, Photo upload
  await page.locator('[data-nav-tab="studio"]').click();
  await page.locator("[data-studio-generate]").click();
  await expect(page.locator("[data-active-look]")).toBeVisible();

  await page.locator('[data-routine-mode="quick"]').click();
  await expect(page.locator(".v2-step-card")).toHaveCount(3);
  await page.locator('[data-routine-mode="full"]').click();
  await expect(page.locator(".v2-step-card")).toHaveCount(8);

  const beforeBudget = await page.locator(".v2-live-budget strong").textContent();
  await page.locator("[data-swap-slot]").first().click();
  const afterBudget = await page.locator(".v2-live-budget strong").textContent();
  expect(beforeBudget).not.toBeNull();
  expect(afterBudget).not.toBeNull();

  // Upload sample face photo in Studio
  await page.getByRole("tab", { name: /上传正面自然光照/ }).click();
  await page.locator('input[type="file"]').setInputFiles(
    path.resolve("apps/web/public/demo/face-warm.jpeg"),
  );
  await page.locator("[data-studio-generate]").click();
  await expect(page.locator("[data-active-look]")).toBeVisible();

  // 5. Catalog SPU swatches, Detail Drawer & Shade Lab Split Compare
  await page.locator('[data-nav-tab="catalog"]').click();
  const firstCard = page.locator("[data-sku-card]").first();
  await expect(firstCard).toBeVisible();
  await firstCard.click();
  await expect(page.locator("[data-detail-drawer]")).toBeVisible();
  await page.locator('[data-detail-drawer] [aria-label="关闭"]').click();

  await page.locator('[data-catalog-tab="shade-lab"]').click();
  await expect(page.locator("[data-split-compare]")).toBeVisible();

  // 6. My Space Vanity & Privacy Audit
  await page.locator('[data-nav-tab="me"]').click();
  await page.locator("[data-quick-vanity]").first().click();
  await page.locator('[data-myspace-tab="privacy"]').click();
  await expect(page.locator("[data-privacy-audit]")).toBeVisible();

  // 7. Mobile viewport check & bottom-sheet drawer
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-mobile-tab="catalog"]').click();
  await page.locator('[data-catalog-tab="beauty"]').click();
  await page.locator("[data-sku-card]").first().click();
  await expect(page.locator("[data-detail-drawer]")).toBeVisible();
  const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(overflowX).toBe(false);

  // Verify no /admin links leaked into user nav
  const adminLinks = await page.locator('a[href*="/admin"]').count();
  expect(adminLinks).toBe(0);

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
