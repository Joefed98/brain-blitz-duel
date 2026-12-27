/**
 * lookout-play-check: Lookout wordSearchRev 8 (docs/gameplay/games/wordsearch.md, src/lib/duel/wordPlay/lookout.ts).
 *
 *  1. Every board of every level holds its rules (scripts/lookout-play-bank.ts boardFault): the leftovers read in order are
 *     exactly the message, each listed word stands in the grid once so any trace of it leaves the same letters, no other
 *     theme word, no blocked word, the level's words, directions, shared letters and false starts.
 *  2. The messages: no spacing of common words outside the accepted ones reads as few words as the line, except those
 *     read and rejected by hand below.
 *  3. A person's run of every board grades 200: the search by the full-speed time, then the message with no wrong Check.
 *  4. The score: the finish on every listed word, speed from the last one found, 5 off a wrong Check, nothing for an
 *     unread message, free gap edits, a Check before the search is done ignored; unfinished by listed words.
 *  5. The deal: the stamp, the same for everyone, the guide the level shows, the message and places on the server only.
 */
import { isEverydayWord } from "../src/lib/duel/dictionary.server";
import { pinPrePuzzlesA } from "../src/lib/duel/puzzlesA";
import { mergePuzzle, splitPuzzle } from "../src/lib/duel/secrets";
import type { WordSearchPuzzleData } from "../src/lib/duel/types";
import { checkLookoutSpacing, decodeLookout, encodeLookout, gapsOf, LOOKOUT_PLAY, LOOKOUT_PLAY_INSTRUCTIONS, spaced } from "../src/lib/duel/wordPlay/lookout";
import { lookoutPuzzle, lookoutSolution } from "../src/lib/duel/wordPlay/lookout.server";
import { LOOKOUT_PLAY_BANK } from "../src/lib/duel/wordPlay/lookoutBank.server";
import { defensibleSpacings, LOOKOUT_LINES } from "../src/lib/duel/wordPlay/lookoutLines.server";
import { WORD_SEARCH_CATEGORIES } from "../src/lib/duel/wordSearchWords";
import { boardFault } from "./lookout-play-bank";
import { checker, gradeAt, playDeal, PLAY_LEVELS, withDrafts } from "./word-play-lib";

const { ok, done } = checker("lookout-play-check");
// wordSearchRev 9 (26 Dec 2026) is puzzles-a-check's: this check stays on wordSearchRev 8.
pinPrePuzzlesA(true);

/* 1 and 3. Every board. */
const PACE = { readMs: 3_000, wordMs: { easy: 6_500, normal: 6_000, hard: 5_000, expert: 5_500 }, gapMs: 900, readMessageMs: 5_000 };
for (const level of PLAY_LEVELS) {
  const s = LOOKOUT_PLAY[level];
  const bank = LOOKOUT_PLAY_BANK[level];
  ok(bank.length >= 200, `${level}: ${bank.length} boards`);
  ok(new Set(bank.map((e) => e[2])).size === bank.length, `${level}: no board twice`);
  bank.forEach((e, i) => {
    const tag = `${level} board ${i} (${e[0]}, ${e[1]})`;
    const fault = boardFault(level, e);
    ok(fault === null, `${tag}: ${fault}`);
    ok(LOOKOUT_LINES[e[0]]?.includes(e[1]), `${tag}: its message is one of its theme's lines`);
    const p = lookoutPuzzle(level, e);
    const { drags, gaps } = lookoutSolution(p);
    const list = drags.split(",");
    const drafts = list.map((_, k) => ({ answer: list.slice(0, k + 1).join(","), atMs: PACE.readMs + PACE.wordMs[level] * (k + 1) }));
    const end = drafts[drafts.length - 1]!.atMs + PACE.readMessageMs + PACE.gapMs * gaps.length;
    const answer = `${drags}|${gaps.join(".")}`;
    const g = gradeAt(p, withDrafts([...drafts, { answer, atMs: end }]), end, s.timeLimitMs);
    ok(g.isCorrect && g.score === 200 && end < s.timeLimitMs, `${tag}: the search in ${drafts[drafts.length - 1]!.atMs / 1000} s and the message by ${end / 1000} s grade ${g.score}`);
  });
}

/* 2. The messages. */
/** The other spacings of common words, no longer than the line itself. */
const TWO = new Set("AM AN AS AT BE BY DO GO HE IF IN IS IT ME MY NO OF ON OR SO TO UP US WE".split(" "));
const known = (w: string) => (w.length === 1 ? w === "A" || w === "I" : w.length === 2 ? TWO.has(w) : isEverydayWord(w));
const others: string[] = [];
for (const [theme, lines] of Object.entries(LOOKOUT_LINES)) {
  ok(!!WORD_SEARCH_CATEGORIES[theme] && lines.length >= 3, `${theme}: a theme of the game with three messages`);
  for (const line of lines) {
    ok(/^[A-Z]+( [A-Z]+)+$/.test(line) && line.split(" ").length <= 9, `${line}: capitals and single spaces, nine words at most`);
    const accepted = defensibleSpacings(line, isEverydayWord);
    ok(accepted[0] === line, `${line}: its own spacing first`);
    const s = line.replace(/ /g, "");
    ok(accepted.every((a) => a.replace(/ /g, "") === s), `${line}: every accepted spacing has its letters`);
    const max = line.split(" ").length;
    const walk = (i: number, acc: string[]): void => {
      if (acc.length > max) return;
      if (i === s.length) {
        const t = acc.join(" ");
        if (!accepted.includes(t)) others.push(t);
        return;
      }
      for (let k = 1; k <= 12 && i + k <= s.length; k++) if (known(s.slice(i, i + k))) walk(i + k, [...acc, s.slice(i, i + k)]);
    };
    walk(0, []);
  }
}
if (process.argv.includes("--list")) console.log(others.join("\n"));
/** The rejected spacings' fingerprint: a changed or added line has to be read again (`--list` prints them). */
let hash = 7;
for (const ch of others.join("\n")) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) | 0;
/** 22 Dec 2026: 103 read, none a sentence (e.g. ALL OFT HEM GIVE, PACK YOUR BAG SAND GO). */
const READ = { count: 103, hash: -1872176780 };
ok(others.length === READ.count && hash === READ.hash, `the other spacings were read by hand: ${others.length} of them, ${hash}; read them again with --list`);

/* 4. The score. */
for (const level of PLAY_LEVELS) {
  const s = LOOKOUT_PLAY[level];
  const L = s.timeLimitMs;
  const p = lookoutPuzzle(level, LOOKOUT_PLAY_BANK[level][0]!);
  const { drags, gaps } = lookoutSolution(p);
  const right = gaps.join(".");
  const total = p.placements!.length;
  const at = (answer: string, ms = 0) => gradeAt(p, answer, ms, L);
  ok(at(`${drags}|${right}`).score === 200 && at(drags).score === 180 && at(drags).isCorrect, `${level}: the search alone finishes, the message adds 20`);
  for (const [k, want] of [[1, 195], [2, 190], [3, 185], [4, 180], [7, 180]] as const) ok(at(`${drags}${"|1".repeat(k)}|${right}`).score === want, `${level}: ${k} wrong Checks, then right: ${want}`);
  ok(at(`${drags}|1|2`).score === 180, `${level}: wrong Checks alone take nothing from the search`);
  ok(at(`${drags}|${right}`, L).score === 170 && at(`${drags}|${right}`, (s.fullByMs + L) / 2).score === 185, `${level}: speed falls evenly to 0`);
  const late = withDrafts([{ answer: drags, atMs: s.fullByMs }, { answer: `${drags}|${right}`, atMs: L - 1000 }]);
  ok(at(late, L - 1000).score === 200, `${level}: time on the message costs no speed`);
  const list = drags.split(",");
  for (let k = 0; k < total; k++) ok(at(list.slice(0, k).join(",")).score === Math.round((130 * k) / total) && !at(list.slice(0, k).join(",")).isCorrect, `${level}: ${k} of ${total} words`);
  ok(at(`${list.slice(1).join(",")}|${right}`).score === Math.round((130 * (total - 1)) / total), `${level}: a message sent before the search is done earns nothing`);
  ok(at(`0.1,${drags}|${right}`).score === 200, `${level}: a drag that is no word costs only time`);
  ok(checkLookoutSpacing(p, list, gaps).valid && !checkLookoutSpacing(p, list, gaps.slice(1)).valid && !checkLookoutSpacing(p, list.slice(1), gaps).valid, `${level}: the live Check answers only once every word is proved`);
  /* 5. The deal. */
  for (const seed of [1, 22, 333, 4444]) {
    const d = playDeal("wordsearch", level, seed);
    ok(d.wordSearchRev === 8 && JSON.stringify(d) === JSON.stringify(playDeal("wordsearch", level, seed)), `${level} seed ${seed}: wordSearchRev 8, the same for everyone`);
    const { pub, priv } = splitPuzzle(d);
    const open = pub as WordSearchPuzzleData;
    ok(!open.messages && !open.placements && !open.bonus && !open.line && JSON.stringify(mergePuzzle(pub, priv as Record<string, unknown>)) !== JSON.stringify(pub), `${level} seed ${seed}: the message and places stay on the server`);
    const words = d.messages![0]!.split(" ");
    ok(level === "easy" ? open.messageLengths?.join() === words.map((w) => w.length).join() : level === "normal" ? open.messageWords === words.length && !open.messageLengths : !open.messageLengths && !open.messageWords, `${level} seed ${seed}: the level's guide`);
    ok(level === "expert" ? !open.wordLengths : open.wordLengths?.length === s.words, `${level} seed ${seed}: the level's chips`);
  }
}
const d = decodeLookout(encodeLookout([[0, 1, 2]], [[4, 2], []]), 7, 7);
ok(d.drags.length === 1 && d.checks[0]!.join() === "2,4" && d.checks[1]!.length === 0, "the answer keeps its drags and Checks");
ok(spaced("RIDETHEWAVES", gapsOf("RIDE THE WAVES")) === "RIDE THE WAVES", "RIDETHEWAVES spaces to RIDE THE WAVES");
ok(!/bonus word|unlisted/i.test(JSON.stringify(LOOKOUT_PLAY_INSTRUCTIONS)), "the help says the new rules and no bonus word");
done();
