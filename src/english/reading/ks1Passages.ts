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
 * Year 1 & Year 2 (KS1) passages: 6 per year group (12 total).
 * All classics are UK Public Domain (author died <= 1955) or traditional tales;
 * themed passages are 100% original SPLive texts matching primary curriculum topics.
 */
export const KS1_PASSAGES: ReadingPassage[] = [
  // ===== YEAR 1 =====
  makePassage(
    {
      id: "y1-1",
      year: 1,
      title: "Mr McGregor's Garden",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Tale of Peter Rabbit",
      author: "Beatrix Potter",
      yearPublished: 1902,
      text: "Naughty Peter squeezed right under the wooden gate and ran into Mr McGregor's garden. First he nibbled some lettuce, and then he munched crisp red radishes. Suddenly, round the end of a cucumber frame, Peter spotted Mr McGregor himself! The angry farmer waved his rake and shouted loudly.",
    },
    (idx) => [
      {
        id: "y1-1-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means took tiny bites.",
        correctTokenIndex: idx("nibbled"), targetWord: "nibbled",
        explanation: "'nibbled' means took small, quick bites of food.",
      },
      {
        id: "y1-1-q2", domain: "2b", kind: "choice",
        prompt: "How did Peter get into the garden?",
        options: ["He jumped over the wall", "He squeezed under the gate", "He flew over the fence", "He knocked on the door"],
        correctIndex: 1,
        explanation: "The story says Peter 'squeezed right under the wooden gate'.",
      },
      {
        id: "y1-1-q3", domain: "2d", kind: "choice",
        prompt: "How did Mr McGregor feel when he saw Peter?",
        options: ["Happy to share", "Sleepy and calm", "Angry", "Shy"],
        correctIndex: 2,
        explanation: "He was called 'the angry farmer' and waved his rake while shouting.",
      },
      {
        id: "y1-1-q4", domain: "2e", kind: "choice",
        prompt: "What will Peter probably do next?",
        options: [
          "Stay to eat more radishes",
          "Run away fast to hide",
          "Help water the plants",
          "Take a nap on the grass",
        ],
        correctIndex: 1,
        explanation: "With an angry farmer chasing him, Peter will run off to hide quickly.",
      },
    ]
  ),
  makePassage(
    {
      id: "y1-2",
      year: 1,
      title: "Run, Run, As Fast As You Can!",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Gingerbread Man",
      author: "Traditional Folk Tale",
      yearPublished: 1875,
      text: "The little gingerbread man jumped straight out of the warm oven and dashed down the lane. He ran past the baker, a brown cow and a speedy horse, laughing loudly. Soon he reached a wide, rushing river and had to stop on the grassy bank with nowhere left to go.",
    },
    (idx) => [
      {
        id: "y1-2-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means fast.",
        correctTokenIndex: idx("speedy"), targetWord: "speedy",
        explanation: "'speedy' means able to move very quickly.",
      },
      {
        id: "y1-2-q2", domain: "2b", kind: "true_false",
        prompt: "Mark each sentence True or False.",
        statements: [
          { text: "The gingerbread man jumped out of an oven.", answer: true },
          { text: "He ran past a lion and a tiger.", answer: false },
          { text: "He stopped when he reached a river.", answer: true },
        ],
        explanation: "He jumped from the oven, passed the baker, cow and horse, and stopped at the river.",
      },
      {
        id: "y1-2-q3", domain: "2c", kind: "choice",
        prompt: "Who did the gingerbread man run past first?",
        options: ["The horse", "The cow", "The baker", "The fish"],
        correctIndex: 2,
        explanation: "The list says he ran past 'the baker, a brown cow and a speedy horse'.",
      },
      {
        id: "y1-2-q4", domain: "2d", kind: "choice",
        prompt: "Why did the gingerbread man have to stop at the river?",
        options: [
          "He wanted to swim",
          "He did not want to get soggy and melt in the water",
          "He fell asleep",
          "He dropped his hat",
        ],
        correctIndex: 1,
        explanation: "A biscuit would turn soft and fall apart in a wide, rushing river.",
      },
    ]
  ),
  makePassage(
    {
      id: "y1-3",
      year: 1,
      title: "Who Will Help Me?",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Little Red Hen",
      author: "Traditional Folk Tale",
      yearPublished: 1874,
      text: "One sunny morning, the little red hen found some golden grains of wheat. She asked the duck, the cat and the sleepy pig to help plant them, but each lazy friend said no. So the busy hen planted, cut and baked the yummy bread all by herself.",
    },
    (idx) => [
      {
        id: "y1-3-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means not wanting to work.",
        correctTokenIndex: idx("lazy"), targetWord: "lazy",
        explanation: "'lazy' describes someone who avoids doing work or helping out.",
      },
      {
        id: "y1-3-q2", domain: "2b", kind: "choice",
        prompt: "What did the little red hen find?",
        options: ["A red apple", "Grains of wheat", "A bowl of milk", "A shiny coin"],
        correctIndex: 1,
        explanation: "The story begins with her finding 'some golden grains of wheat'.",
      },
      {
        id: "y1-3-q3", domain: "2d", kind: "choice",
        prompt: "What did the hen do when her friends said no?",
        options: [
          "She threw the wheat away",
          "She cried all day",
          "She worked hard and did it herself",
          "She went back to bed",
        ],
        correctIndex: 2,
        explanation: "She planted, cut and baked the bread 'all by herself'.",
      },
      {
        id: "y1-3-q4", domain: "2e", kind: "choice",
        prompt: "What will the duck, cat and pig probably say when they smell the warm bread?",
        options: [
          "Can we eat some please?",
          "We do not like bread",
          "Let us plant more wheat",
          "Go away little hen",
        ],
        correctIndex: 0,
        explanation: "Even though they did not help, they will probably want to taste the yummy bread!",
      },
    ]
  ),
  makePassage(
    {
      id: "y1-4",
      year: 1,
      title: "Pulling the Giant Turnip",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Enormous Turnip",
      author: "Traditional Folk Tale",
      yearPublished: 1863,
      text: "Deep in the garden soil grew a huge turnip. The old man pulled and tugged, yet it would not move. Next came his wife, a girl, a dog and a cat, all holding tight. At last, one tiny mouse joined the line and, with a pop, the turnip flew out!",
    },
    (idx) => [
      {
        id: "y1-4-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means very big.",
        correctTokenIndex: idx("huge"), targetWord: "huge",
        explanation: "'huge' means very, very big or enormous.",
      },
      {
        id: "y1-4-q2", domain: "2b", kind: "choice",
        prompt: "Who was the last helper to join the line?",
        options: ["A cat", "A dog", "A tiny mouse", "A big horse"],
        correctIndex: 2,
        explanation: "'At last, one tiny mouse joined the line'.",
      },
      {
        id: "y1-4-q3", domain: "2c", kind: "true_false",
        prompt: "Mark each sentence True or False.",
        statements: [
          { text: "The old man pulled the turnip out on his own.", answer: false },
          { text: "A girl helped pull after the wife.", answer: true },
          { text: "Working together helped them pull the turnip out.", answer: true },
        ],
        explanation: "Everyone lined up behind the old man until the tiny mouse helped finish the job.",
      },
      {
        id: "y1-4-q4", domain: "2d", kind: "choice",
        prompt: "What does this story teach us?",
        options: [
          "Never grow turnips",
          "Even the smallest helper makes a difference",
          "Cats cannot pull vegetables",
          "Stay inside when it is sunny",
        ],
        correctIndex: 1,
        explanation: "The tiny mouse gave the final tug that made the whole team succeed.",
      },
    ]
  ),
  makePassage(
    {
      id: "y1-5",
      year: 1,
      title: "A Day in London",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "London is the busy capital city of England. Tall red double-decker buses rumble past big parks and grand palaces. Visitors love listening to Big Ben chime on the hour and riding bright boats along the wide River Thames. At night, twinkling lights glow all along the bridges.",
    },
    (idx) => [
      {
        id: "y1-5-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means shining with little sparks of light.",
        correctTokenIndex: idx("twinkling"), targetWord: "twinkling",
        explanation: "'twinkling' describes lights that sparkle brightly on and off.",
      },
      {
        id: "y1-5-q2", domain: "2b", kind: "choice",
        prompt: "What colour are the tall double-decker buses in London?",
        options: ["Blue", "Green", "Red", "Yellow"],
        correctIndex: 2,
        explanation: "The fact file describes 'tall red double-decker buses'.",
      },
      {
        id: "y1-5-q3", domain: "2b", kind: "true_false",
        prompt: "Mark each sentence True or False.",
        statements: [
          { text: "London is the capital city of England.", answer: true },
          { text: "Boats ride along the River Thames.", answer: true },
          { text: "The bridges stay completely dark at night.", answer: false },
        ],
        explanation: "Twinkling lights glow along the bridges at night.",
      },
      {
        id: "y1-5-q4", domain: "2c", kind: "choice",
        prompt: "What is this fact file mostly about?",
        options: [
          "How to drive a bus",
          "Things to see and hear in London",
          "Animals that live in rivers",
          "Why clocks chime loudly",
        ],
        correctIndex: 1,
        explanation: "It introduces buses, parks, palaces, Big Ben and river boats in London.",
      },
    ]
  ),
  makePassage(
    {
      id: "y1-6",
      year: 1,
      title: "Barnaby the Brave Mouse",
      genre: "Fiction",
      category: "fiction",
      text: "Barnaby was a cheerful little mouse who lived beneath a mossy oak tree. One breezy afternoon, he heard a tiny sniffle inside the tall ferns. A small hedgehog had lost its way home! Barnaby shared two sweet blackberries and led his new friend safely back to its cosy nest.",
    },
    (idx) => [
      {
        id: "y1-6-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means happy and smiling.",
        correctTokenIndex: idx("cheerful"), targetWord: "cheerful",
        explanation: "'cheerful' means feeling happy, bright and friendly.",
      },
      {
        id: "y1-6-q2", domain: "2b", kind: "choice",
        prompt: "What fruit did Barnaby share with the hedgehog?",
        options: ["Apples", "Blackberries", "Pears", "Plums"],
        correctIndex: 1,
        explanation: "Barnaby shared 'two sweet blackberries'.",
      },
      {
        id: "y1-6-q3", domain: "2d", kind: "choice",
        prompt: "Why was the hedgehog sniffling?",
        options: [
          "It had lost its way home",
          "It did not like blackberries",
          "It wanted to climb the oak tree",
          "It was playing hide and seek",
        ],
        correctIndex: 0,
        explanation: "The story tells us the small hedgehog 'had lost its way home'.",
      },
      {
        id: "y1-6-q4", domain: "2d", kind: "choice",
        prompt: "Which word best describes Barnaby?",
        options: ["Cross", "Kind", "Noisy", "Mean"],
        correctIndex: 1,
        explanation: "Sharing his food and walking his friend home shows Barnaby is very kind.",
      },
    ]
  ),

  // ===== YEAR 2 =====
  makePassage(
    {
      id: "y2-1",
      year: 2,
      title: "Climbing the Beanstalk",
      genre: "Fiction",
      category: "classic",
      bookTitle: "Jack and the Beanstalk",
      author: "Joseph Jacobs",
      yearPublished: 1890,
      text: "When Jack opened his bedroom curtains at sunrise, he gasped in amazement. The magic beans his mother had tossed outside had sprouted overnight into a towering green beanstalk! Its thick twisting leaves climbed straight through the fluffy white clouds. Without waiting a second, brave Jack grabbed the sturdy stem and began to climb.",
    },
    (idx) => [
      {
        id: "y2-1-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means strong and firm.",
        correctTokenIndex: idx("sturdy"), targetWord: "sturdy",
        explanation: "'sturdy' means strong and solid enough to hold Jack as he climbed.",
      },
      {
        id: "y2-1-q2", domain: "2b", kind: "choice",
        prompt: "When did the beanstalk grow?",
        options: ["In winter", "Overnight", "In a week", "At lunchtime"],
        correctIndex: 1,
        explanation: "The magic beans 'had sprouted overnight' before sunrise.",
      },
      {
        id: "y2-1-q3", domain: "2d", kind: "choice",
        prompt: "How did Jack feel when he first looked out of his window?",
        options: ["Bored", "Amazed and curious", "Cross with his mother", "Ready to sleep"],
        correctIndex: 1,
        explanation: "He 'gasped in amazement' and started climbing right away.",
      },
      {
        id: "y2-1-q4", domain: "2e", kind: "choice",
        prompt: "What is Jack most likely to find above the clouds?",
        options: [
          "A tiny puddle of mud",
          "A huge sky castle or strange new land",
          "A normal village shop",
          "His bedroom desk",
        ],
        correctIndex: 1,
        explanation: "Magic beanstalks in traditional tales lead up to a surprising giant world in the clouds.",
      },
    ]
  ),
  makePassage(
    {
      id: "y2-2",
      year: 2,
      title: "The Magic Lamp",
      genre: "Fiction",
      category: "classic",
      bookTitle: "Aladdin and the Wonderful Lamp",
      author: "Andrew Lang",
      yearPublished: 1889,
      text: "Deep inside the secret cave, shimmering rubies and emeralds sparkled on every tree branch. Aladdin picked up a dusty old brass lamp lying on a flat stone shelf. Curious to see it shine, he gently rubbed the side with his sleeve. At once, a swirling cloud of smoke rose up and a mighty genie bowed before him.",
    },
    (idx) => [
      {
        id: "y2-2-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means very strong and powerful.",
        correctTokenIndex: idx("mighty"), targetWord: "mighty",
        explanation: "'mighty' describes someone huge, grand and very powerful.",
      },
      {
        id: "y2-2-q2", domain: "2b", kind: "choice",
        prompt: "What was the old lamp made of?",
        options: ["Silver", "Brass", "Glass", "Wood"],
        correctIndex: 1,
        explanation: "Aladdin picked up 'a dusty old brass lamp'.",
      },
      {
        id: "y2-2-q3", domain: "2c", kind: "true_false",
        prompt: "Mark each sentence True or False.",
        statements: [
          { text: "Jewels sparkled on the cave trees.", answer: true },
          { text: "Aladdin dropped the lamp into a river.", answer: false },
          { text: "Smoke appeared when Aladdin rubbed the lamp.", answer: true },
        ],
        explanation: "Rubbing the dusty brass lamp summoned a swirling cloud of smoke and the genie.",
      },
      {
        id: "y2-2-q4", domain: "2d", kind: "choice",
        prompt: "Why did Aladdin rub the lamp?",
        options: [
          "He wanted to clean it so it would shine",
          "He knew a genie was sleeping inside",
          "His hands were cold",
          "He wanted to break it open",
        ],
        correctIndex: 0,
        explanation: "He rubbed it with his sleeve simply because he was 'curious to see it shine'.",
      },
    ]
  ),
  makePassage(
    {
      id: "y2-3",
      year: 2,
      title: "The Pea-Green Boat",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Owl and the Pussy-Cat",
      author: "Edward Lear",
      yearPublished: 1871,
      text: "The Owl and the Pussy-cat went to sea in a beautiful pea-green boat. They took some honey, and plenty of money, wrapped up in a five-pound note. The Owl looked up to the stars above, and sang to a small guitar, 'O lovely Pussy! O Pussy, my love, what a beautiful Pussy you are!'",
    },
    (idx) => [
      {
        id: "y2-3-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means more than enough or lots of.",
        correctTokenIndex: idx("plenty"), targetWord: "plenty",
        explanation: "'plenty' means a large, generous amount of something.",
      },
      {
        id: "y2-3-q2", domain: "2b", kind: "choice",
        prompt: "What instrument did the Owl play?",
        options: ["A drum", "A piano", "A small guitar", "A trumpet"],
        correctIndex: 2,
        explanation: "The poem says the Owl 'sang to a small guitar'.",
      },
      {
        id: "y2-3-q3", domain: "2b", kind: "true_false",
        prompt: "Mark each sentence True or False.",
        statements: [
          { text: "Their boat was bright pea-green.", answer: true },
          { text: "They packed jars of jam for the trip.", answer: false },
          { text: "The Owl sang while looking up at the stars.", answer: true },
        ],
        explanation: "They took honey and money (not jam) in a pea-green boat, and the Owl sang under the stars.",
      },
      {
        id: "y2-3-q4", domain: "2d", kind: "choice",
        prompt: "What makes this poem feel cheerful and silly?",
        options: [
          "The sea is stormy and dark",
          "Animals sail away with honey, money and a guitar",
          "Everyone forgets where they are going",
          "The boat sinks immediately",
        ],
        correctIndex: 1,
        explanation: "Edward Lear's playful nonsense poem pairs talking animals with a guitar and a five-pound note.",
      },
    ]
  ),
  makePassage(
    {
      id: "y2-4",
      year: 2,
      title: "Amazing Nocturnal Owls",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "Most owls are nocturnal hunters, which means they wake up at dusk and sleep during the bright day. Their soft, fringed feathers hush the air so they glide silently over meadows without alerting field mice. Huge round eyes help owls spot tiny movements in dim moonlight, and sharp ears pinpoint sounds beneath thick grass.",
    },
    (idx) => [
      {
        id: "y2-4-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means active at night.",
        correctTokenIndex: idx("nocturnal"), targetWord: "nocturnal",
        explanation: "'nocturnal' animals sleep in the daytime and wake up at night.",
      },
      {
        id: "y2-4-q2", domain: "2b", kind: "choice",
        prompt: "What helps owls fly so quietly?",
        options: ["Loud chirping", "Soft, fringed feathers", "Heavy tail bones", "Bright white stripes"],
        correctIndex: 1,
        explanation: "Their 'soft, fringed feathers hush the air so they glide silently'.",
      },
      {
        id: "y2-4-q3", domain: "2d", kind: "choice",
        prompt: "Why is flying silently useful for an owl?",
        options: [
          "So it does not wake up trees",
          "So mice do not hear it swooping down",
          "So it can fly backwards",
          "So it stays warm in winter",
        ],
        correctIndex: 1,
        explanation: "Silent wings stop prey like field mice from escaping before the owl arrives.",
      },
      {
        id: "y2-4-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each sentence True or False.",
        statements: [
          { text: "Most owls sleep through the daytime.", answer: true },
          { text: "Owls have tiny eyes that cannot see at night.", answer: false },
          { text: "Sharp ears help owls hear prey under grass.", answer: true },
        ],
        explanation: "Owls have huge night-vision eyes and sharp hearing for hunting after dusk.",
      },
    ]
  ),
  makePassage(
    {
      id: "y2-5",
      year: 2,
      title: "Famous London Landmarks",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "Every year, millions of families explore London's most famous landmarks. Twin stone towers guard Tower Bridge, whose middle road splits open whenever tall ships sail past below. Nearby stands Buckingham Palace, home to the King, where brightly uniformed guards march neatly outside golden gates. Green royal parks offer calm lawns for picnics right beside the city streets.",
    },
    (idx) => [
      {
        id: "y2-5-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means tidy and smart.",
        correctTokenIndex: idx("neatly"), targetWord: "neatly",
        explanation: "'neatly' means in a tidy, smart and orderly way.",
      },
      {
        id: "y2-5-q2", domain: "2b", kind: "choice",
        prompt: "Why does the middle road of Tower Bridge open?",
        options: [
          "To let tall ships pass underneath",
          "To cool down cars in summer",
          "To make a swimming pool",
          "To welcome buses",
        ],
        correctIndex: 0,
        explanation: "The road lifts 'whenever tall ships sail past below'.",
      },
      {
        id: "y2-5-q3", domain: "2b", kind: "true_false",
        prompt: "Mark each sentence True or False.",
        statements: [
          { text: "Tower Bridge has twin stone towers.", answer: true },
          { text: "Buckingham Palace has wooden garden gates.", answer: false },
          { text: "Royal parks give people green space for picnics.", answer: true },
        ],
        explanation: "Buckingham Palace has golden gates, Tower Bridge has twin towers, and parks offer calm lawns.",
      },
      {
        id: "y2-5-q4", domain: "2c", kind: "choice",
        prompt: "Which title fits this report best?",
        options: [
          "How to Build a Stone Bridge",
          "Sights to Visit Across London",
          "The Life of a Ship Captain",
          "Picnic Food Ideas",
        ],
        correctIndex: 1,
        explanation: "The paragraph describes three well-known places families can visit in London.",
      },
    ]
  ),
  makePassage(
    {
      id: "y2-6",
      year: 2,
      title: "The Mixed-Up Fairy Tale",
      genre: "Fiction",
      category: "fiction",
      text: "One windy Tuesday, a mischievous breeze swept through the library and blew the fairy-tale pages straight into a tangle! Suddenly, three puzzled bears discovered a gleaming glass slipper floating inside their porridge bowls. Out in the courtyard, a sleepy green dragon politely asked Goldilocks to borrow a spare ladder so he could rescue his favourite teddy.",
    },
    (idx) => [
      {
        id: "y2-6-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means playfully naughty or cheeky.",
        correctTokenIndex: idx("mischievous"), targetWord: "mischievous",
        explanation: "'mischievous' describes playful cheekiness that causes silly trouble.",
      },
      {
        id: "y2-6-q2", domain: "2b", kind: "choice",
        prompt: "Where did the three bears find the glass slipper?",
        options: ["Under a bed", "In their porridge bowls", "On the roof", "Inside a teacup"],
        correctIndex: 1,
        explanation: "They found the glass slipper 'floating inside their porridge bowls'.",
      },
      {
        id: "y2-6-q3", domain: "2d", kind: "choice",
        prompt: "Why were the bears puzzled?",
        options: [
          "A shoe from another story had landed in their breakfast",
          "The porridge had disappeared completely",
          "It started snowing indoors",
          "They forgot how to read",
        ],
        correctIndex: 0,
        explanation: "The glass slipper belonged in Cinderella, not inside their porridge bowls!",
      },
      {
        id: "y2-6-q4", domain: "2e", kind: "choice",
        prompt: "How might the librarian fix this muddle?",
        options: [
          "Close all the windows and sort every page back into the right book",
          "Paint all the books purple",
          "Invite more wind inside",
          "Throw the glass slipper in the bin",
        ],
        correctIndex: 0,
        explanation: "Sorting each story back into its proper book would untangle the fairy tales.",
      },
    ]
  ),
];
