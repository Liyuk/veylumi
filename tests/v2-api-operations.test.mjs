import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { mkdtemp } from "node:fs/promises";
import { createApp } from "../services/api/server/local-api.mjs";
import { createJsonRepository } from "../services/api/server/local-repository.mjs";
import { rankCandidates } from "../packages/recommendation-contract/engine.mjs";

async function startTestApp() {
  const dir = await mkdtemp(path.join(os.tmpdir(), "veylumi-v2-api-"));
  const repository = createJsonRepository(path.join(dir, "veylumi.json"));
  const app = createApp({
    mode: "demo",
    repository,
    allowedOrigins: new Set(["http://localhost:3000"]),
  });
  await new Promise((resolve) => app.server.listen(0, "127.0.0.1", resolve));
  const addr = app.server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  const boot = await fetch(`${baseUrl}/api/bootstrap`).then((r) => r.json());
  const token = boot.data.token;
  return { app, baseUrl, token };
}

test("local API executes V2 state operations atomically with optimistic revision concurrency", async () => {
  const { app, baseUrl, token } = await startTestApp();
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };

  try {
    let state = (await fetch(`${baseUrl}/api/state`, { headers }).then((r) => r.json())).data;
    assert.equal(state.onboardingCompleted, false);

    // 1. Complete onboarding + StyleDNA
    state = (
      await fetch(`${baseUrl}/api/state`, {
        method: "PATCH",
        headers: { ...headers, "if-match": String(state.revision) },
        body: JSON.stringify({
          operation: "completeOnboarding",
          styleDNA: { undertone: "cool", skinProfile: "dry", market: "CN", anchorProductIds: [8] },
          settings: { market: "CN", language: "en-US" },
        }),
      }).then((r) => r.json())
    ).data;
    assert.equal(state.onboardingCompleted, true);
    assert.equal(state.styleDNA.undertone, "cool");
    assert.equal(state.settings.language, "en-US");
    assert.ok(state.ownedProductIds.includes(8));

    // 2. Set negative Vanity status removes from ownedProductIds cleanly
    state = (
      await fetch(`${baseUrl}/api/state`, {
        method: "PATCH",
        headers: { ...headers, "if-match": String(state.revision) },
        body: JSON.stringify({
          operation: "setVanityItem",
          productId: 8,
          status: "too-yellow",
        }),
      }).then((r) => r.json())
    ).data;
    assert.equal(state.vanityItems[8], "too-yellow");
    assert.equal(state.ownedProductIds.includes(8), false);

    // 3. Save Lookbook + update Lookbook practiceCheckIn
    state = (
      await fetch(`${baseUrl}/api/state`, {
        method: "PATCH",
        headers: { ...headers, "if-match": String(state.revision) },
        body: JSON.stringify({
          operation: "saveLookbook",
          lookbook: { id: "look_test_1", title: "Test Look", practiceCheckIn: null },
        }),
      }).then((r) => r.json())
    ).data;
    assert.equal(state.lookbooks.length, 1);

    state = (
      await fetch(`${baseUrl}/api/state`, {
        method: "PATCH",
        headers: { ...headers, "if-match": String(state.revision) },
        body: JSON.stringify({
          operation: "updateLookbook",
          id: "look_test_1",
          patch: { practiceCheckIn: "nailed-it" },
        }),
      }).then((r) => r.json())
    ).data;
    assert.equal(state.lookbooks[0].practiceCheckIn, "nailed-it");

    // 4. Explicit guest / member auth toggle via setAuthenticated
    state = (
      await fetch(`${baseUrl}/api/state`, {
        method: "PATCH",
        headers: { ...headers, "if-match": String(state.revision) },
        body: JSON.stringify({
          operation: "setAuthenticated",
          authenticated: false,
        }),
      }).then((r) => r.json())
    ).data;
    assert.equal(state.authenticated, false);

    state = (
      await fetch(`${baseUrl}/api/state`, {
        method: "PATCH",
        headers: { ...headers, "if-match": String(state.revision) },
        body: JSON.stringify({
          operation: "setAuthenticated",
          authenticated: true,
          displayName: "Sora",
        }),
      }).then((r) => r.json())
    ).data;
    assert.equal(state.authenticated, true);
    assert.equal(state.user.displayName, "Sora");

    // 5. Set PAO vanityMeta & customVanityItems (upsert + delete)
    state = (
      await fetch(`${baseUrl}/api/state`, {
        method: "PATCH",
        headers: { ...headers, "if-match": String(state.revision) },
        body: JSON.stringify({
          operation: "setVanityMeta",
          productId: 99,
          meta: { openedAt: "2026-06", paoMonths: 12, suitability: "suited" },
        }),
      }).then((r) => r.json())
    ).data;
    assert.equal(state.vanityMeta[99].openedAt, "2026-06");
    assert.equal(state.vanityMeta[99].suitability, "suited");

    state = (
      await fetch(`${baseUrl}/api/state`, {
        method: "PATCH",
        headers: { ...headers, "if-match": String(state.revision) },
        body: JSON.stringify({
          operation: "upsertCustomVanityItem",
          item: {
            id: "custom_lip_1",
            brand: "Dior",
            name: "Lip Glow Oil",
            shade: "001 Pink",
            categoryId: "lip",
            finish: "glossy",
            sampledHex: "#d97c98",
            suitability: "suited",
            openedAt: "2026-08",
            paoMonths: 12,
            matchedCatalogSkuId: 112,
          },
        }),
      }).then((r) => r.json())
    ).data;
    assert.equal(state.customVanityItems.length, 1);
    assert.equal(state.customVanityItems[0].id, "custom_lip_1");

    state = (
      await fetch(`${baseUrl}/api/state`, {
        method: "PATCH",
        headers: { ...headers, "if-match": String(state.revision) },
        body: JSON.stringify({
          operation: "deleteCustomVanityItem",
          id: "custom_lip_1",
        }),
      }).then((r) => r.json())
    ).data;
    assert.equal(state.customVanityItems.length, 0);

    // Re-add one custom item then verify clearAllData wipes both vanityMeta and customVanityItems
    state = (
      await fetch(`${baseUrl}/api/state`, {
        method: "PATCH",
        headers: { ...headers, "if-match": String(state.revision) },
        body: JSON.stringify({
          operation: "upsertCustomVanityItem",
          item: {
            id: "custom_eye_2",
            brand: "SUQQU",
            name: "Brow Palette",
            shade: "01 Khaki",
            categoryId: "brow",
            finish: "matte",
            sampledHex: "#6f5d52",
            suitability: "neutral",
            openedAt: "2026-04",
            paoMonths: 24,
            matchedCatalogSkuId: null,
          },
        }),
      }).then((r) => r.json())
    ).data;
    assert.equal(state.customVanityItems.length, 1);

    state = (
      await fetch(`${baseUrl}/api/state`, {
        method: "PATCH",
        headers: { ...headers, "if-match": String(state.revision) },
        body: JSON.stringify({ operation: "clearAllData" }),
      }).then((r) => r.json())
    ).data;
    assert.deepEqual(state.vanityMeta, {});
    assert.deepEqual(state.customVanityItems, []);
  } finally {
    app.server.close();
  }
});

test("rules-v2 boosts local-official SKUs per CN vs US consumer market", () => {
  const candidates = [
    {
      id: 101,
      inStock: true,
      undertone: "warm",
      skinTags: ["dry"],
      region: "欧美",
      categoryId: "blush",
      offers: [
        { market: "CN", availability: "cross-border" },
        { market: "US", availability: "local-official" },
      ],
    },
    {
      id: 102,
      inStock: true,
      undertone: "warm",
      skinTags: ["dry"],
      region: "国货",
      categoryId: "blush",
      offers: [
        { market: "CN", availability: "local-official" },
        { market: "US", availability: "cross-border" },
      ],
    },
  ];

  const cnRank = rankCandidates({
    context: { undertone: "warm", skin: "dry", region: "全部品牌", market: "CN", categoryId: "blush" },
    products: candidates,
    limit: 2,
  });
  assert.equal(cnRank.items[0].productId, 102);

  const usRank = rankCandidates({
    context: { undertone: "warm", skin: "dry", region: "全部品牌", market: "US", categoryId: "blush" },
    products: candidates,
    limit: 2,
  });
  assert.equal(usRank.items[0].productId, 101);
});
