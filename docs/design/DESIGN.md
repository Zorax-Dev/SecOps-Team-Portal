---
name: Obsidian Atelier
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#3a3939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353534'
  on-surface: '#e5e2e1'
  on-surface-variant: '#c4c7c8'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#8e9192'
  outline-variant: '#444748'
  surface-tint: '#c6c6c7'
  primary: '#ffffff'
  on-primary: '#2f3131'
  primary-container: '#e2e2e2'
  on-primary-container: '#636565'
  inverse-primary: '#5d5f5f'
  secondary: '#c7c6c6'
  on-secondary: '#303031'
  secondary-container: '#464747'
  on-secondary-container: '#b5b5b5'
  tertiary: '#ffffff'
  on-tertiary: '#313030'
  tertiary-container: '#e5e2e1'
  on-tertiary-container: '#656464'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e2e2e2'
  primary-fixed-dim: '#c6c6c7'
  on-primary-fixed: '#1a1c1c'
  on-primary-fixed-variant: '#454747'
  secondary-fixed: '#e3e2e2'
  secondary-fixed-dim: '#c7c6c6'
  on-secondary-fixed: '#1b1c1c'
  on-secondary-fixed-variant: '#464747'
  tertiary-fixed: '#e5e2e1'
  tertiary-fixed-dim: '#c8c6c5'
  on-tertiary-fixed: '#1c1b1b'
  on-tertiary-fixed-variant: '#474746'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353534'
typography:
  display-lg:
    fontFamily: Geist
    fontSize: 3.5rem
    fontWeight: '600'
    lineHeight: 3.75rem
    letterSpacing: -0.04em
  display-lg-mobile:
    fontFamily: Geist
    fontSize: 2.25rem
    fontWeight: '600'
    lineHeight: 2.5rem
    letterSpacing: -0.03em
  headline-lg:
    fontFamily: Geist
    fontSize: 2.25rem
    fontWeight: '600'
    lineHeight: 2.5rem
    letterSpacing: -0.035em
  headline-lg-mobile:
    fontFamily: Geist
    fontSize: 1.75rem
    fontWeight: '600'
    lineHeight: 2rem
    letterSpacing: -0.025em
  headline-md:
    fontFamily: Geist
    fontSize: 1.5rem
    fontWeight: '500'
    lineHeight: 1.875rem
    letterSpacing: -0.025em
  headline-sm:
    fontFamily: Geist
    fontSize: 1.125rem
    fontWeight: '500'
    lineHeight: 1.5rem
    letterSpacing: -0.02em
  body-lg:
    fontFamily: Geist
    fontSize: 0.9375rem
    fontWeight: '400'
    lineHeight: 1.5rem
    letterSpacing: -0.01em
  body-md:
    fontFamily: Geist
    fontSize: 0.84375rem
    fontWeight: '400'
    lineHeight: 1.375rem
    letterSpacing: 0em
  body-sm:
    fontFamily: Geist
    fontSize: 0.75rem
    fontWeight: '400'
    lineHeight: 1.125rem
    letterSpacing: 0.01em
  label-md:
    fontFamily: Geist
    fontSize: 0.8125rem
    fontWeight: '500'
    lineHeight: 1rem
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Geist
    fontSize: 0.6875rem
    fontWeight: '500'
    lineHeight: 0.875rem
    letterSpacing: 0.06em
  code-sm:
    fontFamily: JetBrains Mono
    fontSize: 0.75rem
    fontWeight: '400'
    lineHeight: 1rem
    letterSpacing: -0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-sm: 1rem
  margin: 2.5rem
  margin-mobile: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
  space-2xl: 4rem
---

## Brand & Style

This design system defines an invite-only team portal engineered for elite digital craftspeople, creative directors, and high-tier engineering guilds operating within an exclusive Discord ecosystem. The brand exudes an uncompromising, studio-grade monochromatic craft aesthetic: monastic, hyper-focused, quiet, and obsessively refined. It evokes the atmosphere of an underground high-fashion editorial salon fused with a sovereign terminal interface.

The design movement balances radical Dark Minimalist Precision with tactile micro-depth:
- **Atmospheric AMOLED Foundation:** Canvas anchors strictly to absolute black (#000000), paired with static microscopic film grain (2% blend) and deep radial ambient white light bleeds (6–10% opacity) that simulate velvet matte screens under diffused natural daylight.
- **Monochromatic Mastery:** Strict zero-saturation policy. The visual hierarchy relies solely on micro-luminance steps, razor-thin borders, and meticulous typographic weight distribution.
- **Understated Exclusivity:** The experience avoids promotional fluff, gamification tropes, bright Discord-purple pastiches, and hyperactive animations in favor of high-cadence utility, quiet confidence, and immediate spatial clarity.

## Colors

The palette operates under a disciplined monochromatic regime. Saturated hues are strictly forbidden; color temperature is cold-to-neutral stone.

### Surface Tiers
- **Canvas Base:** `#000000` (Absolute True Black) – The root backdrop across all viewports.
- **Surface Level 1 (Recessed/Secondary):** `#0A0A0A` – Used for full-height side rails, inner wells, and chat track backgrounds.
- **Surface Level 2 (Default Container/Card):** `#111111` – Solid matte obsidian foundation for feed cards, discussion nodes, and data modules.
- **Surface Level 3 (Interactive / Hover):** `#161616` – Distinct hover state for functional modules and selected list rows.
- **Floating Glass Chrome:** `rgba(18, 18, 18, 0.72)` with `backdrop-filter: blur(20px)` – Reserved strictly for floating command pills, persistent top utility rails, and context overlays.

### Typography & Icon Luminance
- **Luminance High (Primary Text/Headlines):** `#EDEDED` and `#F4F4F4` – Crisp, high legibility without piercing harshness.
- **Luminance Mid (Secondary Labels / Metadata):** `#888888` – Muted context tokens, timestamps, member handles.
- **Luminance Low (Disabled / Tertiary Track):** `#555555` – Ghost placeholders, structure delimiters, inactive icons.

### Architectural Dividers & Glows
- **Subtle Perimeter Border:** `rgba(255, 255, 255, 0.08)` – Structural hair-lines across card perimeters, input edges, and divider rules.
- **Active / Focus Stroke:** `rgba(255, 255, 255, 0.22)` – Applied on active focus-visible interactions and key selection targets.
- **Atmospheric Radial Mask:** `radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.08) 0%, rgba(0, 0, 0, 0) 70%)` anchored behind central viewport canvases.

## Typography

Typographic execution emphasizes razor-tight geometric neo-grotesk tracking contrasted with occasional editorial elegance:
- **Primary Type Engine:** `Geist` drives structural headlines, data readouts, navigation labels, and standard body text. Bold and semi-bold headlines enforce negative letter tracking (-0.02em to -0.04em) to project compact authority.
- **Selective Editorial Accent:** When punctuating key milestones, thesis sentences, or exclusive manifesto callouts, integrate `Newsreader` (Italic, weight 400) strictly for solitary accent words or short phrases within a Geist headline (e.g., "The *sovereign* design studio guild").
- **Technical Readouts:** `JetBrains Mono` handles cryptographically verified Discord IDs, commit hashes, channel keys, and telemetry readouts.
- **Hierarchy Rhythm:** Body text remains quiet and restrained (sub-15px) to optimize screen real estate for dense team communication, documentation, and asset review.

## Layout & Spacing

The architecture operates on an adaptive 12-column modular grid with generous whitespace balancing dense, utilitarian micro-surfaces:
- **Desktop (1280px+):** Max-width containment at `1440px` centered within true `#000000` canvas margins. Uses `2.5rem` outer canvas padding and `1.5rem` structural gutters. Two- or three-column asymmetric splits: Fixed utility rail (80px), collapsible thread/channel pane (280px), fluid content stage (remaining width).
- **Tablet (768px – 1279px):** 8-column layout. Structural gutter decreases to `1rem`, outer padding scales to `1.5rem`. Channel navigation collapses into an overlay drawer triggered from the floating action bar.
- **Mobile (< 768px):** 4-column layout. Canvas margins set to `1.25rem`. Content stacks vertically into clean uninterrupted cards. Navigation transitions strictly to a bottom-anchored frosted command pill.
- **Spacing Rhythm:** Internal card structures adhere strictly to a 4px/8px baseline matrix. Grouped interactive clusters leverage `space-xs` (4px) and `space-sm` (8px). Macro section partitions breathe through `space-xl` (40px) and `space-2xl` (64px).

## Elevation & Depth

Visual depth is achieved through micro-luminance layering and fine atmospheric refraction rather than physical shadow drop:

1. **Layer 0 (Canvas):** Pure `#000000`. Overlaid with a global SVG noise filter (`mix-blend-mode: overlay`, 2.5% opacity) and an ambient white radial spotlight at the viewport top (`rgba(255, 255, 255, 0.07)` diffusing to `transparent` over 800px).
2. **Layer 1 (Recessed Base):** `#0A0A0A` without shadow, bounded by hairline dividers (`rgba(255, 255, 255, 0.05)`).
3. **Layer 2 (Functional Solid Modules):** Flat `#111111` matte panels bounded by a single pixel stroke: `rgba(255, 255, 255, 0.08)`. No directional shadow. Hovering these modules shifts background tone to `#161616` and stroke to `rgba(255, 255, 255, 0.16)`.
4. **Layer 3 (Floating System Chrome):** Reserved for floating pills, tooltips, and elevated modal panels. Employs `rgba(18, 18, 18, 0.75)` backdrop blur (`24px`), bordered by `rgba(255, 255, 255, 0.12)`, supported by a zero-spread ambient black occlusion: `0 20px 40px -15px rgba(0, 0, 0, 0.85)`.

## Shapes

The geometric framework balances ergonomic softness with architectural rigor:
- **Structural Modules & Cards:** `14px` border radius (`rounded-lg` token at factor 2) offers a distinct, premium digital physicalism.
- **Floating Command Pills & Chips:** Fully pill-shaped (`9999px`) for high-contrast contrast against rectangular layout cards.
- **Form Controls & Micro Buttons:** `10px` border radius to maintain tactile feel without ballooning.
- **Iconography Geometry:** Strictly monoline 1.5px stroke geometries framed within 16x16px or 20x20px bounding boxes with matched rounded corners (2px corner smoothing on bounding glyphs).

## Components

### Buttons
- **Primary Action:** Solid `#EDEDED` background with pure `#000000` text (`Geist` 500, 0.8125rem). Height: 36px. Border: None. Subtle scale compression on click (`scale(0.98)`).
- **Secondary / Ghost Action:** `#111111` surface with hairline perimeter `rgba(255, 255, 255, 0.08)`. Text `#EDEDED`. Hover transforms surface to `#161616` with border `rgba(255, 255, 255, 0.20)`.
- **Icon-Only Action:** Minimalist 32x32px square (`10px` radius) or circle. Transparent fill; 1.5px stroke icon in `#888888`. On hover: icon shifts to `#EDEDED`, background renders `rgba(255, 255, 255, 0.06)`.

### Cards & Discussion Surfaces
- Solid `#111111` matte panels with `14px` border-radius and `1px` perimeter in `rgba(255, 255, 255, 0.08)`.
- Internal card padding strictly `1.25rem` (20px). Zero heavy interior divider lines; structural grouping relies on `0.5rem` and `1rem` vertical intervals.
- Channel feed headers feature `#EDEDED` headlines paired with `#888888` metadata and member avatars with a `1px` inset border.

### Input Fields
- Recessed `#0A0A0A` background with `1px` border in `rgba(255, 255, 255, 0.08)`. Radius: `10px`. Height: 40px.
- Typography: `#EDEDED` body text, placeholder text in muted `#555555`.
- Focus state: Border transitions instantly to `rgba(255, 255, 255, 0.28)` accompanied by an ultra-subtle diffuse white outer glow (`0 0 0 1px rgba(255, 255, 255, 0.12)`).

### Selection Controls (Checkboxes & Radios)
- Box footprint: 16x16px with `4px` radius (checkbox) or circle (radio).
- Unchecked: `#0A0A0A` fill with `rgba(255, 255, 255, 0.14)` border.
- Checked: `#EDEDED` fill with a micro-black inner checkmark or pip icon. Zero color tinting.

### Chips & Badges
- Floating meta chips: `rgba(255, 255, 255, 0.04)` fill, `1px` border `rgba(255, 255, 255, 0.08)`, text `#888888` at `0.6875rem` uppercase with `0.06em` tracking. Height: 22px. Radius: `9999px`.
- Discord Role Pills: `#161616` matte capsule with a 6px desaturated silver dot indicator (`#CCCCCC`) preceding the role string.

### Floating Command Navigation Pill
- Floating centered bar anchored `24px` above viewport bottom.
- Background: `rgba(18, 18, 18, 0.72)` with `24px` backdrop blur and `1px` stroke `rgba(255, 255, 255, 0.12)`.
- Encloses key community hubs (Manifesto, Live Audio Guild, Terminal, Archives) separated by vertical `rgba(255, 255, 255, 0.08)` micro-ticks.