import { findWordTokenIndex, type ReadingPassage } from "./types";

function makePassage(
  cfg: Omit<ReadingPassage, "questions">,
  buildQuestions: (idx: (word: string) => number) => ReadingPassage["questions"]
): ReadingPassage {
  return {
    ...cfg,
    questions: buildQuestions((word) => findWordTokenIndex(cfg.text, word)),
  };
}

/**
 * Year 3 & Year 4 (Lower KS2) passages: 6 per year group (12 total).
 * Strictly UK Public Domain classics (author died <= 1955) or ancient tales,
 * plus 100% original SPLive passages aligned to lower KS2 curriculum topics.
 */
export const LOWER_KS2_PASSAGES: ReadingPassage[] = [
  // ===== YEAR 3 =====
  makePassage(
    {
      id: "y3-1",
      year: 3,
      title: "The Spider and the Fly",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Spider and the Fly",
      author: "Mary Howitt",
      yearPublished: 1829,
      text: "'Will you walk into my parlour?' said the Spider to the Fly. 'It is the prettiest little parlour that ever you did spy. The way into my parlour is up a winding stair, and I have many curious things to show when you are there.' 'Oh no, no,' said the little Fly, 'to ask me is in vain, for who goes up your winding stair can never come down again!'",
    },
    (idx) => [
      {
        id: "y3-1-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning twisting or curving like a spiral.",
        correctTokenIndex: idx("winding"), targetWord: "winding",
        explanation: "'winding' describes a path or staircase that twists and curves as it climbs.",
      },
      {
        id: "y3-1-q2", domain: "2b", kind: "choice",
        prompt: "How does the Fly reply to the Spider's invitation?",
        options: [
          "She flies straight up the stairs",
          "She refuses because visitors never return",
          "She invites the Spider outside instead",
          "She asks to bring a friend",
        ],
        correctIndex: 1,
        explanation: "The Fly says 'Oh no, no' because anyone going up never comes down again.",
      },
      {
        id: "y3-1-q3", domain: "2d", kind: "choice",
        prompt: "Why does the Spider call his parlour 'the prettiest' and promise 'curious things'?",
        options: [
          "He wants to sell the house",
          "He is trying to tempt and trick the Fly into a trap",
          "He is decorating for a party",
          "He loves showing visitors his garden",
        ],
        correctIndex: 1,
        explanation: "Flattering promises are used to lure the Fly onto the Spider's web.",
      },
      {
        id: "y3-1-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "The Spider invites the Fly into his parlour.", answer: true },
          { text: "The Fly agrees immediately at the end of this verse.", answer: false },
          { text: "The poem hints that the Spider's home is dangerous.", answer: true },
        ],
        explanation: "The Fly wisely knows anyone entering the winding stair does not escape.",
      },
    ]
  ),
  makePassage(
    {
      id: "y3-2",
      year: 3,
      title: "Rhodopis and the Rose-Red Slipper",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Ancient Tale of Rhodopis",
      author: "Traditional Ancient Egyptian Tale",
      text: "Long ago beside the sunlit Nile, Rhodopis rinsed her rosy slippers in the rippling shallows and laid them on the warm reeds to dry. Suddenly, a magnificent falcon swooped down from the sky, snatched one gleaming slipper in its talons, and soared south toward Memphis. There the royal bird dropped the tiny shoe straight onto the Pharaoh's lap while he sat holding court.",
    },
    (idx) => [
      {
        id: "y3-2-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning grand, splendid and impressive.",
        correctTokenIndex: idx("magnificent"), targetWord: "magnificent",
        explanation: "'magnificent' means remarkably impressive or splendid to look at.",
      },
      {
        id: "y3-2-q2", domain: "2b", kind: "choice",
        prompt: "Where did the falcon drop the slipper?",
        options: [
          "Into the River Nile",
          "Onto the Pharaoh's lap",
          "On top of a pyramid",
          "Inside a fishing boat",
        ],
        correctIndex: 1,
        explanation: "The falcon dropped the shoe 'straight onto the Pharaoh's lap'.",
      },
      {
        id: "y3-2-q3", domain: "2d", kind: "choice",
        prompt: "Why does the Pharaoh care about the sudden arrival of the slipper?",
        options: [
          "He believes the falcon brought him a special sign",
          "He needs a new pair of sandals for himself",
          "He collects lost shoes from the river",
          "He wants to chase the falcon away",
        ],
        correctIndex: 0,
        explanation: "In ancient Egypt the falcon symbolised Horus, so dropping a slipper on the Pharaoh seemed fateful.",
      },
      {
        id: "y3-2-q4", domain: "2e", kind: "choice",
        prompt: "What will the Pharaoh most likely do next?",
        options: [
          "Throw the slipper back into the Nile",
          "Send messengers across Egypt to find whose foot fits the slipper",
          "Sell the slipper at the market",
          "Ignore it and go fishing",
        ],
        correctIndex: 1,
        explanation: "Just like later Cinderella tales, the Pharaoh searches the kingdom for the slipper's owner.",
      },
    ]
  ),
  makePassage(
    {
      id: "y3-3",
      year: 3,
      title: "Boudicca's Rebellion",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "In AD 60, Queen Boudicca of the Iceni tribe refused to bow to Roman rule. Fierce and determined, she united neighbouring Celtic tribes across eastern Britain to fight back against unfair taxes and stolen land. Standing tall inside a wooden chariot, her red hair streaming behind her, Boudicca led a vast army that burned Colchester and Londinium before Roman legions finally defeated her.",
    },
    (idx) => [
      {
        id: "y3-3-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning joined together as one team or group.",
        correctTokenIndex: idx("united"), targetWord: "united",
        explanation: "'united' means brought separate groups together to act as one.",
      },
      {
        id: "y3-3-q2", domain: "2b", kind: "choice",
        prompt: "Which tribe was Queen Boudicca the leader of?",
        options: ["The Vikings", "The Iceni", "The Saxons", "The Spartans"],
        correctIndex: 1,
        explanation: "She was 'Queen Boudicca of the Iceni tribe'.",
      },
      {
        id: "y3-3-q3", domain: "2d", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "Boudicca fought against Roman rule in AD 60.", answer: true },
          { text: "She rode into battle on a stone ship.", answer: false },
          { text: "Unfair taxes and lost land helped spark the rebellion.", answer: true },
        ],
        explanation: "She fought from a wooden chariot in AD 60 against Roman taxes and stolen land.",
      },
      {
        id: "y3-3-q4", domain: "2c", kind: "choice",
        prompt: "Which summary best matches this passage?",
        options: [
          "How Roman emperors built bathhouses",
          "How Queen Boudicca led British tribes in a rebellion against Rome",
          "How Celtic weavers dyed woollen cloaks",
          "How London was founded by sailors",
        ],
        correctIndex: 1,
        explanation: "The passage explains why Boudicca united tribes and fought Roman rule.",
      },
    ]
  ),
  makePassage(
    {
      id: "y3-4",
      year: 3,
      title: "Life in the Stone Age",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "Long before metal tools existed, early people shaped sharp axes and arrowheads by chipping lumps of brittle flint. Early hunter-gatherers followed migrating herds of deer and collected wild berries and nuts. Thousands of years later, Neolithic farmers settled permanently in stone villages such as Skara Brae in Orkney, where thick walls sheltered families from howling sea winds.",
    },
    (idx) => [
      {
        id: "y3-4-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning moving from place to place with the seasons.",
        correctTokenIndex: idx("migrating"), targetWord: "migrating",
        explanation: "'migrating' describes animals or people travelling seasonally in search of food or warmth.",
      },
      {
        id: "y3-4-q2", domain: "2b", kind: "choice",
        prompt: "What stone did early people chip to make sharp tools?",
        options: ["Chalk", "Marble", "Flint", "Sandstone"],
        correctIndex: 2,
        explanation: "Early people chipped 'lumps of brittle flint' for axes and arrowheads.",
      },
      {
        id: "y3-4-q3", domain: "2d", kind: "choice",
        prompt: "Why were Skara Brae's stone walls built so thick?",
        options: [
          "To keep strong sea winds and storms out",
          "To hide treasure from pirates",
          "To make the houses taller than trees",
          "To paint colourful pictures on them",
        ],
        correctIndex: 0,
        explanation: "Thick stone walls sheltered families from the 'howling sea winds' in Orkney.",
      },
      {
        id: "y3-4-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "Stone Age tools were hammered out of steel.", answer: false },
          { text: "Hunter-gatherers followed herds and picked wild food.", answer: true },
          { text: "Neolithic farmers stayed in settled villages.", answer: true },
        ],
        explanation: "Metal came later; early hunters moved with herds before Neolithic farmers settled at places like Skara Brae.",
      },
    ]
  ),
  makePassage(
    {
      id: "y3-5",
      year: 3,
      title: "The Cave Painter's Torch",
      genre: "Fiction",
      category: "fiction",
      text: "Crouching beside the flickering hearth, Tara ground chunks of red ochre into fine powder inside a hollowed pebble. She dipped a frayed twig into the paste and held her smoking pine torch high against the damp limestone wall. Slowly, curving tusks and shaggy woollen shoulders emerged from the shadows, making the painted mammoth look ready to stampede across the rock.",
    },
    (idx) => [
      {
        id: "y3-5-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning appeared gradually out of the darkness.",
        correctTokenIndex: idx("emerged"), targetWord: "emerged",
        explanation: "'emerged' means came into view or stood out clearly from the shadows.",
      },
      {
        id: "y3-5-q2", domain: "2b", kind: "choice",
        prompt: "What did Tara use to paint onto the cave wall?",
        options: ["A metal fork", "A frayed twig", "A glass brush", "A plastic sponge"],
        correctIndex: 1,
        explanation: "She 'dipped a frayed twig into the paste' to paint the mammoth.",
      },
      {
        id: "y3-5-q3", domain: "2d", kind: "choice",
        prompt: "What makes the painted mammoth feel alive in the torchlight?",
        options: [
          "The flickering torch and curving shapes make it seem ready to stampede",
          "The wall began to crack open",
          "A real mammoth walked through the door",
          "Tara drew bright traffic lights beside it",
        ],
        correctIndex: 0,
        explanation: "Shifting light and bold shapes give the painting a sense of powerful movement.",
      },
      {
        id: "y3-5-q4", domain: "2e", kind: "choice",
        prompt: "What might happen when Tara's tribe gathers in the cave that night?",
        options: [
          "They will gather round the fire to admire the painting and share stories",
          "They will turn on electric lamps",
          "They will pack the mammoth in a suitcase",
          "They will paint the outside sky",
        ],
        correctIndex: 0,
        explanation: "By firelight, cave paintings helped families share stories and remember hunts.",
      },
    ]
  ),
  makePassage(
    {
      id: "y3-6",
      year: 3,
      title: "The Sprouting Oak",
      genre: "Fiction",
      category: "fiction",
      text: "After a heavy autumn storm, a cracked copper-brown acorn rolled straight into the middle of Sam's vegetable patch. Next morning, tiny silver-veined leaves burst from the soil, humming softly like a swarm of bees. By dusk, slender branches arched gracefully over the garden fence, shielding shivering robins beneath a canopy that sparkled even without sunlight.",
    },
    (idx) => [
      {
        id: "y3-6-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning thin and narrow.",
        correctTokenIndex: idx("slender"), targetWord: "slender",
        explanation: "'slender' describes something slim, thin and graceful in shape.",
      },
      {
        id: "y3-6-q2", domain: "2b", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "The acorn rolled into the patch after an autumn storm.", answer: true },
          { text: "The leaves sounded silent like falling dust.", answer: false },
          { text: "Robins sheltered beneath the new branches.", answer: true },
        ],
        explanation: "The leaves hummed softly like bees, and shivering robins sheltered below.",
      },
      {
        id: "y3-6-q3", domain: "2d", kind: "choice",
        prompt: "How do we know this oak tree is magical?",
        options: [
          "It grows into a tall humming tree in a single day and sparkles in the dark",
          "It has wooden roots under the soil",
          "It sits inside a vegetable patch",
          "Autumn storms happen every year",
        ],
        correctIndex: 0,
        explanation: "Real oaks take decades to grow, never sprouting glowing canopies overnight.",
      },
      {
        id: "y3-6-q4", domain: "2c", kind: "choice",
        prompt: "Which word best sums up the mood of this story?",
        options: ["Scary", "Wonderful and mysterious", "Angry", "Noisy and rushed"],
        correctIndex: 1,
        explanation: "Silver-veined leaves, soft humming and sparkling shade create gentle wonder.",
      },
    ]
  ),

  // ===== YEAR 4 =====
  makePassage(
    {
      id: "y4-1",
      year: 4,
      title: "The Elephant's Child",
      genre: "Fiction",
      category: "classic",
      bookTitle: "Just So Stories",
      author: "Rudyard Kipling",
      yearPublished: 1902,
      text: "In the high and far-off times, the Elephant had no trunk, only a blackish, bulgy nose as big as a boot. One young Elephant's Child was bursting with insatiable curiosity, asking endless questions until he wondered what the Crocodile ate for dinner. Determined to discover the answer, he marched bravely southwards toward the great grey-green, greasy Limpopo River carrying melons and bananas.",
    },
    (idx) => [
      {
        id: "y4-1-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning impossible to satisfy.",
        correctTokenIndex: idx("insatiable"), targetWord: "insatiable",
        explanation: "'insatiable' describes a desire or curiosity that can never be fully satisfied.",
      },
      {
        id: "y4-1-q2", domain: "2b", kind: "choice",
        prompt: "What food did the Elephant's Child carry on his journey?",
        options: ["Apples and pears", "Melons and bananas", "Nuts and honey", "Bread and cheese"],
        correctIndex: 1,
        explanation: "He marched southwards 'carrying melons and bananas'.",
      },
      {
        id: "y4-1-q3", domain: "2d", kind: "choice",
        prompt: "Why does Kipling compare the young elephant's nose to a boot?",
        options: [
          "To prove elephants wore shoes",
          "To help readers picture how short, thick and lumpy it was",
          "To show it smelled of leather",
          "To explain why he tripped over it",
        ],
        correctIndex: 1,
        explanation: "The simile instantly contrasts a short stubby nose with today's long trunk.",
      },
      {
        id: "y4-1-q4", domain: "2e", kind: "choice",
        prompt: "What danger might the young elephant face at the Limpopo River?",
        options: [
          "Meeting a hungry Crocodile who tries to snap at his nose",
          "Getting stuck in a traffic jam",
          "Losing his train ticket",
          "Freezing in deep winter snow",
        ],
        correctIndex: 0,
        explanation: "Asking a Crocodile what it eats for dinner puts the curious elephant right in harm's way!",
      },
    ]
  ),
  makePassage(
    {
      id: "y4-2",
      year: 4,
      title: "Pinocchio's Wooden Nose",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Adventures of Pinocchio",
      author: "Carlo Collodi",
      yearPublished: 1883,
      text: "The moment old Geppetto finished carving the wooden nose, it began to sprout longer right before his astonished eyes. As soon as Pinocchio opened his eyes, he playfully snatched the carpenter's yellow wig and bolted straight out of the workshop door. Yet whenever the mischievous puppet later invented a fib to escape trouble, his nose stretched several inches further across the room.",
    },
    (idx) => [
      {
        id: "y4-2-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning ran away very suddenly and fast.",
        correctTokenIndex: idx("bolted"), targetWord: "bolted",
        explanation: "'bolted' means dashed off suddenly at top speed.",
      },
      {
        id: "y4-2-q2", domain: "2b", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "Geppetto carved Pinocchio out of wood.", answer: true },
          { text: "Pinocchio politely returned Geppetto's brown wig.", answer: false },
          { text: "Pinocchio's nose grew longer when he told fibs.", answer: true },
        ],
        explanation: "He snatched Geppetto's yellow wig and bolted, and lies made his nose stretch longer.",
      },
      {
        id: "y4-2-q3", domain: "2d", kind: "choice",
        prompt: "What does snatching the wig tell us about Pinocchio's behaviour?",
        options: [
          "He is shy and quiet",
          "He is cheeky, impulsive and loves teasing",
          "He is trying to tidy the workshop",
          "He is frightened of wood",
        ],
        correctIndex: 1,
        explanation: "Grabbing a carpenter's wig and running off shows cheeky, playful mischief.",
      },
      {
        id: "y4-2-q4", domain: "2c", kind: "choice",
        prompt: "What lesson does Pinocchio's growing nose teach readers?",
        options: [
          "Always wear a hat indoors",
          "Telling lies is easy for everyone to spot",
          "Carpenters work too slowly",
          "Never open workshop doors",
        ],
        correctIndex: 1,
        explanation: "A nose stretching across the room makes every lie impossible to hide.",
      },
    ]
  ),
  makePassage(
    {
      id: "y4-3",
      year: 4,
      title: "Heidi on the Mountain",
      genre: "Fiction",
      category: "classic",
      bookTitle: "Heidi",
      author: "Johanna Spyri",
      yearPublished: 1881,
      text: "High above the winding valley path stood Grandfather's weathered timber hut, sheltered by three towering fir trees whose branches hummed softly whenever the mountain wind swept down. Stepping out onto the sun-drenched pasture, Heidi gazed in wonder at jagged snow-capped peaks glowing rose-pink against the morning sky. A fragrant carpet of golden alpine flowers rippled brightly around her bare feet.",
    },
    (idx) => [
      {
        id: "y4-3-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning pleasantly sweet-smelling.",
        correctTokenIndex: idx("fragrant"), targetWord: "fragrant",
        explanation: "'fragrant' describes a fresh, pleasant scent like wildflowers.",
      },
      {
        id: "y4-3-q2", domain: "2b", kind: "choice",
        prompt: "How many fir trees sheltered Grandfather's hut?",
        options: ["Two", "Three", "Five", "Ten"],
        correctIndex: 1,
        explanation: "The hut was 'sheltered by three towering fir trees'.",
      },
      {
        id: "y4-3-q3", domain: "2d", kind: "choice",
        prompt: "How does Heidi feel about living on the mountain?",
        options: [
          "Lonely and frightened",
          "Delighted and full of wonder",
          "Bored and impatient",
          "Angry with the wind",
        ],
        correctIndex: 1,
        explanation: "She 'gazed in wonder' at glowing peaks, hummed fir trees and sunlit flowers.",
      },
      {
        id: "y4-3-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "Grandfather's hut was built from weathered wood.", answer: true },
          { text: "The mountain peaks looked completely grey and gloomy.", answer: false },
          { text: "Wildflowers grew around Heidi's feet.", answer: true },
        ],
        explanation: "The peaks glowed rose-pink in the morning sun above golden alpine flowers.",
      },
    ]
  ),
  makePassage(
    {
      id: "y4-4",
      year: 4,
      title: "Layers of the Amazon Rainforest",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "Scientists divide the Amazon rainforest into four distinct layers stacked like a giant living apartment block. Giant kapok trees pierce the emergent layer above the clouds, welcoming eagles and butterflies. Beneath lies the dense canopy, where woven branches catch most rainfall and sunlight. Further down, the shaded understorey stays humid and dim, while only decomposers and fungi thrive across the dark forest floor.",
    },
    (idx) => [
      {
        id: "y4-4-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning clearly separate and different.",
        correctTokenIndex: idx("distinct"), targetWord: "distinct",
        explanation: "'distinct' means easy to tell apart from the others.",
      },
      {
        id: "y4-4-q2", domain: "2b", kind: "choice",
        prompt: "Which layer catches most of the rainforest's rainfall and sunlight?",
        options: ["The forest floor", "The understorey", "The canopy", "The underground roots"],
        correctIndex: 2,
        explanation: "The 'dense canopy' uses woven branches to catch most rain and sunlight.",
      },
      {
        id: "y4-4-q3", domain: "2d", kind: "choice",
        prompt: "Why is the forest floor so dark?",
        options: [
          "The dense layers above block almost all sunlight",
          "It never stops snowing there",
          "It sits deep underground",
          "Fungi absorb every ray of light",
        ],
        correctIndex: 0,
        explanation: "Because the canopy traps sunlight high overhead, very little reaches the floor below.",
      },
      {
        id: "y4-4-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "Kapok trees grow into the top emergent layer.", answer: true },
          { text: "The forest floor is bright and sunny all day.", answer: false },
          { text: "The Amazon is compared to a living apartment block.", answer: true },
        ],
        explanation: "Four stacked layers act like floors of a tall building, leaving the bottom dark and damp.",
      },
    ]
  ),
  makePassage(
    {
      id: "y4-5",
      year: 4,
      title: "Journey of a River",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "Every great river begins as a tiny trickle high in misty uplands called its source. Racing rapidly downhill, young streams carve narrow V-shaped valleys over jagged rocks. Lower down on flatter plains, smaller tributaries feed extra water into the widening channel, creating sweeping loops called meanders. At last, the sluggish river spreads into a salty tidal estuary and merges with the open sea.",
    },
    (idx) => [
      {
        id: "y4-5-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning moving slowly and lazily.",
        correctTokenIndex: idx("sluggish"), targetWord: "sluggish",
        explanation: "'sluggish' describes something moving very slowly, with little energy.",
      },
      {
        id: "y4-5-q2", domain: "2b", kind: "choice",
        prompt: "What are the smaller streams that join a main river called?",
        options: ["Sources", "Tributaries", "Estuaries", "Peaks"],
        correctIndex: 1,
        explanation: "Smaller 'tributaries feed extra water into the widening channel'.",
      },
      {
        id: "y4-5-q3", domain: "2c", kind: "choice",
        prompt: "Which order correctly tracks a river from start to finish?",
        options: [
          "Estuary, meander, source",
          "Source, meander, estuary",
          "Meander, source, sea",
          "Tributary, sea, source",
        ],
        correctIndex: 1,
        explanation: "It starts at the source, loops in meanders across plains, and meets the sea at an estuary.",
      },
      {
        id: "y4-5-q4", domain: "2d", kind: "choice",
        prompt: "Why does the river slow down on flatter plains?",
        options: [
          "The land is no longer steep, so gravity pulls it downhill less sharply",
          "Fish swim against the current",
          "There is less water near the sea",
          "Rocks disappear entirely",
        ],
        correctIndex: 0,
        explanation: "Steep hills speed water up; flat plains make rivers wind gently and slow down.",
      },
    ]
  ),
  makePassage(
    {
      id: "y4-6",
      year: 4,
      title: "The Anglo-Saxon Boatmaker",
      genre: "Fiction",
      category: "fiction",
      text: "The frosty estuary smelled sharply of wet pine resin and woodsmoke. Carefully, apprentice Wulfric hammered sturdy iron nails through curved oak planks until the boat's narrow hull felt seamless. His master ran a calloused thumb along the rim and nodded approvingly. Before spring tides returned, this nimble vessel would glide cleanly between marshy reed beds carrying salt, woven cloth and honey.",
    },
    (idx) => [
      {
        id: "y4-6-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning quick, light and easy to steer.",
        correctTokenIndex: idx("nimble"), targetWord: "nimble",
        explanation: "'nimble' means agile, light and quick to turn.",
      },
      {
        id: "y4-6-q2", domain: "2b", kind: "choice",
        prompt: "What three goods would the boat carry across the estuary?",
        options: [
          "Gold, silk and spice",
          "Salt, woven cloth and honey",
          "Coal, bricks and glass",
          "Timber, iron and stone",
        ],
        correctIndex: 1,
        explanation: "The vessel would carry 'salt, woven cloth and honey'.",
      },
      {
        id: "y4-6-q3", domain: "2d", kind: "choice",
        prompt: "How did the master feel about Wulfric's craftsmanship?",
        options: [
          "He was pleased and proud of the tidy work",
          "He wanted Wulfric to start all over again",
          "He was upset about the weather",
          "He felt bored by wooden boats",
        ],
        correctIndex: 0,
        explanation: "He checked the rim carefully and 'nodded approvingly'.",
      },
      {
        id: "y4-6-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "The boat's hull was built from curved oak planks.", answer: true },
          { text: "Wulfric fastened the planks with golden screws.", answer: false },
          { text: "The air smelled of pine resin and woodsmoke.", answer: true },
        ],
        explanation: "Wulfric used iron nails on oak planks beside a frosty estuary smelling of resin and smoke.",
      },
    ]
  ),
];
