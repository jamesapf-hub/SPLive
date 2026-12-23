import { generateNvrQuestion } from "./nvrGenerator";
import { generateVrCodeQuestion, generateVrWordsQuestion } from "./vrGenerator";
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
  rng: () => number = cryptoRng
): ElevenPlusQuestion[] {
  const tag = Math.floor(rng() * 1e6);
  const out: ElevenPlusQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const t =
      topic === "mixed"
        ? ALL_SUBTOPICS[i % ALL_SUBTOPICS.length]
        : topic;
    const id = `ep-${tag}-${i}`;
    if (t === "vr_codes") out.push(generateVrCodeQuestion(id, rng));
    else if (t === "vr_words") out.push(generateVrWordsQuestion(id, rng));
    else out.push(generateNvrQuestion(id, t, rng));
  }
  return out;
}
