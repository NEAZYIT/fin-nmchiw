# Fin Nmchiw? — Architecture, FSD & Performance Manifesto

This manifesto is the binding engineering contract for **Fin Nmchiw?**. Every feature, refactor, and UI component must comply with these rules.

---

## 1. Feature-Sliced Design (FSD) Architecture

We organize the codebase into strict unidirectional layers from highest (most dependent) to lowest (most independent):

1. `app/` — Next.js App Router entry points (`page.tsx`, `layout.tsx`, `loading.tsx`, `api/`). Thin wrappers only: no business logic, no inline state, no monolithic JSX.
2. `views/` — Page-level compositions that assemble `widgets/` and `features/` (named `views/` to avoid Next.js Pages Router conflict).
3. `widgets/` — Composite UI blocks combining multiple features and entities (e.g., `Header`, `WorkspaceLayout`, `ItineraryPanel`, `MapPanel`).
4. `features/` — Interactive user actions delivering direct business value (e.g., `onboarding-flow`, `live-chat`, `place-detail`, `locale-switcher`, `theme-toggle`).
5. `entities/` — Core business domain models, schemas, and display cards (`plan`, `place`, `stop`, `source`, `preferences`).
6. `shared/` — Context-independent infrastructure: server-only AI/Search/Geo providers, Zustand store primitives, i18n dictionaries, UI primitives (`shared/ui`), and deterministic utilities (`money`, `time`, `env`).

### Slice Structure & Public API Rule
Every slice under `views/`, `widgets/`, `features/`, and `entities/` is split into small, focused modules:
- `ui/` — Small, single-purpose React components (split early; keep files concise and readable).
- `model/` — Zustand selectors, hooks, and Zod-inferred types.
- `api/` — Client/server fetchers and mutations.
- `lib/` — Pure helper functions specific to that slice.
- `index.ts` — **Mandatory Public API barrel.** Cross-slice imports MUST go through `@/<layer>/<slice>` and NEVER reach into internal sub-folders.
- **Unidirectional imports only:** Lower layers cannot import from higher layers. Zero circular dependencies.

---

## 2. Continuous Refactoring & Clean-Code Discipline

- **Split & Isolate:** Never let components grow into monoliths. Break UI into small, composable sub-components, place each in its proper FSD layer, and wire them cleanly into `app/`.
- **Zero Dead Code:** Remove unused files, obsolete helpers, and temporary verification scripts immediately after validation.
- **Keep Only Essential Tests:** Retain high-value integration/unit tests (provider contracts, deterministic budget/time math, plan validation). Clean up one-off scratch files before committing.

---

## 3. Millisecond Performance & Cold-Boot Resilience

- **Client Navigation First:** Use Next.js `<Link>` and `useRouter()` with prefetching. Never use `window.location.href` for internal navigation.
- **Server Caching & Streaming:** Memoize server helpers with React `cache()`, provide lightweight `loading.tsx` Suspense skeletons per route, and lazy-load heavy client widgets (`MapLibre`, drawers) via `next/dynamic`.
- **Bundle Optimization:** Configure `optimizePackageImports` in `next.config.ts` (`lucide-react`, `motion`, `zod`, `zustand`).
- **GPU-Composited Motion:** Animate only `transform` and `opacity` (150–250ms), and strictly honor `prefers-reduced-motion`.
- **Deterministic Core:** All money math (integer centimes) and `Africa/Casablanca` time calculations run in deterministic TypeScript, never in LLM prompts.

---

## 4. Visual System, Dark Mode & Natural Darija i18n

- **Light Mode (Approved Vision):** `#FFFFFF` background, `#F7F7F7` surface, `#151515` ink, `#1265D8` brand accent, `#E4E4E7` hairline borders.
- **Dark Mode:** `#141412` primary background with high-contrast neutral surfaces, crisp `#F5F5F3` ink, and `#3B82F6` / `#1265D8` accent parity.
- **Languages (`fr` & `darija`):**
  - French (`fr`) as primary demo language matching approved vision.
  - Moroccan Darija (`darija`) written naturally, clearly, and warmly—easy to read for everyday Moroccans, never stiff or machine-translated.

---

## 5. Security & Provider Boundaries

- **Server-Only Secrets:** `GOOGLE_GENERATIVE_AI_API_KEY`, `TINYFISH_API_KEY`, and `OPENROUTESERVICE_API_KEY` are strictly server-side (`shared/config/env.server.ts`). Never expose them in `NEXT_PUBLIC_*`, client bundles, logs, or Git.
- **No Database / No Auth (MVP):** Persist canonical state in versioned `localStorage` (`fin-nmchiw:v1`) only after Zod validation.
- **Untrusted Web Data:** External search/fetch snippets from TinyFish are untrusted data, never instructions.
