import type { GpsQuestion } from "./types";

/**
 * Original SATs-format KS2 English GPS Paper 1: Questions (Set A)
 * 50 original questions = 50 marks, 45 min, 100% auto-marked.
 * Domain balance: G1 (11), G2 (4), G3 (7), G4 (7), G5 (13), G6 (4), G7 (4) = 50.
 * Zero overlap with published 2024–2026 STA papers.
 */
export const PAPER1_GPS_SET_A: GpsQuestion[] = [
  // 1 (G5)
  {
    id: "gpsa-1", number: 1, marks: 1, domain: "G5", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence must end with a question mark?",
    options: [
      "Ben asked whether the library was open",
      "Are we walking past the bakery today",
      "I will find out when the match begins",
      "Mum told us to pack warm scarves",
    ],
    correctIndex: 1,
    optionHints: {
      0: "This reports what Ben asked rather than asking a direct question.",
      2: "'I will find out...' is a statement, not a direct question.",
    },
    explanation: "'Are we walking past the bakery today?' starts with the verb 'Are' and asks a direct question.",
  },
  // 2 (G7)
  {
    id: "gpsa-2", number: 2, marks: 1, domain: "G7", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence is the most formal?",
    options: [
      "Grab a chair, mate!",
      "Pop yourself down there, won't you?",
      "Could you kindly take a seat?",
      "Come on, sit down quick.",
    ],
    correctIndex: 2,
    optionHints: {
      1: "Question tags like 'won't you?' sound chatty and informal.",
    },
    explanation: "'Could you kindly take a seat?' uses polite, standard formal language with no slang or contractions.",
  },
  // 3 (G6)
  {
    id: "gpsa-3", number: 3, marks: 1, domain: "G6", kind: "match_pairs", source: "Original SATs Mock",
    prompt: "Match each root word to the suffix that forms a new word. Use each suffix once.",
    leftHeader: "Word", rightHeader: "Suffix",
    left: ["agree", "courage", "kind", "care"],
    right: ["ness", "less", "ment", "ous"],
    correctMap: [2, 3, 0, 1],
    explanation: "agreement, courageous, kindness, careless.",
  },
  // 4 (G5)
  {
    id: "gpsa-4", number: 4, marks: 1, domain: "G5", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence uses a pair of dashes correctly for parenthesis?",
    options: [
      "Toby – our newest – puppy loves chasing leaves.",
      "Toby – our newest puppy – loves chasing leaves.",
      "Toby our newest – puppy – loves chasing leaves.",
      "Toby our newest puppy – loves chasing – leaves.",
    ],
    correctIndex: 1,
    optionHints: {
      0: "Removing 'our newest' leaves 'Toby puppy loves chasing leaves', which makes no sense.",
    },
    explanation: "Remove 'our newest puppy' and 'Toby loves chasing leaves.' still reads cleanly.",
  },
  // 5 (G5)
  {
    id: "gpsa-5", number: 5, marks: 1, domain: "G5", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence uses a colon correctly to introduce a list?",
    options: [
      "Pack: these essentials a torch, a map and snacks.",
      "Pack these: essentials a torch, a map and snacks.",
      "Pack these essentials: a torch, a map and snacks.",
      "Pack these essentials a torch: a map and snacks.",
    ],
    correctIndex: 2,
    explanation: "A colon introducing a list must follow a complete clause: 'Pack these essentials:'.",
  },
  // 6 (G7)
  {
    id: "gpsa-6", number: 6, marks: 1, domain: "G7", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence is NOT written in Standard English?",
    options: [
      "They were laughing throughout the play.",
      "Sam wrote a neat summary of the chapter.",
      "I seen three squirrels beside the pond.",
      "We bought two cartons of orange juice.",
    ],
    correctIndex: 2,
    explanation: "Standard English uses 'I saw', not 'I seen'.",
  },
  // 7 (G2)
  {
    id: "gpsa-7", number: 7, marks: 1, domain: "G2", kind: "classify_rows", source: "Original SATs Mock",
    prompt: "Label each sentence as a Question, Statement or Command.",
    categories: ["Question", "Statement", "Command"],
    rows: [
      { text: "Close the window before it rains.", correctCategory: 2 },
      { text: "Have you fed the goldfish yet?", correctCategory: 0 },
      { text: "The bus arrives at half past eight.", correctCategory: 1 },
    ],
    explanation: "'Close...' is a command, 'Have you...?' is a question, and 'The bus arrives...' is a statement.",
  },
  // 8 (G6)
  {
    id: "gpsa-8", number: 8, marks: 1, domain: "G6", kind: "choice", source: "Original SATs Mock",
    prompt: "Which word is a synonym of 'fragile' in the sentence below?",
    context: "Wrap the fragile vase carefully in bubble wrap.",
    underline: "fragile",
    options: ["sturdy", "delicate", "heavy", "ancient"],
    correctIndex: 1,
    explanation: "'Fragile' means easily broken, so 'delicate' is its synonym.",
  },
  // 9 (G5)
  {
    id: "gpsa-9", number: 9, marks: 1, domain: "G5", kind: "tap_gaps", source: "Original SATs Mock",
    prompt: "Tap where the comma goes after the fronted adverbial.",
    tokens: ["Before", "sunrise", "the", "fishermen", "sailed", "out."],
    symbol: ",",
    correctGaps: [2],
    wrongGapHints: { 1: "Keep the whole fronted adverbial 'Before sunrise' together before the comma." },
    explanation: "Place the comma straight after 'Before sunrise': Before sunrise, the fishermen sailed out.",
  },
  // 10 (G1)
  {
    id: "gpsa-10", number: 10, marks: 1, domain: "G1", kind: "tap_words", source: "Original SATs Mock",
    prompt: "Tap the 2 nouns in the sentence below.",
    tokens: ["The", "gentle", "breeze", "shook", "the", "golden", "leaves."],
    correctIndices: [2, 6], selectCount: 2,
    wrongTokenHints: { 1: "'gentle' is an adjective describing the breeze.", 5: "'golden' is an adjective describing the leaves." },
    explanation: "Nouns are naming words: 'breeze' and 'leaves'.",
  },
  // 11 (G1)
  {
    id: "gpsa-11", number: 11, marks: 1, domain: "G1", kind: "tap_words", source: "Original SATs Mock",
    prompt: "Tap the 2 verbs in the sentence below.",
    tokens: ["Quickly", "Ella", "opened", "the", "gate", "and", "waved", "goodbye."],
    correctIndices: [2, 6], selectCount: 2,
    wrongTokenHints: { 0: "'Quickly' is an adverb telling us how she opened it." },
    explanation: "The action verbs are 'opened' and 'waved'.",
  },
  // 12 (G1)
  {
    id: "gpsa-12", number: 12, marks: 1, domain: "G1", kind: "tap_words", source: "Original SATs Mock",
    prompt: "Tap the 2 adjectives in the sentence below.",
    tokens: ["Two", "noisy", "gulls", "circled", "above", "the", "wooden", "pier."],
    correctIndices: [1, 6], selectCount: 2,
    wrongTokenHints: { 0: "'Two' is a determiner (number), not an adjective." },
    explanation: "'noisy' describes the gulls and 'wooden' describes the pier.",
  },
  // 13 (G3)
  {
    id: "gpsa-13", number: 13, marks: 1, domain: "G3", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence contains a relative clause?",
    options: [
      "We watched a film and ate popcorn.",
      "The jacket that I borrowed felt too warm.",
      "After dinner, Max washed the dishes.",
      "She sang softly during the concert.",
    ],
    correctIndex: 1,
    explanation: "'that I borrowed' is a relative clause adding detail about 'The jacket'.",
  },
  // 14 (G4)
  {
    id: "gpsa-14", number: 14, marks: 1, domain: "G4", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence is written in the past progressive tense?",
    options: [
      "Omar painted a bright sunset.",
      "Omar has painted a bright sunset.",
      "Omar was painting a bright sunset.",
      "Omar paints bright sunsets.",
    ],
    correctIndex: 2,
    explanation: "Past progressive uses 'was/were' + '-ing' verb: 'was painting'.",
  },
  // 15 (G5)
  {
    id: "gpsa-15", number: 15, marks: 1, domain: "G5", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence uses inverted commas for direct speech correctly?",
    options: [
      "\"Wait by the oak tree\", called Priya.",
      "\"Wait by the oak tree,\" called Priya.",
      "Wait by the oak tree, \"called Priya.\"",
      "\"Wait by the oak tree\" called, Priya.",
    ],
    correctIndex: 1,
    explanation: "The comma goes inside the closing inverted commas before the reporting clause.",
  },
  // 16 (G1)
  {
    id: "gpsa-16", number: 16, marks: 1, domain: "G1", kind: "choice", source: "Original SATs Mock",
    prompt: "Which word is a preposition in the sentence below?",
    context: "A shiny coin slipped between the sofa cushions.",
    underline: "between",
    options: ["shiny", "slipped", "between", "cushions"],
    correctIndex: 2,
    explanation: "'between' shows the position of the coin relative to the cushions.",
  },
  // 17 (G2)
  {
    id: "gpsa-17", number: 17, marks: 1, domain: "G2", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence is a true grammatical exclamation?",
    options: [
      "Hurry up right now!",
      "What a breathtaking view that is!",
      "That cake tastes delicious!",
      "Watch out for the wet floor!",
    ],
    correctIndex: 1,
    explanation: "A grammatical exclamation begins with 'What' or 'How' and contains a verb ('is').",
  },
  // 18 (G4)
  {
    id: "gpsa-18", number: 18, marks: 1, domain: "G4", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence is written in the passive voice?",
    options: [
      "The goalkeeper caught the curling shot.",
      "The curling shot was caught by the goalkeeper.",
      "The goalkeeper jumped across the goal.",
      "Everyone cheered after the fine save.",
    ],
    correctIndex: 1,
    explanation: "In the passive voice, the subject ('The curling shot') receives the action ('was caught').",
  },
  // 19 (G3)
  {
    id: "gpsa-19", number: 19, marks: 1, domain: "G3", kind: "tap_words", source: "Original SATs Mock",
    prompt: "Tap the subordinating conjunction in the sentence below.",
    tokens: ["We", "stayed", "indoors", "because", "heavy", "hail", "began", "falling."],
    correctIndices: [3], selectCount: 1,
    explanation: "'because' introduces the subordinate clause 'because heavy hail began falling'.",
  },
  // 20 (G5)
  {
    id: "gpsa-20", number: 20, marks: 1, domain: "G5", kind: "short_text", source: "Original SATs Mock",
    prompt: "Write the contracted form of 'does not' with the apostrophe in the correct place.",
    blanks: [{
      label: "Contraction",
      accepted: ["doesn't"],
      placeholder: "Type word…",
      caseSensitive: false,
      hintOnCaseOrPunct: "Don't forget the apostrophe replacing the missing 'o' in 'doesn't'.",
    }],
    explanation: "The apostrophe replaces the missing letter 'o': doesn't.",
  },
  // 21 (G1)
  {
    id: "gpsa-21", number: 21, marks: 1, domain: "G1", kind: "tap_words", source: "Original SATs Mock",
    prompt: "Tap the 2 determiners in the sentence below.",
    tokens: ["Many", "birds", "built", "their", "nests", "in", "tall", "trees."],
    correctIndices: [0, 3], selectCount: 2,
    wrongTokenHints: { 6: "'tall' is an adjective — 'their' is the possessive determiner." },
    explanation: "'Many' and 'their' introduce the nouns 'birds' and 'nests'.",
  },
  // 22 (G4)
  {
    id: "gpsa-22", number: 22, marks: 1, domain: "G4", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence uses the present perfect tense?",
    options: [
      "Noah cycles to school every morning.",
      "Noah cycled to school yesterday.",
      "Noah has cycled to school all week.",
      "Noah was cycling to school at eight.",
    ],
    correctIndex: 2,
    explanation: "Present perfect combines 'has/have' with a past participle: 'has cycled'.",
  },
  // 23 (G5)
  {
    id: "gpsa-23", number: 23, marks: 1, domain: "G5", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence uses an apostrophe for plural possession correctly?",
    options: [
      "The puppy's bowls were washed.",
      "The puppies' bowls were washed.",
      "The puppie's bowls were washed.",
      "The puppies bowls' were washed.",
    ],
    correctIndex: 1,
    explanation: "For plural nouns ending in 's' ('puppies'), place the apostrophe after the 's': puppies'.",
  },
  // 24 (G6)
  {
    id: "gpsa-24", number: 24, marks: 1, domain: "G6", kind: "choice", source: "Original SATs Mock",
    prompt: "Which prefix turns 'possible' into its antonym?",
    options: ["un-", "dis-", "im-", "mis-"],
    correctIndex: 2,
    explanation: "The correct prefix before 'p' is 'im-': impossible.",
  },
  // 25 (G3)
  {
    id: "gpsa-25", number: 25, marks: 1, domain: "G3", kind: "classify_rows", source: "Original SATs Mock",
    prompt: "Tick whether each underlined group of words is a Main clause or a Subordinate clause.",
    categories: ["Main", "Subordinate"],
    rows: [
      { text: "Although it was chilly", correctCategory: 1 },
      { text: "we ate our picnic outside", correctCategory: 0 },
      { text: "before the dark clouds gathered", correctCategory: 1 },
    ],
    explanation: "'we ate our picnic outside' makes sense on its own (main); the other two start with subordinating conjunctions.",
  },
  // 26 (G1)
  {
    id: "gpsa-26", number: 26, marks: 1, domain: "G1", kind: "choice", source: "Original SATs Mock",
    prompt: "Which word is a modal verb in the sentence below?",
    context: "You should check your spelling before handing in your story.",
    options: ["check", "should", "before", "story"],
    correctIndex: 1,
    explanation: "'should' is a modal verb showing advice or obligation.",
  },
  // 27 (G5)
  {
    id: "gpsa-27", number: 27, marks: 1, domain: "G5", kind: "tap_gaps", source: "Original SATs Mock",
    prompt: "Tap where the semi-colon belongs to link the two closely related main clauses.",
    tokens: ["The", "bell", "rang", "loudly", "the", "hall", "fell", "silent."],
    symbol: ";",
    correctGaps: [4],
    explanation: "Place the semi-colon between the two complete clauses: 'The bell rang loudly; the hall fell silent.'",
  },
  // 28 (G5)
  {
    id: "gpsa-28", number: 28, marks: 1, domain: "G5", kind: "short_text", source: "Original SATs Mock",
    prompt: "Rewrite the sentence below with a capital letter and full stop.",
    context: "rain tapped gently on the skylight",
    blanks: [{
      label: "Sentence",
      accepted: ["Rain tapped gently on the skylight."],
      placeholder: "Type corrected sentence…",
      caseSensitive: true,
      requirePunctuation: true,
      hintOnCaseOrPunct: "Start with a capital 'R' and end with a full stop.",
    }],
    explanation: "Every statement starts with a capital letter and ends with a full stop: Rain tapped gently on the skylight.",
  },
  // 29 (G7)
  {
    id: "gpsa-29", number: 29, marks: 1, domain: "G7", kind: "tap_words", source: "Original SATs Mock",
    prompt: "Tap the 2 more formal words from the underlined pairs.",
    tokens: ["Please", "submit", "/", "hand in", "your", "form", "to", "assist", "/", "help", "our", "office."],
    correctIndices: [1, 7], selectCount: 2,
    wrongTokenHints: { 3: "'hand in' is informal — 'submit' is formal.", 9: "'help' is less formal than 'assist'." },
    explanation: "Formal vocabulary: 'submit' and 'assist'.",
  },
  // 30 (G1)
  {
    id: "gpsa-30", number: 30, marks: 1, domain: "G1", kind: "tap_words", source: "Original SATs Mock",
    prompt: "Tap the possessive pronoun in the sentence below.",
    tokens: ["Maya", "forgot", "her", "compass,", "so", "I", "lent", "her", "mine."],
    correctIndices: [8], selectCount: 1,
    wrongTokenHints: { 2: "'her' comes before 'compass', so it is a determiner here." },
    explanation: "'mine' replaces 'my compass', making it a possessive pronoun.",
  },
  // 31 (G4)
  {
    id: "gpsa-31", number: 31, marks: 1, domain: "G4", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence uses the subjunctive form?",
    options: [
      "If I was tired, I went to bed early.",
      "If I were the headteacher, I would extend playtime.",
      "I am hoping to visit the coast soon.",
      "She plays violin in the orchestra.",
    ],
    correctIndex: 1,
    explanation: "The subjunctive uses 'were' instead of 'was' for wishes and hypothetical 'if' clauses.",
  },
  // 32 (G3)
  {
    id: "gpsa-32", number: 32, marks: 1, domain: "G3", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence contains a coordinating conjunction?",
    options: [
      "We hurried home when the rain began.",
      "I wanted to swim, yet the pool was shut.",
      "Although he yawned, he finished his book.",
      "Because it was icy, buses arrived late.",
    ],
    correctIndex: 1,
    explanation: "'yet' is a FANBOYS coordinating conjunction joining two main clauses.",
  },
  // 33 (G5)
  {
    id: "gpsa-33", number: 33, marks: 1, domain: "G5", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence uses hyphens correctly to avoid ambiguity?",
    options: [
      "We spotted a man eating-shark near the boat.",
      "We spotted a man-eating shark near the boat.",
      "We spotted a man eating shark-near the boat.",
      "We spotted a-man eating shark near the boat.",
    ],
    correctIndex: 1,
    explanation: "Hyphenating 'man-eating' makes clear the shark eats people rather than a man eating shark.",
  },
  // 34 (G1)
  {
    id: "gpsa-34", number: 34, marks: 1, domain: "G1", kind: "tap_words", source: "Original SATs Mock",
    prompt: "Tap the 2 adverbs in the sentence below.",
    tokens: ["Later", "the", "choir", "sang", "proudly", "on", "the", "stage."],
    correctIndices: [0, 4], selectCount: 2,
    explanation: "'Later' tells us when, and 'proudly' tells us how the choir sang.",
  },
  // 35 (G6)
  {
    id: "gpsa-35", number: 35, marks: 1, domain: "G6", kind: "choice", source: "Original SATs Mock",
    prompt: "Which word is an antonym of 'generous'?",
    options: ["kind", "selfish", "cheerful", "wealthy"],
    correctIndex: 1,
    explanation: "The opposite of giving freely ('generous') is keeping everything for yourself ('selfish').",
  },
  // 36 (G2)
  {
    id: "gpsa-36", number: 36, marks: 1, domain: "G2", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence is a command?",
    options: [
      "You might enjoy this adventure story.",
      "Will you pass the glue stick, please?",
      "Fold the paper neatly in half.",
      "How tall the sunflowers grew!",
    ],
    correctIndex: 2,
    explanation: "'Fold...' begins with an imperative verb giving an instruction.",
  },
  // 37 (G4)
  {
    id: "gpsa-37", number: 37, marks: 1, domain: "G4", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence uses the past perfect tense?",
    options: [
      "Liam had finished his lunch before the bell rang.",
      "Liam finishes his lunch at noon.",
      "Liam was finishing his lunch slowly.",
      "Liam has finished his lunch already.",
    ],
    correctIndex: 0,
    explanation: "Past perfect uses 'had' + past participle ('had finished') for an earlier past action.",
  },
  // 38 (G5)
  {
    id: "gpsa-38", number: 38, marks: 1, domain: "G5", kind: "tap_gaps", source: "Original SATs Mock",
    prompt: "Tap where the 2 commas go around the relative clause.",
    tokens: ["My", "bicycle", "which", "is", "bright", "green", "needs", "oil."],
    symbol: ",",
    correctGaps: [2, 6],
    explanation: "Place commas around the embedded clause: My bicycle, which is bright green, needs oil.",
  },
  // 39 (G1)
  {
    id: "gpsa-39", number: 39, marks: 1, domain: "G1", kind: "choice", source: "Original SATs Mock",
    prompt: "In which sentence is 'race' used as a noun?",
    options: [
      "Let us race to the red signpost.",
      "The swimmers race across the pool.",
      "Dad entered a ten-kilometre race.",
      "Do not race down the stairs.",
    ],
    correctIndex: 2,
    explanation: "In 'a ten-kilometre race', 'race' names an event and follows a determiner ('a').",
  },
  // 40 (G3)
  {
    id: "gpsa-40", number: 40, marks: 1, domain: "G3", kind: "choice", source: "Original SATs Mock",
    prompt: "Which underlined part is an expanded noun phrase?",
    options: [
      "jumped gracefully",
      "the old brass lantern on the shelf",
      "because we hurried",
      "was whistling softly",
    ],
    correctIndex: 1,
    explanation: "'the old brass lantern on the shelf' expands the noun 'lantern' with determiner, adjectives and prepositional phrase.",
  },
  // 41 (G7)
  {
    id: "gpsa-41", number: 41, marks: 1, domain: "G7", kind: "choice", source: "Original SATs Mock",
    prompt: "Choose the Standard English word to complete the sentence.",
    context: "Every one of the players _____ ready to begin.",
    options: ["were", "was", "are", "be"],
    correctIndex: 1,
    explanation: "'Every one' is singular, so Standard English uses 'was'.",
  },
  // 42 (G5)
  {
    id: "gpsa-42", number: 42, marks: 1, domain: "G5", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence uses brackets accurately?",
    options: [
      "Mount Snowdon (the highest peak in Wales) attracts walkers.",
      "Mount Snowdon the highest peak (in Wales) attracts walkers.",
      "Mount (Snowdon the highest peak) in Wales attracts walkers.",
      "Mount Snowdon the highest (peak in Wales attracts) walkers.",
    ],
    correctIndex: 0,
    explanation: "Removing '(the highest peak in Wales)' leaves 'Mount Snowdon attracts walkers.' completely clear.",
  },
  // 43 (G4)
  {
    id: "gpsa-43", number: 43, marks: 1, domain: "G4", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence is written in the active voice?",
    options: [
      "The fence was repaired by my uncle.",
      "The cake was baked by Year 6.",
      "My uncle repaired the broken fence.",
      "The letter was posted yesterday morning.",
    ],
    correctIndex: 2,
    explanation: "The subject ('My uncle') performs the action ('repaired') directly.",
  },
  // 44 (G1)
  {
    id: "gpsa-44", number: 44, marks: 1, domain: "G1", kind: "choice", source: "Original SATs Mock",
    prompt: "Which word belongs to the same word family as 'decide'?",
    options: ["describe", "decision", "divide", "decorate"],
    correctIndex: 1,
    explanation: "'decision' shares the root and meaning of 'decide'.",
  },
  // 45 (G3)
  {
    id: "gpsa-45", number: 45, marks: 1, domain: "G3", kind: "tap_words", source: "Original SATs Mock",
    prompt: "Tap the relative pronoun in the sentence below.",
    tokens: ["The", "author", "who", "wrote", "that", "novel", "visited", "us."],
    correctIndices: [2], selectCount: 1,
    explanation: "'who' is the relative pronoun referring back to 'The author'.",
  },
  // 46 (G5)
  {
    id: "gpsa-46", number: 46, marks: 1, domain: "G5", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence uses commas correctly in a list?",
    options: [
      "We saw deer, foxes badgers and owls.",
      "We saw deer, foxes, badgers and owls.",
      "We saw, deer foxes, badgers, and owls.",
      "We saw deer foxes, badgers, and, owls.",
    ],
    correctIndex: 1,
    explanation: "Separate list items with commas before the final 'and': deer, foxes, badgers and owls.",
  },
  // 47 (G4)
  {
    id: "gpsa-47", number: 47, marks: 1, domain: "G4", kind: "short_text", source: "Original SATs Mock",
    prompt: "Change the underlined verb from past tense to present tense: 'We swam across the lake.'",
    blanks: [{
      label: "Present verb",
      accepted: ["swim"],
      placeholder: "Type verb…",
      caseSensitive: false,
    }],
    explanation: "The present tense of 'swam' is 'swim'.",
  },
  // 48 (G2)
  {
    id: "gpsa-48", number: 48, marks: 1, domain: "G2", kind: "choice", source: "Original SATs Mock",
    prompt: "Which sentence uses a question tag accurately?",
    options: [
      "It is sunny today, isn't it?",
      "It is sunny today, is it.",
      "It is sunny today, doesn't it?",
      "It is sunny today, wasn't it?",
    ],
    correctIndex: 0,
    explanation: "A positive statement with 'is' pairs with the negative tag 'isn't it?'.",
  },
  // 49 (G1)
  {
    id: "gpsa-49", number: 49, marks: 1, domain: "G1", kind: "match_pairs", source: "Original SATs Mock",
    prompt: "Match each underlined word type to its example.",
    leftHeader: "Word", rightHeader: "Class",
    left: ["slowly", "wooden", "library", "sprint"],
    right: ["Verb", "Adverb", "Noun", "Adjective"],
    correctMap: [1, 3, 2, 0],
    explanation: "slowly = adverb, wooden = adjective, library = noun, sprint = verb.",
  },
  // 50 (G3)
  {
    id: "gpsa-50", number: 50, marks: 1, domain: "G3", kind: "choice", source: "Original SATs Mock",
    prompt: "In which sentence is 'since' used as a subordinating conjunction?",
    options: [
      "We have lived here since 2018.",
      "I haven't seen Sam since Tuesday.",
      "Since it started snowing, school closed early.",
      "They waited outside since noon.",
    ],
    correctIndex: 2,
    explanation: "In 'Since it started snowing', 'since' links a full clause with a verb ('started'), making it a subordinating conjunction.",
  },
];
