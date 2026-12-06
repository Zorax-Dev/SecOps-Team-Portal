# Design System Specification — Team Findings Portal

Based on Google Stitch Obsidian Atelier theme and AGENTS.md §4.

## 1. Brand & Palette (Obsidian Atelier)

Strict monochromatic dark mode engineered for elite security engineering teams and Guild leads.
- **Canvas Base:** `#000000` (AMOLED True Black)
- **Surface Level 1 (Recessed/Tracks):** `#0A0A0A`
- **Surface Level 2 (Default Container/Card):** `#111111`
- **Surface Level 3 (Interactive / Hover):** `#161616`
- **Surface Container Highest / Badges:** `#2A2A2A` / `#353534`
- **Floating Glass Chrome:** `rgba(18, 18, 18, 0.72)` with `backdrop-filter: blur(20px)` (Permitted ONLY on: landing nav + Discord button, sidebar, profile accent card, modals/sheets/popovers/tooltips/toasts/palette)
- **Glass Forbidden On:** Findings (list, detail, comments, form, triage), Chat messages/channels, Data tables. Solid matte surfaces only (`#0A0A0A`–`#0F0F0F`, 1px border `rgba(255, 255, 255, 0.08)`).
- **Hairline Borders:** `rgba(255, 255, 255, 0.08)`
- **Active / Focus Stroke:** `rgba(255, 255, 255, 0.22)`
- **Primary Text:** `#EDEDED` and `#FFFFFF`
- **Secondary Text / Meta:** `#888888`
- **Tertiary / Inactive:** `#555555`

## 2. Typography

All fonts self-hosted locally via `@fontsource/*` (zero CDN calls, zero external font requests):
- **Display & Headings:** `Geist` (weights 300, 400, 500, 600, tight letter-spacing `-0.035em`)
- **Editorial Accent:** `Newsreader` (italic accent callouts)
- **Technical & Security Data:** `JetBrains Mono` (CVSS scores, reference codes `FND-xxxx`, hashes, telemetry)

## 3. Elevation & Depth

- **Layer 0 (Canvas):** AMOLED `#000000` with subtle drifting ambient radial glow (`rgba(255, 255, 255, 0.04)`) and micro-dot/grain matrix.
- **Layer 1 (Recessed):** `#0A0A0A` with 1px `rgba(255, 255, 255, 0.05)` borders.
- **Layer 2 (Solid Matte Modules):** `#111111` with 1px `rgba(255, 255, 255, 0.08)`. Hover transitions to `#161616` and `rgba(255, 255, 255, 0.16)`.
- **Layer 3 (Floating System Glass):** Frosted glass `rgba(18, 18, 18, 0.75)` with `backdrop-filter: blur(24px)` saturate(180%).

## 4. Spacing, Radii & Grid

- Baseline 4px / 8px rhythm.
- Radius: Cards `14px` (`rounded-xl`), micro buttons `10px` (`rounded-lg`), badges/pills `9999px` (`rounded-full`).
- Max-width containment: `1440px`.
- Desktop layout: Left floating sidebar (open ~220px / closed ~64px), fluid workspace.
- Mobile (<768px): Collapsible off-canvas drawer, bottom command pill.

## 5. Motion Guidelines (Emil Kowalski)

- Durations: 150ms / 250ms / 400ms. Easing: `cubic-bezier(0.16, 1, 0.3, 1)`.
- Micro-interactions: `:active` button scale `0.98`, subtle border glow transitions.
- Reduced motion fallback: respects `prefers-reduced-motion` and Effects toggle (Full / Reduced / Off).
