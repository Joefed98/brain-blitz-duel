/**
 * Word Thief (Dec 2026, thiefRev 1): the deal, the move log, the replay with the server's word list, the scoring
 * standard's grade, the live check and the screens.
 *
 *  1. The deal: seeds at each level deal deterministically (the same feed for everyone in a room), keep their rules
 *     (feed length, rare letters by level, Q then U, every letter in before the buzzer), and are proved: the oracle's
 *     line, graded through the real grader, scores 200 on every deal.
 *  2. The log is read, repaired and counted, never trusted: out-of-order times run forward, late moves and moves past
 *     the cap are dropped, a garbled entry still counts as a try.
 *  3. The replay's rules on a fixed feed: a word only from letters arrived by its ms; a grow uses every letter of its
 *     word plus at least one pool letter and must rearrange (not the old word with letters on the end); no word twice; the level's lengths; plurals refused; points by length; the
 *     goal's moment; rejected tries beyond the free ones cost a point.
 *  4. The grade: nothing, random and spam never finish and score 0 at the median; the parts add up; a finish is
 *     150–200 and anything short 0–130; another valid word never lowers a score short of the goal; another rejected
 *     try never raises one; moves after the server's receipt are dropped.
 *  5. The live check returns only the bank, points and verdicts of the moves it was sent.
 *  7. The drip (Joe, Dec 2026): no letter reaches the phone before its time, in practice, rooms, async rooms or the
 *     Daily. The phone's half of every deal holds no letter; the live check gives only the letters the server's own clock
 *     has reached (none without a clock), the best words the letters held only once the round is over; each server
 *     function takes the clock from the server's own record (practice: the sealed start token; rooms: the phase's start;
 *     async rooms and the Daily, which is one: the round's started_at); and the stage, on the phone's half, shows only
 *     the letters the server sent.
 *  8. Registered (the second half): every deal the app makes, at every level, reaches 200 through generatePuzzle and
 *     gradeAnswer (the one grader rooms, async rooms, practice and the Daily call); Word Thief is playable, in Word's
 *     room draw, and the Daily draws it.
 *  6. The screens (happy-dom, on a stand-in clock and the real live check): pool letters spell a word, Enter banks it
 *     from the server's answer, a refused word says why, a banked word grows, the list is submitted once at the
 *     buzzer, a locked stage sends nothing, the reveal and the intro example draw.
 *
 *   bun scripts/wordthief-check.ts          (CHECKS_FULL=1: 120 deals a level instead of 30)
 */
import { THIEF_LEVELS } from "../src/lib/duel/wordThiefLevels";
import {
  THIEF_MOVES_MAX,
  THIEF_POINTS,
  decodeThiefLog,
  encodeThiefLog,
  replayThief,
  thiefArrivalMs,
  thiefArrivedBy,
  thiefPoints,
  thiefPoolLetters,
  type ThiefMove,
  type WordThiefPuzzleData,
} from "../src/lib/duel/wordThief";
import {
  checkThiefMoves,
  generateWordThief,
  isThiefWord,
  thiefDealProblems,
  thiefDealProof,
  thiefMovesFrom,
  thiefWords,
} from "../src/lib/duel/wordThief.server";
import { gradeThiefLog, gradeWordThiefAnswer } from "../src/lib/duel/standard/wordThief.server";
import { thiefKitLog } from "./wordthief-kits";
import { pinPreWordPlay } from "../src/lib/duel/wordPlay/stamps";

// The Word gameplay build (22 Dec 2026): this check proves the stamps before it, so new deals are pinned to them.
pinPreWordPlay(true);

let assertions = 0;
const failures: string[] = [];
function ok(cond: unknown, msg: string) {
  assertions += 1;
  if (!cond) failures.push(msg);
}

const FULL = process.env.CHECKS_FULL === "1";
const SEEDS = FULL ? 120 : 30;
const LEVELS = ["easy", "normal", "hard", "expert"] as const;

// ── 1. The deal ──────────────────────────────────────────────────────────────
const dealt = new Map<string, WordThiefPuzzleData[]>();
for (const level of LEVELS) {
  const list: WordThiefPuzzleData[] = [];
  let bad = 0;
  let notPerfect = 0;
  for (let s = 0; s < SEEDS; s++) {
    const p = generateWordThief(s * 7919 + 13, level === "normal" ? null : level);
    list.push(p);
    if (thiefDealProblems(p).length) bad += 1;
    if (gradeThiefLog(p, encodeThiefLog(thiefDealProof(p).moves)).score !== 200) notPerfect += 1;
  }
  dealt.set(level, list);
  ok(bad === 0, `${level}: ${bad} deals break the deal rules`);
  ok(notPerfect === 0, `${level}: the oracle's line scores 200 on every deal (${notPerfect} short)`);
  const again = generateWordThief(13, level === "normal" ? null : level);
  ok(JSON.stringify(again) === JSON.stringify(list[0]), `${level}: the same seed deals the same feed`);
  ok((level === "normal") === (again.level === undefined), `${level}: only Normal deals carry no level`);
  ok(again.goal === THIEF_LEVELS[level].goal && again.letters.length === THIEF_LEVELS[level].letters, `${level}: the level's numbers are stamped on the deal`);
}
ok(generateWordThief(1).letters !== generateWordThief(2).letters, "different seeds deal different feeds");
ok(generateWordThief(5).thiefRev === 1, "deals are stamped thiefRev 1");

// ── 2. The log ───────────────────────────────────────────────────────────────
{
  const moves: ThiefMove[] = [
    { slot: null, word: "CAT", ms: 4000 },
    { slot: 0, word: "CART", ms: 9000 },
  ];
  const enc = encodeThiefLog(moves);
  ok(enc === "wt1:CAT@4000,0>CART@9000", `encode: ${enc}`);
  ok(JSON.stringify(decodeThiefLog(enc, 90_000).moves) === JSON.stringify(moves), "decode reads back what encode wrote");
  const messy = decodeThiefLog("wt1:CAT@5000,dog@3000,%%%,0>CART@95000", 90_000);
  ok(messy.moves.length === 3 && messy.diag.received === 4, `a garbled entry counts as a try, a late one is dropped (${messy.moves.length}/${messy.diag.received})`);
  ok(messy.moves[1]!.word === "DOG" && messy.moves[1]!.ms === 5000 && messy.diag.clamped === 1, "an earlier time runs forward and words read upper case");
  ok(messy.moves[2]!.word === "" && messy.diag.dropped === 1, "a garbled entry has no word; the late one is counted as dropped");
  const many = decodeThiefLog("wt1:" + Array.from({ length: THIEF_MOVES_MAX + 5 }, (_, i) => `CAT@${i}`).join(","), 90_000);
  ok(many.moves.length === THIEF_MOVES_MAX && many.diag.dropped === 5, "moves past the cap are dropped");
  ok(decodeThiefLog("", 90_000).moves.length === 0 && decodeThiefLog("CAT@1", 90_000).moves.length === 0, "no prefix, no moves");
}

// ── 3. The replay's rules ────────────────────────────────────────────────────
{
  // C A T R E S O N … one letter a second from 1 s.
  const p: WordThiefPuzzleData = {
    type: "wordthief",
    thiefRev: 1,
    letters: "CATREBONLIDUPAMGESHW",
    firstMs: 1000,
    everyMs: 1000,
    timeLimitMs: 60_000,
    minLen: 3,
    goal: 6,
    bonusSpan: 4,
    freeRejects: 1,
    fullByMs: 30_000,
  };
  ok(isThiefWord("CAT") && isThiefWord("cart") && isThiefWord("TRACE"), "the word list has CAT, CART and TRACE");
  ok(!isThiefWord("CATS") && !isThiefWord("TCA"), "plurals and non-words are refused");
  ok(thiefArrivedBy(p, 999) === 0 && thiefArrivedBy(p, 1000) === 1 && thiefArrivedBy(p, 3500) === 3 && thiefArrivalMs(p, 2) === 3000, "letters arrive on the feed's clock");
  const run = (moves: ThiefMove[]) => replayThief(p, moves, isThiefWord);
  const early = run([{ slot: null, word: "CAT", ms: 2500 }]);
  ok(early.verdicts[0] === "letters" && early.bank.length === 0, "a word before its letters arrive is refused");
  const r = run([
    { slot: null, word: "CAT", ms: 3000 },
    { slot: null, word: "CAT", ms: 3100 },
    { slot: 0, word: "CART", ms: 4000 },
    { slot: 0, word: "TRACE", ms: 5000 },
    { slot: null, word: "NBO", ms: 8000 },
    { slot: null, word: "BO", ms: 8000 },
    { slot: 0, word: "TRACED", ms: 8000 },
    { slot: 3, word: "LION", ms: 10000 },
    { slot: 0, word: "BRACE", ms: 10000 },
    { slot: null, word: "LION", ms: 10000 },
  ]);
  ok(r.verdicts.join(",") === "ok,again,ok,ok,word,short,rearrange,slot,grow,ok", `verdicts: ${r.verdicts.join(",")}`);
  ok(r.bank.join(",") === "TRACE,LION", `bank: ${r.bank.join(",")}`);
  ok(r.points === THIEF_POINTS[5]! + THIEF_POINTS[4]! && r.points === thiefPoints("TRACE") + thiefPoints("LION"), `points by length (${r.points})`);
  ok(r.rejects === 6 && r.net === r.points - 5, `rejected tries beyond the free one cost a point each (net ${r.net})`);
  ok(r.made.map((m) => `${m.from ?? "-"}>${m.word}`).join(" ") === "->CAT CAT>CART CART>TRACE ->LION", "grows are recorded from the word they grew");
  const goal = run([
    { slot: null, word: "CAT", ms: 3000 },
    { slot: 0, word: "TRACE", ms: 5000 },
    { slot: null, word: "LION", ms: 10000 },
  ]);
  ok(goal.reachedMs === 10000 && goal.net === 6, `the goal falls on the move that reaches it (${goal.reachedMs})`);
  // A grow must rearrange (Joe, Dec 2026): the old word with letters only added on the end is refused.
  {
    const q: WordThiefPuzzleData = { ...p, letters: "TRACEDRCATS", firstMs: 0, everyMs: 1 };
    const list = new Set(["TRACE", "TRACED", "TRACER", "CRATER", "CAT", "CATS", "ACTS"]);
    const g = replayThief(q, [
      { slot: null, word: "TRACE", ms: 100 },
      { slot: 0, word: "TRACED", ms: 200 },
      { slot: 0, word: "TRACER", ms: 210 },
      { slot: 0, word: "CRATER", ms: 300 },
      { slot: null, word: "CAT", ms: 400 },
      { slot: 1, word: "CATS", ms: 500 },
      { slot: 1, word: "ACTS", ms: 600 },
    ], (w) => list.has(w));
    ok(g.verdicts.join(",") === "ok,rearrange,rearrange,ok,ok,rearrange,ok", `letters only on the end are refused, a rearranged grow banks (${g.verdicts.join(",")})`);
    ok(g.bank.join(",") === "CRATER,ACTS", `the rearranged grows stand (${g.bank.join(",")})`);
    ok(isThiefWord("TRACED") && isThiefWord("CRATER"), "the word list has TRACED (refused as a grow of TRACE) and CRATER");
  }
  const pool = thiefPoolLetters(p, ["TRACE"], 6000).map((x) => x.letter).join("");
  ok(pool === "B", `the pool is the letters arrived less the bank (${pool})`);
  ok(PLAYS_ALL_LENGTHS(), "points rise faster than length: 3 → 1 … 7 → 9");
  // Live check: the server's view of the same list, nothing more.
  const v = checkThiefMoves(p, encodeThiefLog([{ slot: null, word: "CAT", ms: 3000 }, { slot: null, word: "XYZ", ms: 3100 }]), 3500);
  ok(Object.keys(v).sort().join(",") === "bank,feed,net,points,reached,reachedMs,rejects,type,verdicts", `the live view's fields (${Object.keys(v).join(",")})`);
  ok(v.bank.join(",") === "CAT" && v.verdicts.join(",") === "ok,letters" && !v.reached, "the live view is the replay of what it was sent");
}

function PLAYS_ALL_LENGTHS(): boolean {
  for (let n = 4; n <= 7; n++) if (!(THIEF_POINTS[n]! - THIEF_POINTS[n - 1]! >= THIEF_POINTS[n - 1]! - THIEF_POINTS[n - 2]! || n === 4)) return false;
  return THIEF_POINTS[3] === 1 && THIEF_POINTS[7] === 9;
}

// ── 4. The grade ─────────────────────────────────────────────────────────────
for (const level of LEVELS) {
  const list = dealt.get(level)!;
  const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
  for (const kit of ["nothing", "random", "spam"] as const) {
    const scores = list.map((p, i) => gradeThiefLog(p, thiefKitLog(p, kit, i)));
    ok(scores.every((g) => !g.finished), `${level}: ${kit} never finishes`);
    ok(med(scores.map((g) => g.score)) === 0, `${level}: ${kit} scores 0 at the median`);
  }
  let bad = 0;
  let monotone = 0;
  let rejectRaise = 0;
  list.forEach((p, i) => {
    for (const kit of ["weak", "average", "good", "near"] as const) {
      const g = gradeThiefLog(p, thiefKitLog(p, kit, i));
      const parts = g.parts as unknown as Record<string, number | string>;
      const sum = g.parts.kind === "finish" ? Number(parts.base) + Number(parts.speed) + Number(parts.efficiency) : Number(parts.base);
      if (sum !== g.score || (g.finished ? g.score < 150 || g.score > 200 : g.score < 0 || g.score > 130)) bad += 1;
    }
    // Short of the goal: one more valid word never lowers the score; one more rejected try never raises it.
    const proof = thiefDealProof(p).moves;
    for (let k = 1; k < proof.length; k++) {
      const a = gradeThiefLog(p, encodeThiefLog(proof.slice(0, k)));
      const b = gradeThiefLog(p, encodeThiefLog(proof.slice(0, k + 1)));
      if (!a.finished && b.score < a.score) monotone += 1;
      const c = gradeThiefLog(p, encodeThiefLog([...proof.slice(0, k), { slot: null, word: "QQQ", ms: proof[k - 1]!.ms }]));
      if (c.score > a.score) rejectRaise += 1;
    }
  });
  ok(bad === 0, `${level}: ${bad} kit grades break the shape (parts add up; finish 150–200; short 0–130)`);
  ok(monotone === 0, `${level}: another valid word never lowers a score short of the goal (${monotone})`);
  ok(rejectRaise === 0, `${level}: another rejected try never raises a score (${rejectRaise})`);
}
{
  const p = dealt.get("normal")![0]!;
  const proof = thiefDealProof(p).moves;
  const answer = encodeThiefLog(proof);
  const full = gradeWordThiefAnswer(p, answer);
  ok(full.score === 200 && full.isCorrect, `the oracle's answer grades 200 through gradeWordThiefAnswer (${full.score})`);
  const reached = (full.extra as { reachedMs: number }).reachedMs;
  const cut = gradeWordThiefAnswer(p, answer, p.timeLimitMs - (reached - 5000));
  ok(cut.score < full.score, `moves after the receipt are dropped (${cut.score} < ${full.score})`);
  const ex = full.extra as Record<string, unknown>;
  ok(Array.isArray(ex.words) && typeof ex.net === "number" && typeof ex.longest === "string" && Array.isArray(ex.couldHave), "the stored extra carries words, net, longest and what the letters held");
  ok(ex.standard === 1 && ex.thiefRev === 1 && full.storedMs > 0, "the extra is stamped and a finish stores its time left");
  ok(gradeWordThiefAnswer(p, "").score === 0 && gradeWordThiefAnswer(p, "garbage").score === 0, "no list, no points");
  let threw = false;
  try {
    gradeWordThiefAnswer({ type: "fences" }, answer);
  } catch {
    threw = true;
  }
  ok(threw, "the grader refuses another game's puzzle");
}

// ── 5. Speed: an oracle a few seconds slower never scores more ───────────────
{
  const p = dealt.get("normal")![1]!;
  const proof = thiefDealProof(p).moves;
  const slow = proof.map((m) => ({ ...m, ms: Math.min(p.timeLimitMs - 100, m.ms + 15_000) }));
  ok(gradeThiefLog(p, encodeThiefLog(slow)).score <= gradeThiefLog(p, encodeThiefLog(proof)).score, "the same words later never score more");
}

// ── 6. The screens ───────────────────────────────────────────────────────────
{
  const { setClockSourcesForCheck } = await import("../src/lib/duel/clock");
  let now = 1_000_000;
  setClockSourcesForCheck({ deviceNow: () => now });
  const { mount, settle, act, React } = await import("./new-games-dom");
  const { WordThiefStage, WordThiefReveal, WordThiefIntroExample } = await import("../src/puzzles/wordThief");
  const p = dealt.get("normal")![2]!;
  const start = now - 30_000;
  const at = 30_000;
  const submitted: string[] = [];
  const drafts: string[] = [];
  const sent: string[] = [];
  const checkMoves = async (m: string) => {
    sent.push(m);
    return checkThiefMoves(p, m, now - start) as never;
  };
  const click = async (el: Element | null | undefined) => {
    await act(async () => {
      (el as HTMLElement).click();
    });
  };
  const m = await mount(React.createElement(WordThiefStage, { puzzle: p as never, phaseStartedAt: start, now, locked: false, onSubmit: (a: string) => submitted.push(a), onDraftAnswer: (a: string) => drafts.push(a), checkMoves }));
  await settle(150);
  const c = m.container;
  const poolTiles = () => Array.from(c.querySelectorAll("[data-thief-pool] [data-thief-tile]"));
  ok(poolTiles().length === thiefArrivedBy(p, at), `the pool shows the letters arrived (${poolTiles().length}/${thiefArrivedBy(p, at)})`);
  // Spell the best new word the pool holds, tile by tile.
  const pool = thiefPoolLetters(p, [], at);
  const best = thiefMovesFrom(p, [], (await import("../src/lib/duel/wordThief")).thiefPool(p, [], at), thiefWords(), false)[0]!;
  const used = new Set<number>();
  for (const ch of best.word) {
    const tile = pool.find((x) => x.letter === ch && !used.has(x.index))!;
    used.add(tile.index);
    await click(c.querySelector(`[data-thief-tile="pool-${tile.index}"]`));
  }
  ok(c.querySelector("[data-thief-word-built]")?.getAttribute("data-thief-word-built") === best.word, `tapping pool letters builds ${best.word}`);
  await click(c.querySelector("[data-thief-enter]"));
  await settle(50);
  ok(sent.length === 1 && sent[0] === drafts[drafts.length - 1], "Enter sends the whole list to the live check and keeps it as the draft");
  ok(c.querySelector(`[data-thief-bank] [data-thief-word="${best.word}"]`) !== null, `the server's answer banks ${best.word}`);
  ok(/banked/.test(c.querySelector("[data-thief-line]")?.textContent ?? ""), "the line says it was banked");
  // A refused word: two letters that aren't a word.
  const pool2 = thiefPoolLetters(p, [best.word], at);
  await click(c.querySelector(`[data-thief-tile="pool-${pool2[0]!.index}"]`));
  await click(c.querySelector(`[data-thief-tile="pool-${pool2[1]!.index}"]`));
  await click(c.querySelector(`[data-thief-tile="pool-${pool2[2]!.index}"]`));
  const tried = pool2.slice(0, 3).map((x) => x.letter).join("");
  await click(c.querySelector("[data-thief-enter]"));
  await settle(50);
  if (!isThiefWord(tried)) ok(/word list|letters/.test(c.querySelector("[data-thief-line]")?.textContent ?? ""), `a refused try (${tried}) says why`);
  ok(sent.length === 2, "every Enter sends the list");
  // Grow: tap the banked word, its letters join the build.
  await click(c.querySelector(`[data-thief-bank] [data-thief-word="${best.word}"]`));
  ok(c.querySelector(`[data-thief-bank] [data-thief-word="${best.word}"][data-selected]`) !== null, "tapping a banked word opens it for growing");
  ok((c.querySelector("[data-thief-enter]") as HTMLButtonElement).disabled, "Enter waits until every letter of the word being grown is used");
  await click(c.querySelector("button.thief-btn"));
  ok(c.querySelector("[data-thief-bank] [data-selected]") === null, "Clear lets the word go");
  ok(submitted.length === 0, "nothing is submitted before the buzzer");
  now = start + p.timeLimitMs + 50;
  await settle(250);
  ok(submitted.length === 1 && submitted[0] === drafts[drafts.length - 1], "the buzzer submits the list once");
  await settle(250);
  ok(submitted.length === 1, "only once");
  await m.unmount();
  now = start + at;
  const lockedSent: string[] = [];
  const ml = await mount(React.createElement(WordThiefStage, { puzzle: p as never, phaseStartedAt: start, now, locked: true, onSubmit: (a: string) => lockedSent.push(a), checkMoves }));
  await settle(120);
  const t0 = ml.container.querySelector("[data-thief-pool] [data-thief-tile]");
  await click(t0);
  ok(ml.container.querySelectorAll("[data-thief-build] [data-thief-tile]").length === 0, "a locked stage takes no letters");
  await ml.unmount();
  const other = await mount(React.createElement(WordThiefStage, { puzzle: { type: "fences" } as never, phaseStartedAt: start, now, locked: false, onSubmit: () => undefined }));
  ok(other.container.innerHTML === "", "another game's puzzle draws nothing");
  await other.unmount();
  const answer = encodeThiefLog(thiefDealProof(p).moves);
  const graded = gradeWordThiefAnswer(p, answer);
  const r = await mount(React.createElement(WordThiefReveal, { puzzle: p as never, myAnswer: answer, myCorrect: true, myReactionAvgMs: null, timeLimitMs: p.timeLimitMs, myExtra: graded.extra }));
  const words = (graded.extra as { words: string[] }).words;
  ok(words.every((w) => r.container.querySelector(`[data-thief-chips="mine"] [data-thief-word="${w}"]`)), "the reveal shows every banked word");
  ok(/of/.test(r.container.querySelector("[data-reveal-facts]")?.textContent ?? r.container.textContent ?? ""), "the reveal shows points of the goal");
  await r.unmount();
  const i = await mount(React.createElement(WordThiefIntroExample));
  ok(i.container.querySelector('[data-thief-word="TRACE"]') !== null, "the intro example grows CAT into TRACE");
  await i.unmount();
  setClockSourcesForCheck({ deviceNow: () => Date.now() });
}

// ── 7. The drip: no letter before its time ───────────────────────────────────
{
  const { splitPuzzle, mergePuzzle } = await import("../src/lib/duel/secrets");
  const { checkPuzzleMoves } = await import("../src/lib/duel/moves.server");
  const { thiefAfterView } = await import("../src/lib/duel/wordThief.server");
  let early = 0;
  let checked = 0;
  let pubLetters = 0;
  let couldEarly = 0;
  for (const level of LEVELS) {
    for (const p of dealt.get(level)!.slice(0, 8)) {
      const { pub, priv } = splitPuzzle(p as never);
      if (typeof (pub as { letters?: unknown }).letters === "string" || (pub as { letterCount?: unknown }).letterCount !== p.letters.length) pubLetters += 1;
      const merged = mergePuzzle(pub, priv) as unknown as WordThiefPuzzleData;
      const answer = encodeThiefLog(thiefDealProof(p).moves);
      for (let clock = -2000; clock <= p.timeLimitMs + 3000; clock += 250) {
        const v = (await checkPuzzleMoves(merged as never, answer, clock)) as unknown as { feed: string; couldHave?: string[] };
        checked += 1;
        // Letter i may be sent only once the clock has reached its arrival (firstMs + i × everyMs), never one early.
        const latestAllowed = p.letters.split("").filter((_, i) => thiefArrivalMs(p, i) <= clock).length;
        if (v.feed.length > latestAllowed || v.feed !== p.letters.slice(0, v.feed.length)) early += 1;
        if (v.couldHave && clock < p.timeLimitMs) couldEarly += 1;
      }
      const none = (await checkPuzzleMoves(merged as never, answer, null)) as unknown as { feed: string; bank: string[] };
      if (none.feed !== "" || none.bank.length !== 0) early += 1;
    }
  }
  ok(pubLetters === 0, `the phone's half of every deal holds no letter, only the count (${pubLetters} leak)`);
  ok(early === 0, `the live check never sends a letter before the server's clock reaches it (${early} of ${checked})`);
  ok(couldEarly === 0, `the best words the letters held come only once the round is over (${couldEarly})`);
  const after = thiefAfterView(dealt.get("normal")![0]!);
  ok(after.feed === "" && after.bank.length === 0 && (after.couldHave?.length ?? 0) > 0 && after.after === true, "after the round the check gives only the best words the letters held");

  // Each path's clock is the server's own record, never the phone's word.
  const { readFileSync } = await import("node:fs");
  const src = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  const between = (text: string, from: string, to: string) => text.slice(text.indexOf(from), text.indexOf(to, text.indexOf(from)));
  const practice = between(src("lib/duel/practice.functions.ts"), "export const practiceCheckMovesFn", "\n});");
  ok(/startAtFor\(data\.start, String\(data\.sealed/.test(practice) && /startAt === undefined \? null : Date\.now\(\) - startAt/.test(practice), "practice: the clock is the sealed start token for this deal (none without it)");
  const rooms = between(src("lib/duel/duel.functions.ts"), "export const checkMovesFn", "\n  });");
  ok(/room\.phase_started_at \?\? room\.round_started_at/.test(rooms) && /Date\.now\(\) - startMs/.test(rooms), "rooms: the clock is the puzzle phase's own start on the server");
  ok(/room\.phase === "reveal" \|\| room\.phase === "result" \|\| room\.phase === "standings"/.test(rooms) && /thiefAfterView/.test(rooms), "rooms: after the round only the best words the letters held, once the phase is past the puzzle");
  const asyncFn = between(src("lib/duel/asyncRoom.functions.ts"), "export const asyncCheckMovesFn", "\n  });");
  ok(/Date\.now\(\) - live\.startedMs/.test(asyncFn), "async rooms: the clock is the round's own started_at on the server");
  ok(/startedMs: msOf\(row\.started_at\)/.test(src("lib/duel/asyncRoom.server.ts")), "async rooms: startedMs is the stored round row's started_at");
  ok(/asyncCheckMoves\(/.test(src("components/async/AsyncRun.tsx")) && /AsyncRun/.test(src("routes/daily.tsx")), "the Daily plays through AsyncRun, so its letters drip on the async rooms' path");
  ok(/start = .*startToken|startToken\.current/.test(src("routes/practice.tsx")), "practice sends the round's start token with the check");

  // The stage on the phone's half: the pool holds only the letters the server sent.
  const { setClockSourcesForCheck } = await import("../src/lib/duel/clock");
  let now = 2_000_000;
  setClockSourcesForCheck({ deviceNow: () => now });
  const { mount, settle, React } = await import("./new-games-dom");
  const { WordThiefStage } = await import("../src/puzzles/wordThief");
  const p = dealt.get("normal")![3]!;
  const { pub, priv } = splitPuzzle(p as never);
  const start = now;
  const merged = mergePuzzle(pub, priv) as never;
  const served: number[] = [];
  const checkMoves = async (m: string) => {
    const v = (await checkPuzzleMoves(merged, m, now - start)) as unknown as { feed: string };
    served.push(v.feed.length);
    return v as never;
  };
  const m = await mount(React.createElement(WordThiefStage, { puzzle: pub as never, phaseStartedAt: start, now, locked: false, onSubmit: () => undefined, checkMoves }));
  let shownEarly = 0;
  let shownMax = 0;
  for (const at of [500, 1400, 1600, 4200, 9000, 20_000, 40_000]) {
    now = start + at;
    await settle(700);
    const shown = m.container.querySelectorAll("[data-thief-pool] [data-thief-tile]").length;
    shownMax = Math.max(shownMax, shown);
    if (shown > thiefArrivedBy(p, now - start)) shownEarly += 1;
  }
  ok(shownEarly === 0, "the stage never shows a letter before its time");
  ok(shownMax > 0 && served.length > 0, `the stage asks on the letters' beat and shows what the server sent (${shownMax} letters shown, ${served.length} asks)`);
  await m.unmount();
  setClockSourcesForCheck({ deviceNow: () => Date.now() });
}

// ── 8. Registered: every deal the app makes reaches 200 through the server's grade ──
{
  const { generatePuzzle } = await import("../src/lib/duel/generate.server");
  const { gradeAnswer } = await import("../src/lib/duel/gradeAnswer.server");
  const n = FULL ? 120 : 30;
  for (const level of LEVELS) {
    let at200 = 0;
    let problems = 0;
    for (let i = 0; i < n; i++) {
      const deal = generatePuzzle("wordthief", { bankSeed: 700_000 + i, ...(level === "normal" ? {} : { level }) } as never) as unknown as WordThiefPuzzleData;
      if (thiefDealProblems(deal).length) problems += 1;
      const answer = encodeThiefLog(thiefDealProof(deal).moves);
      if (gradeAnswer(deal as never, answer, 0, undefined, 0).score === 200) at200 += 1;
    }
    ok(problems === 0, `${level}: every deal generatePuzzle makes keeps its rules (${problems} break)`);
    ok(at200 === n, `${level}: every deal reaches 200 through generatePuzzle and gradeAnswer (${at200} of ${n})`);
  }
  const { isPlayable, typesInCategory } = await import("../src/lib/duel/catalogue");
  const { dailyRoundOrder } = await import("../src/lib/duel/daily.server");
  ok(isPlayable("wordthief") && typesInCategory("word").includes("wordthief"), "Word Thief is playable and in Word's draw (rooms and practice)");
  let daily = 0;
  for (let seed = 1; seed <= 400; seed++) if (dailyRoundOrder("puzzle", seed, []).includes("wordthief")) daily += 1;
  ok(daily > 0, `the Daily Puzzle draws Word Thief (${daily} of 400 days)`);
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`wordthief-check: ${failures.length} of ${assertions} assertions failed`);
  process.exit(1);
}
console.log(`wordthief-check: all passed (${assertions} assertions)`);
process.exit(0);
