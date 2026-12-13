/**
 * Server-only word filter for room chat. Matched words are replaced with
 * stars rather than rejecting the message, so a slip never loses the message.
 */

export const PROFANITY_WORDS = [
  "arse",
  "arsehole",
  "ass",
  "asshole",
  "bastard",
  "bitch",
  "bollocks",
  "bugger",
  "cock",
  "coon",
  "cunt",
  "dick",
  "dickhead",
  "dyke",
  "fag",
  "faggot",
  "fuck",
  "fucker",
  "fucking",
  "kike",
  "motherfucker",
  "nigger",
  "nigga",
  "paki",
  "piss",
  "prick",
  "pussy",
  "retard",
  "shit",
  "shite",
  "slag",
  "slut",
  "spastic",
  "tits",
  "twat",
  "wank",
  "wanker",
  "whore",
];

/**
 * L3 (load and safety audit, Dec 2026): slurs, hate, self-harm, abuse and sexual words that were on no list. Chat and
 * names only (`BLOCKED_WORDS`): PROFANITY_WORDS above also keeps words out of the games' dictionary
 * (dictionary.server.ts) and Lookout's grids (scripts/word-search-*bank.ts), so it stays as it was and no game's
 * words change. Whole words only (chat masks the word, names refuse it); stems refused anywhere are
 * boardName.server.ts's.
 */
export const MORE_BLOCKED_WORDS = [
  "anal",
  "beaner",
  "blowjob",
  "boner",
  "boobs",
  "chink",
  "clit",
  "cum",
  "cumshot",
  "darkie",
  "dildo",
  "golliwog",
  "gook",
  "gyppo",
  "gypo",
  "handjob",
  "heil",
  "hitler",
  "horny",
  "jigaboo",
  "jizz",
  "kkk",
  "killurself",
  "killyourself",
  "kys",
  "milf",
  "molest",
  "molester",
  "mong",
  "nazi",
  "nazis",
  "nignog",
  "nonce",
  "orgasm",
  "paedo",
  "paedophile",
  "pedo",
  "pedophile",
  "pikey",
  "poof",
  "poofter",
  "porn",
  "porno",
  "raghead",
  "rape",
  "raped",
  "raping",
  "rapist",
  "rimjob",
  "sambo",
  "shemale",
  "spaz",
  "spacker",
  "spic",
  "spick",
  "towelhead",
  "tranny",
  "trannie",
  "wetback",
  "wog",
];

const MASK = "★★★";

/** Leet-speak folded back to letters so "f*ck" and "sh1t" still match. */
function normalise(word: string): string {
  return word
    .toLowerCase()
    .replace(/[@4]/g, "a")
    .replace(/[0]/g, "o")
    .replace(/[1!|]/g, "i")
    .replace(/[3]/g, "e")
    .replace(/[5$]/g, "s")
    .replace(/[7]/g, "t")
    .replace(/[^a-z]/g, "");
}

/** Every word chat masks and names refuse. */
export const BLOCKED_WORDS = [...PROFANITY_WORDS, ...MORE_BLOCKED_WORDS];

const BLOCKED_SET = new Set(BLOCKED_WORDS.map(normalise));

/** Replaces every blocked word with stars, keeping the rest of the text. */
export function censor(text: string): string {
  return text.replace(/[^\s]+/g, (token) => {
    const bare = normalise(token);
    if (!bare) return token;
    if (BLOCKED_SET.has(bare)) return MASK;
    return token;
  });
}
