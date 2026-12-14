/**
 * pattern-redesign-push-check (14 Dec 2026, the Pattern redesign, Heave; gallery #720 rounds 3–4).
 *
 *  1. The stamp: Heave's entry in PATTERN_DEC14_STAMPS is pushRev 3 → 4; rooms deal pushRev 4 at Normal and every level,
 *     the same board as before (only the stamp moves); with `pinPrePatternDec14(true)` every seed of the legacy fixture
 *     deals exactly the stored puzzle.
 *  2. Older stamps grade exactly as before: every case in scripts/fixtures/pattern-redesign-push-legacy.json.gz (kit
 *     answers at every skill level, the empty answer and spam, timelines attached; recorded on the base f2d73cc2 by
 *     scripts/pattern-redesign-push-record.ts) regrades to the same score, verdict and stored extra; an older stamp
 *     never reads a `Z` (decodePushMoves drops it).
 *  3. Undo costs a move (pushRev 4): the log's `Z` puts the last step back and counts one move; an Undo with nothing to
 *     undo counts nothing; the log stops at the solve. Graded: a walked solution scores as on pushRev 3; the same
 *     solution with k Undos (each after a step it undoes and replays) still solves, stores `undos` = k and
 *     `movesCounted` = pushes + k, and scores no more (less once over par); an unfinished log's waste counts its Undos.
 *  4. Stuck for good (display only): every wall corner off a mark is a dead square, no mark is a corner.
 *  5. The stage on pushRev 4 (happy-dom): the room's look (no sprite drawn), Undo carries "+1 move", a step then Undo
 *     sends "<dir>Z", Undo with nothing left to undo is disabled; a crate pushed into a corner gets the amber ring and
 *     the "!" and plays push.stuck; the stage on pushRev 3 keeps today's sprites and plain Undo.
 *  6. The finishes (happy-dom): the win plays from the solve (data-finish="win", every crate ringed gold); the board's
 *     keyframes all end visible (opacity 1, the doomed tint at 0.45).
 *  7. Texts: with the live deal the help says Undo costs a move and par counts moves, the intro line says moves; with
 *     the pin, today's texts. The reveal on pushRev 4 draws the room and "Moves" from the stored `movesCounted`.
 *  8. Sound: push.undo and push.lost are manifest slots with a file, listed in docs/sound-cues/pattern.md and the
 *     ElevenLabs list; the stage fires them.
 *
 *   bun scripts/pattern-redesign-push-check.ts
 */
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Window } from "happy-dom";

const win = new Window({ url: "http://localhost/", width: 390, height: 700 });
const g = globalThis as Record<string, unknown>;
for (const key of ["window", "document", "navigator", "Node", "Element", "HTMLElement", "SVGElement", "Text", "Event", "CustomEvent", "getComputedStyle", "MutationObserver", "PointerEvent"]) {
  if (g[key] === undefined) g[key] = key === "window" ? win : (win as unknown as Record<string, unknown>)[key];
}
g["ResizeObserver"] ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
g["IS_REACT_ACT_ENVIRONMENT"] = false;
// The page's own events (Bun's globals are another realm's).
g["CustomEvent"] = (win as unknown as Record<string, unknown>)["CustomEvent"];
g["Event"] = (win as unknown as Record<string, unknown>)["Event"];
for (const key of ["MouseEvent", "KeyboardEvent", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "matchMedia"]) {
  if (g[key] === undefined) g[key] = (win as unknown as Record<string, unknown>)[key];
}
{
  const proto = (win as unknown as { HTMLElement: { prototype: Record<string, unknown> } }).HTMLElement.prototype;
  proto["animate"] = function () {
    return { cancel() {}, addEventListener() {}, finished: Promise.resolve(), onfinish: null };
  };
  proto["setPointerCapture"] ??= () => {};
  proto["hasPointerCapture"] ??= () => false;
  proto["releasePointerCapture"] ??= () => {};
}

const React = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const { createRoot } = await import("react-dom/client");
const { gradeAnswer } = await import("../src/lib/duel/generate.server");
const { PATTERN_DEC14_STAMPS, pinPrePatternDec14 } = await import("../src/lib/duel/patternDec14");
const { PUZZLE_INSTRUCTIONS } = await import("../src/lib/duel/instructions");
const { INTRO_SCORE } = await import("../src/lib/duel/introScore");
const { decodePushMoves, decodePushSolution, replayPush, replayPushLog, decodePushLog } = await import("../src/lib/duel/push");
const { pushCornerSquares, pushDeadSquares } = await import("../src/lib/duel/pushStuck");
const { pushPuzzle } = await import("../src/puzzles/push");
const { PUSH_SPRITES } = await import("../src/components/puzzles/pattern/pushArt");
const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { dealPushAt, PUSH_REDESIGN_LEVELS } = await import("./pattern-redesign-push-record");
import type { PushPuzzleData } from "../src/lib/duel/types";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}
const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Fixture {
  puzzles: { level: string; seed: number; puzzle: PushPuzzleData }[];
  cases: { level: string; seed: number; label: string; answer: string; msLeft: number; score: number; isCorrect: boolean; extra: unknown }[];
}
const fixture = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/pattern-redesign-push-legacy.json.gz", import.meta.url))).toString()) as Fixture;

/** The stored minimum route walked out step by step (BFS to the cell behind each crate, then the push). */
function walkSolution(pz: PushPuzzleData): string[] {
  const walls = new Set(pz.walls);
  let state = { pusher: pz.pusher, crates: [...pz.crates] };
  const out: string[] = [];
  const behind: Record<string, number> = { U: 9, D: -9, L: 1, R: -1 };
  for (const m of decodePushSolution(pz.solution ?? "")) {
    const goal = m.cell + behind[m.dir]!;
    const prev = new Map<number, [number, string]>([[state.pusher, [-1, ""]]]);
    const q = [state.pusher];
    while (q.length && !prev.has(goal)) {
      const c = q.shift()!;
      for (const d of ["U", "D", "L", "R"] as const) {
        const n = c + { U: -9, D: 9, L: -1, R: 1 }[d];
        if (n < 0 || n > 80 || walls.has(n) || state.crates.includes(n) || prev.has(n)) continue;
        if ((d === "L" || d === "R") && Math.floor(n / 9) !== Math.floor(c / 9)) continue;
        prev.set(n, [c, d]);
        q.push(n);
      }
    }
    const path: string[] = [];
    for (let c = goal; prev.get(c)![0] !== -1; c = prev.get(c)![0]) path.unshift(prev.get(c)![1]);
    out.push(...path, m.dir);
    for (const d of [...path, m.dir]) state = replayPush(pz.walls, pz.targets, state.pusher, state.crates, [d as never]).state;
  }
  return out;
}

/* ---------------------------------------------------------------- 1. the stamp */
{
  check(same(PATTERN_DEC14_STAMPS.push, { key: "pushRev", from: 3, to: 4 }), `Heave's redesign stamp is ${JSON.stringify(PATTERN_DEC14_STAMPS.push)}, not pushRev 3 → 4`);
  for (const { level, seed, puzzle } of fixture.puzzles) {
    check(puzzle.pushRev === 3, `fixture ${level} ${seed}: recorded on pushRev ${puzzle.pushRev}, not 3`);
    const before = pinPrePatternDec14(true);
    let pinned: PushPuzzleData;
    try {
      pinned = dealPushAt(level as never, seed);
    } finally {
      pinPrePatternDec14(before);
    }
    check(same(pinned, puzzle), `${level} ${seed}: the pinned deal isn't the stored pushRev 3 puzzle`);
    const live = dealPushAt(level as never, seed);
    check(live.pushRev === 4, `${level} ${seed}: rooms deal pushRev ${live.pushRev}, not 4`);
    check(same({ ...live, pushRev: 3 }, puzzle), `${level} ${seed}: the live board differs from the stored one beyond its stamp`);
  }
  check(new Set(fixture.puzzles.map((p) => p.level)).size === PUSH_REDESIGN_LEVELS.length, "the fixture doesn't cover every level");
}

/* ---------------------------------------------------------------- 2. older stamps grade as before */
{
  check(fixture.cases.length >= 200, `the legacy fixture holds only ${fixture.cases.length} cases`);
  check(fixture.cases.some((c) => c.isCorrect) && fixture.cases.some((c) => !c.isCorrect && c.score > 0), "the legacy fixture lacks solves or unfinished credit");
  const byKey = new Map(fixture.puzzles.map((p) => [`${p.level}:${p.seed}`, p.puzzle]));
  let diffs = 0;
  for (const c of fixture.cases) {
    const puzzle = byKey.get(`${c.level}:${c.seed}`)!;
    const gr = gradeAnswer(puzzle, c.answer, c.msLeft);
    if (gr.score !== c.score || gr.isCorrect !== c.isCorrect || !same(gr.extra ?? null, c.extra)) {
      diffs++;
      if (diffs <= 5) failures.push(`${c.level} ${c.seed} ${c.label}: ${c.score}/${c.isCorrect} became ${gr.score}/${gr.isCorrect}`);
    }
  }
  check(diffs === 0, `${diffs} legacy cases grade differently`);
  check(decodePushMoves("RZLZ").join("") === "RL", "an older stamp reads a Z");
}

/* ---------------------------------------------------------------- 3. Undo costs a move */
const normal = dealPushAt("normal", 14_120);
const walked = walkSolution(normal);
{
  const w = normal.walls;
  const t = normal.targets;
  const plain = replayPushLog(w, t, normal.pusher, normal.crates, decodePushLog(walked.join("")));
  check(plain.solved && plain.undos === 0 && plain.counted === plain.pushes, "a walked solution with no Undo doesn't solve, or counts more than its pushes");
  // Undo with nothing to undo is ignored.
  const empty = replayPushLog(w, t, normal.pusher, normal.crates, decodePushLog("ZZ"));
  check(empty.undos === 0 && empty.counted === 0 && empty.state.pusher === normal.pusher, "an Undo with nothing to undo counted or moved");
  // A step and its Undo: the board as before, one move counted.
  const first = walked[0]!;
  const back = replayPushLog(w, t, normal.pusher, normal.crates, decodePushLog(`${first}Z`));
  check(back.state.pusher === normal.pusher && same(back.state.crates, normal.crates) && back.undos === 1 && back.counted === 1 && back.kept.length === 0, "a step then Undo doesn't put the board back with one move counted");
  // The log stops at the solve.
  const after = replayPushLog(w, t, normal.pusher, normal.crates, decodePushLog(`${walked.join("")}ZZZ`));
  check(after.solved && after.undos === 0, "Undos after the solve were applied");
  // Graded: the plain solve scores exactly as on pushRev 3.
  const old = { ...normal, pushRev: 3 };
  const msLeft = 60_000;
  const g4 = gradeAnswer(normal, walked.join(""), msLeft);
  const g3 = gradeAnswer(old, walked.join(""), msLeft);
  check(g4.isCorrect && g3.isCorrect && g4.score === g3.score, `a plain solve scores ${g4.score} on pushRev 4 and ${g3.score} on 3`);
  const ex4 = g4.extra as Record<string, unknown>;
  check(ex4["undos"] === 0 && ex4["movesCounted"] === ex4["pushes"], "pushRev 4's stored undos / movesCounted are wrong for a plain solve");
  check(!("undos" in (g3.extra as object)) && !("movesCounted" in (g3.extra as object)), "pushRev 3 stores the redesign's fields");
  // The same solve with k Undos (a push, Undo, the push again at k places): still solved, k counted.
  for (const k of [1, 3, 8, 20]) {
    const log: string[] = [];
    let added = 0;
    walked.forEach((d, i) => {
      log.push(d);
      if (added < k && i % 2 === 0 && i < walked.length - 1) {
        log.push("Z", d);
        added++;
      }
    });
    const r = replayPushLog(w, t, normal.pusher, normal.crates, decodePushLog(log.join("")));
    const gr = gradeAnswer(normal, log.join(""), msLeft);
    const ex = gr.extra as Record<string, unknown>;
    check(r.solved && gr.isCorrect, `k=${k}: the solve with Undos doesn't solve`);
    check(ex["undos"] === added && ex["movesCounted"] === (ex["pushes"] as number) + added, `k=${k}: stored ${ex["undos"]} undos / ${ex["movesCounted"]} moves`);
    check(gr.score <= g4.score, `k=${k}: Undos raised the score (${gr.score} > ${g4.score})`);
    const parUsed = (ex["pushes"] as number) + added;
    if (parUsed > (normal.minPushes ?? 0)) check(gr.score < g4.score, `k=${k}: ${parUsed} moves over par ${normal.minPushes} cost nothing`);
  }
  // Unfinished: Undos are wasted moves.
  const half = walked.slice(0, Math.floor(walked.length / 2));
  const u0 = gradeAnswer(normal, half.join(""), 0);
  const uz = gradeAnswer(normal, [...half, ...Array.from({ length: 30 }, (_, i) => (i % 2 ? "Z" : half.at(-1)!))].join(""), 0);
  check(!u0.isCorrect && uz.score <= u0.score, `an unfinished log's Undos didn't count as waste (${uz.score} > ${u0.score})`);
}

/* ---------------------------------------------------------------- 4. stuck for good */
{
  let corners = 0;
  for (const { puzzle } of fixture.puzzles) {
    const c = pushCornerSquares(puzzle.walls, puzzle.targets);
    const dead = pushDeadSquares(puzzle.walls, puzzle.targets);
    corners += c.size;
    for (const cell of c) check(dead.has(cell), `${cell}: a corner the dead-square analysis calls live`);
    for (const t of puzzle.targets) check(!c.has(t), `${t}: a mark counted as a corner`);
  }
  check(corners > 0, "no corners found on any fixture board");
}

/* ---------------------------------------------------------------- 5. the stage */
const host = win.document.createElement("div");
win.document.body.appendChild(host);
const cues: string[] = [];
win.addEventListener("duelz-sound", (e) => cues.push(((e as unknown as CustomEvent).detail as { cue: string }).cue));
const drafts: string[] = [];
const root = createRoot(host as unknown as Element);
const mount = async (puzzle: PushPuzzleData, key: string) => {
  drafts.length = 0;
  root.render(React.createElement(pushPuzzle.Stage, { key, puzzle, phaseStartedAt: 0, now: 0, locked: false, onSubmit: () => {}, onDraftAnswer: (a: string) => drafts.push(a), stateKey: `rd-${key}` } as never));
  await sleep(60);
};
const press = (label: string) => {
  const btn = [...host.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === label || b.textContent?.trim() === label);
  if (!btn) throw new Error(`no ${label} button`);
  if (btn.getAttribute("aria-label") && !/Undo/.test(label)) {
    btn.dispatchEvent(new win.PointerEvent("pointerdown", { bubbles: true, pointerId: 1 }) as unknown as Event);
    btn.dispatchEvent(new win.PointerEvent("pointerup", { bubbles: true, pointerId: 1 }) as unknown as Event);
  } else (btn as unknown as { click(): void }).click();
};
const undoButton = () => [...host.querySelectorAll("button")].find((b) => /^Undo/.test(b.textContent?.trim() ?? ""));
{
  // A small room: a crate one push from a corner (walls round a 4 × 4 floor), the pusher left of it.
  const walls = Array.from({ length: 81 }, (_, c) => c).filter((c) => {
    const r = Math.floor(c / 9);
    const col = c % 9;
    return r < 1 || r > 4 || col < 1 || col > 4;
  });
  const room: PushPuzzleData = { type: "push", walls, targets: [10], crates: [21], pusher: 20, pushRev: 4, minPushes: 3 } as PushPuzzleData;
  check(pushCornerSquares(walls, [10]).has(22) === false && pushCornerSquares(walls, [10]).has(13), "the test room's corners aren't where expected");
  await mount(room, "a");
  const html = host.innerHTML;
  check(html.includes('data-push-look="room"') && !html.includes(PUSH_SPRITES.floor) && !html.includes(PUSH_SPRITES.crate), "pushRev 4 doesn't draw the room (or still draws sprites)");
  check(!!host.querySelector("[data-push-undo-cost]") && host.querySelector("[data-push-undo-cost]")!.textContent === "+1 move", "Undo doesn't carry its +1 move chip");
  check(undoButton()?.hasAttribute("disabled") === true, "Undo is enabled with nothing to undo");
  // Right pushes the crate from 21 to 22; Undo puts it back, logged.
  cues.length = 0;
  press("Right");
  await sleep(40);
  check(drafts.at(-1) === "R", `the step wasn't sent (${drafts.at(-1)})`);
  press(undoButton()!.getAttribute("aria-label") ?? "Undo");
  await sleep(40);
  check(drafts.at(-1) === "RZ", `Undo wasn't logged as a move (${drafts.at(-1)})`);
  check(cues.includes("push.undo"), `Undo didn't play push.undo (${cues})`);
  check(undoButton()?.hasAttribute("disabled") === true, "Undo stays enabled once everything is undone");
  // Down twice from 20: pusher 29, 38? no crate; instead push the crate down into the corner: walk up and push down.
  await mount(room, "b");
  cues.length = 0;
  // pusher 20 → U to 11 → R to 12 (above the crate? crate 21 is below 12) → D pushes 21 to 30 → D pushes to 39 (row 4).
  for (const d of ["Up", "Right", "Down", "Down"]) {
    press(d);
    await sleep(30);
  }
  // 39 is row 4, col 3: not a corner (cols 1..4); push it right into 40 (row 4, col 4): a corner.
  for (const d of ["Left", "Down", "Right", "Right"]) {
    press(d);
    await sleep(30);
  }
  const stuck = host.querySelector("[data-push-stuck] .push-room-stuck");
  check(!!stuck && stuck.textContent === "!", `a crate pushed into a corner has no amber ring and "!" (${drafts.at(-1)})`);
  check(cues.includes("push.stuck"), `the corner didn't play push.stuck (${cues})`);
  // pushRev 3 keeps today's look and plain Undo.
  await mount({ ...room, pushRev: 3 }, "c");
  check(!host.innerHTML.includes('data-push-look="room"') && host.innerHTML.includes(PUSH_SPRITES.crate), "pushRev 3 lost today's sprites");
  check(!host.querySelector("[data-push-undo-cost]"), "pushRev 3 shows the +1 move chip");
  press("Right");
  await sleep(30);
  press("Undo");
  await sleep(30);
  check(drafts.at(-1) === "", `pushRev 3's Undo was logged (${drafts.at(-1)})`);
}

/* ---------------------------------------------------------------- 6. the finishes */
{
  const walls = Array.from({ length: 81 }, (_, c) => c).filter((c) => Math.floor(c / 9) !== 1 || c % 9 < 1 || c % 9 > 5);
  const room: PushPuzzleData = { type: "push", walls, targets: [13], crates: [12], pusher: 11, pushRev: 4, minPushes: 1 } as PushPuzzleData;
  await mount(room, "d");
  press("Right");
  await sleep(80);
  const board = host.querySelector(".push-board");
  check(board?.getAttribute("data-finish") === "win", `the solve didn't play the room's win (${board?.getAttribute("data-finish")})`);
  check(!!host.querySelector("[data-push-crate] .push-room-ring"), "the crate home has no gold ring");
  check(!!host.querySelector("[data-push-win-burst]"), "the room has no win burst");
  const css = src("src/polish-pattern/push.css");
  const block = css.slice(css.indexOf("The Pattern redesign (14 Dec 2026, pushRev 4"));
  for (const m of block.matchAll(/@keyframes ([\w-]+) \{([\s\S]*?)\n?\}\s*(?=\n|$)/g)) {
    const body = m[2]!;
    const last = body.slice(body.lastIndexOf("100%"));
    check(!/opacity:\s*0[;\s}]/.test(last), `@keyframes ${m[1]} ends hidden`);
  }
  check(/prefers-reduced-motion: reduce[\s\S]*push-room-fade/.test(block), "the room's finishes have no reduced-motion fade");
}
root.unmount();

/* ---------------------------------------------------------------- 7. texts and the reveal */
{
  const help = PUZZLE_INSTRUCTIONS.push;
  const lines = help.how.map((h) => `${h.action} ${h.detail}`);
  check(lines.some((l) => /^Undo puts the last step back but costs a move/.test(l)), "the live help doesn't say Undo costs a move");
  check(lines.some((l) => /^Moves count each push and each Undo/.test(l)), "the live help doesn't say what a move is");
  check(!lines.some((l) => /give the push back/.test(l)), "the live help still says Undo gives the push back");
  check(/fewest moves/.test(help.score) && /\(par, shown\)/.test(help.score), "the live score help doesn't count moves against par");
  check(help.how.filter((h) => !h.helpOnly).length <= 4, "the intro shows more than four HOW lines");
  const before = pinPrePatternDec14(true);
  try {
    const old = PUZZLE_INSTRUCTIONS.push.how.map((h) => `${h.action} ${h.detail}`);
    check(old.some((l) => /Undo and Reset give the push back/.test(l)), "the pinned help lost today's Undo line");
    const intro = renderToStaticMarkup(React.createElement(pushPuzzle.IntroExample!));
    check(intro.includes(PUSH_SPRITES.crate) && intro.includes("Undo gives the push back"), "the pinned intro lost today's look or text");
    check(/few pushes/.test(INTRO_SCORE.push), `the pinned intro score line isn't today's (${INTRO_SCORE.push})`);
  } finally {
    pinPrePatternDec14(before);
  }
  const intro = renderToStaticMarkup(React.createElement(pushPuzzle.IntroExample!));
  check(intro.includes('data-push-look="room"') && intro.includes("Undo costs a move"), "the live intro isn't the room, or doesn't say Undo costs a move");
  check(/few moves/.test(INTRO_SCORE.push), `the intro score line doesn't say moves (${INTRO_SCORE.push})`);
  check(/Up to \{max\}\.$/.test(src("src/lib/duel/standard/patternText.ts").match(/PUSH_DEC14_INTRO = "([^"]+)"/)?.[1] ?? "") && (src("src/lib/duel/standard/patternText.ts").match(/PUSH_DEC14_INTRO = "([^"]+)"/)?.[1]?.length ?? 99) <= 90, "the intro score line is over 90 characters");
  // The reveal on pushRev 4: the room, and Moves from the stored grade.
  const answer = `${walked[0]}Z${walked.join("")}`;
  const gr = gradeAnswer(normal, answer, 30_000);
  const html = renderToStaticMarkup(React.createElement(pushPuzzle.Reveal, { timeLimitMs: 120_000, puzzle: normal, myAnswer: answer, myCorrect: gr.isCorrect, myMsRemaining: 30_000, myExtra: gr.extra } as never));
  check(html.includes('data-push-look="room"') && !html.includes(PUSH_SPRITES.floor), "the pushRev 4 reveal doesn't draw the room");
  const moves = (gr.extra as Record<string, unknown>)["movesCounted"];
  check(new RegExp(`data-push-key="pushes"[^>]*>Moves <span class="push-key-value">${moves}<`).test(html), `the reveal doesn't show Moves ${moves} from the stored grade`);
}

/* ---------------------------------------------------------------- 8. sound */
{
  const manifest = SOUND_MANIFEST as unknown as Record<string, { url: string | null }>;
  for (const slot of ["push.undo", "push.lost"]) {
    const e = manifest[slot];
    check(!!e && !!e.url && existsSync(new URL(`../public${e.url}`, import.meta.url)), `${slot}: no manifest slot with a file`);
    check(src("docs/sound-cues/pattern.md").includes(`\`${slot}\``), `docs/sound-cues/pattern.md doesn't list ${slot}`);
    const doc = src("docs/sound-cues/pattern-elevenlabs.md");
    check(doc.slice(doc.indexOf("<!-- heave:start -->"), doc.indexOf("<!-- heave:end -->")).includes(`\`${slot}\``), `the ElevenLabs list doesn't name ${slot}`);
    check(src("src/puzzles/push.tsx").includes(`soundCue("${slot}")`), `the stage never fires ${slot}`);
  }
}

if (failures.length) {
  console.error(`pattern-redesign-push-check: ${failures.length} failure(s), ${passes} passed`);
  for (const f of failures.slice(0, 40)) console.error(`FAIL ${f}`);
  process.exit(1);
}
console.log(`pattern-redesign-push-check: all ${passes} assertions pass`);
process.exit(0);
