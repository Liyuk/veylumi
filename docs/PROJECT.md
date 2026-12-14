# Veylumi V2 Project Overview

## Product Thesis

Veylumi V2 is designed for daily makeup practicality rather than abstract fashion theory. **80% of the workflow** solves complexion undertone matching, Vanity reuse, shade dupes, and step-by-step practice; **20% covers Face-Framing Harmony** (how today's neckline color, earring metal tone, and bag complement facial warmth and contrast).

## Key Design Decisions in V2

1. **Web-First Focus**: Legacy iOS and Android shells were removed so desktop (`1440px`) and mobile Web (`390px` bottom bar + bottom-sheet drawers) deliver one cohesive experience including zero-backend static hosting on GitHub Pages.
2. **Real SPU/SKU Hierarchy**: Every beauty product groups sibling shade SKUs under a shared `spuId`, backed by Shopify storefront variants, CIELAB `colorLab` coordinates, and `verifiedAt` dates across `CN` and `US`.
3. **Honest Dual-Market Channels**: Separates `local-official` domestic channels from `cross-border` USD references, providing a 1-click Local Dupe workflow inside `Catalog -> Shade & Dupe Lab`.
4. **Closed-Loop Personalization**:
   - Known Vanity anchors & negative status tags (`too-yellow`, `too-dry`, `too-deep`)
   - Post-Practice Check-ins (`nailed-it`, `eye-tricky`, `base-cakey`, `shade-off`) adjusting next look tips
   - Lightweight feedback chips updating future recommendations cleanly.
5. **Strict Privacy & Route Isolation**:
   - Persistent topbar Privacy Status Pill (`Originals never stored` / `3-day auto-purge`)
   - Session-only BYOK credentials (`window.sessionStorage`)
   - Internal catalog inspector (`/admin`) completely decoupled from user-facing navigation.
