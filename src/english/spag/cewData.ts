import { YEAR_2_WORDS } from "../../words/data/wordsYear2";

export interface CewItem {
  word: string;
  sentence: string;
  audioUrl?: string;
}

export const YEAR_1_CEW: CewItem[] = [
  { word: "the", sentence: "Open the wooden door." },
  { word: "a", sentence: "I found a shiny pebble." },
  { word: "do", sentence: "Please do your best." },
  { word: "to", sentence: "Walk to the front gate." },
  { word: "today", sentence: "We have PE today." },
  { word: "of", sentence: "A cup of warm milk." },
  { word: "said", sentence: "Dad said it was time for bed." },
  { word: "says", sentence: "The sign says slow down." },
  { word: "are", sentence: "We are ready to start." },
  { word: "were", sentence: "They were playing outside." },
  { word: "was", sentence: "It was a sunny morning." },
  { word: "is", sentence: "This is my favourite book." },
  { word: "his", sentence: "Sam hung up his coat." },
  { word: "has", sentence: "Mia has a red pencil." },
  { word: "you", sentence: "Can you help me carry this?" },
  { word: "your", sentence: "Wash your hands before lunch." },
  { word: "they", sentence: "They walked along the river." },
  { word: "be", sentence: "Please be kind to everyone." },
  { word: "he", sentence: "He kicked the football." },
  { word: "me", sentence: "Pass the ruler to me." },
  { word: "she", sentence: "She painted a yellow sun." },
  { word: "we", sentence: "We sang a song in assembly." },
  { word: "no", sentence: "There is no rain today." },
  { word: "go", sentence: "Let's go to the library." },
  { word: "so", sentence: "It was cold so I wore a hat." },
  { word: "by", sentence: "Sit by the window." },
  { word: "my", sentence: "Where is my lunchbox?" },
  { word: "here", sentence: "Put your bag here." },
  { word: "there", sentence: "Look over there!" },
  { word: "where", sentence: "Where did the robin fly?" },
  { word: "love", sentence: "I love reading at bedtime." },
  { word: "come", sentence: "Come and join our game." },
  { word: "some", sentence: "Have some fresh grapes." },
  { word: "one", sentence: "I saw one green frog." },
  { word: "once", sentence: "Once upon a time, a fox woke up." },
  { word: "ask", sentence: "Ask if you need a clue." },
  { word: "friend", sentence: "My friend shared a crayon." },
  { word: "school", sentence: "We arrive at school at nine." },
  { word: "put", sentence: "Put the scissors away." },
  { word: "push", sentence: "Push the swing gently." },
  { word: "pull", sentence: "Pull the door towards you." },
  { word: "full", sentence: "The jug is full of water." },
  { word: "house", sentence: "A blue door on the house." },
  { word: "our", sentence: "Our class planted sunflowers." },
];

export const YEAR_2_CEW: CewItem[] = YEAR_2_WORDS.map((entry) => ({
  word: entry.word,
  sentence: entry.sentence.replace(/_____+/g, entry.word),
  audioUrl: entry.id,
}));
