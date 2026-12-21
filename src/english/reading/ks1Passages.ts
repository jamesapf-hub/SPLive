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
 * Year 1 (8 quick items, <= 30 words each, 3 Qs each, Silly Sentences Yes/No included)
 * & Year 2 (6 short extracts, 30–44 words each, 3 Qs each).
 * All classics are UK Public Domain (author died <= 1955) or traditional tales;
 * themed passages are 100% original SPLive texts.
 */
export const KS1_PASSAGES: ReadingPassage[] = [
  // ===== RECEPTION =====
  makePassage(
    {
      id: "r-1",
      year: 0,
      title: "The Big Red Hen",
      icon: "🐔",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Little Red Hen",
      author: "Traditional Folk Tale",
      yearPublished: 1874,
      text: "The big red hen sits on a nest. She has six eggs in the pan. Then she digs in the mud.",
    },
    (idx) => [
      {
        id: "r-1-q1", domain: "2b", kind: "choice",
        prompt: "What colour is the hen?",
        options: ["Red", "Blue", "Black"],
        correctIndex: 0,
        explanation: "The story says 'The big red hen'.",
      },
      {
        id: "r-1-q2", domain: "2a", kind: "find_word",
        prompt: "Tap the word for where the hen sits.",
        correctTokenIndex: idx("nest"), targetWord: "nest",
        explanation: "'nest' is the cosy bed where a hen sits.",
      },
      {
        id: "r-1-q3", domain: "2d", kind: "yes_no",
        prompt: "Does the hen have six eggs?",
        answer: true,
        explanation: "Yes! She has six eggs in the pan.",
      },
    ]
  ),
  makePassage(
    {
      id: "r-2",
      year: 0,
      title: "The Three Pigs",
      icon: "🐷",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Three Little Pigs",
      author: "Traditional Folk Tale",
      yearPublished: 1886,
      text: "The pig has a hut of mud and sticks. The bad wolf puffs and huffs, but the brick hut stands!",
    },
    (idx) => [
      {
        id: "r-2-q1", domain: "2b", kind: "choice",
        prompt: "Which hut stays standing?",
        options: ["The brick hut", "The mud hut", "The paper hut"],
        correctIndex: 0,
        explanation: "The brick hut is strong and stands up!",
      },
      {
        id: "r-2-q2", domain: "2a", kind: "find_word",
        prompt: "Tap the word that tells us what the wolf is like.",
        correctTokenIndex: idx("bad"), targetWord: "bad",
        explanation: "'bad' tells us the wolf is mean and naughty.",
      },
      {
        id: "r-2-q3", domain: "2d", kind: "yes_no",
        prompt: "Did the wolf knock down the brick hut?",
        answer: false,
        explanation: "No! The brick hut stands strong.",
      },
    ]
  ),
  makePassage(
    {
      id: "r-3",
      year: 0,
      title: "At the Pond",
      icon: "🐸",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "A fat green frog sits on a wet log. A duck swims past the reeds to peck at a bug.",
    },
    (idx) => [
      {
        id: "r-3-q1", domain: "2b", kind: "choice",
        prompt: "Where does the frog sit?",
        options: ["On a wet log", "In a shop", "On a bus"],
        correctIndex: 0,
        explanation: "The frog sits on a wet log at the pond.",
      },
      {
        id: "r-3-q2", domain: "2a", kind: "find_word",
        prompt: "Tap the word that shows what the duck swims past.",
        correctTokenIndex: idx("reeds"), targetWord: "reeds",
        explanation: "'reeds' are tall plants growing by a pond.",
      },
      {
        id: "r-3-q3", domain: "2d", kind: "yes_no",
        prompt: "Is the frog green?",
        answer: true,
        explanation: "Yes! It is a fat green frog.",
      },
    ]
  ),
  makePassage(
    {
      id: "r-4",
      year: 0,
      title: "Bugs in the Sun",
      icon: "🐞",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "Ants run up the hot rock to get a crumb. A red bug naps on a soft leaf in the sun.",
    },
    (idx) => [
      {
        id: "r-4-q1", domain: "2b", kind: "choice",
        prompt: "What do the ants run up?",
        options: ["A hot rock", "A cold bath", "A red car"],
        correctIndex: 0,
        explanation: "The ants run up the hot rock to find food.",
      },
      {
        id: "r-4-q2", domain: "2a", kind: "find_word",
        prompt: "Tap the word that tells us how the leaf feels.",
        correctTokenIndex: idx("soft"), targetWord: "soft",
        explanation: "'soft' tells us the leaf feels gentle.",
      },
      {
        id: "r-4-q3", domain: "2d", kind: "yes_no",
        prompt: "Does the red bug swim in the sea?",
        answer: false,
        explanation: "No! The red bug naps on a soft leaf.",
      },
    ]
  ),
  makePassage(
    {
      id: "r-5",
      year: 0,
      title: "Pip and the Tent",
      icon: "⛺",
      genre: "Fiction",
      category: "fiction",
      text: "Pip packs a lamp and a cup in his bag. He puts up a red tent on the flat sand.",
    },
    (idx) => [
      {
        id: "r-5-q1", domain: "2b", kind: "choice",
        prompt: "Where does Pip put up the tent?",
        options: ["On the flat sand", "In a big tree", "On a wet rug"],
        correctIndex: 0,
        explanation: "Pip puts up his red tent on the flat sand.",
      },
      {
        id: "r-5-q2", domain: "2a", kind: "find_word",
        prompt: "Tap the word for what gives Pip light.",
        correctTokenIndex: idx("lamp"), targetWord: "lamp",
        explanation: "A 'lamp' gives light when it gets dark.",
      },
      {
        id: "r-5-q3", domain: "2d", kind: "yes_no",
        prompt: "Did Pip pack a cup in his bag?",
        answer: true,
        explanation: "Yes! He packed a lamp and a cup.",
      },
    ]
  ),
  makePassage(
    {
      id: "r-6",
      year: 0,
      title: "Reception Silly Sentences",
      icon: "🤪",
      genre: "Fiction",
      category: "fiction",
      text: "Read each silly sentence and tap Yes or No!",
    },
    () => [
      {
        id: "r-6-q1", domain: "2d", kind: "yes_no",
        sentence: "Can a cat sit on a mat?",
        prompt: "Does this make sense?",
        answer: true,
        explanation: "Yes! A cat can sit on a mat.",
      },
      {
        id: "r-6-q2", domain: "2d", kind: "yes_no",
        sentence: "Can a fat dog hop to the moon?",
        prompt: "Could this really happen?",
        answer: false,
        explanation: "No! Dogs cannot hop all the way to the moon.",
      },
      {
        id: "r-6-q3", domain: "2d", kind: "yes_no",
        sentence: "Can a duck swim in a pond?",
        prompt: "Does this make sense?",
        answer: true,
        explanation: "Yes! Ducks love swimming in ponds.",
      },
    ]
  ),

  // ===== YEAR 1 =====
  makePassage(
    {
      id: "y1-1",
      year: 1,
      title: "Mr McGregor's Garden",
      icon: "🐰",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Tale of Peter Rabbit",
      author: "Beatrix Potter",
      yearPublished: 1902,
      text: "Peter slips under the gate. He eats crisp red radishes. Then angry Mr McGregor waves his rake and shouts!",
    },
    (idx) => [
      {
        id: "y1-1-q1", domain: "2b", kind: "choice",
        prompt: "What does Peter eat?",
        options: ["Red radishes", "Green peas", "Sweet pears"],
        correctIndex: 0,
        explanation: "Peter eats crisp red radishes in the garden.",
      },
      {
        id: "y1-1-q2", domain: "2d", kind: "yes_no",
        prompt: "Is Mr McGregor happy to see Peter?",
        answer: false,
        explanation: "No! He is angry and waves his rake.",
      },
      {
        id: "y1-1-q3", domain: "2a", kind: "find_word",
        prompt: "Tap the word that means mad or cross.",
        correctTokenIndex: idx("angry"), targetWord: "angry",
        explanation: "'angry' means feeling cross.",
      },
    ]
  ),
  makePassage(
    {
      id: "y1-2",
      year: 1,
      title: "Run, Gingerbread Man!",
      icon: "🍪",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Gingerbread Man",
      author: "Traditional Folk Tale",
      yearPublished: 1875,
      text: "The gingerbread man jumps out of the hot oven! He runs past a cow and a horse, then stops at a wide river.",
    },
    (idx) => [
      {
        id: "y1-2-q1", domain: "2a", kind: "find_word",
        prompt: "Tap the word that tells us the oven is warm.",
        correctTokenIndex: idx("hot"), targetWord: "hot",
        explanation: "'hot' describes the warm oven he jumped out of.",
      },
      {
        id: "y1-2-q2", domain: "2b", kind: "choice",
        prompt: "Where does he stop?",
        options: ["At a tree", "At a river", "At a shop"],
        correctIndex: 1,
        explanation: "He stops when he reaches a wide river.",
      },
      {
        id: "y1-2-q3", domain: "2d", kind: "yes_no",
        prompt: "Did he run past a cow?",
        answer: true,
        explanation: "Yes! He ran past a cow and a horse.",
      },
    ]
  ),
  makePassage(
    {
      id: "y1-3",
      year: 1,
      title: "The Little Red Hen",
      icon: "🐔",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Little Red Hen",
      author: "Traditional Folk Tale",
      yearPublished: 1874,
      text: "The little red hen finds some seeds of wheat. The pig and cat say no. So she bakes warm bread all by herself.",
    },
    (idx) => [
      {
        id: "y1-3-q1", domain: "2b", kind: "choice",
        prompt: "What does the hen bake?",
        options: ["Warm bread", "A red cake", "Hot soup"],
        correctIndex: 0,
        explanation: "She bakes warm bread all by herself.",
      },
      {
        id: "y1-3-q2", domain: "2d", kind: "yes_no",
        prompt: "Did the pig and cat help her?",
        answer: false,
        explanation: "No, they both said no!",
      },
      {
        id: "y1-3-q3", domain: "2a", kind: "find_word",
        prompt: "Tap the word that means small.",
        correctTokenIndex: idx("little"), targetWord: "little",
        explanation: "'little' means small.",
      },
    ]
  ),
  makePassage(
    {
      id: "y1-4",
      year: 1,
      title: "The Big Turnip",
      icon: "🥕",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Enormous Turnip",
      author: "Traditional Folk Tale",
      yearPublished: 1863,
      text: "An old man pulls a big turnip, yet it will not budge. His wife, dog, cat and a tiny mouse help pop it out!",
    },
    (idx) => [
      {
        id: "y1-4-q1", domain: "2a", kind: "find_word",
        prompt: "Tap the word that means very small.",
        correctTokenIndex: idx("tiny"), targetWord: "tiny",
        explanation: "'tiny' means very small — just like the mouse!",
      },
      {
        id: "y1-4-q2", domain: "2c", kind: "choice",
        prompt: "Who helps last of all?",
        options: ["A big dog", "A tiny mouse", "A duck"],
        correctIndex: 1,
        explanation: "The tiny mouse was the last helper in the line.",
      },
      {
        id: "y1-4-q3", domain: "2d", kind: "yes_no",
        prompt: "Did the turnip pop out at the end?",
        answer: true,
        explanation: "Yes! Working together popped the turnip out.",
      },
    ]
  ),
  makePassage(
    {
      id: "y1-5",
      year: 1,
      title: "A Day in London",
      icon: "🚌",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "Tall red buses drive past green parks in London. Big Ben chimes on the hour, and bright boats sail on the wide river.",
    },
    (idx) => [
      {
        id: "y1-5-q1", domain: "2a", kind: "find_word",
        prompt: "Tap the word that describes the colour of the buses.",
        correctTokenIndex: idx("red"), targetWord: "red",
        explanation: "London is famous for its tall red buses.",
      },
      {
        id: "y1-5-q2", domain: "2b", kind: "choice",
        prompt: "Where do the bright boats sail?",
        options: ["In the park", "On the river", "Up a hill"],
        correctIndex: 1,
        explanation: "Bright boats sail on the wide river.",
      },
      {
        id: "y1-5-q3", domain: "2b", kind: "yes_no",
        prompt: "Does Big Ben chime on the hour?",
        answer: true,
        explanation: "Yes! Big Ben chimes every hour.",
      },
    ]
  ),
  makePassage(
    {
      id: "y1-6",
      year: 1,
      title: "Barnaby the Mouse",
      icon: "🐭",
      genre: "Fiction",
      category: "fiction",
      text: "Barnaby is a kind little mouse. He finds a lost frog hiding in the tall grass and leads him back to the pond.",
    },
    (idx) => [
      {
        id: "y1-6-q1", domain: "2a", kind: "find_word",
        prompt: "Tap the word that tells us Barnaby is nice.",
        correctTokenIndex: idx("kind"), targetWord: "kind",
        explanation: "'kind' means helpful, gentle and nice to others.",
      },
      {
        id: "y1-6-q2", domain: "2b", kind: "choice",
        prompt: "Who was hiding in the tall grass?",
        options: ["A lost cat", "A lost frog", "A red hen"],
        correctIndex: 1,
        explanation: "A lost frog was hiding in the tall grass.",
      },
      {
        id: "y1-6-q3", domain: "2d", kind: "yes_no",
        prompt: "Did Barnaby help the frog get home?",
        answer: true,
        explanation: "Yes! He led the frog back to the pond.",
      },
    ]
  ),
  makePassage(
    {
      id: "y1-7",
      year: 1,
      title: "Silly Farm Sentences",
      icon: "🤪",
      genre: "Fiction",
      category: "fiction",
      text: "Read each silly farm sentence and tap Yes or No!",
    },
    () => [
      {
        id: "y1-7-q1", domain: "2d", kind: "yes_no",
        sentence: "Can a pink pig bake a cake in a pan?",
        prompt: "Could this really happen?",
        answer: false,
        explanation: "No! Pigs cannot bake cakes — that is silly!",
      },
      {
        id: "y1-7-q2", domain: "2d", kind: "yes_no",
        sentence: "Can a brown hen lay an egg in a nest?",
        prompt: "Could this really happen?",
        answer: true,
        explanation: "Yes! Real hens lay eggs in a cosy nest.",
      },
      {
        id: "y1-7-q3", domain: "2d", kind: "yes_no",
        sentence: "Can a big cow fly up to the moon?",
        prompt: "Could this really happen?",
        answer: false,
        explanation: "No! Cows do not have wings to fly.",
      },
    ]
  ),
  makePassage(
    {
      id: "y1-8",
      year: 1,
      title: "Silly Pond & Park Sentences",
      icon: "🦖",
      genre: "Fiction",
      category: "fiction",
      text: "Read each silly sentence and tap Yes or No!",
    },
    () => [
      {
        id: "y1-8-q1", domain: "2d", kind: "yes_no",
        sentence: "Can a green frog hop on a wet log?",
        prompt: "Does this make sense?",
        answer: true,
        explanation: "Yes! Frogs love hopping onto wet logs.",
      },
      {
        id: "y1-8-q2", domain: "2d", kind: "yes_no",
        sentence: "Can a red bus swim in a duck pond?",
        prompt: "Does this make sense?",
        answer: false,
        explanation: "No! Buses drive on roads, not in ponds.",
      },
      {
        id: "y1-8-q3", domain: "2d", kind: "yes_no",
        sentence: "Can a soft cat nap on a warm mat?",
        prompt: "Does this make sense?",
        answer: true,
        explanation: "Yes! Cats love curling up for a nap on a mat.",
      },
    ]
  ),

  // ===== YEAR 2 =====
  makePassage(
    {
      id: "y2-1",
      year: 2,
      title: "Climbing the Beanstalk",
      icon: "🌱",
      genre: "Fiction",
      category: "classic",
      bookTitle: "Jack and the Beanstalk",
      author: "Joseph Jacobs",
      yearPublished: 1890,
      text: "Jack opened his curtains and gasped! The magic beans had grown overnight into a tall green beanstalk. Its thick leaves climbed up into the white clouds. Brave Jack grabbed the sturdy stem and began to climb.",
    },
    (idx) => [
      {
        id: "y2-1-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word that means strong.",
        correctTokenIndex: idx("sturdy"), targetWord: "sturdy",
        explanation: "'sturdy' means strong and solid to hold onto.",
      },
      {
        id: "y2-1-q2", domain: "2b", kind: "choice",
        prompt: "When did the beanstalk grow?",
        options: ["Overnight", "In winter", "At tea time"],
        correctIndex: 0,
        explanation: "The magic beans grew 'overnight'.",
      },
      {
        id: "y2-1-q3", domain: "2e", kind: "yes_no",
        prompt: "Does the beanstalk reach past the clouds?",
        answer: true,
        explanation: "Yes! Its leaves climbed right into the white clouds.",
      },
    ]
  ),
  makePassage(
    {
      id: "y2-2",
      year: 2,
      title: "The Magic Lamp",
      icon: "🪔",
      genre: "Fiction",
      category: "classic",
      bookTitle: "Aladdin and the Wonderful Lamp",
      author: "Andrew Lang",
      yearPublished: 1889,
      text: "Inside a secret cave, bright jewels sparkled on every tree. Aladdin picked up a dusty brass lamp and rubbed it with his sleeve. At once, thick smoke swirled out and a mighty genie bowed before him.",
    },
    (idx) => [
      {
        id: "y2-2-q1", domain: "2a", kind: "find_word",
        prompt: "Tap the word that means very strong and powerful.",
        correctTokenIndex: idx("mighty"), targetWord: "mighty",
        explanation: "'mighty' means huge, grand and powerful.",
      },
      {
        id: "y2-2-q2", domain: "2b", kind: "choice",
        prompt: "What was the lamp made of?",
        options: ["Glass", "Brass", "Wood"],
        correctIndex: 1,
        explanation: "Aladdin picked up a dusty brass lamp.",
      },
      {
        id: "y2-2-q3", domain: "2c", kind: "true_false",
        prompt: "Mark each sentence True or False.",
        statements: [
          { text: "Jewels sparkled on the cave trees.", answer: true },
          { text: "Aladdin dropped the lamp into water.", answer: false },
        ],
        explanation: "He rubbed the lamp on his sleeve and smoke swirled out.",
      },
    ]
  ),
  makePassage(
    {
      id: "y2-3",
      year: 2,
      title: "The Pea-Green Boat",
      icon: "⛵",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Owl and the Pussy-Cat",
      author: "Edward Lear",
      yearPublished: 1871,
      text: "The Owl and the Pussy-cat went to sea in a beautiful pea-green boat. They took some honey, and plenty of money, wrapped up in a five-pound note. The Owl looked up to the stars above and sang to a small guitar.",
    },
    (idx) => [
      {
        id: "y2-3-q1", domain: "2a", kind: "find_word",
        prompt: "Tap the word that means lots of.",
        correctTokenIndex: idx("plenty"), targetWord: "plenty",
        explanation: "'plenty' means a big amount — more than enough.",
      },
      {
        id: "y2-3-q2", domain: "2b", kind: "choice",
        prompt: "What did the Owl play?",
        options: ["A drum", "A small guitar", "A flute"],
        correctIndex: 1,
        explanation: "The Owl sang to a small guitar.",
      },
      {
        id: "y2-3-q3", domain: "2b", kind: "true_false",
        prompt: "Mark each sentence True or False.",
        statements: [
          { text: "Their boat was pea-green.", answer: true },
          { text: "They packed jars of jam.", answer: false },
        ],
        explanation: "They took honey and money, not jam.",
      },
    ]
  ),
  makePassage(
    {
      id: "y2-4",
      year: 2,
      title: "Amazing Nocturnal Owls",
      icon: "🦉",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "Most owls are nocturnal, so they sleep by day and wake at dusk. Soft, fringed feathers help them fly silently over grassy fields. Huge round eyes spot tiny mice in dim moonlight, and sharp ears hear every rustle.",
    },
    (idx) => [
      {
        id: "y2-4-q1", domain: "2a", kind: "find_word",
        prompt: "Tap the word that means awake at night.",
        correctTokenIndex: idx("nocturnal"), targetWord: "nocturnal",
        explanation: "'nocturnal' animals sleep in the day and hunt at night.",
      },
      {
        id: "y2-4-q2", domain: "2b", kind: "choice",
        prompt: "What helps owls fly silently?",
        options: ["Soft, fringed feathers", "Loud wings", "Tiny feet"],
        correctIndex: 0,
        explanation: "Their soft, fringed feathers hush the air as they glide.",
      },
      {
        id: "y2-4-q3", domain: "2d", kind: "yes_no",
        prompt: "Do owls have huge round eyes for seeing in dim light?",
        answer: true,
        explanation: "Yes! Big eyes help owls spot mice in moonlight.",
      },
    ]
  ),
  makePassage(
    {
      id: "y2-5",
      year: 2,
      title: "Famous London Landmarks",
      icon: "🏰",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "Millions of visitors explore London's famous landmarks each year. Twin stone towers guard Tower Bridge, which lifts open for tall ships. Nearby stands Buckingham Palace, where smart guards march neatly past golden gates and leafy parks.",
    },
    (idx) => [
      {
        id: "y2-5-q1", domain: "2a", kind: "find_word",
        prompt: "Tap the word that means tidy and smart.",
        correctTokenIndex: idx("neatly"), targetWord: "neatly",
        explanation: "'neatly' means in a tidy, orderly way.",
      },
      {
        id: "y2-5-q2", domain: "2b", kind: "choice",
        prompt: "Why does Tower Bridge lift open?",
        options: ["For tall ships", "For red buses", "For birds"],
        correctIndex: 0,
        explanation: "It opens so tall ships can sail through.",
      },
      {
        id: "y2-5-q3", domain: "2b", kind: "true_false",
        prompt: "Mark each sentence True or False.",
        statements: [
          { text: "Tower Bridge has twin stone towers.", answer: true },
          { text: "Buckingham Palace has plastic gates.", answer: false },
        ],
        explanation: "Buckingham Palace has golden gates.",
      },
    ]
  ),
  makePassage(
    {
      id: "y2-6",
      year: 2,
      title: "The Mixed-Up Fairy Tale",
      icon: "📖",
      genre: "Fiction",
      category: "fiction",
      text: "One windy Tuesday, a cheeky breeze blew the library's fairy-tale pages into a muddle! Three puzzled bears found a glass slipper floating in their porridge. Outside, a sleepy dragon asked Goldilocks to borrow a ladder.",
    },
    (idx) => [
      {
        id: "y2-6-q1", domain: "2a", kind: "find_word",
        prompt: "Tap the word that means confused.",
        correctTokenIndex: idx("puzzled"), targetWord: "puzzled",
        explanation: "'puzzled' means surprised and confused by something odd.",
      },
      {
        id: "y2-6-q2", domain: "2b", kind: "choice",
        prompt: "Where did the bears find the glass slipper?",
        options: ["Under a bed", "In their porridge", "On a roof"],
        correctIndex: 1,
        explanation: "It was floating right in their porridge!",
      },
      {
        id: "y2-6-q3", domain: "2d", kind: "yes_no",
        prompt: "Did the breeze mix up more than one story?",
        answer: true,
        explanation: "Yes! Cinderella's slipper landed in Goldilocks' story.",
      },
    ]
  ),
];
