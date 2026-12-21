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
 * Year 5 (6 passages) + Year 6 curriculum additions (3 passages) = 9 passages.
 * All classics are strictly UK Public Domain (author died <= 1955; Marriott Edgar d. 1951).
 */
export const UPPER_KS2_PASSAGES: ReadingPassage[] = [
  // ===== YEAR 5 =====
  makePassage(
    {
      id: "y5-1",
      year: 5,
      title: "Beware the Jabberwock",
      genre: "Fiction",
      category: "classic",
      bookTitle: "Jabberwocky",
      author: "Lewis Carroll",
      yearPublished: 1871,
      text: "'Twas brillig, and the slithy toves did gyre and gimble in the wabe; all mimsy were the borogoves, and the mome raths outgrabe. 'Beware the Jabberwock, my son! The jaws that bite, the claws that catch! Beware the Jubjub bird, and shun the frumious Bandersnatch!' He took his vorpal sword in hand; long time the manxome foe he sought.",
    },
    (idx) => [
      {
        id: "y5-1-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning keep well away from or avoid.",
        correctTokenIndex: idx("shun"), targetWord: "shun",
        explanation: "'shun' is a real English verb meaning to deliberately avoid something dangerous or unwanted.",
      },
      {
        id: "y5-1-q2", domain: "2b", kind: "choice",
        prompt: "What weapon did the young hero pick up?",
        options: ["A wooden bow", "A vorpal sword", "A brass shield", "A silver spear"],
        correctIndex: 1,
        explanation: "The verse says 'He took his vorpal sword in hand'.",
      },
      {
        id: "y5-1-q3", domain: "2d", kind: "choice",
        prompt: "Even though many words are invented, how do we know the Jabberwock is dangerous?",
        options: [
          "The warning mentions 'jaws that bite, the claws that catch!'",
          "It lives in a cosy cottage",
          "It plays a gentle tune on a flute",
          "It falls asleep in the sun",
        ],
        correctIndex: 0,
        explanation: "Sharp biting jaws, catching claws and the word 'Beware' instantly signal threat.",
      },
      {
        id: "y5-1-q4", domain: "2e", kind: "choice",
        prompt: "What is the hero most likely to do after searching for his foe?",
        options: [
          "Go home to bake bread",
          "Face the Jabberwock in a fierce battle",
          "Build a nest for the borogoves",
          "Throw his sword into a lake",
        ],
        correctIndex: 1,
        explanation: "Setting off with a sword to hunt a 'manxome foe' prepares readers for a dramatic duel.",
      },
    ]
  ),
  makePassage(
    {
      id: "y5-2",
      year: 5,
      title: "The Faithful Hound of Beddgelert",
      genre: "Fiction",
      category: "classic",
      bookTitle: "Beth Gelert",
      author: "William Robert Spencer",
      yearPublished: 1800,
      text: "Returning home from the misty Welsh hills, Prince Llewelyn called eagerly for his loyal greyhound, Gelert. Inside the bedchamber, he froze in horror: the wooden cradle stood overturned and scattered blankets lay across the flagstones. Yet beneath the toppled frame, his infant son stirred safely without a scratch, while weary Gelert rested quietly beside a huge grey wolf he had bravely driven off and slain.",
    },
    (idx) => [
      {
        id: "y5-2-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning exhausted or deeply tired.",
        correctTokenIndex: idx("weary"), targetWord: "weary",
        explanation: "'weary' means tired out after a long or hard struggle.",
      },
      {
        id: "y5-2-q2", domain: "2b", kind: "choice",
        prompt: "Where did the Prince find his baby son?",
        options: [
          "Playing out in the courtyard",
          "Safe beneath the overturned cradle",
          "Sleeping beside the fireplace",
          "Walking along the misty hills",
        ],
        correctIndex: 1,
        explanation: "His infant son 'stirred safely without a scratch' beneath the toppled frame.",
      },
      {
        id: "y5-2-q3", domain: "2d", kind: "choice",
        prompt: "Why did Llewelyn freeze in horror when he first entered the room?",
        options: [
          "He assumed something terrible had happened to his child",
          "He forgot to close the wooden gate",
          "The flagstones were slippery with rain",
          "He lost his hunting horn",
        ],
        correctIndex: 0,
        explanation: "Seeing an overturned cradle and scattered blankets made him fear the worst immediately.",
      },
      {
        id: "y5-2-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "Gelert had risked his life to protect the baby from a wolf.", answer: true },
          { text: "The prince's son was injured during the fight.", answer: false },
          { text: "The story is set in the hills of Wales.", answer: true },
        ],
        explanation: "Loyal Gelert saved the baby without a scratch in this famous Welsh legend.",
      },
    ]
  ),
  makePassage(
    {
      id: "y5-3",
      year: 5,
      title: "The Time Traveller's Machine",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Time Machine",
      author: "H. G. Wells",
      yearPublished: 1895,
      text: "I gripped the gleaming brass handle and pressed the starting lever firmly forwards. Instantly the laboratory grew misty around me as night followed day like the flapping of a black wing. Mrs Watchett hurried across the room like a speeding rocket, vanishing in a heartbeat. Faster and faster raced the dials until the sun streaked across the sky as a glowing golden arch.",
    },
    (idx) => [
      {
        id: "y5-3-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning disappearing suddenly from sight.",
        correctTokenIndex: idx("vanishing"), targetWord: "vanishing",
        explanation: "'vanishing' means disappearing swiftly until nothing remains in view.",
      },
      {
        id: "y5-3-q2", domain: "2b", kind: "choice",
        prompt: "What simile describes how fast Mrs Watchett crossed the room?",
        options: [
          "Like a drifting cloud",
          "Like a speeding rocket",
          "Like a falling leaf",
          "Like a swimming fish",
        ],
        correctIndex: 1,
        explanation: "The narrator says she hurried 'like a speeding rocket'.",
      },
      {
        id: "y5-3-q3", domain: "2d", kind: "choice",
        prompt: "Why did the sun appear as a 'glowing golden arch'?",
        options: [
          "Time was speeding past so fast that whole days blurred together",
          "The laboratory roof had turned yellow",
          "A rainbow had formed indoors",
          "Someone painted the sky with gold",
        ],
        correctIndex: 0,
        explanation: "Watching countless sunrises and sunsets in seconds blurred the sun's path into one bright arc.",
      },
      {
        id: "y5-3-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "The narrator pulled a brass handle and pushed a lever.", answer: true },
          { text: "Time slowed down until the clocks stopped completely.", answer: false },
          { text: "The laboratory walls became misty as travel began.", answer: true },
        ],
        explanation: "Pushing the lever accelerated time rapidly while the room turned misty.",
      },
    ]
  ),
  makePassage(
    {
      id: "y5-4",
      year: 5,
      title: "The Ancient Maya and Cacao",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "Long before chocolate bars existed in sweetshops, ancient Maya farmers prized cacao trees as a sacred treasure. Workers cracked open ripe pods, fermented the bitter beans beneath banana leaves, and roasted them gently over glowing embers. After grinding the nibs into smooth paste, nobles whisked in chilli, vanilla and warm water to create a frothy ceremonial drink. Cacao beans were so valuable that traders even spent them like coins.",
    },
    (idx) => [
      {
        id: "y5-4-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning treasured, respected and treated as holy.",
        correctTokenIndex: idx("sacred"), targetWord: "sacred",
        explanation: "'sacred' means deeply honoured, special and connected with religious belief.",
      },
      {
        id: "y5-4-q2", domain: "2b", kind: "choice",
        prompt: "Which ingredients did Maya nobles whisk with cacao paste?",
        options: [
          "Sugar, cream and caramel",
          "Chilli, vanilla and warm water",
          "Milk, salt and peppermint",
          "Lemon, honey and tea",
        ],
        correctIndex: 1,
        explanation: "They 'whisked in chilli, vanilla and warm water' for a frothy drink.",
      },
      {
        id: "y5-4-q3", domain: "2d", kind: "choice",
        prompt: "What does using cacao beans like coins prove about Maya society?",
        options: [
          "Cacao beans were rare, trusted and highly prized",
          "Nobody grew crops for food",
          "Chocolate was only eaten by children",
          "Trees never produced pods",
        ],
        correctIndex: 0,
        explanation: "Only items everyone values and trusts can serve as everyday currency.",
      },
      {
        id: "y5-4-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "Maya chocolate was originally a sweet solid bar.", answer: false },
          { text: "Farmers fermented cacao beans beneath banana leaves.", answer: true },
          { text: "Cacao beans could be used to pay for goods.", answer: true },
        ],
        explanation: "Early Maya chocolate was a frothy, spiced drink, and beans worked like money.",
      },
    ]
  ),
  makePassage(
    {
      id: "y5-5",
      year: 5,
      title: "Rising Waters",
      genre: "Fiction",
      category: "fiction",
      text: "Salt water lapped hungrily at the stone steps of the abandoned chapel where Zoe moored her patched rowing boat. Every winter, the relentless sea crept another yard across the sunken market square. Tightening the canvas sail beneath a bruised grey sky, Zoe tucked her grandfather's compass deep inside her waterproof coat. Leaving the drowned roofs behind, she knew only perseverance would carry her safely across the open channel.",
    },
    (idx) => [
      {
        id: "y5-5-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning never giving up, even when things are hard.",
        correctTokenIndex: idx("perseverance"), targetWord: "perseverance",
        explanation: "'perseverance' means determined effort that keeps going through difficult challenges.",
      },
      {
        id: "y5-5-q2", domain: "2b", kind: "choice",
        prompt: "What object did Zoe tuck inside her waterproof coat?",
        options: [
          "A silver watch",
          "Her grandfather's compass",
          "A folded map",
          "A brass whistle",
        ],
        correctIndex: 1,
        explanation: "She tucked 'her grandfather's compass deep inside her waterproof coat'.",
      },
      {
        id: "y5-5-q3", domain: "2d", kind: "choice",
        prompt: "What mood does the phrase 'a bruised grey sky' create?",
        options: [
          "Cheerful and sunny",
          "Stormy, tense and foreboding",
          "Playful and silly",
          "Warm and sleepy",
        ],
        correctIndex: 1,
        explanation: "Describing clouds as 'bruised' suggests gathering storms and coming danger.",
      },
      {
        id: "y5-5-q4", domain: "2e", kind: "choice",
        prompt: "Why is Zoe rowing out across the channel?",
        options: [
          "To search for higher, safer dry land for a fresh start",
          "To shop in the sunken market square",
          "To repaint the chapel roof",
          "To go swimming in the waves",
        ],
        correctIndex: 0,
        explanation: "With the town steadily flooding, she is setting out to find dry ground.",
      },
    ]
  ),
  makePassage(
    {
      id: "y5-6",
      year: 5,
      title: "Beyond the Frost-Covered Door",
      genre: "Fiction",
      category: "fiction",
      text: "Drawn by a faint chime inside the attic cupboard, Leo brushed aside thick winter coats and felt crisp snowflakes sting his cheeks. Instead of brick plaster, his outstretched fingers tapped rough silver bark frosted in moonlight. Ahead stretched an uncanny pinewood blanketed in absolute silence, where one wrought-iron lantern glowed warmly like a golden beacon amidst the drifting mist.",
    },
    (idx) => [
      {
        id: "y5-6-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning strange, eerie or slightly spooky.",
        correctTokenIndex: idx("uncanny"), targetWord: "uncanny",
        explanation: "'uncanny' describes something mysteriously odd or unnaturally strange.",
      },
      {
        id: "y5-6-q2", domain: "2b", kind: "choice",
        prompt: "What drew Leo toward the attic cupboard?",
        options: ["A loud knock", "A faint chime", "A barking dog", "A bright rainbow"],
        correctIndex: 1,
        explanation: "He was 'drawn by a faint chime inside the attic cupboard'.",
      },
      {
        id: "y5-6-q3", domain: "2d", kind: "choice",
        prompt: "How does the author contrast the forest with the golden lantern?",
        options: [
          "Cold silent darkness makes the warm glowing light feel inviting and mysterious",
          "Both the forest and the lantern are noisy",
          "The lantern melts every tree nearby",
          "The snow turns bright purple",
        ],
        correctIndex: 0,
        explanation: "Warm golden light standing out against icy stillness draws both Leo and the reader forward.",
      },
      {
        id: "y5-6-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "Leo expected to find solid plaster behind the coats.", answer: true },
          { text: "The pinewood was noisy with roaring traffic.", answer: false },
          { text: "One iron lantern shone through the drifting mist.", answer: true },
        ],
        explanation: "He found an eerie, silent snowy wood lit by a single wrought-iron lantern.",
      },
    ]
  ),

  // ===== YEAR 6 CURRICULUM ADDITIONS =====
  makePassage(
    {
      id: "y6-c1",
      year: 6,
      title: "The Lion and Albert",
      genre: "Fiction",
      category: "classic",
      bookTitle: "The Lion and Albert",
      author: "Marriott Edgar",
      yearPublished: 1932,
      text: "There is a famous seaside place called Blackpool, noted for fresh air and fun, where Mr and Mrs Ramsbottom went with Albert, their little son. At the zoo they stopped by a cage holding Wallace, a fierce lion resting quietly after dinner. Albert carried a stick with a horse's head handle, and before his parents could blink, the cheeky lad poked Wallace straight in the ear!",
    },
    (idx) => [
      {
        id: "y6-c1-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning well known or celebrated.",
        correctTokenIndex: idx("famous"), targetWord: "famous",
        explanation: "'famous' means widely known by lots of people.",
      },
      {
        id: "y6-c1-q2", domain: "2b", kind: "choice",
        prompt: "What shape was the handle on Albert's stick?",
        options: ["A duck's bill", "A horse's head", "A lion's tail", "A wooden ball"],
        correctIndex: 1,
        explanation: "Albert carried 'a stick with a horse's head handle'.",
      },
      {
        id: "y6-c1-q3", domain: "2d", kind: "choice",
        prompt: "Why does the narrator say 'before his parents could blink'?",
        options: [
          "To show how suddenly and impulsively Albert poked the lion",
          "Because Blackpool was very windy",
          "Because the lion threw sand in their eyes",
          "To show the zoo was shutting early",
        ],
        correctIndex: 0,
        explanation: "The idiom stresses that Albert acted so quickly nobody could stop him in time.",
      },
      {
        id: "y6-c1-q4", domain: "2e", kind: "choice",
        prompt: "How is Wallace the lion most likely to react next?",
        options: [
          "Politely shake hands with Albert",
          "Growl fiercely and lunge toward the cheeky boy",
          "Fall straight back to sleep",
          "Open his cage door and ask for tea",
        ],
        correctIndex: 1,
        explanation: "Poking a resting lion in the ear is bound to provoke a furious reaction!",
      },
    ]
  ),
  makePassage(
    {
      id: "y6-c2",
      year: 6,
      title: "The Balcony in Verona",
      genre: "Fiction",
      category: "classic",
      bookTitle: "Romeo and Juliet",
      author: "William Shakespeare",
      yearPublished: 1597,
      text: "High above the quiet orchard bathed in silver moonlight, Juliet leaned out from her stone balcony and sighed into the night air. 'What's in a name?' she wondered aloud to the stars. 'That which we call a rose by any other name would smell as sweet.' Hidden below among the shadows of the cypress trees, Romeo listened breathlessly, longing to bridge the bitter feud dividing their families.",
    },
    (idx) => [
      {
        id: "y6-c2-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning a long, angry quarrel between two families.",
        correctTokenIndex: idx("feud"), targetWord: "feud",
        explanation: "'feud' describes a bitter, long-running argument or rivalry.",
      },
      {
        id: "y6-c2-q2", domain: "2b", kind: "choice",
        prompt: "Where was Romeo hiding while he listened to Juliet?",
        options: [
          "Behind the garden gate",
          "Among the shadows of the cypress trees",
          "Inside the stone hallway",
          "Beside the city fountain",
        ],
        correctIndex: 1,
        explanation: "Romeo stood hidden 'among the shadows of the cypress trees'.",
      },
      {
        id: "y6-c2-q3", domain: "2d", kind: "choice",
        prompt: "What does Juliet mean when she says a rose 'by any other name would smell as sweet'?",
        options: [
          "Roses only grow in quiet orchards",
          "A person's true nature matters more than their family surname",
          "Flowers lose their perfume after sunset",
          "Names are impossible to spell correctly",
        ],
        correctIndex: 1,
        explanation: "Changing a label does not change what something truly is—Romeo is still good despite his surname.",
      },
      {
        id: "y6-c2-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "The scene takes place in a moonlit orchard.", answer: true },
          { text: "Both families are close, peaceful friends.", answer: false },
          { text: "Juliet speaks her thoughts aloud into the night.", answer: true },
        ],
        explanation: "A bitter feud divides the two families while Juliet speaks from her moonlit balcony.",
      },
    ]
  ),
  makePassage(
    {
      id: "y6-nf1",
      year: 6,
      title: "Harriet Tubman and the Underground Railroad",
      genre: "Non-fiction",
      category: "non_fiction",
      text: "Born into slavery in Maryland around 1822, Harriet Tubman risked everything to escape north to freedom in 1849. Rather than keeping safety solely for herself, she returned south roughly thirteen times as a fearless conductor on the Underground Railroad, a secret network of safe houses and brave helpers. Travelling silently under cover of darkness and navigating by the North Star, she guided dozens of people toward liberty.",
    },
    (idx) => [
      {
        id: "y6-nf1-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning freedom from captivity or unfair control.",
        correctTokenIndex: idx("liberty"), targetWord: "liberty",
        explanation: "'liberty' means being free to live your own life safely.",
      },
      {
        id: "y6-nf1-q2", domain: "2b", kind: "choice",
        prompt: "How did Harriet Tubman find her way north at night?",
        options: [
          "By following printed road signs",
          "By navigating by the North Star",
          "By riding a daytime steam train",
          "By carrying a glowing lantern",
        ],
        correctIndex: 1,
        explanation: "She travelled silently in the dark, 'navigating by the North Star'.",
      },
      {
        id: "y6-nf1-q3", domain: "2d", kind: "choice",
        prompt: "Why was the Underground Railroad actually a 'secret network' rather than real tracks?",
        options: [
          "It used hidden homes, helpers and coded routes to keep travellers safe",
          "Trains were too slow in winter",
          "Harriet only travelled along rivers",
          "Tracks had not been invented yet",
        ],
        correctIndex: 0,
        explanation: "Secrecy protected escaping people and their helpers from capture.",
      },
      {
        id: "y6-nf1-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "Harriet Tubman escaped to freedom in 1849.", answer: true },
          { text: "She never returned south after escaping.", answer: false },
          { text: "She helped dozens of other people reach safety.", answer: true },
        ],
        explanation: "She returned roughly thirteen times to guide dozens of people north to liberty.",
      },
    ]
  ),
];
