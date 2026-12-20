import type { GpsSpellingItem } from "./types";

/**
 * Official 2026 Key Stage 2 English GPS Paper 2: Spelling
 * Source: GOV.UK / Standards and Testing Agency (STA/26/9015/e),
 * re-used under the Open Government Licence v3.0.
 * 20 words, untimed (~15 minutes guide). Audio: edge-tts multi-voice (Oliver, Maisie).
 */
const RAW: Array<[number, string, string, string[]]> = [
  [1, "rough", "I did a _____ sketch before starting my painting.", ["S59", "S40"]],
  [2, "confusion", "The complicated map caused a lot of _____.", ["S45"]],
  [3, "flour", "We used plain _____ to make bread.", ["S61"]],
  [4, "impossible", "The joke was so funny that it was _____ not to laugh.", ["S41", "S56"]],
  [5, "pleasure", "It would be my _____ to help you.", ["S44"]],
  [6, "crystal", "The water in the lake was _____ clear.", ["S39"]],
  [7, "machines", "Athletes sometimes train on running _____.", ["S49"]],
  [8, "confidently", "The goalkeeper _____ defended her goal during the match.", ["S43", "S55"]],
  [9, "knitting", "I’ve been _____ a jumper.", ["S60"]],
  [10, "differed", "The second experiment _____ from the first.", ["S57", "S38"]],
  [11, "session", "The afternoon _____ will start at 2 o’clock.", ["S47"]],
  [12, "antique", "The silver necklace was a priceless _____.", ["S50"]],
  [13, "probably", "I will _____ go to the museum on Saturday.", ["S56"]],
  [14, "suspicious", "The cat was _____ of the new food.", ["S53"]],
  [15, "elegant", "The guide showed us around the _____ dining room.", ["S55"]],
  [16, "potential", "My football coach says that I have a lot of _____.", ["S54"]],
  [17, "examiner", "The _____ was strict but fair.", ["S38"]],
  [18, "registration", "The children were asked to be quiet during _____.", ["S42"]],
  [19, "hazardous", "The broken pavement was quite _____.", ["S46"]],
  [20, "fascinating", "Bats are _____ animals.", ["S51", "S38"]],
];

export const PAPER2_SPELLING_2026: GpsSpellingItem[] = RAW.map(([number, word, sentence, domainCodes]) => {
  const pad = String(number).padStart(2, "0");
  return {
    number,
    word,
    sentence,
    domainCodes,
    wordAudioUrl: `/audio/sats-2026/sats26-${pad}-word.mp3`,
    sentenceAudioUrl: `/audio/sats-2026/sats26-${pad}-sentence.mp3`,
  };
});

/** Official 2025 KS2 GPS Paper 2: Spelling (STA/25/8929/e, OGL v3.0) */
const RAW_2025: Array<[number, string, string, string[]]> = [
  [1, "knight", "There was a brave _____ in the story.", ["S60"]],
  [2, "through", "The children walked home _____ the park.", ["S59"]],
  [3, "rewarded", "We were _____ for our hard work.", ["S38"]],
  [4, "adventure", "I enjoy reading _____ stories.", ["S44"]],
  [5, "developed", "After a few days, the seeds _____ shoots.", ["S38"]],
  [6, "explosion", "There was an _____ of colour during the firework display.", ["S45"]],
  [7, "passed", "They _____ a bridge on their way to school.", ["S61"]],
  [8, "scene", "There was a funny _____ in the school play.", ["S51"]],
  [9, "affordable", "The new phone is lightweight and _____.", ["S56"]],
  [10, "suggestion", "It was a good _____ to move to a quieter room.", ["S47"]],
  [11, "angrily", "My sister stomped _____ up the stairs.", ["S43"]],
  [12, "alteration", "There was an _____ to the bus timetable.", ["S42"]],
  [13, "reindeer", "Cold environments are the preferred habitats for _____.", ["S52"]],
  [14, "residential", "I am looking forward to going on a _____ trip next year.", ["S54"]],
  [15, "anchor", "The ship was held in place by an _____.", ["S48"]],
  [16, "plaque", "Brushing your teeth helps to remove _____.", ["S50"]],
  [17, "jealousy", "I hid my _____ when my friend won the contest.", ["S46"]],
  [18, "flourish", "The plants will _____ on the sunny windowsill.", ["S40"]],
  [19, "disappointed", "Ava was _____ to miss the school trip.", ["S41"]],
  [20, "receiving", "I look forward to _____ your reply.", ["S52"]],
];

export const PAPER2_SPELLING_2025: GpsSpellingItem[] = RAW_2025.map(([number, word, sentence, domainCodes]) => {
  const pad = String(number).padStart(2, "0");
  return {
    number,
    word,
    sentence,
    domainCodes,
    wordAudioUrl: `/audio/sats-2025/sats25-${pad}-word.mp3`,
    sentenceAudioUrl: `/audio/sats-2025/sats25-${pad}-sentence.mp3`,
  };
});

/** Official 2024 KS2 GPS Paper 2: Spelling (STA/24/8829/e, OGL v3.0) */
const RAW_2024: Array<[number, string, string, string[]]> = [
  [1, "young", "Our dogs are _____ and full of energy.", ["S40"]],
  [2, "island", "The swans nested on an _____ in the lake.", ["S60"]],
  [3, "famous", "We met a _____ writer.", ["S46"]],
  [4, "texture", "The linen fabric had a rough _____.", ["S44"]],
  [5, "social", "It is important to stay safe on _____ media.", ["S54"]],
  [6, "replacing", "The school is _____ its minibus.", ["S38"]],
  [7, "symbol", "This bracelet is a _____ of our friendship.", ["S39"]],
  [8, "increase", "Working hard will _____ our chance of success.", ["S41"]],
  [9, "examination", "The dentist gave my teeth a thorough _____.", ["S42"]],
  [10, "frequently", "We go to the beach _____ in summer.", ["S43"]],
  [11, "veins", "Your _____ carry blood to your heart.", ["S52"]],
  [12, "league", "We were delighted when our team won the _____.", ["S50"]],
  [13, "chaos", "There was _____ because of the snow.", ["S48"]],
  [14, "queue", "We waited in the _____ to buy tickets.", ["S60"]],
  [15, "solution", "I have a _____ to your problem.", ["S47"]],
  [16, "reluctance", "It was with some _____ that Jon went upstairs to start his homework.", ["S55"]],
  [17, "memorable", "Sports day last year was a _____ event.", ["S56"]],
  [18, "persuasion", "After some _____, Dad agreed that we could stay up late.", ["S45"]],
  [19, "referring", "Is this the book you were _____ to?", ["S57"]],
  [20, "nutritious", "The cook served a _____ meal.", ["S53"]],
];

export const PAPER2_SPELLING_2024: GpsSpellingItem[] = RAW_2024.map(([number, word, sentence, domainCodes]) => {
  const pad = String(number).padStart(2, "0");
  return {
    number,
    word,
    sentence,
    domainCodes,
    wordAudioUrl: `/audio/sats-2024/sats24-${pad}-word.mp3`,
    sentenceAudioUrl: `/audio/sats-2024/sats24-${pad}-sentence.mp3`,
  };
});
