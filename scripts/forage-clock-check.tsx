/**
 * forage-clock-check: Forage wordHuntRev 8 (Joe, 25 Dec 2026). A round that reaches its target earns Speed from the moment
 * it was reached, whatever happens after (src/lib/duel/wordPlay/stamps.ts FORAGE_REV_CLOCK).
 *
 *  1. Rounds on wordHuntRev 7 are untouched: every grade recorded before the change (scripts/fixtures/forage-rev7-legacy.json.gz,
 *     scripts/forage-rev7-record.ts) is given again exactly.
 *  2. Rev 8 deals rev 7's boards: nothing differs but the stamp.
 *  3. The phone (the real stage wrapper) sends each draft with its time on 8, and none on 7.
 *  4. Speed counts from the target: the round scores at the buzzer what it scored at that moment, plus its later coverage.
 *  5. Every board of every level reaches 200 through the server's grade of what a phone sends, both when the phone ends the
 *     round and when it runs on to the buzzer.
 *
 *   bun scripts/forage-clock-check.tsx
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Window } from "happy-dom";

const window = new Window({ width: 375, height: 667 });
Object.assign(globalThis, { window, document: window.document, localStorage: window.localStorage, navigator: window.navigator, HTMLElement: window.HTMLElement, CustomEvent: window.CustomEvent, IS_REACT_ACT_ENVIRONMENT: true });

const React = await import("react");
const { act } = React;
const { createRoot } = await import("react-dom/client");
const { feedbackStage } = await import("../src/components/duel/FeedbackStage");
const { gameTheme } = await import("../src/lib/fx/theme");
const { splitTimeline, TIMELINE_MARK } = await import("../src/lib/duel/standard/timeline");
const { FORAGE_PLAY, forageTally } = await import("../src/lib/duel/wordPlay/forage");
const { forageWords, foragePuzzle } = await import("../src/lib/duel/wordPlay/forage.server");
const { FORAGE_PLAY_BANK } = await import("../src/lib/duel/wordPlay/forageBank.server");
const { playSpeed } = await import("../src/lib/duel/wordPlay/score");
const { forageRun } = await import("./forage-play-bank");
const { FORAGE_REV7_SEEDS } = await import("./forage-rev7-record");
const { checker, gradeAt, playDeal, PLAY_LEVELS, withDrafts } = await import("./word-play-lib");
type Case = import("./forage-rev7-record").ForageCase;
type Props = import("../src/puzzles/types").PuzzleStageProps;
type Forage = import("../src/lib/duel/types").WordHuntPuzzleData;

const { ok, done } = checker("forage-clock-check");
const text = (v: unknown) => JSON.stringify(v ?? null);
/** The same round on the stamp before. */
const on7 = (p: Forage): Forage => ({ ...p, wordHuntRev: 7 });

/* 1. */
const { cases } = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/forage-rev7-legacy.json.gz", import.meta.url))).toString()) as { cases: Case[] };
ok(cases.length === PLAY_LEVELS.length * FORAGE_REV7_SEEDS.length, `the recording holds every level and seed (${cases.length})`);
let regraded = 0;
for (const c of cases) {
  const tag = `${c.level} ${c.seed}`;
  ok(c.puzzle.wordHuntRev === 7, `${tag}: recorded on wordHuntRev 7`);
  for (const g of c.grades) {
    const now = text(gradeAt(c.puzzle, g.answer, g.usedMs, FORAGE_PLAY[c.level].timeLimitMs));
    ok(now === text(g.graded), `${tag}: "${g.answer.slice(0, 30)}" at ${g.usedMs} ms grades ${now.slice(0, 160)}, recorded ${text(g.graded).slice(0, 160)}`);
    regraded++;
  }
  /* 2. */
  ok(text(playDeal("wordhunt", c.level, c.seed)) === text({ ...c.puzzle, wordHuntRev: 8 }), `${tag}: today's deal is that board on wordHuntRev 8`);
}

/* 3. */
let stage: Props | null = null;
const Wrapped = feedbackStage((props: Props) => {
  stage = props;
  return null;
}, gameTheme("wordhunt", "word"));
/** What the room is handed for these drafts, and what it is sent at the buzzer. */
async function onPhone(puzzle: Forage, drafts: readonly { answer: string; atMs: number }[], key: string) {
  const start = 1_000_000;
  let now = start;
  let sent: string | null = null;
  const handed: string[] = [];
  const root = createRoot(document.createElement("div") as unknown as Element);
  const draw = () =>
    act(async () => root.render(<Wrapped {...({ puzzle, stateKey: key, phaseStartedAt: start, now, locked: false, onSubmit: (a: string) => (sent = a), onDraftAnswer: (a: string) => handed.push(a) } as unknown as Props)} />));
  for (const d of drafts) {
    now = start + d.atMs;
    await draw();
    await act(async () => stage!.onDraftAnswer?.(d.answer));
  }
  now = start + (puzzle.timeLimitMs ?? 0);
  await draw();
  await act(async () => stage!.onSubmit(drafts[drafts.length - 1]!.answer, undefined as never));
  await act(async () => root.unmount());
  return { sent: sent as string | null, handed };
}

/** An everyday run, word by word: its drafts, the time the target was reached and the clock. */
const draftsOf = (level: (typeof PLAY_LEVELS)[number], p: Forage, seed: number, gapMs: number) => {
  const words = splitTimeline(forageRun(p, level, seed).answer).body.split(",").reverse();
  return words.map((_, i) => ({ answer: words.slice(0, i + 1).reverse().join(","), atMs: Math.min((i + 1) * gapMs, p.timeLimitMs! - 200) }));
};
const reachedAt = (p: Forage, drafts: readonly { answer: string; atMs: number }[]) => drafts.find((d) => forageTally(p, forageWords(p, d.answer).map((w) => w.path)).reached);

for (const level of PLAY_LEVELS) {
  const L = FORAGE_PLAY[level].timeLimitMs;
  for (const gapMs of [1_500, 5_000, 7_000]) {
    const p8 = playDeal("wordhunt", level, 41);
    const p7 = on7(p8);
    const drafts = draftsOf(level, p8, 3, gapMs);
    const tag = `${level}, a word every ${gapMs / 1000} s`;
    const a = await onPhone(p8, drafts, `8-${level}-${gapMs}`);
    const b = await onPhone(p7, drafts, `7-${level}-${gapMs}`);
    ok(a.sent === withDrafts(drafts) && a.handed.every((h) => h.includes(TIMELINE_MARK)), `${tag}: on 8 the phone sends every draft with its time`);
    ok(b.sent === drafts[drafts.length - 1]!.answer && !b.handed.some((h) => h.includes(TIMELINE_MARK)), `${tag}: on 7 it sends the words alone`);
    /* 4. */
    const hit = reachedAt(p8, drafts);
    const end = gradeAt(p8, a.sent!, L, L);
    const was = gradeAt(p7, b.sent!, L, L);
    if (!hit) {
      ok(end.score === was.score && !end.isCorrect && end.score <= 130, `${tag}: short of the target it scores as on 7 (${was.score}, ${end.score})`);
      continue;
    }
    const speed = Math.round(playSpeed(hit.atMs, L, FORAGE_PLAY[level].fullByMs));
    const parts = end.extra?.["parts"] as { speed: number; efficiency: number };
    const before = was.extra?.["parts"] as { speed: number; efficiency: number };
    ok(end.extra?.["reachedAtMs"] === hit.atMs && parts.speed === speed, `${tag}: reached at ${hit.atMs} ms, Speed ${speed} (got ${parts.speed})`);
    ok(before.speed === 0 && end.score - was.score >= speed - 1 && end.score - was.score <= speed + 1, `${tag}: on 7 the same round scored ${was.score}, now ${end.score}`);
    ok(gradeAt(p8, withDrafts(drafts.slice(0, drafts.indexOf(hit) + 1)), hit.atMs, L).extra?.["reachedAtMs"] === hit.atMs, `${tag}: the same Speed as a round that ends there`);
  }
}

/* 5. */
for (const level of PLAY_LEVELS) {
  const L = FORAGE_PLAY[level].timeLimitMs;
  let full = 0;
  for (const [i, entry] of FORAGE_PLAY_BANK[level].entries()) {
    const p = foragePuzzle(level, entry);
    const run = forageRun(p, level, 1);
    const late = gradeAt(p, run.answer, L, L).score;
    ok(p.wordHuntRev === 8 && run.score === 200 && late === 200, `${level} board ${i}: an everyday run grades ${run.score}, and ${late} at the buzzer`);
    if (run.score === 200 && late === 200) full++;
  }
  console.log(`  ${level}: ${full} of ${FORAGE_PLAY_BANK[level].length} boards reach 200`);
}
console.log(`  ${regraded} grades on wordHuntRev 7 as recorded`);
done();
