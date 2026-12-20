# SPLive — Primary Practice (`learn.splive.uk`)

Unbranded, offline-first **UK Primary Practice** multi-PWA covering Years 1–6 **Numbers**, **Words**, **Phonics**, **Times Tables Check (MTC)**, **KS2 SATs (2024–2026)**, and **5-Min Blast**, built with React, Vite, TypeScript, and Cloudflare Workers + Durable Objects (`TvRelayDO`).

## Privacy & Safeguarding

- **Zero accounts, zero logins, zero cookies, zero analytics or tracking.**
- All progress, settings, and mastery data stay strictly on the user's device in `localStorage`.
- **TV Mode (`/tv/`)** relays ephemeral room codes over a stateless SQLite-backed Cloudflare Durable Object (`TvRelayDO`) — no student names or personal data are stored or transmitted.
- **2024–2026 KS2 SATs papers:** © Crown copyright (Standards and Testing Agency / GOV.UK), reused under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

## What's Included

- **Numbers (`/maths/` → `/maths/year-1/` … `/maths/year-6/`):**
  - Installable per-year PWAs with Year 1–6 number bonds, doubles, division, fractions, decimals, place value, and alternating two-tone teaching clocks.
  - **Times Tables Check (MTC)** (`/maths/times-tables/`) following official DfE STA rules (Practice & Official Test modes + heat map).
  - **Year 6 SATs Arithmetic & Reasoning** (2024–2026 Paper 1, 2026 Paper 2 & 3, infinite mock generator, scratchpad, topic tracker).
- **Words & English (`/english/` → `/words/year-1/` … `/words/year-6/`):**
  - Installable per-year PWAs: Year 1 **Phonics Screening** (2024 & 2025 official words + alien words), Years 2–6 **Spelling** (250 words with bespoke SVG clues for Years 3–6, Practice & Official Test modes), **Year 6 SATs SPaG** (Paper 1 & Paper 2 audio tests), and **Quick-Fire Reading**.
- **5-Min Blast (`/blast/`):**
  - Web-only launcher for daily challenges (`Today's`), `5-Min Test`, and `Practice` mixes across Years 1–6.
- **2 UK Voices (`Oliver` & `Maisie`):**
  - Pre-generated offline MP3 clips (`en-GB-OliverNeural` male default, `en-GB-MaisieNeural` female) cached for offline play.

## Local Development, Verification & Deploy

```bash
npm ci
npm run verify       # tsc (app + worker) + vitest + vite build
npm run dev          # local Vite dev server
npm run deploy       # wrangler deploy to learn.splive.uk
```

### Audio Generation Scripts (`scripts/`)

Requires Python with `edge-tts`:
- `scripts/generate_y3_y6_audio.py` — 200 Years 3–6 words + sentences (`oliver`, `maisie`)
- `scripts/generate_year2_audio.py` — 50 Year 2 CEW words + sentences (`oliver`, `maisie`)
- `scripts/generate_extra_audio.py` — 2024 & 2025 SATs Paper 2 spelling + Phonics real words
- `scripts/generate_sats2026_spelling_audio.py` — 2026 SATs Paper 2 spelling
- `scripts/generate_icons.py` — PWA icon sets
