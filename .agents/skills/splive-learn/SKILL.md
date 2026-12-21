---
name: splive-learn
description: Architecture, conventions, audio generation, UI parity rules, verification, and deployment workflow for SPLive (learn.splive.uk) — unbranded UK Primary Years 1–6 multi-PWA hosted on Cloudflare Workers.
---

# SPLive (`learn.splive.uk`) Development Skill

## Hosting & Worker Topology
- **Public repo**: `https://github.com/jamesapf-hub/SPLive.git` (`main`)
- **Cloudflare Worker**: `westview-learn` (keep `"name": "westview-learn"` in `wrangler.jsonc` so `learn.splive.uk` and `TvRelayDO` deploy with zero downtime)
- **Custom domain**: `learn.splive.uk` (zone `splive.uk`)
- **Bindings**: `env.ASSETS` (`./dist`, `html_handling: "auto-trailing-slash"`, `run_worker_first: ["/api/tv/*", "/ws/tv/*"]`) and `env.TV_ROOMS` (`TvRelayDO`, SQLite Durable Object)

## Route & PWA Map
- `/` — 3-tile hub (`5-Min Blast`, `Numbers`, `Words`) + `TV Mode`
- `/maths/` — Reception + 3×2 Year 1–6 hub → `/maths/reception/` & `/maths/year-{1..6}/` (installable per-year Numbers PWAs)
  - `/maths/times-tables/` (MTC), `/maths/quick-maths/`
- `/english/` — Reception + 3×2 Year 1–6 hub → `/words/reception/` & `/words/year-{1..6}/` (installable per-year Words/English PWAs)
  - `/english/phonics/` (Reception Phases 2–4, Year 1 Phase 5 + Screening Check, Year 2 Phase 6), `/english/year-6-gps/`, `/english/reading/` (Reception + Years 1–6)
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

## Verification & Deploy
- Run `npm run verify` synchronously (`tsc` app + worker, `vitest run`, `vite build`).
- Bump `buildHash` in `vite.config.ts` when changing shared assets/behaviour so `sw.js` rotates `CACHE_NAME`.
- Ask fresh confirmation before `npm run deploy` or `git push`.
