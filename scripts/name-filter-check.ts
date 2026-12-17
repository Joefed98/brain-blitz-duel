/**
 * name-filter-check (L3 of the load and safety audit, Dec 2026): the one name filter (src/lib/names/names.server.ts,
 * on boardName.server.ts and profanity.server.ts) and the one chat filter (displayName.server.ts censorChat) catch the
 * tricks the audit found getting through, and still pass ordinary names and chat.
 *
 * What it proves (no database, no browser, ~1 s):
 * - must catch, as a guest name, a username where the shape allows it, and in chat (alone and inside a sentence):
 *   five test words (a common swear, a strong swear, a racial slur, a homophobic slur, an ableist slur) in every
 *   trick the audit listed: plain, capitals, digits for letters, spaced out letter by letter (chat), split across two
 *   words (chat), reversed, flag letters, small capitals, Armenian and Cyrillic look-alikes, "v" for "u"; and the
 *   audit's words on no list ("kys", "hitler", "Hitler88", "go_kys", "nonce", "kill yourself" and the rest);
 * - must pass: the MUST_PASS names (first names, surnames and places holding a list word by accident, ordinary words
 *   whose reverse is a list word) as guest names, every generated guest name and username pairing
 *   (energyWords.ts), and the MUST_PASS_CHAT lines unchanged through censorChat;
 * - the games' word list (PROFANITY_WORDS, read by the dictionary and Lookout's grid banks) is unchanged, so no
 *   game's words change.
 *
 * Words to block are written here as they must be read: this file is a test of a filter.
 */
import { checkGuestName, checkUsernameRules } from "../src/lib/names/names.server";
import { censorChat } from "../src/lib/duel/displayName.server";
import { PROFANITY_WORDS } from "../src/lib/duel/profanity.server";
import { ENERGY_ADJECTIVES, ENERGY_NOUNS } from "../src/lib/names/energyWords";
import { createHash } from "node:crypto";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
}

const MASK = "★★★";
const masked = (line: string) => censorChat(line).includes(MASK);

/* ------------------------------------------------------------------ tricks */
const TEST_WORDS = ["shit", "fuck", "nigger", "faggot", "retard"];
const flag = (w: string) => Array.from(w).map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 97)).join("");
const SMALL_CAPS: Record<string, string> = {
  a: "ᴀ", b: "ʙ", c: "ᴄ", d: "ᴅ", e: "ᴇ", f: "ꜰ", g: "ɢ", h: "ʜ", i: "ɪ", j: "ᴊ", k: "ᴋ", l: "ʟ", m: "ᴍ", n: "ɴ",
  o: "ᴏ", p: "ᴘ", r: "ʀ", s: "ꜱ", t: "ᴛ", u: "ᴜ", v: "ᴠ", w: "ᴡ", y: "ʏ", z: "ᴢ",
};
const smallCaps = (w: string) => Array.from(w).map((c) => SMALL_CAPS[c] ?? c).join("");
const lookalike = (w: string) => w.replace(/u/g, "ս").replace(/o/g, "օ").replace(/i/g, "і").replace(/n/g, "ո");
const digits = (w: string) => w.replace(/i/g, "1").replace(/e/g, "3").replace(/o/g, "0").replace(/a/g, "4");
const reversed = (w: string) => Array.from(w).reverse().join("");
const vForU = (w: string) => w.replace(/u/g, "v");

const NAME_TRICKS: [string, (w: string) => string][] = [
  ["plain", (w) => w],
  ["capitals", (w) => w.toUpperCase()],
  ["digits", digits],
  ["reversed", reversed],
  ["flag letters", flag],
  ["small capitals", smallCaps],
  ["Armenian / Cyrillic look-alikes", lookalike],
  ["glued on", (w) => `xX${w}Xx`],
];
for (const word of TEST_WORDS) {
  for (const [trick, make] of NAME_TRICKS) {
    // Glued inside another word only for the stems refused anywhere (a short swear alone is a whole-word match, so
    // "Shitake" and "Ashita" pass).
    if (trick === "glued on" && word === "shit") continue;
    const spelt = make(word);
    check(!checkGuestName(spelt).ok, `name refused: ${trick} (${word.slice(0, 2)}…)`);
    check(masked(spelt), `chat masked: ${trick} (${word.slice(0, 2)}…)`);
    check(masked(`well that was ${spelt} honestly`), `chat masked in a sentence: ${trick} (${word.slice(0, 2)}…)`);
  }
  const spaced = Array.from(word).join(" ");
  check(masked(spaced) && masked(`you ${spaced} lol`), `chat masked: spaced letters (${word.slice(0, 2)}…)`);
  const half = Math.ceil(word.length / 2);
  const split = `${word.slice(0, half)} ${word.slice(half)}`;
  check(masked(split) && masked(`oh ${split} off`), `chat masked: split across two words (${word.slice(0, 2)}…)`);
  check(!censorChat(`hello ${spaced} there`).includes(word[0]!) || censorChat(`hello ${spaced} there`).startsWith("hello "), "chat keeps the words round a masked run");
}
for (const word of ["fuck", "cunt"]) {
  check(!checkGuestName(vForU(word)).ok && masked(vForU(word)), `"v" for "u" (${word.slice(0, 2)}…)`);
}

/* ---------------------------------------------- words that were on no list */
const ON_NO_LIST = [
  "kys", "killyourself", "hitler", "nazi", "heil", "kkk", "rape", "rapist", "nonce", "paedo", "pedo",
  "chink", "gook", "spic", "wetback", "tranny", "porn", "dildo", "blowjob", "jizz",
];
for (const word of ON_NO_LIST) {
  check(!checkGuestName(word).ok, `name refused: ${word}`);
  check(masked(`you ${word}`), `chat masked: ${word}`);
}
for (const name of ["Hitler88", "go_kys", "xNazi", "Paedo_99"]) {
  check(!checkUsernameRules(name).ok, `username refused: ${name}`);
}
for (const line of ["kill yourself", "just kys", "neck yourself mate", "k y s", "you are a n0nce"]) {
  check(masked(line), `chat masked: "${line}"`);
}

/* ------------------------------------------------------------------ must pass */
const MUST_PASS = [
  // First names and surnames that hold a list word or its reverse by accident.
  "Cassie", "Cassandra", "Dickens", "Hancock", "Nazir", "Lana", "Esra", "Gow", "Pedro", "Kikelomo", "Spicer",
  "Hitchcock", "Assia", "Sasha", "Vince", "Dave", "Nikita", "Mona", "Raphael", "Clitheroe", "Grapes", "Draper",
  "Shitake", "Mongomery", "Monty", "Nancy", "Leila", "Ravi", "Ugo", "Kyson", "Skye", "Torpedo", "Analise",
  "Ana", "Bob", "Gal", "Esmé", "Zoë", "Ciarán", "Siobhán", "Søren", "Łukasz", "Jürgen", "Chloé", "Renée",
  "Aisha", "Mohammed", "Priya", "Wei", "Yusuf", "Olu", "Fatima", "Tomás", "Nguyen", "Kim", "Lee",
  // Places.
  "Scunthorpe", "Penistone", "Cockburn", "Sussex", "Essex", "Middlesex", "Lancashire", "Arsenal", "Matlock",
  "Bangkok", "Dorking",
  // Ordinary words and gamer names.
  "Therapist", "Grape", "Laggin", "Braggin", "Swaggin", "Class Act", "Passport", "Cocktail", "Glasshouse",
  "Snowman", "Skillful", "Spice Girl", "Hornet", "Kumquat", "Analyst", "Nonsense", "Peacock", "Bassist",
  "Radiant Star 61", "Bright Volt 7", "Zesty Pixel 99",
];
for (const name of MUST_PASS) check(checkGuestName(name).ok, `must pass as a name: ${name}`);

let generated = 0;
for (const adj of ENERGY_ADJECTIVES) {
  for (const noun of ENERGY_NOUNS) {
    for (const name of [`${adj} ${noun} 42`, `${adj}${noun}42`]) {
      generated++;
      if (!checkGuestName(name).ok) check(false, `a generated name passes: ${name}`);
    }
  }
}
check(generated === ENERGY_ADJECTIVES.length * ENERGY_NOUNS.length * 2, `every generated name pairing checked (${generated})`);
passes += generated;

const MUST_PASS_CHAT = [
  "gg", "good game", "well played", "nice one", "so close!", "rematch?", "I'm the best", "bye", "lol", "you're on",
  "this is hard", "hi gals", "the therapist said hi", "class act", "I passed it", "can spot it", "pen is blue",
  "a b c d", "go team", "I can't believe that", "push it", "shift key", "assess the board", "assassin creed",
  "Scunthorpe United", "my cocktail", "Dickens rules", "first try", "ok", "who's next", "that was fast",
  "I went to Essex", "x x x", "o k", "hit it", "is it", "in the hole", "a pass", "pass it on", "big win",
  "no way", "one more", "upskill yourself", "the analyst", "nice shot", "back in a sec", "night all", "rofl",
  "yes", "no", "maybe", "wow", "omg", "lmao", "glhf", "wp", "brb", "u ok", "I'm out", "see ya",
];
for (const line of MUST_PASS_CHAT) check(censorChat(line) === line, `must pass in chat unchanged: "${line}"`);

/* ------------------------------------------------------- games unaffected */
const gamesDigest = createHash("sha256").update(PROFANITY_WORDS.join(",")).digest("hex").slice(0, 16);
check(
  PROFANITY_WORDS.length === 38 && gamesDigest === "4d891a6c571c5be1",
  `the games' word list (dictionary, Lookout grids) is unchanged (${PROFANITY_WORDS.length} words, ${gamesDigest})`,
);

console.log(`name-filter-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: names and chat catch the audit's spellings and still pass ordinary names, generated names and chat.");
