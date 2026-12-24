import { generateNvrQuestion } from "./nvrGenerator";
import { generateVrCodeQuestion, generateVrWordsBatch } from "./vrGenerator";
import type { ElevenPlusQuestion, ElevenPlusTopic } from "./types";

function cryptoRng(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 0x100000000;
}

const ALL_SUBTOPICS: Array<Exclude<ElevenPlusTopic, "mixed">> = [
  "nvr_sequences",
  "nvr_odd_one_out",
  "nvr_matrices",
  "nvr_spatial",
  "vr_codes",
  "vr_words",
];

export function generateElevenPlusQuestions(
  topic: ElevenPlusTopic = "mixed",
  count = 10,
  rng: () => number = cryptoRng,
  historyBucket: string | null = null
): ElevenPlusQuestion[] {
  if (topic === "vr_words") {
    return generateVrWordsBatch(count, rng, historyBucket);
  }

  const tag = Math.floor(rng() * 1e6);
  const usedCodeWords = new Set<string>();
  const vrWordSlots =
    topic === "mixed"
      ? Array.from({ length: count }, (_, i) => ALL_SUBTOPICS[i % ALL_SUBTOPICS.length]).filter(
          (t) => t === "vr_words"
        ).length
      : 0;
  const vrBatch =
    vrWordSlots > 0 ? generateVrWordsBatch(vrWordSlots, rng, historyBucket) : [];
  let vrIdx = 0;

  const out: ElevenPlusQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = topic === "mixed" ? ALL_SUBTOPICS[i % ALL_SUBTOPICS.length] : topic;
    const id = `ep-${tag}-${i}`;
    if (t === "vr_codes") {
      out.push(generateVrCodeQuestion(id, rng, usedCodeWords));
    } else if (t === "vr_words") {
      out.push(vrBatch[vrIdx++]);
    } else {
      out.push(generateNvrQuestion(id, t, rng));
    }
  }
  return out;
}
