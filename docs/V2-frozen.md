# Veylumi V2 — Frozen Scope & Implementation Status

## Scope Freeze

- **Included**:
  - Web-only responsive app (`apps/web`, desktop `1440px` & mobile `390px`).
  - Dual-market (`CN ¥` / `US $`) catalog of **40 SPUs / 98 SKUs** across 9 beauty + 2 face-framing accent (`jewelry`, `bag`) categories.
  - 10-second Findation-style onboarding with automatic cold-start seeding (1 Lookbook + 2 Vanity items + 2 Saved items).
  - Today's Atelier with 7-color Top Neckline Drape strip and Market-ranked picks.
  - Look Studio (No-photo DNA / 3 Sample Personas / Photo Upload), SVG placement card, Quick 3-Step ↔ Full 8-Step toggle, live slot swap budget, Markdown/PNG export, Check-in, and 20% Face-Framing Harmony card.
  - Catalog with SPU inline swatches, responsive Detail Drawer, Shade & Dupe Lab ($\Delta E$ local dupes + Zero-Gap Split Swatch Compare).
  - My Space (Beauty DNA, 15s Quick Vanity Picker, Wishlist, Look History, Privacy Audit Log + 1-click clear).
  - Static GitHub Pages export (`npm run build:static`) and local API with session-only BYOK OpenAI-compatible Vision.
  - Isolated `/admin` catalog health inspector (not linked in user nav).

- **Explicitly Excluded**:
  - Native iOS / Android builds (`apps/ios`, `apps/android` removed).
  - 5-slot full wardrobe/sizing/body-shape forms and avoid-rule managers.
  - Blocking login walls before value delivery.
  - Multi-marketplace live price scraping at request time.
