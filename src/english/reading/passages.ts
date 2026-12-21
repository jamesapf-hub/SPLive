import type { PrimaryYear } from "../../shared/yearMeta";
import { CLASSIC_PASSAGES } from "./classicPassages";
import { KS1_PASSAGES } from "./ks1Passages";
import { LOWER_KS2_PASSAGES } from "./lowerKs2Passages";
import { UPPER_KS2_PASSAGES } from "./upperKs2Passages";
import {
  READING_CATEGORY_META,
  READING_DOMAIN_META,
  cleanReadingToken,
  findWordTokenIndex,
  getReadingDomainMeta,
  type ReadingCategory,
  type ReadingChoiceQ,
  type ReadingDomain,
  type ReadingFindWordQ,
  type ReadingPassage,
  type ReadingQuestion,
  type ReadingTrueFalseQ,
  type ReadingYesNoQ,
} from "./types";

export {
  CLASSIC_PASSAGES,
  KS1_PASSAGES,
  LOWER_KS2_PASSAGES,
  READING_CATEGORY_META,
  READING_DOMAIN_META,
  UPPER_KS2_PASSAGES,
  cleanReadingToken,
  findWordTokenIndex,
  getReadingDomainMeta,
  type ReadingCategory,
  type ReadingChoiceQ,
  type ReadingDomain,
  type ReadingFindWordQ,
  type ReadingPassage,
  type ReadingQuestion,
  type ReadingTrueFalseQ,
  type ReadingYesNoQ,
};

export const ORIGINAL_PASSAGES: ReadingPassage[] = [
  {
    id: "rp-1",
    year: 6,
    title: "The Lighthouse Keeper's Key",
    genre: "Fiction",
    category: "fiction",
    text: "Rain hammered against the curved glass while Arthur climbed the iron spiral staircase. He clutched the tarnished brass key tightly in his pocket, knowing the lamp could not fail before dawn. Below him, the restless Atlantic hurled white foam over the jagged rocks.",
    questions: [
      {
        id: "rp1-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap one word that means the key looked dull and old.",
        correctTokenIndex: 16, targetWord: "tarnished",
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
      {
        id: "rp1-q4", domain: "2e", kind: "choice",
        prompt: "What is Arthur most likely to do at the top of the stairs?",
        options: [
          "Lock the lamp away for the night",
          "Check and relight the beacon before dawn",
          "Go downstairs to make a picnic",
          "Open the window to watch the sunrise",
        ],
        correctIndex: 1,
        explanation: "Because the lamp must not fail before dawn, he is heading up to unlock and tend the beacon.",
      },
    ],
  },
  {
    id: "rp-2",
    year: 6,
    title: "Incredible Honeybees",
    genre: "Non-fiction",
    category: "non_fiction",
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
        correctTokenIndex: 9, targetWord: "foraging",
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
      {
        id: "rp2-q4", domain: "2c", kind: "choice",
        prompt: "Which title would also fit this fact file best?",
        options: [
          "How to Keep a Pet Beetle",
          "Hardworking Bees and Their Dance Language",
          "The Best Flowers for Winter",
          "Why Wasps Build Paper Nests",
        ],
        correctIndex: 1,
        explanation: "The passage covers both how hard honeybees work and how they communicate by dancing.",
      },
    ],
  },
  {
    id: "rp-3",
    year: 6,
    title: "The Forgotten Shed",
    genre: "Fiction",
    category: "fiction",
    text: "Behind the tangled brambles sat a leaning wooden shed that nobody had opened for years. Its green paint peeled away in curls like dry leaves. When Maya cautiously tugged the rusty latch, a startled field mouse bolted straight past her trainers.",
    questions: [
      {
        id: "rp3-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the adverb showing Maya opened the shed carefully.",
        correctTokenIndex: 27, targetWord: "cautiously",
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
      {
        id: "rp3-q4", domain: "2e", kind: "choice",
        prompt: "How might Maya react immediately after the mouse darts past?",
        options: [
          "Jump back in surprise before peering inside",
          "Paint the entire shed blue",
          "Lie down for a nap on the grass",
          "Lock the shed and walk away without looking",
        ],
        correctIndex: 0,
        explanation: "A sudden startled mouse would make someone jump back before curiously checking inside.",
      },
    ],
  },
  {
    id: "rp-4",
    year: 6,
    title: "Deep Sea Lanterns",
    genre: "Non-fiction",
    category: "non_fiction",
    text: "More than a kilometre beneath the ocean surface, sunlight vanishes completely. Creatures such as the anglerfish survive in this perpetual darkness by producing their own blue-green glow. This natural chemical light, called bioluminescence, lures curious prey straight toward the hunter's jaws.",
    questions: [
      {
        id: "rp4-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning endless or never-ending.",
        correctTokenIndex: 19, targetWord: "perpetual",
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
      {
        id: "rp4-q4", domain: "2c", kind: "choice",
        prompt: "What is the main idea of this passage?",
        options: [
          "How fishermen build deep-sea nets",
          "How some deep-ocean creatures make light to hunt in darkness",
          "Why ocean water tastes salty",
          "How sunlight warms coral reefs",
        ],
        correctIndex: 1,
        explanation: "It explains how bioluminescence helps hunters survive in deep-sea darkness.",
      },
    ],
  },
  {
    id: "rp-5",
    year: 6,
    title: "Train to the Coast",
    genre: "Fiction",
    category: "fiction",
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
      {
        id: "rp5-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "The journey began in the morning.", answer: true },
          { text: "The windowpane felt warm against Sam's forehead.", answer: false },
          { text: "They passed fields with sheep on the way to the coast.", answer: true },
        ],
        explanation: "It was the morning express, the glass was chilly, and patchwork fields held sheep.",
      },
    ],
  },
  {
    id: "rp-6",
    year: 6,
    title: "Roman Roads",
    genre: "Non-fiction",
    category: "non_fiction",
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
        correctTokenIndex: 11, targetWord: "legions",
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
      {
        id: "rp6-q4", domain: "2c", kind: "choice",
        prompt: "Which word best describes the Roman engineers' work?",
        options: ["Careless", "Well-planned", "Accidental", "Temporary"],
        correctIndex: 1,
        explanation: "Straight routes, layered stone trenches, and drainage ditches show careful planning.",
      },
    ],
  },
  (() => {
    const text =
      "Viking longships were masterpieces of medieval craftwork. Built from overlapping oak planks fastened with iron rivets, each sleek hull flexed easily over towering Atlantic waves. Because the keel sat remarkably shallow in the water, raiders could glide silently up narrow rivers and haul their vessel straight onto a sandy beach without needing a harbour.";
    return {
      id: "rp-7",
      year: 6 as const,
      title: "Viking Longships",
      genre: "Non-fiction" as const,
      category: "non_fiction" as const,
      text,
      questions: [
        {
          id: "rp7-q1", domain: "2a" as const, kind: "find_word" as const,
          prompt: "Find and tap the adjective describing the longship's smooth, streamlined shape.",
          correctTokenIndex: findWordTokenIndex(text, "sleek"), targetWord: "sleek",
          explanation: "'sleek' means smooth, slender, and designed to glide swiftly through water.",
        },
        {
          id: "rp7-q2", domain: "2b" as const, kind: "choice" as const,
          prompt: "What wood were the overlapping planks made from?",
          options: ["Pine", "Birch", "Oak", "Willow"],
          correctIndex: 2,
          explanation: "The passage describes 'overlapping oak planks fastened with iron rivets'.",
        },
        {
          id: "rp7-q3", domain: "2d" as const, kind: "choice" as const,
          prompt: "Why was a shallow keel such a clever advantage?",
          options: [
            "It made the sails turn bright red",
            "It let ships sail up narrow rivers and land directly on beaches",
            "It kept the crew warm during winter",
            "It stopped birds from landing on the mast",
          ],
          correctIndex: 1,
          explanation: "A shallow keel stopped the ship getting grounded in shallow rivers or sandy shores.",
        },
        {
          id: "rp7-q4", domain: "2c" as const, kind: "true_false" as const,
          prompt: "Mark each statement True or False.",
          statements: [
            { text: "Iron rivets held the oak planks together.", answer: true },
            { text: "Longships could only unload at large stone harbours.", answer: false },
            { text: "The hull could bend slightly over tall ocean waves.", answer: true },
          ],
          explanation: "They flexed over waves, used iron rivets, and landed right on beaches without harbours.",
        },
      ],
    };
  })(),
  (() => {
    const text =
      "High above Earth, astronauts aboard the International Space Station orbit our planet roughly once every 90 minutes, witnessing 16 dazzling sunrises each day. Without strong gravity, crumbs drift dangerously into equipment vents, so crews eat tortillas instead of flaky bread. At bedtime, tired explorers zip themselves into lightweight sleeping bags tethered firmly to the cabin wall so they never float away mid-dream.";
    return {
      id: "rp-8",
      year: 6 as const,
      title: "Life on the Space Station",
      genre: "Non-fiction" as const,
      category: "non_fiction" as const,
      text,
      questions: [
        {
          id: "rp8-q1", domain: "2a" as const, kind: "find_word" as const,
          prompt: "Find and tap the word meaning tied or fastened securely.",
          correctTokenIndex: findWordTokenIndex(text, "tethered"), targetWord: "tethered",
          explanation: "'tethered' means tied or clipped to something so it cannot drift away.",
        },
        {
          id: "rp8-q2", domain: "2b" as const, kind: "choice" as const,
          prompt: "How many sunrises do astronauts see every day?",
          options: ["One", "Six", "Twelve", "Sixteen"],
          correctIndex: 3,
          explanation: "Orbiting Earth every 90 minutes means witnessing '16 dazzling sunrises each day'.",
        },
        {
          id: "rp8-q3", domain: "2d" as const, kind: "choice" as const,
          prompt: "Why do astronauts choose tortillas instead of flaky bread?",
          options: [
            "Tortillas stay fresher for longer in cold weather",
            "Tortillas do not scatter loose crumbs that could float into machinery",
            "Bread is too heavy to lift on Earth",
            "Tortillas glow brightly in the dark",
          ],
          correctIndex: 1,
          explanation: "Loose crumbs drift into vents in microgravity, making non-crumbly tortillas safer.",
        },
        {
          id: "rp8-q4", domain: "2c" as const, kind: "true_false" as const,
          prompt: "Mark each statement True or False.",
          statements: [
            { text: "One orbit around Earth takes about 90 minutes.", answer: true },
            { text: "Astronauts sleep loosely on soft mattresses without straps.", answer: false },
            { text: "Sleeping bags are attached to the cabin wall.", answer: true },
          ],
          explanation: "Orbits take ~90 minutes and sleeping bags are tethered to the cabin wall.",
        },
      ],
    };
  })(),
];

export const READING_PASSAGES: ReadingPassage[] = [
  ...KS1_PASSAGES,
  ...LOWER_KS2_PASSAGES,
  ...UPPER_KS2_PASSAGES,
  ...ORIGINAL_PASSAGES,
  ...CLASSIC_PASSAGES,
];

export function getReadingPassagesForYear(year: PrimaryYear): ReadingPassage[] {
  return READING_PASSAGES.filter((p) => p.year === year);
}
