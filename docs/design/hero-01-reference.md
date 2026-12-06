# Hero component reference (21st.dev "hero-01")

> Reference for the landing/login page. Put this file in `docs/design/hero-01-reference.md`. The user's Google Stitch design takes priority over it (see AGENTS.md §4). Section references (§) point to `AGENTS.md`.

Use this for the **public landing page and the "Continue with Discord" login screen** (`/`). It is a design reference + integration task. Run it together with the three skills in §1 (frontend-design sets the look, ui-ux-pro-max validates UX/accessibility). Rebrand it for our product; do not ship agency placeholder copy.

### H.1 Project requirements (must be true before pasting anything)

The codebase must support **shadcn project structure + Tailwind CSS + TypeScript**. Our stack (§5) already uses Tailwind and TypeScript. If shadcn is not set up yet, set it up with the CLI:

```bash
pnpm dlx shadcn@latest init
```

- If Tailwind or TypeScript were somehow missing, install them first (Vite `react-ts` template + Tailwind), then run the init above. For Vite also set the `@` alias in `vite.config.ts` and in `tsconfig` paths.
- Determine and record the **default paths** (check `components.json`): components → `src/components`, styles → `src/index.css`, utils → `src/lib/utils.ts` (`cn` helper).
- **Why `components/ui` matters:** shadcn generates its primitives (button, sheet, input…) into `components/ui`, and every component pasted from the shadcn ecosystem imports from `@/components/ui/...`. If the folder is elsewhere, imports break and future `shadcn add` commands write to the wrong place. Our path is `src/components/ui/` and the `@/` alias maps to `src/` — confirm in `tsconfig.json` and `components.json` (`aliases.ui = "@/components/ui"`). Create the folder if it doesn't exist.

### H.2 Install dependencies

```bash
pnpm add @radix-ui/react-slot class-variance-authority lucide-react @radix-ui/react-dialog @radix-ui/react-label @radix-ui/react-icons @radix-ui/react-navigation-menu
```

Install the shadcn primitives the hero depends on (prefer the CLI over hand-copying; keep the generated version unless it breaks the hero):

```bash
pnpm dlx shadcn@latest add button sheet input label navigation-menu
```

Notes:
- `button`, `input`, `label` have no extra deps beyond the packages above; `sheet` uses `@radix-ui/react-dialog` + `lucide-react`; `navigation-menu` uses `@radix-ui/react-navigation-menu` + `@radix-ui/react-icons`.
- Naming collision: shadcn's `Button` and the vendored liquid-glass `Button` (§4) share a name. Always import the vendored one as `LiquidGlassButton` (our CSS glass button is `GlassButton`) and never import two things named `Button` unaliased in the same file.

### H.3 Where to copy the component

Copy exactly these into `src/components/ui/`:

```
src/components/ui/hero-01.tsx              # the page-level hero (code below)
src/components/ui/hero-01-utils/hero.tsx   # HeroSection + exported type AvatarList
src/components/ui/hero-01-utils/header.tsx # Header + exported type NavigationSection
src/components/ui/hero-01-utils/brand-slider.tsx # BrandSlider + exported type BrandList
```

> **IMPORTANT:** the original prompt only provided `hero-01.tsx`, `demo.tsx` and the shadcn dependencies. The three `hero-01-utils/*` files were **not supplied**. If they are not already in the repo, **ask the user to provide them** or build them yourself to match the imports/props below (do not invent silent behavior; state your assumptions). Required contracts:
> - `hero.tsx` default-exports `HeroSection` with props `{ avatarList: AvatarList[] }`; exports `type AvatarList = { image: string }`.
> - `header.tsx` default-exports `Header` with props `{ navigationData: NavigationSection[] }`; exports `type NavigationSection = { title: string; href: string; isActive?: boolean }`. Uses `navigation-menu` for desktop and `sheet` for the mobile menu.
> - `brand-slider.tsx` default-exports `BrandSlider` with props `{ brandList: BrandList[] }` and exports `type BrandList = { image: string; lightimg: string; name: string }` (`image` for dark theme, `lightimg` for light theme); infinite horizontal marquee.

**`src/components/ui/hero-01.tsx`** (image URLs replaced with local assets — see H.5):

```tsx
import HeroSection from "@/components/ui/hero-01-utils/hero";
import type { NavigationSection } from "@/components/ui/hero-01-utils/header";
import Header from "@/components/ui/hero-01-utils/header";
import BrandSlider, {
  BrandList,
} from "@/components/ui/hero-01-utils/brand-slider";
import type { AvatarList } from "@/components/ui/hero-01-utils/hero";

export default function AgencyHeroSection() {
  const avatarList: AvatarList[] = [
    { image: "/images/hero/avatar-1.jpg" },
    { image: "/images/hero/avatar-2.jpg" },
    { image: "/images/hero/avatar-3.jpg" },
    { image: "/images/hero/avatar-4.jpg" },
  ];

  const navigationData: NavigationSection[] = [
    { title: "Home", href: "#", isActive: true },
    { title: "About us", href: "#" },
    { title: "Services", href: "#" },
    { title: "Team", href: "#" },
    { title: "Pricing", href: "#" },
    { title: "Awards", href: "#" },
  ];

  const brandList: BrandList[] = [
    { image: "/images/hero/brand-1-dark.svg", lightimg: "/images/hero/brand-1-light.svg", name: "Brand 1" },
    { image: "/images/hero/brand-2-dark.svg", lightimg: "/images/hero/brand-2-light.svg", name: "Brand 2" },
    { image: "/images/hero/brand-3-dark.svg", lightimg: "/images/hero/brand-3-light.svg", name: "Brand 3" },
    { image: "/images/hero/brand-4-dark.svg", lightimg: "/images/hero/brand-4-light.svg", name: "Brand 4" },
    { image: "/images/hero/brand-5-dark.svg", lightimg: "/images/hero/brand-5-light.svg", name: "Brand 5" },
  ];

  return (
    <div className="relative">
      <Header navigationData={navigationData} />
      <main>
        <HeroSection avatarList={avatarList} />
        <BrandSlider brandList={brandList} />
      </main>
    </div>
  );
}
```

**`demo.tsx`** (use only as a preview route, e.g. `src/app/(dev)/hero-demo/page.tsx`; delete or block it in production):

```tsx
import HeroOne from "@/components/ui/hero-01";

export default function HeroOneDemo() {
  return <HeroOne />;
}
```

### H.4 Component analysis (answer these in `docs/design-system.md` before finishing)

1. **Props / data:** `avatarList` (4 team avatars), `navigationData` (nav links + active flag), `brandList` (logo marquee, dark + light variants). For us: avatars = real team members' avatars (opt-in, local copies), nav = Home / How it works / Team / Login, brand slider = communities/partners **or remove it** if we have none (no fake logos).
2. **State:** the header owns mobile-menu open/closed state (Sheet). Slider is CSS-animated. No global state needed; no context providers required.
3. **Assets:** 4 avatars, brand logo SVGs (dark + light), optionally a hero background — see H.5.
4. **Responsive:** mobile-first. Desktop shows the navigation menu; below `md` it collapses into the Sheet. Verify at 360 / 768 / 1280 px, no horizontal scroll, tap targets ≥ 44 px.
5. **Where it's used:** the public `/` landing page (above the login CTA). The "Get started" button becomes **"Continue with Discord"**, wired to the Discord OAuth sign-in (§3). Signed-in users are redirected to `/findings` (or `/pending` if not yet approved).

### H.5 Integration steps

0. Copy all code above into the correct directories (H.3).
1. Install external dependencies (H.2).
2. **Fill image assets with Unsplash stock images that you know exist** (portrait photos for avatars, plus a hero image if the design needs one). **Download them into `public/images/hero/`** — never hotlink. Reason: our CSP (`img-src 'self'`) blocks third-party images and `html2canvas` (liquid glass) cannot read cross-origin images. Add proper `alt` text, set explicit `width`/`height`, and use plain `<img>` with `loading="lazy"` and `decoding="async"` for raster images. Record each photo's Unsplash URL + photographer credit in `docs/credits.md`.
3. For logos or SVG icons, **use `lucide-react` icons** (or simple inline SVG wordmarks we author). Do not copy third-party brand logos. Brand SVGs must be our own files in `public/images/hero/` and are never fetched from a CDN.

### H.6 Adapting the hero to this project

- Replace all agency/placeholder copy (headline, subtitle, nav labels, pricing/awards) with portal-appropriate text. Pricing and Awards links must be removed.
- Wrap the primary CTA and navbar container with the glass wrappers from §4 (`GlassNav`, `GlassButton`), with the CSS fallback. Keep shadcn `Button` for secondary actions.
- Replace the hero's static background with the live AMOLED background plus the monochrome 3D scene from §4 (frosted crystal + particles + scroll fly-through), keeping a poster fallback.
- Keep the hero sparse: nav pill, headline + one short subline, "Continue with Discord", avatar stack of real opted-in members, and a slim marquee **only if** it carries real, meaningful items — otherwise remove it (no fake logos, §4).
- Dark theme only: set `lightimg` to the same files as `image`.
- Respect `prefers-reduced-motion`: pause the marquee and disable entrance animations.
- Accessibility: one `<h1>`, a skip-to-content link, visible focus rings, menu button with `aria-label`, Sheet traps focus and closes on `Esc`.
- Run the Definition of done (§9) on this page, including Lighthouse (aim ≥ 90 for Performance, Accessibility, Best Practices, SEO) and zero console errors.
