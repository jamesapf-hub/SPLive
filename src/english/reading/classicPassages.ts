import { findWordTokenIndex, type ReadingPassage } from "./types";

function makeClassic(
  id: string,
  title: string,
  bookTitle: string,
  author: string,
  yearPublished: number,
  text: string,
  buildQuestions: (idx: (word: string) => number) => ReadingPassage["questions"]
): ReadingPassage {
  return {
    id,
    year: 6,
    title,
    genre: "Fiction",
    category: "classic",
    bookTitle,
    author,
    yearPublished,
    text,
    questions: buildQuestions((word) => findWordTokenIndex(text, word)),
  };
}

/**
 * 12 UK Public Domain classic children's extracts (every author died ≤ 1943; no Peter Pan).
 * All passages are concise classroom-length extracts paired with 4 KS2 SATs-style questions.
 */
export const CLASSIC_PASSAGES: ReadingPassage[] = [
  makeClassic(
    "cl-1",
    "The River Bank",
    "The Wind in the Willows",
    "Kenneth Grahame",
    1908,
    "The Mole had been working very hard all morning, spring-cleaning his little underground home. Suddenly he flung down his brush, bolted up the steep tunnel, and popped his snout out into the sunlight. Before him stretched a shimmering river, chuckling and chattering like a living creature between mossy banks. He stood entranced, watching the water glitter.",
    (idx) => [
      {
        id: "cl1-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap one word that means amazed and delighted.",
        correctTokenIndex: idx("entranced"), targetWord: "entranced",
        explanation: "'entranced' means filled with wonder and delight, unable to look away.",
      },
      {
        id: "cl1-q2", domain: "2b", kind: "choice",
        prompt: "What was Mole doing before he ran up the tunnel?",
        options: ["Cooking breakfast", "Spring-cleaning his home", "Painting a boat", "Reading a map"],
        correctIndex: 1,
        explanation: "The first sentence states Mole was 'spring-cleaning his little underground home'.",
      },
      {
        id: "cl1-q3", domain: "2d", kind: "choice",
        prompt: "Why does the author compare the river to a 'living creature'?",
        options: [
          "To show the river is dangerous",
          "To make it sound lively, friendly and full of movement",
          "To prove animals live underwater",
          "To explain why Mole was tired",
        ],
        correctIndex: 1,
        explanation: "'chuckling and chattering' personifies the river so it feels cheerful and inviting.",
      },
      {
        id: "cl1-q4", domain: "2e", kind: "choice",
        prompt: "What is Mole most likely to do next?",
        options: [
          "Go straight back to scrubbing his floor",
          "Explore the river bank and stay outside",
          "Fall asleep inside the tunnel",
          "Build a wall to hide the river",
        ],
        correctIndex: 1,
        explanation: "Because he abandoned his chores and stood 'entranced', he will likely linger and explore.",
      },
    ]
  ),
  makeClassic(
    "cl-2",
    "The Hidden Door",
    "The Secret Garden",
    "Frances Hodgson Burnett",
    1911,
    "A gust of wind swung aside a thick curtain of trailing ivy along the crumbling garden wall. Mary stepped closer, her heart thumping rapidly, and spotted the round brass keyhole beneath the leaves. Her trembling fingers pushed the rusted iron key inside and turned it slowly. With a reluctant groan, the forgotten wooden door creaked inwards.",
    (idx) => [
      {
        id: "cl2-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the adjective showing the door seemed unwilling to open.",
        correctTokenIndex: idx("reluctant"), targetWord: "reluctant",
        explanation: "'reluctant' means unwilling or slow to move—here describing the stiff, old door.",
      },
      {
        id: "cl2-q2", domain: "2b", kind: "true_false",
        prompt: "Mark each statement True or False based on the extract.",
        statements: [
          { text: "The door was hidden behind thick ivy.", answer: true },
          { text: "The key was made of shiny silver.", answer: false },
          { text: "The door opened silently without a sound.", answer: false },
        ],
        explanation: "Ivy hid the door, the key was rusted iron, and the door 'creaked' with a groan.",
      },
      {
        id: "cl2-q3", domain: "2d", kind: "choice",
        prompt: "How do we know Mary feels nervous and excited?",
        options: [
          "She walked away from the wall",
          "Her heart thumped rapidly and her fingers trembled",
          "She shouted loudly for help",
          "The wind blew across the grass",
        ],
        correctIndex: 1,
        explanation: "Physical clues—'heart thumping rapidly' and 'trembling fingers'—show excitement and nerves.",
      },
      {
        id: "cl2-q4", domain: "2c", kind: "choice",
        prompt: "Which sentence best summarises this extract?",
        options: [
          "A storm breaks down an old garden wall.",
          "Mary discovers and unlocks a secret, long-closed garden door.",
          "Mary searches her house for a lost brass ring.",
          "A gardener trims all the ivy off a wall.",
        ],
        correctIndex: 1,
        explanation: "The extract centres on Mary spotting the hidden keyhole and unlocking the secret door.",
      },
    ]
  ),
  makeClassic(
    "cl-3",
    "Inside the Apple Barrel",
    "Treasure Island",
    "Robert Louis Stevenson",
    1883,
    "Climbing quietly into the nearly empty apple barrel to fetch a late supper, Jim soon grew drowsy from the gentle rocking of the ship. Before he could clamber back out, muffled footsteps thumped across the deck and stopped right beside him. Holding his breath, Jim crouched low among the bruised fruit as Long John Silver began to whisper his plot.",
    (idx) => [
      {
        id: "cl3-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning sleepy.",
        correctTokenIndex: idx("drowsy"), targetWord: "drowsy",
        explanation: "'drowsy' means feeling sleepy or half-asleep.",
      },
      {
        id: "cl3-q2", domain: "2b", kind: "choice",
        prompt: "Why did Jim climb into the apple barrel?",
        options: [
          "To hide from a storm",
          "To fetch a late supper",
          "To repair a broken plank",
          "To count the pirates' gold",
        ],
        correctIndex: 1,
        explanation: "He climbed in 'to fetch a late supper'.",
      },
      {
        id: "cl3-q3", domain: "2d", kind: "choice",
        prompt: "Why did Jim hold his breath?",
        options: [
          "The apples smelled unpleasant",
          "He was practising swimming",
          "He did not want to be heard or discovered",
          "He was laughing at a joke",
        ],
        correctIndex: 2,
        explanation: "Crouching low and holding his breath shows he was desperate to stay hidden and eavesdrop.",
      },
      {
        id: "cl3-q4", domain: "2e", kind: "choice",
        prompt: "What will Jim probably do as soon as the deck is empty?",
        options: [
          "Warn the captain and trusted crew about the plot",
          "Join the pirates to steal the ship",
          "Throw all the apples overboard",
          "Go straight to bed without telling anyone",
        ],
        correctIndex: 0,
        explanation: "Overhearing a secret plot means Jim will want to warn the captain immediately.",
      },
    ]
  ),
  makeClassic(
    "cl-4",
    "After the Summer Flood",
    "The Jungle Book",
    "Rudyard Kipling",
    1894,
    "A fierce summer flood washed the young mongoose straight out of the burrow where he lived with his family, sweeping him along a muddy ditch until he clung to a tiny wisp of grass. Hours later, a boy found the soaked, shivering creature lying helpless on the garden path. Gently wrapped in warm cotton wool, Rikki-Tikki-Tavi blinked open his bright, inquisitive pink eyes.",
    (idx) => [
      {
        id: "cl4-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning curious and eager to explore.",
        correctTokenIndex: idx("inquisitive"), targetWord: "inquisitive",
        explanation: "'inquisitive' means curious and interested in finding out about new things.",
      },
      {
        id: "cl4-q2", domain: "2b", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "A summer flood carried the mongoose out of his burrow.", answer: true },
          { text: "The boy left the mongoose out in the cold rain.", answer: false },
          { text: "The mongoose was wrapped in warm cotton wool.", answer: true },
        ],
        explanation: "The boy rescued the shivering mongoose and wrapped him warmly in cotton wool.",
      },
      {
        id: "cl4-q3", domain: "2d", kind: "choice",
        prompt: "How does the boy treat Rikki-Tikki-Tavi?",
        options: ["Cruelly and carelessly", "Roughly and angrily", "Kindly and gently", "Suspiciously and nervously"],
        correctIndex: 2,
        explanation: "Wrapping him 'gently' in warm cotton wool shows kindness and care.",
      },
      {
        id: "cl4-q4", domain: "2c", kind: "choice",
        prompt: "What happens in this extract?",
        options: [
          "A mongoose chases a snake across a lawn.",
          "A young mongoose is swept away by a flood and rescued by a kind family.",
          "A boy gets lost during a heavy winter storm.",
          "A mongoose learns how to dig a deep burrow.",
        ],
        correctIndex: 1,
        explanation: "It describes the flood sweeping Rikki-Tikki away and his gentle rescue.",
      },
    ]
  ),
  makeClassic(
    "cl-5",
    "The White Rabbit",
    "Alice's Adventures in Wonderland",
    "Lewis Carroll",
    1865,
    "Alice was beginning to grow terribly tired of sitting idly on the bank beside her sister, when a White Rabbit with pink eyes trotted briskly past. Nothing seemed astonishing about that—until the Rabbit pulled a gleaming pocket-watch from his waistcoat, glanced nervously at its face, and muttered that he would be dreadfully late before vanishing down a large rabbit-hole.",
    (idx) => [
      {
        id: "cl5-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning very surprising or amazing.",
        correctTokenIndex: idx("astonishing"), targetWord: "astonishing",
        explanation: "'astonishing' means extremely surprising or hard to believe.",
      },
      {
        id: "cl5-q2", domain: "2b", kind: "choice",
        prompt: "Where did the White Rabbit pull the watch from?",
        options: ["A wicker basket", "His waistcoat", "A leather satchel", "Under his hat"],
        correctIndex: 1,
        explanation: "He 'pulled a gleaming pocket-watch from his waistcoat'.",
      },
      {
        id: "cl5-q3", domain: "2d", kind: "choice",
        prompt: "What made Alice suddenly pay attention to the Rabbit?",
        options: [
          "He was wearing a tall green crown",
          "He behaved like a hurried human with a watch and waistcoat",
          "He barked loudly like a dog",
          "Her sister shouted at him",
        ],
        correctIndex: 1,
        explanation: "A talking rabbit checking a watch in a waistcoat was completely unusual.",
      },
      {
        id: "cl5-q4", domain: "2e", kind: "choice",
        prompt: "What is Alice most likely to do next?",
        options: [
          "Close her eyes and take a nap",
          "Follow the Rabbit down the hole out of curiosity",
          "Walk straight home for tea",
          "Throw her sister's book into the river",
        ],
        correctIndex: 1,
        explanation: "Being bored and seeing something so extraordinary pushes Alice to chase after him.",
      },
    ]
  ),
  makeClassic(
    "cl-6",
    "Waving the Red Flags",
    "The Railway Children",
    "E. Nesbit",
    1906,
    "With a thunderous rumble, trees and boulders tumbled down the hillside and piled directly across the steel railway tracks below. The 11:29 train would round the bend in minutes. Thinking quickly, the girls tore off their bright red flannel petticoats and tied them to long sticks. Standing bravely near the line, they waved their homemade warning flags with all their might.",
    (idx) => [
      {
        id: "cl6-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word describing a very loud, booming sound.",
        correctTokenIndex: idx("thunderous"), targetWord: "thunderous",
        explanation: "'thunderous' means as loud and booming as thunder.",
      },
      {
        id: "cl6-q2", domain: "2b", kind: "choice",
        prompt: "What time was the train due to arrive?",
        options: ["10:15", "11:29", "12:05", "1:45"],
        correctIndex: 1,
        explanation: "The extract states: 'The 11:29 train would round the bend in minutes.'",
      },
      {
        id: "cl6-q3", domain: "2d", kind: "choice",
        prompt: "Why did the children choose bright red cloth for their flags?",
        options: [
          "Red was the only colour they liked",
          "Red stands out as an urgent danger or stop signal to drivers",
          "Red cloth keeps the wind away",
          "They wanted to decorate the hillside",
        ],
        correctIndex: 1,
        explanation: "Red signals danger and stop on railways and is easy for a driver to spot quickly.",
      },
      {
        id: "cl6-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "The tracks were blocked by a landslide of trees and boulders.", answer: true },
          { text: "The children bought proper flags from the station.", answer: false },
          { text: "They acted quickly and bravely to warn the train.", answer: true },
        ],
        explanation: "They improvised homemade red warning flags to alert the oncoming train.",
      },
    ]
  ),
  makeClassic(
    "cl-7",
    "The Broken Bridge",
    "Black Beauty",
    "Anna Sewell",
    1877,
    "The wind roared through the valley as the swollen river surged dangerously close to the wooden bridge. The moment my front hooves touched the first plank, I knew something was wrong and planted my feet firmly. Even when my master urged me forward with the whip, I refused to budge. Seconds later, a shout from the tollgate warned that the middle arch had washed away.",
    (idx) => [
      {
        id: "cl7-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the verb meaning to move even slightly.",
        correctTokenIndex: idx("budge"), targetWord: "budge",
        explanation: "'budge' means to shift or move slightly—here showing the horse stood completely firm.",
      },
      {
        id: "cl7-q2", domain: "2b", kind: "choice",
        prompt: "What had happened to the wooden bridge?",
        options: [
          "It was covered in fresh snow",
          "Its middle arch had washed away",
          "A fallen tree blocked the entrance",
          "Painters had closed it for repairs",
        ],
        correctIndex: 1,
        explanation: "A shout from the tollgate warned 'that the middle arch had washed away'.",
      },
      {
        id: "cl7-q3", domain: "2d", kind: "choice",
        prompt: "How did Black Beauty's refusal affect his master?",
        options: [
          "It trapped them both on the hill",
          "It probably saved their lives from plunging into the river",
          "It broke the wooden carriage wheels",
          "It made the river flood even faster",
        ],
        correctIndex: 1,
        explanation: "By refusing to step onto the broken bridge, Black Beauty stopped them falling into the flood.",
      },
      {
        id: "cl7-q4", domain: "2e", kind: "choice",
        prompt: "How is Black Beauty's master most likely to react once he realises the truth?",
        options: [
          "He will be grateful and praise the horse",
          "He will try to jump across the gap anyway",
          "He will sell the horse immediately",
          "He will throw away the carriage lantern",
        ],
        correctIndex: 0,
        explanation: "Once he discovers the horse sensed danger and saved them, relief and gratitude will follow.",
      },
    ]
  ),
  makeClassic(
    "cl-8",
    "The Cold Counting-House",
    "A Christmas Carol",
    "Charles Dickens",
    1843,
    "The London fog poured through every keyhole so densely that the houses across the narrow court looked like mere phantoms. Inside the counting-house, Scrooge kept the door open so he could watch his clerk shivering over a tiny coal fire that looked like one glowing ember. Scrooge kept the coal-box in his own room, and whenever Bob reached for a shovel, his master threatened to dismiss him.",
    (idx) => [
      {
        id: "cl8-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning ghosts or shadowy figures.",
        correctTokenIndex: idx("phantoms"), targetWord: "phantoms",
        explanation: "'phantoms' means ghosts or pale, shadowy shapes barely visible through fog.",
      },
      {
        id: "cl8-q2", domain: "2b", kind: "choice",
        prompt: "Where did Scrooge keep the coal-box?",
        options: ["Outside in the snowy yard", "In his own room", "By the clerk's feet", "Inside the cupboard"],
        correctIndex: 1,
        explanation: "The text says 'Scrooge kept the coal-box in his own room'.",
      },
      {
        id: "cl8-q3", domain: "2d", kind: "choice",
        prompt: "What does this extract suggest about Scrooge's character?",
        options: [
          "He is generous and thoughtful",
          "He is stingy, harsh and uncaring toward his worker",
          "He enjoys chatting cheerfully with Bob",
          "He is forgetful about buying coal",
        ],
        correctIndex: 1,
        explanation: "Leaving Bob with one glowing ember and threatening to sack him shows cruelty and miserliness.",
      },
      {
        id: "cl8-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "The fog outside was thick enough to hide the houses opposite.", answer: true },
          { text: "Bob had a roaring, blazing fire beside his desk.", answer: false },
          { text: "Scrooge kept his office door open to watch his clerk.", answer: true },
        ],
        explanation: "The fog was dense, Bob had only one tiny ember, and Scrooge kept the door open to spy on him.",
      },
    ]
  ),
  makeClassic(
    "cl-9",
    "The Edge of the Moor",
    "The Hound of the Baskervilles",
    "Arthur Conan Doyle",
    1902,
    "As our carriage climbed the steep moorland track, the bright hedges gave way to barren heather and jagged granite peaks veiled in drifting mist. Not a single cottage broke the bleak horizon. Dr Watson stared uneasily across the vast expanse of Grimpen Mire, where treacherous green patches hid bottomless pools ready to swallow any traveller foolish enough to stray from the narrow path.",
    (idx) => [
      {
        id: "cl9-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning dangerously misleading or unsafe.",
        correctTokenIndex: idx("treacherous"), targetWord: "treacherous",
        explanation: "'treacherous' means hiding hidden danger—here boggy patches pretending to be solid grass.",
      },
      {
        id: "cl9-q2", domain: "2b", kind: "choice",
        prompt: "What lay beneath the green patches of Grimpen Mire?",
        options: ["Deep granite caves", "Bottomless pools", "Abandoned cottages", "Ancient bridges"],
        correctIndex: 1,
        explanation: "The extract warns that 'bottomless pools' lay beneath the green patches.",
      },
      {
        id: "cl9-q3", domain: "2d", kind: "choice",
        prompt: "What mood does the author create in this setting?",
        options: [
          "Warm, lively and festive",
          "Eerie, lonely and menacing",
          "Silly and light-hearted",
          "Busy and crowded",
        ],
        correctIndex: 1,
        explanation: "Words like 'barren', 'veiled in drifting mist', 'bleak', and 'treacherous' build suspense and dread.",
      },
      {
        id: "cl9-q4", domain: "2e", kind: "choice",
        prompt: "Why will the characters need to be careful later in the story?",
        options: [
          "Stepping off the path in the mist could lead into deadly bogs",
          "Too many tourists block the roads",
          "The sun is too bright to see clearly",
          "There are too many shops open late",
        ],
        correctIndex: 0,
        explanation: "With mist, zero cottages, and bottomless pools, straying from the path is life-threatening.",
      },
    ]
  ),
  makeClassic(
    "cl-10",
    "The Cyclone",
    "The Wonderful Wizard of Oz",
    "L. Frank Baum",
    1900,
    "From the far north came a low wail of wind, bowing the dry prairie grass into flat silver waves. Aunt Em yelled for Dorothy to hurry down into the storm cellar, yet before the terrified girl could reach the trapdoor, a colossal gust struck the timber house squarely. With a dizzying lurch, the entire wooden dwelling lifted off the earth and spun skywards like a swirling top.",
    (idx) => [
      {
        id: "cl10-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the adjective meaning enormous or gigantic.",
        correctTokenIndex: idx("colossal"), targetWord: "colossal",
        explanation: "'colossal' means huge or enormously powerful.",
      },
      {
        id: "cl10-q2", domain: "2b", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "Aunt Em told Dorothy to run to the storm cellar.", answer: true },
          { text: "Dorothy reached the cellar before the wind hit.", answer: false },
          { text: "The whole house was lifted into the air.", answer: true },
        ],
        explanation: "The gust struck before Dorothy reached the trapdoor, lifting the whole house skywards.",
      },
      {
        id: "cl10-q3", domain: "2d", kind: "choice",
        prompt: "Why does the author compare the spinning house to a 'swirling top'?",
        options: [
          "To show the house was painted bright stripes",
          "To help the reader picture how fast and helplessly it rotated",
          "To prove Dorothy was playing a board game",
          "To show the wind was gentle and quiet",
        ],
        correctIndex: 1,
        explanation: "A spinning top instantly pictures rapid rotation in the air.",
      },
      {
        id: "cl10-q4", domain: "2c", kind: "choice",
        prompt: "What is the main event in this extract?",
        options: [
          "Dorothy plants flowers across the prairie.",
          "A fierce cyclone rips Dorothy's house into the sky.",
          "Aunt Em paints the trapdoor to the cellar.",
          "Dorothy travels along a brick road.",
        ],
        correctIndex: 1,
        explanation: "Everything leads up to the cyclone lifting the farmhouse into the air.",
      },
    ]
  ),
  makeClassic(
    "cl-11",
    "The Sand-Fairy",
    "Five Children and It",
    "E. Nesbit",
    1902,
    "Digging furiously in the warm gravel-pit, the children suddenly heard a muffled grumble right beneath their spades. Out crawled the strangest creature imaginable: furry like a spider, with long ears like a bat and eyes mounted on flexible horns like a snail. Shaking sand from its whiskers, the grumpy Psammead blinked crossly and snapped that they had rudely interrupted its afternoon nap.",
    (idx) => [
      {
        id: "cl11-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the word meaning able to bend easily.",
        correctTokenIndex: idx("flexible"), targetWord: "flexible",
        explanation: "'flexible' means bendy or able to move in different directions without breaking.",
      },
      {
        id: "cl11-q2", domain: "2b", kind: "choice",
        prompt: "What were the creature's ears compared to?",
        options: ["A fox's ears", "A bat's ears", "A rabbit's ears", "A mouse's ears"],
        correctIndex: 1,
        explanation: "It had 'long ears like a bat'.",
      },
      {
        id: "cl11-q3", domain: "2d", kind: "choice",
        prompt: "How did the Psammead feel when the children dug it up?",
        options: [
          "Delighted to have visitors",
          "Annoyed and bad-tempered",
          "Shy and frightened",
          "Excited to play hide-and-seek",
        ],
        correctIndex: 1,
        explanation: "It grumbled, blinked 'crossly', and 'snapped' about its interrupted nap.",
      },
      {
        id: "cl11-q4", domain: "2c", kind: "true_false",
        prompt: "Mark each statement True or False.",
        statements: [
          { text: "The children found the creature in a gravel-pit.", answer: true },
          { text: "Its eyes sat on bendy snail-like horns.", answer: true },
          { text: "It politely thanked the children for waking it up.", answer: false },
        ],
        explanation: "The grumpy Psammead scolded them for interrupting its afternoon nap.",
      },
    ]
  ),
  makeClassic(
    "cl-12",
    "Waiting at Bright River",
    "Anne of Green Gables",
    "L. M. Montgomery",
    1908,
    "When Matthew drove up to the quiet country station, only one slender girl waited beside an ancient carpetbag on the platform. She wore a faded dress and two thick braids of vivid red hair, yet her eyes shone with unmistakable eagerness. Before Matthew could even utter a greeting, she burst into delighted chatter about the blossoming cherry trees lining the lane outside.",
    (idx) => [
      {
        id: "cl12-q1", domain: "2a", kind: "find_word",
        prompt: "Find and tap the adjective describing bright, intense red hair.",
        correctTokenIndex: idx("vivid"), targetWord: "vivid",
        explanation: "'vivid' means strikingly bright, strong, and clear in colour.",
      },
      {
        id: "cl12-q2", domain: "2b", kind: "choice",
        prompt: "What was waiting beside the girl on the platform?",
        options: ["A shiny leather trunk", "An ancient carpetbag", "A wooden birdcage", "A stack of books"],
        correctIndex: 1,
        explanation: "The text describes 'an ancient carpetbag on the platform'.",
      },
      {
        id: "cl12-q3", domain: "2d", kind: "choice",
        prompt: "What impression do we get of Anne's personality?",
        options: [
          "Quiet, grumpy and uninterested",
          "Enthusiastic, talkative and appreciative of nature",
          "Rude and impatient with strangers",
          "Shy and afraid to speak",
        ],
        correctIndex: 1,
        explanation: "Shining eyes and delighted chatter about blossoming cherry trees show lively warmth and wonder.",
      },
      {
        id: "cl12-q4", domain: "2e", kind: "choice",
        prompt: "What will the carriage ride home probably be like?",
        options: [
          "Completely silent the entire way",
          "Full of Anne's lively stories and descriptions",
          "Short because the station is next door",
          "Spent looking for a missing suitcase",
        ],
        correctIndex: 1,
        explanation: "Since she began chattering before Matthew even spoke, she will likely talk enthusiastically all the way.",
      },
    ]
  ),
];
