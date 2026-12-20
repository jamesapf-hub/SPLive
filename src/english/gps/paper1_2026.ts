import type { GpsQuestion } from "./types";

/**
 * Official 2026 Key Stage 2 English GPS Paper 1: Questions
 * Source: GOV.UK / Standards and Testing Agency (STA/26/9014/e & STA/26/9016/e),
 * re-used under the Open Government Licence v3.0.
 * All 50 questions = 50 marks (47 auto-marked interactive + 3 open self-mark Q15, Q36, Q38).
 */
export const PAPER1_GPS_2026: GpsQuestion[] = [
  {
    id: "gps26-1", number: 1, marks: 1, domain: "G5", kind: "choice", source: "2026 Official",
    prompt: "Which sentence must end with a question mark?",
    options: [
      "Orla wants to know when you are coming to the cinema with us",
      "Will Orla buy tickets for all of us",
      "I will ask Mum if I can come today",
      "I need to find out what time the film starts",
    ],
    correctIndex: 1,
    optionHints: {
      0: "This is a statement reporting what Orla wants to know, not a direct question.",
      3: "'I need to find out...' is a statement about finding out — it doesn't ask a direct question.",
    },
    explanation: "'Will Orla buy tickets for all of us?' is a direct question because it starts with the modal verb 'Will' and expects an answer.",
  },
  {
    id: "gps26-2", number: 2, marks: 1, domain: "G7", kind: "choice", source: "2026 Official",
    prompt: "Which sentence is the most formal?",
    options: [
      "Come on – find a seat!",
      "Sit down, won’t you?",
      "Have a sit-down.",
      "Please be seated.",
    ],
    correctIndex: 3,
    optionHints: {
      0: "Exclamations and 'Come on' are chatty and informal.",
      1: "Question tags like 'won’t you?' and contractions make speech sound informal.",
    },
    explanation: "'Please be seated.' uses polite, standard formal wording with no contractions or slang.",
  },
  {
    id: "gps26-3", number: 3, marks: 1, domain: "G6", kind: "match_pairs", source: "2026 Official",
    prompt: "Match each word to the correct suffix. Use each suffix only once.",
    leftHeader: "Word", rightHeader: "Suffix",
    left: ["develop", "outrage", "weak", "power"],
    right: ["ness", "less", "ment", "ous"],
    correctMap: [2, 3, 0, 1],
    explanation: "development, outrageous, weakness, powerless.",
  },
  {
    id: "gps26-4", number: 4, marks: 1, domain: "G5", kind: "choice", source: "2026 Official",
    prompt: "Which sentence is punctuated correctly?",
    options: [
      "Flo – my youngest – sister is in year three.",
      "Flo – my youngest sister – is in year three.",
      "Flo my youngest – sister – is in year three.",
      "Flo my youngest sister – is in year – three.",
    ],
    correctIndex: 1,
    optionHints: {
      0: "If you remove the dash phrase here, you're left with 'Flo sister is in year three.' — it doesn't make sense!",
    },
    explanation: "The extra information (parenthesis) is 'my youngest sister'. Remove it and 'Flo is in year three.' still makes complete sense.",
  },
  {
    id: "gps26-5", number: 5, marks: 1, domain: "G5", kind: "choice", source: "2026 Official",
    prompt: "Which sentence uses a colon correctly?",
    options: [
      "Plants cannot live without: these three things light, water and nutrients.",
      "Plants cannot live: without these three things light, water and nutrients.",
      "Plants cannot live without these: three things light, water and nutrients.",
      "Plants cannot live without these three things: light, water and nutrients.",
    ],
    correctIndex: 3,
    optionHints: {
      0: "A colon introducing a list must follow a complete clause — 'without:' leaves it unfinished.",
    },
    explanation: "A colon introducing a list goes right after the complete clause: 'Plants cannot live without these three things:'",
  },
  {
    id: "gps26-6", number: 6, marks: 1, domain: "G7", kind: "choice", source: "2026 Official",
    prompt: "Which sentence is NOT written in Standard English?",
    options: [
      "We were all at the skate park yesterday evening.",
      "Jay did a brilliant trick on his skateboard.",
      "I am not as good at them tricks as Jay is.",
      "Jay said he would show me how to improve.",
    ],
    correctIndex: 2,
    explanation: "Standard English uses 'those tricks' (determiner), not 'them tricks'.",
  },
  {
    id: "gps26-7", number: 7, marks: 1, domain: "G5", kind: "choice", source: "2026 Official",
    prompt: "Which sentence is punctuated correctly?",
    options: [
      "We saw horses from the train window?",
      "Look at that horse!",
      "What a lovely sight it was?",
      "Where are the horses.",
    ],
    correctIndex: 1,
    optionHints: {
      2: "'What a lovely sight it was!' is an exclamation, not a question.",
      3: "'Where are the horses?' is a question and needs a question mark.",
    },
    explanation: "'Look at that horse!' is a correctly punctuated exclamation.",
  },
  {
    id: "gps26-8", number: 8, marks: 1, domain: "G6", kind: "choice", source: "2026 Official",
    prompt: "Which word is a synonym of 'apparent' in the sentence below?",
    context: "It was apparent that Yasir had worked hard on his model.",
    underline: "apparent",
    options: ["curious", "surprising", "exciting", "obvious"],
    correctIndex: 3,
    explanation: "'Apparent' means easy to see or clear — so its synonym is 'obvious'.",
  },
  {
    id: "gps26-9", number: 9, marks: 1, domain: "G5", kind: "choice", source: "2026 Official",
    prompt: "Which sentence uses a comma correctly after a fronted adverbial?",
    options: [
      "According to the weather forecast, it will be sunny this afternoon.",
      "Whatever, the cost she was determined that she would own a horse one day.",
      "Unfortunately he overslept and, missed the school trip to the Science Museum.",
      "This is a new game that we learnt, in PE today.",
    ],
    correctIndex: 0,
    optionHints: {
      1: "The fronted adverbial is the whole phrase 'Whatever the cost', so the comma belongs after 'cost'.",
      2: "The fronted adverbial is 'Unfortunately' — the comma belongs straight after it.",
    },
    explanation: "'According to the weather forecast,' is a complete fronted adverbial followed by a comma.",
  },
  {
    id: "gps26-10", number: 10, marks: 1, domain: "G6", kind: "match_pairs", source: "2026 Official",
    prompt: "Match each word to its synonym.",
    leftHeader: "Word", rightHeader: "Synonym",
    left: ["vast", "unpleasant", "agreeable", "tiny"],
    right: ["nasty", "small", "enormous", "pleasant"],
    correctMap: [2, 0, 3, 1],
    explanation: "vast = enormous, unpleasant = nasty, agreeable = pleasant, tiny = small.",
  },
  {
    id: "gps26-11", number: 11, marks: 1, domain: "G7", kind: "tap_words", source: "2026 Official",
    prompt: "Tap the 4 more formal words in the pairs below.",
    //  0   1   2       3   4     5       6        7    8        9   10    11    12    13    14   15   16    17   18       19    20    21     22  23   24  25        26  27 28     29    30  31  32
    tokens: ["We", "are", "writing", "to", "ask", "/", "request", "that", "you", "consider", "/", "think about", "using", "some", "of", "the", "proceeds", "/", "money", "from", "the", "school", "fair", "to", "buy", "/", "purchase", "a", "wooden", "bench", "for", "the", "playground."],
    correctIndices: [6, 9, 16, 26],
    selectCount: 4,
    wrongTokenHints: {
      4: "'ask' is everyday/informal — 'request' is the more formal synonym.",
      11: "'think about' is informal — 'consider' is more formal.",
      18: "'money' is everyday — 'proceeds' is more formal.",
      24: "'buy' is everyday — 'purchase' is more formal.",
    },
    explanation: "Formal choices: request, consider, proceeds, purchase.",
  },
  {
    id: "gps26-12", number: 12, marks: 1, domain: "G5", kind: "tap_gaps", source: "2026 Official",
    prompt: "Tap the 2 gaps to insert a pair of brackets around the extra information.",
    //         0         1   2       3     4      5      6     7   8    9    10  11    12   13       14   15  16 17     18
    tokens: ["Pepper", "a", "black", "cat", "from", "York", "hid", "in", "the", "back", "of", "his", "owner’s", "car", "for", "a", "whole", "night."],
    symbol: "( )",
    correctGaps: [1, 6],
    wrongGapHints: {
      2: "Include the whole noun phrase 'a black cat from York' inside the brackets.",
    },
    explanation: "Pepper (a black cat from York) hid in the back of his owner’s car for a whole night.",
  },
  {
    id: "gps26-13", number: 13, marks: 1, domain: "G4", kind: "choice", source: "2026 Official",
    prompt: "Which underlined verb is in the wrong tense in the sentence below?",
    context: "When you use watercolour paints, it is important that you begin with lighter shades and built up colour gradually.",
    underline: "built",
    options: ["use", "is", "begin", "built"],
    correctIndex: 3,
    explanation: "The sentence is written in the present tense ('use', 'is', 'begin'), so 'built' (past tense) should be 'build'.",
  },
  {
    id: "gps26-14", number: 14, marks: 1, domain: "G5", kind: "tap_gaps", source: "2026 Official",
    prompt: "Tap the 2 gaps to insert a pair of commas around the parenthesis.",
    //         0      1          2          3      4    5     6        7       8      9    10     11    12  13  14     15
    tokens: ["She", "decided", "although", "she", "was", "feeling", "tired", "that", "she", "would", "still", "go", "to", "Rita’s", "party."],
    symbol: ",",
    correctGaps: [2, 7],
    explanation: "She decided, although she was feeling tired, that she would still go to Rita’s party.",
  },
  {
    id: "gps26-15", number: 15, marks: 1, domain: "G4", kind: "self_mark", source: "2026 Official",
    prompt: "Explain how the change of modal verb affects the meaning of the second sentence.",
    context: "1. We will walk home from the station.\n2. We might walk home from the station.",
    markSchemeExamples: [
      "It changes it from a certainty ('will') to a possibility ('might').",
      "It shows that it is not certain they will walk home from the station.",
      "It shows they may or may not walk home.",
    ],
    explanation: "'Will' shows certainty; 'might' shows possibility — so it is no longer guaranteed they will walk home.",
  },
  {
    id: "gps26-16", number: 16, marks: 1, domain: "G3", kind: "choice", source: "2026 Official",
    prompt: "What is the grammatical term for the underlined part of the sentence below?",
    context: "You cannot borrow books from the local library unless you are a member.",
    underline: "unless you are a member",
    options: ["a preposition phrase", "a subordinate clause", "a main clause", "a noun phrase"],
    correctIndex: 1,
    optionHints: {
      0: "It contains a verb ('are'), so it's a clause — not just a phrase.",
      2: "Starting with 'unless' means it cannot stand alone as a sentence.",
    },
    explanation: "'unless you are a member' starts with the subordinating conjunction 'unless' and has a verb ('are'), so it is a subordinate clause.",
  },
  {
    id: "gps26-17", number: 17, marks: 1, domain: "G2", kind: "classify_rows", source: "2026 Official",
    prompt: "Choose whether each sentence is a statement, a command or an exclamation.",
    categories: ["Statement", "Command", "Exclamation"],
    rows: [
      { text: "How I hate tidying my bedroom", correctCategory: 2 },
      { text: "Your bedroom is always neat and tidy", correctCategory: 0 },
      { text: "Before we go out on our bikes, help me tidy my bedroom", correctCategory: 1 },
    ],
    explanation: "'How I hate...' = Exclamation; 'Your bedroom is...' = Statement; 'help me tidy...' = Command.",
  },
  {
    id: "gps26-18", number: 18, marks: 1, domain: "G1", kind: "tap_words", source: "2026 Official",
    prompt: "Tap the conjunction in the sentence below.",
    //         0        1         2     3       4         5        6      7      8         9    10     11      12   13       14    15   16
    tokens: ["Salma", "decided", "to", "cook", "dinner", "while", "her", "mum", "enjoyed", "a", "rest", "after", "a", "tiring", "day", "at", "work."],
    correctIndices: [5],
    selectCount: 1,
    wrongTokenHints: {
      11: "'after' is used here as a preposition before the noun phrase 'a tiring day' — 'while' joins the two clauses!",
    },
    explanation: "'while' is the subordinating conjunction joining the two clauses.",
  },
  {
    id: "gps26-19", number: 19, marks: 1, domain: "G4", kind: "choice", source: "2026 Official",
    prompt: "Which sentence uses the past progressive?",
    options: [
      "What did you do?",
      "What are you doing?",
      "What were you doing?",
      "What could you have done?",
    ],
    correctIndex: 2,
    optionHints: {
      1: "'are ... doing' is the present progressive, not past.",
      0: "'did ... do' is the simple past.",
    },
    explanation: "Past progressive = was/were + -ing verb ('were ... doing').",
  },
  {
    id: "gps26-20", number: 20, marks: 1, domain: "G6", kind: "match_pairs", source: "2026 Official",
    prompt: "Match each prefix to a word to form its antonym. Use each prefix only once.",
    leftHeader: "Prefix", rightHeader: "Word",
    left: ["im", "in", "dis", "de"],
    right: ["direct", "loyal", "construct", "perfect"],
    correctMap: [3, 0, 1, 2],
    explanation: "imperfect, indirect, disloyal, deconstruct.",
  },
  {
    id: "gps26-21", number: 21, marks: 1, domain: "G4", kind: "choice", source: "2026 Official",
    prompt: "Which option completes the sentence in the past perfect?",
    context: "_____ before school.",
    options: [
      "I eat breakfast",
      "I was eating breakfast",
      "I had eaten breakfast",
      "I have eaten breakfast",
    ],
    correctIndex: 2,
    optionHints: {
      3: "'have eaten' is the present perfect — past perfect uses 'had'.",
      1: "'was eating' is the past progressive.",
    },
    explanation: "Past perfect = 'had' + past participle ('had eaten').",
  },
  {
    id: "gps26-22", number: 22, marks: 1, domain: "G1", kind: "tap_words", source: "2026 Official",
    prompt: "Tap the 3 verbs in the sentence below.",
    //         0          1         2       3           4      5     6        7        8       9        10   11       12
    tokens: ["Jackson", "waited", "for", "everyone", "else", "to", "choose", "their", "food", "before", "he", "served", "himself."],
    correctIndices: [1, 6, 11],
    selectCount: 3,
    wrongTokenHints: {
      8: "'food' is a noun (a thing), not a verb.",
      9: "'before' is a subordinating conjunction here.",
    },
    explanation: "The three verbs (actions) are 'waited', 'choose', and 'served'.",
  },
  {
    id: "gps26-23", number: 23, marks: 1, domain: "G1", kind: "short_text", source: "2026 Official",
    prompt: "Insert a relative pronoun to complete the sentence below.",
    context: "The gymnast, _____ has represented his country at the Olympics, will visit our sports club next week.",
    blanks: [{ label: "Relative pronoun", accepted: ["who"], placeholder: "e.g. who / which" }],
    explanation: "Use 'who' because the noun being described ('The gymnast') is a person.",
  },
  {
    id: "gps26-24", number: 24, marks: 1, domain: "G5", kind: "tap_gaps", source: "2026 Official",
    prompt: "Tap the 2 gaps to insert inverted commas (speech marks) around the spoken words.",
    //         0       1        2     3      4     5            6    7    8     9    10   11         12     13         14  15
    tokens: ["Imran", "looked", "up", "from", "the", "microscope.", "I", "can", "see", "the", "bacteria", "really", "clearly!", "he", "exclaimed."],
    symbol: '"',
    correctGaps: [6, 13],
    wrongGapHints: {
      12: "Remember: the closing speech marks go AFTER the exclamation mark ('clearly!”').",
    },
    explanation: "Imran looked up from the microscope. “I can see the bacteria really clearly!” he exclaimed.",
  },
  {
    id: "gps26-25", number: 25, marks: 1, domain: "G4", kind: "short_text", source: "2026 Official",
    prompt: "Rewrite the 3 underlined verbs in the simple past tense.",
    context: "The plane flies high above the clouds, while the passengers sit in their seats and relax.",
    blanks: [
      { label: "flies →", accepted: ["flew"], placeholder: "past tense" },
      { label: "sit →", accepted: ["sat"], placeholder: "past tense" },
      { label: "relax →", accepted: ["relaxed"], placeholder: "past tense" },
    ],
    explanation: "Simple past forms: flew, sat, relaxed.",
  },
  {
    id: "gps26-26", number: 26, marks: 1, domain: "G3", kind: "tap_words", source: "2026 Official",
    prompt: "Tap all 7 words of the relative clause in the sentence below.",
    //         0     1    2    3          4           5     6    7       8        9      10        11     12    13     14
    tokens: ["One", "of", "the", "greatest", "inventions", "was", "the", "wheel,", "which", "first", "appeared", "over", "5000", "years", "ago."],
    correctIndices: [8, 9, 10, 11, 12, 13, 14],
    selectCount: 7,
    explanation: "The relative clause begins with the relative pronoun 'which': 'which first appeared over 5000 years ago'.",
  },
  {
    id: "gps26-27", number: 27, marks: 1, domain: "G5", kind: "tap_gaps", source: "2026 Official",
    prompt: "Tap the gap to insert a semi-colon in the correct place.",
    //         0     1        2       3    4       5    6   7      8       9           10    11        12     13       14     15         16
    tokens: ["The", "lovely", "county", "of", "Cornwall", "has", "a", "long,", "rugged", "coastline", "its", "secluded", "coves", "provide", "safe,", "sheltered", "harbours."],
    symbol: ";",
    correctGaps: [10],
    explanation: "A semi-colon joins two closely related complete main clauses: '...rugged coastline; its secluded coves...'",
  },
  {
    id: "gps26-28", number: 28, marks: 1, domain: "G5", kind: "short_text", source: "2026 Official",
    prompt: "Write the contracted form of each underlined pair of words.",
    context: "I never send my aunt emails because she does not own a computer. I send her letters instead, but they do not reach her for several days. I hope she will come and visit us soon.",
    blanks: [
      { label: "does not →", accepted: ["doesn't"], placeholder: "e.g. doesn't" },
      { label: "do not →", accepted: ["don't"], placeholder: "e.g. don't" },
      { label: "she will →", accepted: ["she'll"], placeholder: "e.g. she'll" },
    ],
    explanation: "Contractions use an apostrophe where letters are missing: doesn’t, don’t, she’ll.",
  },
  {
    id: "gps26-29", number: 29, marks: 1, domain: "G1", kind: "choice", source: "2026 Official",
    prompt: "Which word is a preposition in the sentence below?",
    context: "The bridge over the stream was broken so we had to paddle across.",
    options: ["over", "stream", "broken", "across"],
    correctIndex: 0,
    optionHints: {
      3: "Here 'across' has no noun after it, so it works as an adverb telling us where they paddled. 'over' comes before 'the stream'.",
      1: "'stream' is a noun (a thing).",
      2: "'broken' is an adjective/verb here.",
    },
    explanation: "'over' is the preposition because it links the noun phrase 'the stream' to 'The bridge'.",
  },
  {
    id: "gps26-30", number: 30, marks: 1, domain: "G5", kind: "tap_gaps", source: "2026 Official",
    prompt: "Tap the gap to insert a dash in the correct place.",
    //         0    1       2      3     4        5             6            7    8       9       10  11
    tokens: ["My", "fruit", "salad", "will", "include", "strawberries,", "blueberries", "and", "grapes", "they’re", "so", "delicious."],
    symbol: "–",
    correctGaps: [9],
    explanation: "A single dash joins the extra afterthought clause: '...blueberries and grapes – they’re so delicious.'",
  },
  {
    id: "gps26-31", number: 31, marks: 1, domain: "G6", kind: "short_text", source: "2026 Official",
    prompt: "Complete the sentence with a word from the same word family as 'motivated'.",
    context: "The girl was motivated to go swimming every day.\nHer _____ was the chance to swim for her county.",
    blanks: [{ label: "Her _____", accepted: ["motivation", "motive", "motivator"], placeholder: "word from family" }],
    explanation: "A noun is needed after 'Her' — 'motivation' (also accepting 'motive' or 'motivator').",
  },
  {
    id: "gps26-32", number: 32, marks: 1, domain: "G1", kind: "choice", source: "2026 Official",
    prompt: "In which sentence is 'right' an adjective?",
    options: [
      "Rani wanted to make the right decision.",
      "We went right to the top of the tower.",
      "You have the right to fair treatment.",
      "Kyle tried to right his mistakes.",
    ],
    correctIndex: 0,
    optionHints: {
      1: "Here 'right' tells us how far/where — it's an adverb.",
      2: "'the right' is a noun here.",
      3: "'to right' is a verb (meaning fix).",
    },
    explanation: "In 'the right decision', 'right' describes the noun 'decision', so it is an adjective.",
  },
  {
    id: "gps26-33", number: 33, marks: 1, domain: "G5", kind: "tap_words", source: "2026 Official",
    prompt: "Tap the 2 words that need an apostrophe inserted.",
    //         0      1    2   3      4      5      6     7      8     9
    tokens: ["Toms", "one", "of", "those", "boys", "whos", "always", "happy", "to", "help."],
    correctIndices: [0, 5],
    selectCount: 2,
    wrongTokenHints: {
      4: "'boys' is just a plural noun (more than one boy) — no apostrophe needed!",
    },
    explanation: "Tom’s (Tom is) and who’s (who is) both need apostrophes for contraction.",
  },
  {
    id: "gps26-34", number: 34, marks: 1, domain: "G3", kind: "tap_words", source: "2026 Official",
    prompt: "Tap the subordinating conjunction in the sentence below.",
    //         0               1     2      3     4    5   6       7      8     9    10         11   12       13  14        15   16     17
    tokens: ["Unfortunately,", "the", "youth", "club", "will", "be", "closed", "until", "we", "have", "completed", "the", "repairs", "and", "replaced", "the", "sports", "equipment."],
    correctIndices: [7],
    selectCount: 1,
    wrongTokenHints: {
      13: "'and' is a co-ordinating conjunction (FANBOYS) — look for the word starting the subordinate clause.",
    },
    explanation: "'until' is the subordinating conjunction introducing 'until we have completed the repairs...'.",
  },
  {
    id: "gps26-35", number: 35, marks: 1, domain: "G5", kind: "tap_gaps", source: "2026 Official",
    prompt: "Tap the gap to insert a hyphen to join the compound adjective.",
    //         0      1    2     3         4     5   6   7   8    9 10   11  12  13   14 15  16    17 18     19    20    21   22   23    24
    tokens: ["After", "the", "long", "shopping", "trip,", "we", "did", "not", "have", "a", "lot", "of", "time", "to", "cook", "dinner,", "so", "we", "bought", "a", "ready", "made", "pasta", "sauce", "and", "garlic", "bread."],
    symbol: "-",
    correctGaps: [21],
    explanation: "Compound adjectives before a noun need a hyphen: 'ready-made pasta sauce'.",
  },
  {
    id: "gps26-36", number: 36, marks: 1, domain: "G2", kind: "self_mark", source: "2026 Official",
    prompt: "Sam wants to know what time the game starts. Write a question he could ask. Remember to punctuate it correctly.",
    markSchemeExamples: [
      "What time does the game start?",
      "How long until the game begins?",
      "Do you know what time the match starts?",
    ],
    explanation: "Must be a grammatically correct question starting with a capital letter and ending with a question mark (no reporting clause like 'asked Sam.').",
  },
  {
    id: "gps26-37", number: 37, marks: 1, domain: "G1", kind: "classify_rows", source: "2026 Official",
    prompt: "Label each word from the sentence as Subject (S) or Object (O).",
    categories: ["Subject (S)", "Object (O)"],
    rows: [
      { text: "When [Seema] reached the playground…", correctCategory: 0 },
      { text: "…reached [the playground],", correctCategory: 1 },
      { text: "…[she] greeted her friends.", correctCategory: 0 },
      { text: "…greeted [her friends].", correctCategory: 1 },
    ],
    explanation: "Subjects do the action (Seema, she); Objects receive the action (the playground, her friends).",
  },
  {
    id: "gps26-38", number: 38, marks: 1, domain: "G5", kind: "self_mark", source: "2026 Official",
    prompt: "Explain how the comma changes the meaning of the second sentence.",
    context: "1. We often eat lunch near the pond in the park or under the trees.\n2. We often eat lunch near the pond, in the park or under the trees.",
    markSchemeExamples: [
      "In the first sentence there are 2 places to eat lunch, but in the second there are 3.",
      "The first sentence says the pond is in the park; the second says the pond is somewhere separate.",
    ],
    explanation: "The comma separates 'near the pond' and 'in the park' into separate list items instead of saying the pond is inside the park.",
  },
  {
    id: "gps26-39", number: 39, marks: 1, domain: "G1", kind: "tap_words", source: "2026 Official",
    prompt: "Tap the 3 nouns in the sentence below.",
    //         0      1     2    3        4      5     6   7         8     9    10       11   12   13   14      15      16     17
    tokens: ["They", "were", "so", "excited", "about", "going", "to", "Cardiff", "that", "they", "wouldn’t", "let", "the", "bad", "weather", "dampen", "their", "enthusiasm."],
    correctIndices: [7, 14, 17],
    selectCount: 3,
    wrongTokenHints: {
      3: "'excited' describes how they felt — it's an adjective.",
      13: "'bad' describes the weather — it's an adjective.",
      15: "'dampen' is an action here — it's a verb.",
    },
    explanation: "Nouns: 'Cardiff' (proper noun), 'weather' (common noun), and 'enthusiasm' (abstract noun).",
  },
  {
    id: "gps26-40", number: 40, marks: 1, domain: "G5", kind: "tap_gaps", source: "2026 Official",
    prompt: "Tap the 4 sentence boundaries to insert capital letters (ABC) and full stops (.).",
    //         0        1     2  3   4        5     6   7     8       9       10  11          12   13     14      15   16  17   18   19       20     21     22    23  24    25     26   27
    tokens: ["camels", "live", "in", "the", "desert", "they", "can", "survive", "extremes", "of", "temperature", "and", "manage", "without", "food", "for", "a", "long", "time", "although", "some", "camels", "have", "one", "hump,", "others", "have", "two"],
    symbol: ".",
    selectableSymbols: ["ABC", ". ABC", "."],
    gapIndices: [0, 5, 19, 28],
    exactGapLabels: { 0: "ABC", 5: ". ABC", 19: ". ABC", 28: "." },
    correctGaps: [0, 5, 19, 28],
    explanation: "Camels live in the desert. They can survive extremes of temperature and manage without food for a long time. Although some camels have one hump, others have two.",
  },
  {
    id: "gps26-41", number: 41, marks: 1, domain: "G4", kind: "short_text", source: "2026 Official",
    prompt: "Rewrite the sentence below in the active voice. Remember to punctuate correctly.",
    context: "The trees are being harmed by pollution.",
    blanks: [
      {
        label: "Active sentence",
        accepted: ["Pollution is harming the trees.", "Pollution harms the trees."],
        placeholder: "Start with Pollution…",
        caseSensitive: true,
        hintOnCaseOrPunct: "Right words! Remember the capital 'P' at the start and the full stop at the end.",
      },
    ],
    explanation: "Move the doer ('Pollution') to the front as the subject: 'Pollution is harming the trees.'",
  },
  {
    id: "gps26-42", number: 42, marks: 1, domain: "G1", kind: "tap_words", source: "2026 Official",
    prompt: "Tap the possessive pronoun in the passage below.",
    //         0        1           2   3  4   5    6    7  8   9     10   11    12    13  14   15  16      17  18   19  20 21  22 23    24 25  26   27  28
    tokens: ["Sandip", "introduced", "me", "to", "the", "new", "girl", "in", "year", "6,", "whose", "name", "was", "Rashida.", "She", "had", "forgotten", "to", "bring", "a", "pen", "so", "I", "gave", "her", "one", "of", "mine."],
    correctIndices: [27],
    selectCount: 1,
    wrongTokenHints: {
      10: "'whose' is a relative pronoun introducing a clause, not a standalone possessive pronoun.",
      24: "'her' is an object pronoun here — 'mine' shows who owns the pen!",
    },
    explanation: "'mine' is the possessive pronoun replacing 'my pen'.",
  },
  {
    id: "gps26-43", number: 43, marks: 1, domain: "G3", kind: "tap_words", source: "2026 Official",
    prompt: "Tap all 4 words of the longest noun phrase in the sentence below.",
    //         0    1           2      3            4        5       6        7   8
    tokens: ["The", "beautiful", "grey", "elephants", "walked", "slowly", "through", "the", "forest."],
    correctIndices: [0, 1, 2, 3],
    selectCount: 4,
    explanation: "'The beautiful grey elephants' is the longest noun phrase (determiner + 2 adjectives + noun).",
  },
  {
    id: "gps26-44", number: 44, marks: 1, domain: "G4", kind: "choice", source: "2026 Official",
    prompt: "Which sentence uses the subjunctive?",
    options: [
      "If I were to look inside the box, what would I find?",
      "If I had to choose my favourite food, I would choose pizza.",
      "If your soup is too hot, wait for it to cool down.",
      "If you are late, you might miss the bus.",
    ],
    correctIndex: 0,
    explanation: "The subjunctive uses 'were' instead of 'was' for wishes or hypothetical situations ('If I were...').",
  },
  {
    id: "gps26-45", number: 45, marks: 1, domain: "G4", kind: "short_text", source: "2026 Official",
    prompt: "Rewrite the sentence below in the passive voice. Remember to punctuate correctly.",
    context: "Rabia broke the mug.",
    blanks: [
      {
        label: "Passive sentence",
        accepted: ["The mug was broken by Rabia.", "The mug was broken.", "The mug got broken by Rabia."],
        placeholder: "Start with The mug…",
        caseSensitive: true,
        hintOnCaseOrPunct: "Right words! Remember the capital 'T' at the start and the full stop at the end.",
      },
    ],
    explanation: "Make the object ('The mug') the subject: 'The mug was broken by Rabia.'",
  },
  {
    id: "gps26-46", number: 46, marks: 1, domain: "G1", kind: "tap_words", source: "2026 Official",
    prompt: "Tap all 3 words of the adverbial in the sentence below.",
    //         0     1      2   3      4  5      6   7   8
    tokens: ["I’m", "going", "to", "visit", "my", "uncle", "at", "the", "weekend."],
    correctIndices: [6, 7, 8],
    selectCount: 3,
    explanation: "'at the weekend' tells us when the visit will happen — it is an adverbial of time.",
  },
  {
    id: "gps26-47", number: 47, marks: 1, domain: "G2", kind: "choice", source: "2026 Official",
    prompt: "Which sentence is an exclamation? (End punctuation has been removed.)",
    options: [
      "That’s my favourite band",
      "This music is too loud",
      "What a brilliant song this is",
      "Let’s dance",
    ],
    correctIndex: 2,
    explanation: "Grammatical exclamations start with 'What' or 'How' and contain a verb ('What a brilliant song this is!').",
  },
  {
    id: "gps26-48", number: 48, marks: 1, domain: "G3", kind: "tap_words", source: "2026 Official",
    prompt: "Tap the 2 co-ordinating conjunctions in the sentence below.",
    //         0         1   2        3         4       5        6   7     8        9   10     11   12   13    14   15  16     17     18  19
    tokens: ["Because", "my", "brother", "couldn’t", "decide", "whether", "to", "wear", "trainers", "or", "boots,", "we", "left", "late", "and", "almost", "missed", "the", "bus."],
    correctIndices: [9, 14],
    selectCount: 2,
    wrongTokenHints: {
      0: "'Because' is a subordinating conjunction — remember FANBOYS (For, And, Nor, But, Or, Yet, So).",
    },
    explanation: "'or' and 'and' are the two co-ordinating conjunctions (from FANBOYS).",
  },
  {
    id: "gps26-49", number: 49, marks: 1, domain: "G1", kind: "tap_words", source: "2026 Official",
    prompt: "Tap the 2 adverbs in the passage below.",
    //         0     1        2          3    4    5     6  7    8   9     10   11  12 13    14          15  16 17     18      19   20
    tokens: ["I’ll", "always", "remember", "the", "day", "that", "we", "won", "the", "cup.", "Dad", "and", "I", "sang", "jubilantly", "as", "we", "walked", "through", "the", "park."],
    correctIndices: [1, 14],
    selectCount: 2,
    wrongTokenHints: {
      18: "'through' is a preposition before 'the park'.",
    },
    explanation: "'always' (when/how often) and 'jubilantly' (how we sang) are both adverbs.",
  },
  {
    id: "gps26-50", number: 50, marks: 1, domain: "G1", kind: "tap_words", source: "2026 Official",
    prompt: "Tap the 3 determiners in the sentence below.",
    //         0  1   2   3    4          5     6      7     8    9   10    11      12
    tokens: ["I", "go", "to", "the", "swimming", "pool", "every", "week", "with", "my", "best", "friend", "Peter."],
    correctIndices: [3, 6, 9],
    selectCount: 3,
    wrongTokenHints: {
      10: "'best' is an adjective describing 'friend' — 'my' is the possessive determiner!",
      4: "'swimming' modifies 'pool' — 'the' is the determiner before it.",
    },
    explanation: "Determiners introduce nouns: 'the' (pool), 'every' (week), and 'my' (best friend).",
  },
];
