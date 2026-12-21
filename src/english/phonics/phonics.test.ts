import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PHONICS_2024, PHONICS_2025 } from "./data";
import {
  PHASE_2_FLASHCARDS,
  PHASE_2_TRICKY,
  PHASE_2_WORDS,
  PHASE_3_FLASHCARDS,
  PHASE_3_TRICKY,
  PHASE_3_WORDS,
  PHASE_4_FLASHCARDS,
  PHASE_4_TRICKY,
  PHASE_4_WORDS,
  PHASE_5_FLASHCARDS,
  PHASE_5_TRICKY,
  PHASE_5_WORDS,
  PHASE_6_FLASHCARDS,
  PHASE_6_FLUENCY_WORDS,
  PHASE_6_SUFFIX_WORDS,
  getAllPhonicsPhaseAudioSpecs,
} from "./phaseData";

const AUDIO_ROOT = path.resolve(process.cwd(), "public", "audio");

describe("Year 1 Phonics Screening Check banks", () => {
  it("2025 and 2024 each have 40 words: 20 alien + 20 real, with audio on real words only", () => {
    for (const [label, list] of [
      ["PHONICS_2025", PHONICS_2025],
      ["PHONICS_2024", PHONICS_2024],
    ] as const) {
      expect(list.length, label).toBe(40);
      const aliens = list.filter((w) => w.isAlien);
      const reals = list.filter((w) => !w.isAlien);
      expect(aliens.length, `${label} alien`).toBe(20);
      expect(reals.length, `${label} real`).toBe(20);
      for (const a of aliens) {
        expect(a.audioUrl, `${label} ${a.word}`).toBeUndefined();
      }
      for (const r of reals) {
        expect(r.audioUrl, `${label} ${r.word}`).toBe(`/audio/phonics/${r.word}.mp3`);
      }
    }
  });
});

describe("Phonics Phases 2–6 banks (Reception, Year 1, Year 2)", () => {
  it("has complete curriculum tricky word counts for Phases 2, 3, 4, and 5", () => {
    expect(PHASE_2_TRICKY.map((t) => t.word)).toEqual(["the", "to", "I", "go", "no", "into"]);
    expect(PHASE_3_TRICKY.map((t) => t.word)).toEqual([
      "he", "she", "we", "me", "be", "was", "my", "you", "her", "they", "all", "are",
    ]);
    expect(PHASE_4_TRICKY.map((t) => t.word)).toEqual([
      "said", "so", "do", "have", "like", "some", "come", "were", "there", "little", "one", "when", "out", "what",
    ]);
    expect(PHASE_5_TRICKY.map((t) => t.word)).toEqual([
      "oh", "their", "people", "Mr", "Mrs", "looked", "called", "asked", "could",
    ]);
    expect(PHASE_2_TRICKY).toHaveLength(6);
    expect(PHASE_3_TRICKY).toHaveLength(12);
    expect(PHASE_4_TRICKY).toHaveLength(14);
    expect(PHASE_5_TRICKY).toHaveLength(9);
  });

  it("has all Phase 2, 3, and 5 GPC flashcards including all 5 split digraphs", () => {
    expect(PHASE_2_FLASHCARDS).toHaveLength(23);
    expect(PHASE_3_FLASHCARDS).toHaveLength(26);
    expect(PHASE_4_FLASHCARDS).toHaveLength(14);
    expect(PHASE_5_FLASHCARDS).toHaveLength(18);
    expect(PHASE_6_FLASHCARDS).toHaveLength(10);

    const p5Graphemes = PHASE_5_FLASHCARDS.map((c) => c.grapheme);
    for (const split of ["a-e", "e-e", "i-e", "o-e", "u-e"]) {
      expect(p5Graphemes, `missing split digraph ${split}`).toContain(split);
    }
  });

  it("covers all 4 Phase 6 suffix groups with root, suffix, and ruleTip", () => {
    const groups = new Set(PHASE_6_SUFFIX_WORDS.map((w) => w.suffixGroup));
    expect(groups.has("ed_ing")).toBe(true);
    expect(groups.has("er_est")).toBe(true);
    expect(groups.has("ful_less_ly")).toBe(true);
    expect(groups.has("s_es_ment_ness")).toBe(true);

    for (const entry of PHASE_6_SUFFIX_WORDS) {
      expect(entry.root.length, entry.word).toBeGreaterThan(0);
      expect(entry.suffix.length, entry.word).toBeGreaterThan(0);
      expect(entry.ruleTip.length, entry.word).toBeGreaterThan(0);
    }
  });

  it("has non-empty MP3 audio (>1024 bytes) in both oliver and maisie for every Phase 2–6 audioUrl", () => {
    const allUrls = new Set<string>();
    for (const w of [
      ...PHASE_2_WORDS,
      ...PHASE_3_WORDS,
      ...PHASE_4_WORDS,
      ...PHASE_5_WORDS,
      ...PHASE_6_FLUENCY_WORDS,
    ]) {
      allUrls.add(w.audioUrl);
    }
    for (const t of [
      ...PHASE_2_TRICKY,
      ...PHASE_3_TRICKY,
      ...PHASE_4_TRICKY,
      ...PHASE_5_TRICKY,
    ]) {
      allUrls.add(t.audioUrl);
    }
    for (const s of PHASE_6_SUFFIX_WORDS) {
      allUrls.add(s.audioUrl);
    }
    for (const c of [
      ...PHASE_2_FLASHCARDS,
      ...PHASE_3_FLASHCARDS,
      ...PHASE_4_FLASHCARDS,
      ...PHASE_5_FLASHCARDS,
      ...PHASE_6_FLASHCARDS,
    ]) {
      allUrls.add(c.exampleAudioUrl);
    }

    const specs = getAllPhonicsPhaseAudioSpecs();
    expect(specs.length).toBe(allUrls.size);

    for (const voice of ["oliver", "maisie"] as const) {
      for (const url of allUrls) {
        expect(url.startsWith("/audio/phonics-phases/"), url).toBe(true);
        const fileName = url.replace("/audio/phonics-phases/", "");
        const fullPath = path.join(AUDIO_ROOT, voice, "phonics-phases", fileName);
        expect(fs.existsSync(fullPath), `Missing ${voice} audio: ${fullPath}`).toBe(true);
        expect(fs.statSync(fullPath).size, `Tiny ${voice} audio: ${fullPath}`).toBeGreaterThan(1024);
      }
    }
  });
});
