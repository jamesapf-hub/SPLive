export const HANDLE_ADJECTIVES: readonly string[] = [
  "red",
  "blue",
  "gold",
  "mint",
  "star",
  "sunny",
  "happy",
  "calm",
  "bright",
  "kind",
  "swift",
  "brave",
  "coral",
  "amber",
  "sky",
  "moss",
  "plum",
  "jade",
  "ruby",
  "pearl",
  "lime",
  "teal",
  "warm",
  "soft",
  "neat",
  "wise",
  "cool",
  "bold",
  "cosy",
  "fern",
  "sage",
  "rose",
  "wave",
  "pine",
  "moon",
  "dawn",
  "mist",
  "glow",
  "pure",
  "true",
] as const;

export const HANDLE_NOUNS: readonly string[] = [
  "otter",
  "robin",
  "fox",
  "panda",
  "koala",
  "puffin",
  "tiger",
  "whale",
  "acorn",
  "comet",
  "rocket",
  "badger",
  "dolphin",
  "falcon",
  "gecko",
  "heron",
  "ibis",
  "jaguar",
  "kiwi",
  "lemur",
  "lynx",
  "marten",
  "newt",
  "osprey",
  "parrot",
  "quail",
  "seal",
  "toucan",
  "wren",
  "zebra",
  "alpaca",
  "beaver",
  "bison",
  "bobcat",
  "camel",
  "crane",
  "deer",
  "eagle",
  "elk",
  "ferret",
  "finch",
  "gazelle",
  "giraffe",
  "hare",
  "hawk",
  "hedgehog",
  "hippo",
  "husky",
  "iguana",
  "jay",
  "kangaroo",
  "lark",
  "lion",
  "llama",
  "macaw",
  "magpie",
  "meerkat",
  "moose",
  "narwhal",
  "ocelot",
  "orca",
  "owl",
  "pelican",
  "penguin",
  "plover",
  "pony",
  "puma",
  "rabbit",
  "raccoon",
  "raven",
  "salmon",
  "sparrow",
  "starfish",
  "stork",
  "swan",
  "turtle",
  "walrus",
  "wolf",
  "yak",
  "duckling",
] as const;

export interface PicturePinIcon {
  id: string;
  label: string;
  emoji: string;
}

export const PICTURE_PIN_ICONS: readonly PicturePinIcon[] = [
  { id: "dog", label: "Dog", emoji: "🐶" },
  { id: "cat", label: "Cat", emoji: "🐱" },
  { id: "rocket", label: "Rocket", emoji: "🚀" },
  { id: "star", label: "Star", emoji: "⭐" },
  { id: "sun", label: "Sun", emoji: "☀️" },
  { id: "apple", label: "Apple", emoji: "🍎" },
  { id: "cake", label: "Cake", emoji: "🎂" },
  { id: "car", label: "Car", emoji: "🚗" },
  { id: "fish", label: "Fish", emoji: "🐟" },
  { id: "tree", label: "Tree", emoji: "🌳" },
  { id: "ball", label: "Ball", emoji: "⚽" },
  { id: "book", label: "Book", emoji: "📘" },
] as const;

const VALID_ICON_IDS = new Set<string>(PICTURE_PIN_ICONS.map((icon) => icon.id));
const ADJ_SORTED_BY_LEN = [...HANDLE_ADJECTIVES].sort((a, b) => b.length - a.length);
const NOUN_SET = new Set<string>(HANDLE_NOUNS);

function randomUint32(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0];
}

/**
 * Forgivingly normalises pupil login handles:
 * "Blue Otter " -> "blue-otter"
 * "BlueOtter"   -> "blue-otter"
 * "BLUE_OTTER"  -> "blue-otter"
 */
export function normalizePupilHandle(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (!cleaned || cleaned.includes("-")) {
    return cleaned;
  }

  for (const adj of ADJ_SORTED_BY_LEN) {
    if (!cleaned.startsWith(adj)) continue;
    const rest = cleaned.slice(adj.length);
    const nounMatch = /^([a-z]+)(\d*)$/.exec(rest);
    if (nounMatch && NOUN_SET.has(nounMatch[1])) {
      return nounMatch[2] ? `${adj}-${nounMatch[1]}-${nounMatch[2]}` : `${adj}-${nounMatch[1]}`;
    }
  }

  return cleaned;
}

/**
 * Generates `count` unique primary-safe `adjective-noun` handles using CSPRNG.
 * Falls back to `adjective-noun-NN` only once the base pair pool is exhausted.
 */
export function generateUniqueHandles(count: number, existing: Iterable<string> = []): string[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new Error("Handle count must be a non-negative integer.");
  }
  const used = new Set<string>();
  for (const item of existing) {
    used.add(normalizePupilHandle(item));
  }

  const maxBasePairs = HANDLE_ADJECTIVES.length * HANDLE_NOUNS.length;
  const allocated: string[] = [];

  while (allocated.length < count) {
    let candidate = "";
    const remainingBaseCapacity = maxBasePairs - used.size;

    if (remainingBaseCapacity > 0) {
      for (let attempt = 0; attempt < 64; attempt += 1) {
        const adj = HANDLE_ADJECTIVES[randomUint32() % HANDLE_ADJECTIVES.length];
        const noun = HANDLE_NOUNS[randomUint32() % HANDLE_NOUNS.length];
        const pair = `${adj}-${noun}`;
        if (!used.has(pair)) {
          candidate = pair;
          break;
        }
      }
    }

    if (!candidate) {
      const adj = HANDLE_ADJECTIVES[randomUint32() % HANDLE_ADJECTIVES.length];
      const noun = HANDLE_NOUNS[randomUint32() % HANDLE_NOUNS.length];
      const suffix = 10 + (randomUint32() % 90);
      const numbered = `${adj}-${noun}-${suffix}`;
      if (!used.has(numbered)) {
        candidate = numbered;
      } else {
        continue;
      }
    }

    used.add(candidate);
    allocated.push(candidate);
  }

  return allocated;
}

/**
 * Validates and serialises a 3- or 4-icon Picture PIN sequence.
 */
export function normalizePicturePin(icons: readonly string[]): string | null {
  if (!Array.isArray(icons) || (icons.length !== 3 && icons.length !== 4)) {
    return null;
  }
  const normalised: string[] = [];
  for (const raw of icons) {
    if (typeof raw !== "string") return null;
    const id = raw.trim().toLowerCase();
    if (!VALID_ICON_IDS.has(id)) return null;
    normalised.push(id);
  }
  return normalised.join("-");
}
