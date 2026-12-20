export type ReadingDomain = "2a" | "2b" | "2d";

export const READING_DOMAIN_META: Record<ReadingDomain, { label: string; color: string }> = {
  "2a": { label: "2a: Vocabulary", color: "#9333EA" },
  "2b": { label: "2b: Retrieval", color: "#0284C7" },
  "2d": { label: "2d: Inference", color: "#0D9488" },
};

export interface ReadingChoiceQ {
  id: string;
  domain: ReadingDomain;
  kind: "choice";
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ReadingFindWordQ {
  id: string;
  domain: ReadingDomain;
  kind: "find_word";
  prompt: string;
  /** Exact word index inside `passage.split(/\s+/)` */
  correctTokenIndex: number;
  explanation: string;
}

export interface ReadingTrueFalseQ {
  id: string;
  domain: ReadingDomain;
  kind: "true_false";
  prompt: string;
  statements: Array<{ text: string; answer: boolean }>;
  explanation: string;
}

export type ReadingQuestion = ReadingChoiceQ | ReadingFindWordQ | ReadingTrueFalseQ;

export interface ReadingPassage {
  id: string;
  title: string;
  genre: "Fiction" | "Non-fiction";
  text: string;
  questions: ReadingQuestion[];
}

export const READING_PASSAGES: ReadingPassage[] = [
  {
    id: "rp-1",
    title: "The Lighthouse Keeper's Key",
    genre: "Fiction",
    text: "Rain hammered against the curved glass while Arthur climbed the iron spiral staircase. He clutched the tarnished brass key tightly in his pocket, knowing the lamp could not fail before dawn. Below him, the restless Atlantic hurled white foam over the jagged rocks.",
    questions: [
      {
        id: "rp1-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap one word that means the key looked dull and old.",
        correctTokenIndex: 16, // "tarnished"
        explanation: "'tarnished' means metal has lost its shine from age or damp air.",
      },
      {
        id: "rp1-q2", domain: "2b", kind: "choice",
        prompt: "What was the staircase made of?",
        options: ["Stone", "Iron", "Oak wood", "Brick"],
        correctIndex: 1,
        explanation: "The text says Arthur climbed 'the iron spiral staircase'.",
      },
      {
        id: "rp1-q3", domain: "2d", kind: "choice",
        prompt: "How does Arthur probably feel as he climbs?",
        options: ["Bored and sleepy", "Excited for a holiday", "Determined and anxious", "Angry with the rain"],
        correctIndex: 2,
        explanation: "Clutching the key tightly and knowing 'the lamp could not fail' shows urgency and determination.",
      },
    ],
  },
  {
    id: "rp-2",
    title: "Incredible Honeybees",
    genre: "Non-fiction",
    text: "A single honeybee visits roughly 100 flowers during one foraging trip, yet makes only one twelfth of a teaspoon of honey in its entire lifetime. Inside the hive, bees communicate using a figure-of-eight waggle dance. The angle of the dance tells other workers exactly which direction to fly.",
    questions: [
      {
        id: "rp2-q1", domain: "2b", kind: "true_false",
        prompt: "Mark each statement True or False based on the text.",
        statements: [
          { text: "One bee makes a full jar of honey in its lifetime.", answer: false },
          { text: "Bees use a waggle dance to share directions.", answer: true },
          { text: "A foraging trip visits around 100 flowers.", answer: true },
        ],
        explanation: "One bee makes only 1/12 of a teaspoon, visits ~100 flowers, and dances to show direction.",
      },
      {
        id: "rp2-q2", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning searching for food.",
        correctTokenIndex: 9, // "foraging"
        explanation: "'foraging' means travelling around to gather food or nectar.",
      },
      {
        id: "rp2-q3", domain: "2d", kind: "choice",
        prompt: "Why does the author say 'yet makes only one twelfth of a teaspoon'?",
        options: [
          "To show honey is unhealthy",
          "To show how hard bees have to work for a tiny amount",
          "To prove bees are lazy insects",
          "To explain why flowers grow in summer",
        ],
        correctIndex: 1,
        explanation: "Contrasting 100 flowers per trip with a tiny amount of honey highlights the bees' effort.",
      },
    ],
  },
  {
    id: "rp-3",
    title: "The Forgotten Shed",
    genre: "Fiction",
    text: "Behind the tangled brambles sat a leaning wooden shed that nobody had opened for years. Its green paint peeled away in curls like dry leaves. When Maya cautiously tugged the rusty latch, a startled field mouse bolted straight past her trainers.",
    questions: [
      {
        id: "rp3-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the adverb showing Maya opened the shed carefully.",
        correctTokenIndex: 27, // "cautiously"
        explanation: "'cautiously' means carefully, avoiding danger or surprises.",
      },
      {
        id: "rp3-q2", domain: "2b", kind: "choice",
        prompt: "What was the peeling paint compared to?",
        options: ["Snowflakes", "Dry leaves", "Paper ribbons", "Tree bark"],
        correctIndex: 1,
        explanation: "The simile says the paint 'peeled away in curls like dry leaves'.",
      },
      {
        id: "rp3-q3", domain: "2d", kind: "choice",
        prompt: "Which phrase gives the best clue that nobody had visited the shed recently?",
        options: [
          "leaning wooden shed",
          "green paint",
          "tangled brambles",
          "past her trainers",
        ],
        correctIndex: 2,
        explanation: "Overgrown 'tangled brambles' blocking the shed show it has been left alone for a long time.",
      },
    ],
  },
  {
    id: "rp-4",
    title: "Deep Sea Lanterns",
    genre: "Non-fiction",
    text: "More than a kilometre beneath the ocean surface, sunlight vanishes completely. Creatures such as the anglerfish survive in this perpetual darkness by producing their own blue-green glow. This natural chemical light, called bioluminescence, lures curious prey straight toward the hunter's jaws.",
    questions: [
      {
        id: "rp4-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning endless or never-ending.",
        correctTokenIndex: 19, // "perpetual"
        explanation: "'perpetual' means continuing forever without stopping.",
      },
      {
        id: "rp4-q2", domain: "2b", kind: "choice",
        prompt: "What colour is the glow produced by deep-sea creatures?",
        options: ["Bright red", "Blue-green", "Yellow-orange", "Purple"],
        correctIndex: 1,
        explanation: "The text says they produce 'their own blue-green glow'.",
      },
      {
        id: "rp4-q3", domain: "2d", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "Sunlight reaches one kilometre down easily.", answer: false },
          { text: "Bioluminescence helps the anglerfish catch food.", answer: true },
          { text: "The glow is made by batteries inside the fish.", answer: false },
        ],
        explanation: "Sunlight vanishes at that depth; the natural chemical glow attracts prey.",
      },
    ],
  },
  {
    id: "rp-5",
    title: "Train to the Coast",
    genre: "Fiction",
    text: "As the morning express rattled out of the station, Sam pressed his forehead to the chilly windowpane. Grey terraces slowly gave way to patchwork fields dotted with sheep. Two hours later, the first glimpse of glittering sea sent a ripple of excitement down the carriage.",
    questions: [
      {
        id: "rp5-q1", domain: "2a", kind: "choice",
        prompt: "What does 'gave way to' mean in the second sentence?",
        options: [
          "Was replaced by",
          "Broke down near",
          "Fought against",
          "Fell behind",
        ],
        correctIndex: 0,
        explanation: "As the train left the town, the houses were gradually replaced by countryside fields.",
      },
      {
        id: "rp5-q2", domain: "2b", kind: "choice",
        prompt: "How long did the journey take before they saw the sea?",
        options: ["One hour", "Ninety minutes", "Two hours", "Three hours"],
        correctIndex: 2,
        explanation: "The text states 'Two hours later, the first glimpse of glittering sea...'",
      },
      {
        id: "rp5-q3", domain: "2d", kind: "choice",
        prompt: "How did the passengers react when they saw the sea?",
        options: [
          "They complained about the cold",
          "They fell asleep",
          "They felt excited",
          "They looked upset",
        ],
        correctIndex: 2,
        explanation: "'sent a ripple of excitement down the carriage' shows passengers were thrilled.",
      },
    ],
  },
  {
    id: "rp-6",
    title: "Roman Roads",
    genre: "Non-fiction",
    text: "Roman engineers were determined to build roads straight across Britain so legions could march quickly between forts. They dug deep trenches and packed them firmly with layers of heavy stones, gravel and sand. Gently curved surfaces allowed rainwater to drain cleanly into ditches at either side.",
    questions: [
      {
        id: "rp6-q1", domain: "2b", kind: "choice",
        prompt: "Why were Roman roads built gently curved?",
        options: [
          "To look decorative",
          "To let rainwater drain into side ditches",
          "To slow horses down",
          "To save stones",
        ],
        correctIndex: 1,
        explanation: "Curved surfaces let rainwater run off into ditches on both sides.",
      },
      {
        id: "rp6-q2", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning Roman army groups.",
        correctTokenIndex: 11, // "legions"
        explanation: "'legions' are large divisions of soldiers in the Roman army.",
      },
      {
        id: "rp6-q3", domain: "2d", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "Roman roads were built using only mud.", answer: false },
          { text: "Soldiers needed straight roads to travel quickly.", answer: true },
          { text: "Engineers dug trenches before adding stone layers.", answer: true },
        ],
        explanation: "Roman roads used packed layers of stone, gravel, and sand inside trenches.",
      },
    ],
  },
];
