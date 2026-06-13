# Shate2na — Dark Mode Contract

Add a polished, class-based dark mode to the existing app. Binding rules for all agents.
Project root: `C:/Users/USER/Claude/Shta2na`. Frontend at `frontend/`.

## Strategy
- Tailwind `darkMode: 'class'`. Dark mode is active when `<html>` has the `dark` class.
- A `ThemeProvider` manages `theme: 'light' | 'dark'`, persists to `localStorage('shate2na-theme')`, and toggles the `dark` class on `document.documentElement`.
- First load with **no stored preference** → follow `window.matchMedia('(prefers-color-scheme: dark)')`.
- A tiny inline script in `index.html` applies the stored/system theme to `<html>` **before** React mounts (no flash of wrong theme).
- Brand colors (med `#0077B6`, med-dark `#01577f`, sunset `#F77F00`, seafoam `#52B788`, coral `#E63946`, region/crowd colors) **stay the same** in both themes — they read fine on dark. Only neutral surfaces/text/borders get dark variants.

## Semantic mapping (apply consistently — add these `dark:` variants alongside the existing light classes; do NOT remove light classes)
| Role | Light (existing) | Add dark variant |
|---|---|---|
| Page background | `bg-slate-50` / `bg-[#f8fafc]` / body | `dark:bg-slate-950` |
| Card / elevated surface | `bg-white` | `dark:bg-slate-900` |
| Input / secondary surface / chips | `bg-white`, `bg-slate-100` | `dark:bg-slate-800` |
| Primary text | `text-slate-800/900`, `text-gray-900`, `text-med-dark` headings | `dark:text-slate-100` |
| Secondary text | `text-slate-600/700`, `text-gray-600/700` | `dark:text-slate-300` |
| Muted text | `text-slate-400/500`, `text-gray-400/500` | `dark:text-slate-400` |
| Borders / dividers | `border-slate-200/300`, `border-gray-100/200` | `dark:border-slate-700` (use `dark:border-slate-800` for very subtle) |
| Skeleton pulse blocks | `bg-slate-200` / `bg-gray-200` | `dark:bg-slate-700` |
| Backdrop scrims (bottom sheets) | `bg-black/40` | keep (works in both); raise to `bg-black/60` if needed |
| Med-blue headers/FAB/Navbar brand areas | `bg-med` / `bg-med-dark` | keep brand; if a med header feels too bright, `dark:bg-med-dark` is allowed |
| Shadows | `shadow-sm/md/lg` | keep; optionally soften with `dark:shadow-none` on large cards if they look heavy |

Rules:
- Add `transition-colors` is NOT required everywhere, but the `<body>`/page wrapper may include a gentle `transition-colors` for a smooth toggle.
- Never delete an existing light class. Only ADD `dark:` variants (and, where a hex/inline style sets a neutral color, gate it behind the theme via `useTheme()` if a Tailwind class isn't feasible).
- Keep min 44px tap targets and RTL behavior intact.
- Maintain WCAG-ish contrast: primary text on `slate-900` cards must be `slate-100`; muted no lighter than `slate-400`.

## Infra files (owned by the `darkmode-infra` agent)
1. **`frontend/tailwind.config.js`** — add `darkMode: 'class'` (keep everything else).
2. **`frontend/src/hooks/useTheme.tsx`** (NEW) — exports `ThemeProvider` and `useTheme()` returning `{ theme: 'light'|'dark', toggle: () => void, setTheme: (t) => void }`.
   - Initial value: read `localStorage('shate2na-theme')`; if absent, use system preference.
   - On change: set localStorage and `document.documentElement.classList.toggle('dark', theme === 'dark')`; also keep `<meta name="theme-color">` in sync (med blue in light, slate-950 in dark) — best effort.
3. **`frontend/src/components/ThemeToggle.tsx`** (NEW) — a pill button visually matching `LanguageToggle` (read `components/LanguageToggle.tsx` to match size/shape: same `min-h/min-w 44px`, rounded-full, same bg treatment). Shows a **moon** icon in light mode (tap → dark) and a **sun** icon in dark mode (tap → light). Inline SVG, `aria-label` via i18n key `common.theme` (add that key — see below). Accepts `{ className?: string }`.
4. **`frontend/index.html`** — add, inside `<head>` BEFORE the module script, a small inline script:
   ```html
   <script>
     (function () {
       try {
         var t = localStorage.getItem('shate2na-theme');
         if (!t) t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
         if (t === 'dark') document.documentElement.classList.add('dark');
       } catch (e) {}
     })();
   </script>
   ```
   Also add `<meta name="theme-color" content="#0077B6" />`.
5. **`frontend/src/App.tsx`** — wrap the existing tree with `<ThemeProvider>` (outermost or just inside, around LanguageProvider). Add any page-shell dark bg class if App renders a wrapper.
6. **`frontend/src/index.css`** — set dark base styles: under the `dark` class, `body { background: #020617; color: #e2e8f0; }` (slate-950/slate-200), and a gentle `transition: background-color .2s, color .2s`. Keep existing light body styles.

## i18n (infra agent adds to BOTH `frontend/src/i18n/en.ts` and `ar.ts`)
- `common.theme`: en `"Theme"`, ar `"المظهر"`
- `common.light`: en `"Light"`, ar `"فاتح"`  (optional, for aria/tooltip)
- `common.dark`: en `"Dark"`, ar `"داكن"`
Keep both files' key trees identical.

## ThemeToggle placement (done by the page-styling agents that own each page)
`ThemeToggle` goes immediately next to `LanguageToggle` (same container, same size) on:
- `Home.tsx` (top-right cluster with LanguageToggle)
- `BeachList.tsx` (top bar, next to the `LanguageToggle className="shrink-0"`)
- `MapView.tsx` (floating cluster near the LanguageToggle at `start-3`)
Import: `import ThemeToggle from '../components/ThemeToggle';`

## Map (BeachMap.tsx, owned by comp agent)
- In dark mode, apply a subtle dark treatment to the OSM tiles: add a CSS class to the tile pane (e.g. toggle a `dark-tiles` class) that applies `filter: brightness(0.85) invert(1) contrast(0.9) hue-rotate(180deg) saturate(0.7)` to `.leaflet-tile` ONLY when `<html>.dark` is present. Use a CSS rule in the component's injected style or index.css scope `html.dark .leaflet-tile { ... }`. Region pin colors and popups stay readable. Keep light mode unchanged.

## File ownership (one writer per file)
| Agent | Files |
|---|---|
| darkmode-infra | `frontend/tailwind.config.js`, `frontend/index.html`, `frontend/src/App.tsx`, `frontend/src/index.css`, `frontend/src/hooks/useTheme.tsx` (new), `frontend/src/components/ThemeToggle.tsx` (new), `frontend/src/i18n/en.ts`, `frontend/src/i18n/ar.ts` |
| dark-pages-a | `frontend/src/pages/Home.tsx`, `frontend/src/pages/BeachList.tsx` (add ThemeToggle to both) |
| dark-pages-b | `frontend/src/pages/BeachDetail.tsx`, `frontend/src/pages/SubmitReview.tsx` |
| dark-pages-c | `frontend/src/pages/MapView.tsx` (add ThemeToggle) |
| dark-comp-a | `frontend/src/components/BeachCard.tsx`, `ReviewCard.tsx`, `CleanlinessBar.tsx`, `CrowdIndicator.tsx`, `RatingStars.tsx` |
| dark-comp-b | `frontend/src/components/FilterDrawer.tsx`, `Navbar.tsx`, `Skeletons.tsx`, `AmenityBadge.tsx`, `LanguageToggle.tsx`, `BeachMap.tsx` |

Do NOT touch files you don't own. Code against the interfaces above even if a file isn't on disk yet.
Goal: every page and component looks intentional and readable in BOTH light and dark. Final result must pass `tsc --noEmit` and `vite build`.
