---
name: splive-learn
description: Architecture, conventions, audio generation, UI parity rules, verification, and deployment workflow for SPLive (learn.splive.uk) — unbranded UK Primary Years 1–6 multi-PWA hosted on Cloudflare Workers.
---

# SPLive (`learn.splive.uk`) Development Skill

## Hosting & Worker Topology
- **Public repo**: `https://github.com/jamesapf-hub/SPLive.git` (`main`)
- **Cloudflare Workers (3 workers, single repo)**:
  1. `splive-learn` (`wrangler.jsonc`, custom domain `learn.splive.uk`, SQLite DOs `TvRelayDO` + `PublicMetricsDO`): public zero-login site.
     - Bindings: `env.ASSETS` (`./dist`, `html_handling: "auto-trailing-slash"`, `run_worker_first: ["/api/tv/*", "/ws/tv/*", "/api/public/*", "/staff", "/staff/*", "/farm", "/farm/*", "/api/school/*"]`), `env.TV_ROOMS` (`TvRelayDO`), `env.PUBLIC_METRICS` (`PublicMetricsDO`).
  2. `splive-schools` (`wrangler.schools.jsonc`, wildcard route `*.splive.uk/*`, EU-jurisdiction SQLite DO `SchoolTenantDO`): multi-tenant school portals (`learn-<code>.splive.uk`) + SSO broker (`auth.splive.uk`).
     - Bindings: `env.ASSETS` (`./dist`, `run_worker_first: true`), `env.SCHOOLS_REGISTRY` (D1 `splive-schools-registry`, migrations in `migrations/schools-registry/`), `env.SCHOOL_TENANTS` (`SchoolTenantDO`).
     - Zero plaintext pupil PII on server; real names live strictly inside client-side E2EE `EncryptedRosterVault`.
     - Includes Pilot Demo Seeder (`POST /internal/seed-demo`, `worker/schools/tenantDemoSeed.ts`).
  3. `splive-admin` (`wrangler.admin.jsonc`, custom domain `learn-admin.splive.uk`): Operator Console (built via `npm run build:admin` → `./dist-admin`).
     - Bindings: `env.ASSETS` (`./dist-admin`), `env.SCHOOLS_REGISTRY` (D1), `env.SCHOOL_TENANTS` (`script_name: "splive-schools"`), `env.PUBLIC_METRICS` (`script_name: "splive-learn"`).
     - Supports Entra SSO + non-Entra break-glass login (`worker/admin/breakglass.ts`) and persisted Demo tab (`src/admin/AdminDemoView.tsx`).

## Route & PWA Map
- `/` — `2×2` 4-tile hub (`5-Min Blast`, `Numbers`, `Words`, `Other Topics`) + `TV Mode`
- `/maths/` — Reception + 3×2 Year 1–6 hub → `/maths/reception/` & `/maths/year-{1..6}/` (installable per-year Numbers PWAs)
  - `/maths/times-tables/` (MTC), `/maths/quick-maths/`
- `/english/` — Reception + 3×2 Year 1–6 hub → `/words/reception/` & `/words/year-{1..6}/` (installable per-year Words/English PWAs)
  - `/english/phonics/` (Reception Phases 2–4, Year 1 Phase 5 + Screening Check, Year 2 Phase 6), `/english/year-6-gps/`, `/english/reading/` (Reception + Years 1–6)
- `/explore/` — Reception–Year 6 `Other Topics` hub (416 UK National Curriculum questions across Science, Geography, History & KS2 French/Spanish + `11+ Prep` in Y5–Y6)
- `/blast/` — web-only Reception + 3×2 Year 1–6 launcher (`/blast/reception/`, `/blast/year-{1..6}/`; no PWA install manifest for direct Blast)
- `/tv/` — 1-to-1 phone-to-TV relay mode via `TvRelayDO`

## Audio Assets (2 UK Voices)
All MP3 clips live under `public/audio/{oliver,maisie}/` (`1,140` MP3s per voice = `2,280` total):
- `oliver`: `en-GB-OliverNeural` (`rate=-6%`, `pitch=+0Hz`, default UK Male)
- `maisie`: `en-GB-MaisieNeural` (`rate=-6%`, `pitch=+0Hz`, UK Female)
Regeneration scripts in `scripts/`:
- `generate_y3_y6_audio.py` (reads `src/words/data/wordsYear{3..6}.ts`)
- `generate_year2_audio.py` (reads `src/words/data/wordsYear2.ts`)
- `generate_extra_audio.py` (2024 & 2025 SATs Paper 2 spelling + Phonics screening 40 real words)
- `generate_phonics_phases_audio.py` (reads `src/english/phonics/phaseData.ts` → `public/audio/{oliver,maisie}/phonics-phases/`, 189 clips per voice)
- `generate_reading_audio.py` (reads `src/english/reading/passages.ts` + `audio.ts` → `public/audio/{oliver,maisie}/reading/`, 291 clips per voice)
- `generate_sats2026_spelling_audio.py` (2026 SATs Paper 2 spelling)

## Key UI Parity Conventions
1. **Stage sizing**: `--stage-w: 80vw; --stage-h: 80dvh` on desktop (`>= 820px`), `height: 100%; max-height: 760px` on phone.
2. **Start screens**: no top decorative pills; aligned `.blast-controls-col` (`max-width: 420px`); equal 50/50 `Install as app` | `Share` pair hidden when `isInstalled === true`; year colour stays active across all tabs (`Today's`, `Practice`, `5-Min Test`, `Official Test`), greyscale exam styling only activates after a test starts.
3. **Equal topic grids**: `.topic-grid--{2,3,4,5,6,7,1-plus-4}` (`3+2` centered for 5 topics, `1+4` for Y6 Reasoning so it matches Y6 Arithmetic's 3-row height with 0px shift).
4. **Top bar**: balanced 3-column grid when `.top-bar` has 3 children with a direct `.q-label` (`← Back` | dead-center `Q1/10` | `🔊 Aa`).
5. **Question cards**: fixed-width inline `EquationPrompt` with `MathDisplay` stacked fractions (resolves `?` to green correct answer on check, hides keypad post-check), tactile 2×2 `.y6-choices--grid` for short choices, Option 3 two-tone `ClockSvg` (`#E6F4FE` / `#FFFFFF` wedges + subtle boundary lines + zero numeral overlap), and feedback/reasoning rendered underneath answer controls.
6. **Words quiz**: no `Year X` pill, `Q1/10` centered with `Aa` bar, `🖼️ Picture` inside equal-size `.audio-row--grid` with the 3 audio buttons, single solid `.blank-line` (never double underscores).
7. **SPLive UI Design System**:
   - **4-Tile Home & Pure Hubs**: Home (`/`) is strictly `2×2` (`5-Min Blast`, `Numbers`, `Words`, `Other Topics`) + bottom `TV Mode`. `Numbers` is strictly Maths (+ top `5-Min Blast`), `Words` is strictly English (+ top `5-Min Blast`), and `Other Topics` (`/explore/`) houses R–Y6 foundation subjects + Y5–Y6 `11+ Prep`.
   - **Shared Header**: Use `<PageHeader>` (`src/shared/PageHeader.tsx`) on every learner screen (3-slot `left | center | right` bar; always keeps `A11yBar` + school pupil avatar slot present).
   - **Big Icon Tile Grids**: Use `<IconTileGrid>` (`src/shared/IconTileGrid.tsx`) on every chooser/hub screen (`/`, `/tv/`, `/explore/`, `/maths/year-*`, `/words/year-*`, KS1 SATs) — never stacked buttons or bespoke card grids.
   - **Bottom Utility Bars Only**: `Share | TV | Sheet` (`<StartActionBar>`) and `Install | Share` (`<InstallShareRow>`) ALWAYS sit **below** tiles/controls inside `.hub-footer-controls` (aligned to the middle column on desktop, compact side-by-side on mobile) — NEVER above tiles.
   - **Minimal Monochrome SVG Icons**: Use `<TileIcon>` (minimal white stroke SVGs on fixed activity-coloured tiles) and monochrome `currentColor` stroke SVGs (`TvIcon`, `SheetIcon`, Share SVG) — never colour emojis (`📺`, `🖨`) in utility bars.
   - **Typography & Radii**: Use `Nunito` (`--font-body`) on all interactive controls, choices, primary/secondary buttons, mode tabs, and `Q1/10` (no Fredoka on choices/buttons). Use soft rounded-rectangle radii (`12px` action buttons/chips, `10px` utility/sub-chips/back/`Aa`, `999px` strictly for passive status pills/progress bars).
   - **Zero-Jump Tabbed Screens**: Never toggle `.blast-controls-col--wide` per tab; keep option/CTA areas inside `.tab-panel-slot--{sm,md,lg,cta}` and conditional bottom rows inside `.sub-actions-slot`.
   - **Equal-Height Zero-Shift Split Question Stage & Select-Then-Confirm**: `.y6-question-panel` + `.y6-answer-panel` locked to equal desktop height (`--q-stage-h: clamp(416px, 55dvh, 468px)`), greyed-out → neutral royal blue (`.btn-primary`) `Check Answer` (never red/rose or green before checking), turning mint green (`btn-primary--mint`) **only when right**, staying royal blue on wrong `Next Question →`, and double-click to submit immediately.
   - **Responsive 3-Column `QuizResultsView`**: No heading emojis; primary CTA `Back to <Area>` with equal `Cert | Retry | Share` beneath.
   - **Uniform Fixed-Size Overlays**: Pupil/Farm modals `600×620`, Farm tile popover `420×360`, Staff/Worksheet tiers `480×560` (`--narrow`) / `680×680` (default) / `820×760` (`--wide`), all resetting to `auto` + `overflow: visible` inside `@media print`.

## Verification & Deploy
- Run `npm run verify` synchronously (`tsc` app + worker, `vitest run`, `vite build`).
- Bump `buildHash` in `vite.config.ts` when changing shared assets/behaviour so `sw.js` rotates `CACHE_NAME`.
- Ask fresh confirmation before `npm run deploy` or `git push`.
