import type { ExploreQuestion } from "./types";

export const LANGUAGES_QUESTIONS: ExploreQuestion[] = [
  // French (KS2)
  { id: "fr-1", subject: "languages", stage: "ks2", topic: "lang_french", language: "french", prompt: "What does 'Bonjour' mean in English?", choices: ["Hello", "Goodbye", "Thank you", "Please"], answer: "Hello", explanation: "'Bonjour' means hello / good day in French.", speakText: "Bonjour", speakLang: "fr-FR" },
  { id: "fr-2", subject: "languages", stage: "ks2", topic: "lang_french", language: "french", prompt: "What does 'Merci' mean?", choices: ["Thank you", "Sorry", "Yes", "No"], answer: "Thank you", explanation: "'Merci' means thank you.", speakText: "Merci", speakLang: "fr-FR" },
  { id: "fr-3", subject: "languages", stage: "ks2", topic: "lang_french", language: "french", prompt: "Which number is 'sept'?", choices: ["7", "6", "5", "8"], answer: "7", explanation: "un, deux, trois, quatre, cinq, six, sept (7).", speakText: "sept", speakLang: "fr-FR" },
  { id: "fr-4", subject: "languages", stage: "ks2", topic: "lang_french", language: "french", prompt: "What colour is 'bleu'?", choices: ["Blue", "Red", "Green", "Yellow"], answer: "Blue", explanation: "'Bleu' means blue.", speakText: "bleu", speakLang: "fr-FR" },
  { id: "fr-5", subject: "languages", stage: "ks2", topic: "lang_french", language: "french", prompt: "What colour is 'rouge'?", choices: ["Red", "Blue", "Black", "White"], answer: "Red", explanation: "'Rouge' means red.", speakText: "rouge", speakLang: "fr-FR" },
  { id: "fr-6", subject: "languages", stage: "ks2", topic: "lang_french", language: "french", prompt: "Which day of the week is 'lundi'?", choices: ["Monday", "Tuesday", "Friday", "Sunday"], answer: "Monday", explanation: "'Lundi' is Monday.", speakText: "lundi", speakLang: "fr-FR" },
  { id: "fr-7", subject: "languages", stage: "ks2", topic: "lang_french", language: "french", prompt: "What food is 'une pomme'?", choices: ["An apple", "A pear", "Bread", "Cheese"], answer: "An apple", explanation: "'Une pomme' is an apple.", speakText: "une pomme", speakLang: "fr-FR" },
  { id: "fr-8", subject: "languages", stage: "ks2", topic: "lang_french", language: "french", prompt: "How do you say 'goodbye' in French?", choices: ["Au revoir", "Bonjour", "S'il vous plaît", "Pardon"], answer: "Au revoir", explanation: "'Au revoir' means goodbye.", speakText: "Au revoir", speakLang: "fr-FR" },
  // Spanish (KS2)
  { id: "es-1", subject: "languages", stage: "ks2", topic: "lang_spanish", language: "spanish", prompt: "What does 'Hola' mean in English?", choices: ["Hello", "Goodbye", "Please", "Thanks"], answer: "Hello", explanation: "'Hola' means hello (the 'h' is silent).", speakText: "Hola", speakLang: "es-ES" },
  { id: "es-2", subject: "languages", stage: "ks2", topic: "lang_spanish", language: "spanish", prompt: "What does 'Gracias' mean?", choices: ["Thank you", "Hello", "Sorry", "Yes"], answer: "Thank you", explanation: "'Gracias' means thank you.", speakText: "Gracias", speakLang: "es-ES" },
  { id: "es-3", subject: "languages", stage: "ks2", topic: "lang_spanish", language: "spanish", prompt: "Which number is 'ocho'?", choices: ["8", "6", "7", "9"], answer: "8", explanation: "uno, dos, tres, cuatro, cinco, seis, siete, ocho (8).", speakText: "ocho", speakLang: "es-ES" },
  { id: "es-4", subject: "languages", stage: "ks2", topic: "lang_spanish", language: "spanish", prompt: "What colour is 'verde'?", choices: ["Green", "Blue", "Red", "Orange"], answer: "Green", explanation: "'Verde' means green.", speakText: "verde", speakLang: "es-ES" },
  { id: "es-5", subject: "languages", stage: "ks2", topic: "lang_spanish", language: "spanish", prompt: "What colour is 'amarillo'?", choices: ["Yellow", "Purple", "Brown", "Black"], answer: "Yellow", explanation: "'Amarillo' means yellow.", speakText: "amarillo", speakLang: "es-ES" },
  { id: "es-6", subject: "languages", stage: "ks2", topic: "lang_spanish", language: "spanish", prompt: "Which day of the week is 'viernes'?", choices: ["Friday", "Monday", "Saturday", "Wednesday"], answer: "Friday", explanation: "'Viernes' is Friday.", speakText: "viernes", speakLang: "es-ES" },
  { id: "es-7", subject: "languages", stage: "ks2", topic: "lang_spanish", language: "spanish", prompt: "How do you say 'goodbye' in Spanish?", choices: ["Adiós", "Hola", "Buenos días", "Por favor"], answer: "Adiós", explanation: "'Adiós' means goodbye.", speakText: "Adiós", speakLang: "es-ES" },
  { id: "es-8", subject: "languages", stage: "ks2", topic: "lang_spanish", language: "spanish", prompt: "What does 'agua' mean?", choices: ["Water", "Milk", "Bread", "Apple"], answer: "Water", explanation: "'Agua' means water.", speakText: "agua", speakLang: "es-ES" },
];

export function speakForeignPhrase(text: string, lang: "fr-FR" | "es-ES" | "en-GB"): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = lang;
    utt.rate = 0.85;
    window.speechSynthesis.speak(utt);
  } catch {
    // Ignore speech synthesis errors.
  }
}
