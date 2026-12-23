# SPLive — Primary Practice (`learn.splive.uk`)

Standalone public repository for **`https://learn.splive.uk`** (Cloudflare Worker `splive-learn` with SQLite Durable Object `TvRelayDO` for TV Mode state preservation).

## Quick Rules
- **Skill**: Load [.agents/skills/splive-learn/SKILL.md](.agents/skills/splive-learn/SKILL.md) before modifying architecture, routes, PWAs, audio, or UI.
- **Privacy & Unbranded**: Zero login, zero cookies, zero tracking, zero personal data, and keep `learn.splive.uk` unbranded (never add `WestView` / `Pheneox` branding or private bindings).
- **Verification**: Always run `npm run verify` (`tsc --noEmit && tsc -p tsconfig.worker.json --noEmit && vitest run && vite build`) synchronously before reporting completion.
- **Deploy / Push Gate**: Always ask fresh confirmation before `npm run deploy` (`npx wrangler deploy`) or `git push`.
- **Original Mocks Only**: Never reproduce real STA/DfE past SATs papers — teachers rely on official past papers for in-school assessments. All KS1/KS2 SATs modes must use 100% original SATs-format mocks.
- **Voices**: Strictly **2 UK voices** (`oliver` male default, `maisie` female) under `public/audio/{oliver,maisie}/`.
- **UI Parity**:
  - Desktop stage locked to `80vw × 80dvh` (`>= 820px`); phone stage locked to `height: 100%; max-height: 760px`.
  - Start screens always stay in the cheerful year colour across all tabs (`Today's`, `Practice`, `5-Min Test`, `Official Test`); greyscale exam mode (`exam-body`, `card--exam`, `card--test-paper`) activates **only** after a test starts.
  - Balanced 3-column `.top-bar` grid keeping `Q1/10` dead-center (`← Back` | `Q1/10` | `🔊 Aa`).
  - Fixed-width inline `EquationPrompt` slots (no expanding/shifting; resolves to correct answer in green once checked).
  - Reasoning/feedback sits underneath answer controls so buttons never jump vertically.

## SPLive UI Design System
- **Shared Header (`src/shared/PageHeader.tsx`)**: Every learner screen must use `<PageHeader>` (balanced 3-slot bar: `left | center | right`, never omitting `A11yBar`).
- **Big Icon Tile Grids (`src/shared/IconTileGrid.tsx`)**: Every chooser/hub screen (`/`, `/tv/`, `/explore/`, `/maths/year-*`, `/words/year-*`, KS1 SATs) must use `<IconTileGrid>` — never stacked plain buttons or one-off card grids.
- **Zero-Jump Tabbed Screens**: Never toggle `.blast-controls-col--wide` per tab; wrap tab-varying options/CTAs in `.tab-panel-slot--{sm,md,lg,cta}` and conditional bottom chip rows in `.sub-actions-slot`.
- **Uniform Fixed-Size Overlays**: Keep peer modals/overlays locked (`600×620` pupil/farm, `420×360` farm tile popover, `480×560` / `680×680` / `820×760` staff & worksheet tiers) with `@media print` resetting dimensions and `overflow: visible`.
