# Veylumi V2 — Personal Beauty & Shade Intelligence

**Veylumi V2** is a Web-first personal beauty companion focused on **80% Hardcore Beauty Utility + 20% Face-Framing Harmony**. Instead of overwhelming users with full-body outfit sizing forms, Veylumi calibrates makeup shades to your undertone and existing Vanity, compares shades in CIELAB $\Delta E$ space, and ties your look together with top neckline color + earring metal + bag accents.

## Core Capabilities

- **Zero-Friction 10-Second Calibration**: Choose country market (`CN ¥` / `US $`), UI language (`中文` / `EN`), skin profile, and 1–2 Findation-style anchor shades to start with a seeded Atelier immediately (no blocking login wall).
- **Today's Atelier**: Displays your Beauty Passport, an interactive 7-color Top Neckline Drape strip updating today's Lookbook rationale live, an editorial Moodboard hero, and market-ranked Beauty & Face-Framing picks.
- **AI Look Studio**:
  - **3 Input Modes**: No-photo Style DNA, 3 built-in Sample Personas (`demo/face-warm.jpeg`, `persona-cool.svg`, `persona-neutral.svg`), or natural-light selfie upload (Canvas CIELAB sampling in static mode; API job queue + optional `sessionStorage`-only BYOK Vision in server mode).
  - **Routine & Live Swaps**: Toggle **Quick 3-Step ↔ Full 8-Step**, check off steps, swap candidate SKUs per slot with live budget recalculation, see gentle `"Similar in your Vanity"` hints, follow inline video tutorials, log 1-sec Post-Practice Check-ins, and export Markdown or `1080×1350` PNG Look cards.
- **Dual-Market Catalog & Shade/Dupe Lab**: 40 SPUs / 98 real SKUs across 9 beauty categories and 2 face-framing accent categories (`jewelry`, `bag`), inline SPU shade dot switchers, CN/US side-by-side Detail Drawer, CIELAB $\Delta E$ local dupe finder, and Zero-Gap Split Swatch Compare.
- **My Space & Strong Privacy Trust**: Manage your Beauty DNA, 15-sec Quick Vanity Picker (including negative status flags like `too-yellow` / `too-dry` that teach recommendations to avoid duds), Wishlist, Look History, and a live Photo Retention & Deletion Audit Log with 1-click full wipe.

## Architecture & Repository Layout

```text
apps/web/              Next.js App Router + Vinext static/SSR Web frontend
packages/domain/       Shared TypeScript domain: color-science, Lookbook engine, suitability, V2 types
packages/catalog/      Real SPU/SKU catalog (catalog.json, raw-snapshot.json, health-report.json)
packages/i18n/         271 bilingual semantic keys (zh-CN, en-US) & parity check
packages/design-tokens/
packages/client-contract/
packages/recommendation-contract/
packages/api-contract/ OpenAPI spec & TypeScript contracts
services/api/          Local Node API server (state sync, SSE job queue, ephemeral BYOK OpenAI Vision)
services/recommendation/ Versioned candidate ranking service (rules-v2)
scripts/catalog/       Real Shopify JSON catalog fetcher, CIELAB builder & live-link verifier
```

*(Legacy `apps/ios` and `apps/android` prototypes have been retired in V2 to keep focus squarely on Web utility.)*

## Local Commands

```bash
npm ci
npm run catalog:verify     # Validate 40 SPUs / 98 SKUs & dual-market offers
npm run typecheck          # Typecheck apps/web + packages/domain
npm run lint               # ESLint + React Compiler checks
npm test                   # Regenerate contracts, build, and run unit + integration tests
npm run build:static       # Export zero-backend GitHub Pages static bundle to apps/web/dist/client
```

### Privacy & Anti-Hallucination Guarantees

- Uploaded photos are sampled strictly in browser memory (Canvas CIELAB) or ephemeral job memory; originals are never saved to disk. Optional 3-day thumbnail retention stores only compressed thumbnails in browser `localStorage` with auto-purge.
- User BYOK API keys stay strictly in `window.sessionStorage` (cleared on tab close) and ephemeral request headers.
- AI observations describe lighting/undertone cues only; all product SKUs, hex swatches, and prices come deterministically from verified `packages/catalog/catalog.json`.
