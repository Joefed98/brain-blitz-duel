/**
 * Lookout, Roundabout, Nucleus and Word Thief laid over their signed pictures (the December looks polish), a tool: each
 * signed panel's own round (its letters, words found, charges and bank) is dealt to the real play screen
 * (looks-word-b-page.tsx) at the panel's own size, so a picture and the build can be compared pixel for pixel. The
 * boards here are the mockups' examples, never real deals: signed-compare.ts and looks-word-b.ts draw those.
 *
 *   bun scripts/shots/signed-compare.ts <type> --unpack      (once: the signed pictures)
 *   bun scripts/shots/looks-word-b-signed.ts <type> [--only=easy,win-peak] [--out=<dir>]
 *
 * Writes <panel>.png (the build alone) and sheet-<n>.jpg (signed, built, difference) to --out, by default
 * docs/design/build-sheets-dec-2026/<type>/signed-state/ for the sheets.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, type Page } from "playwright";
import { checkPuzzleMoves } from "../../src/lib/duel/moves.server";
import { mergePuzzle, splitPuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleData } from "../../src/lib/duel/types";
import { gapsOf } from "../../src/lib/duel/wordPlay/lookout";
import { encodeThiefLog } from "../../src/lib/duel/wordThief";
import type { LookRound } from "./looks-word-b-page";
import { wordCheckFor } from "./looks-word-b-rounds";
import { newGamesPage } from "./new-games-page";

const arg = (name: string, fallback: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const type = process.argv[2] as "wordsearch" | "letterwheel" | "wordsmith" | "wordthief";
const only = arg("only", "").split(",").filter(Boolean);
const OUT = resolve(arg("out", `docs/design/build-sheets-dec-2026/${type}/signed-state`));
const SIGNED = `docs/design/signed-dec-2026/${type}`;

interface Panel {
  name: string;
  /** The signed sheet and the panel's top left corner on it. */
  sheet: "look" | "finish";
  x: number;
  y: number;
  size: [number, number];
  round: LookRound;
  act?: (page: Page) => Promise<void>;
  /** The box: how long ago it arrived (ms). */
  boxAt?: number;
}

type Outcome = NonNullable<LookRound["moment"]>["outcome"];
const WIN: Outcome = { result: "win" };
const LOSS: Outcome = { result: "loss", cause: "clock" };

const A: [number, number] = [390, 844];
const B: [number, number] = [375, 667];
const box = (outcome: Outcome, score: number, parts: [string, number][], line: string): NonNullable<LookRound["box"]> => ({
  outcome,
  score: { shown: score, value: score, max: 200, text: String(score), pending: false },
  parts: parts.map(([name, value]) => ({ name, shown: value, value, max: 150, text: String(value) })),
  line,
  button: true,
});

/** The finish sheet's panels from the two last boards: its columns, the finish's held moments and the two boxes. */
function finishes(base: LookRound, won: Partial<LookRound>, lost: Partial<LookRound>, opts: {
  wide: boolean;
  ms: { win: number; loss: number };
  winAt: [string, number][];
  lossAt: [string, number][];
  before: { win: Partial<LookRound>; loss: Partial<LookRound>; actWin?: Panel["act"]; actLoss?: Panel["act"] };
  boxes: { win: NonNullable<LookRound["box"]>; loss: NonNullable<LookRound["box"]> };
}): Panel[] {
  const xs = opts.wide ? { win: [32, 438, 844, 1250, 1656], loss: [2086, 2492, 2898], bwin: [438, 844, 1250], bloss: [1680, 2086, 2492] } : { win: [32, 438, 844], loss: [1274, 1680, 2086], bwin: [32, 438, 844], bloss: [1274, 1680, 2086] };
  const out: Panel[] = [];
  for (const kind of ["win", "loss"] as const) {
    const outcome = kind === "win" ? WIN : LOSS;
    const board = kind === "win" ? won : lost;
    const act = kind === "win" ? opts.before.actWin : opts.before.actLoss;
    out.push({ name: `${kind}-last`, sheet: "finish", x: xs[kind][0]!, y: 153, size: A, round: { ...base, ...opts.before[kind] }, ...(act ? { act } : {}) });
    const held = { ...base, ...board, locked: true, knows: kind === "loss" };
    for (const [i, [name, at]] of (kind === "win" ? opts.winAt : opts.lossAt).entries())
      out.push({ name: `${kind}-${name}`, sheet: "finish", x: xs[kind][i + 1]!, y: 153, size: A, round: { ...held, moment: { phase: "finish", outcome, ms: opts.ms[kind], at } } });
    const boxed: LookRound = { ...held, moment: { phase: "box", outcome, ms: 0, at: 1, still: false }, box: opts.boxes[kind] };
    out.push({ name: `box-${kind}-arriving`, sheet: "finish", x: xs[kind === "win" ? "bwin" : "bloss"][0]!, y: 1133, size: A, round: boxed, boxAt: 330 });
    out.push({ name: `box-${kind}-ready`, sheet: "finish", x: xs[kind === "win" ? "bwin" : "bloss"][2]!, y: 1133, size: A, round: boxed, boxAt: 9000 });
  }
  return out;
}

/** The look sheet's four panels. */
function looks(easy: LookRound, expert: LookRound, x: { a: [number, number]; b: [number, number] }, y: [number, number], act?: { easy?: Panel["act"]; expert?: Panel["act"] }): Panel[] {
  return ([["easy", easy, 0], ["expert", expert, 1]] as const).flatMap(([name, round, i]) =>
    ([["390", A, x.a[i], y[0]], ["375", B, x.b[i], y[1]]] as const).map(([tag, size, px, py]): Panel => ({ name: `${name}-${tag}`, sheet: "look", x: px, y: py, size, round, ...(act?.[name] ? { act: act[name] } : {}) })),
  );
}

// ---------------------------------------------------------------------------------------------------- Lookout

function lookout(): Panel[] {
  const deal = (level: string, rows: string[], words: string[], message: string, extra: object): { puzzle: PuzzleData; cells: (w: string) => number[] } => {
    const cols = rows[0]!.length;
    const grid = rows.join("");
    const cells = (word: string): number[] => {
      for (let i = 0; i < grid.length; i++)
        for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1], [-1, 1]] as const) {
          const path = [...word].map((_, k) => [Math.floor(i / cols) + dr * k, (i % cols) + dc * k] as const);
          if (path.every(([r, c], k) => r >= 0 && c >= 0 && r < rows.length && c < cols && grid[r * cols + c] === word[k])) return path.map(([r, c]) => r * cols + c);
        }
      throw new Error(`no ${word}`);
    };
    return {
      cells,
      puzzle: { type: "wordsearch", size: cols, rows: rows.length, grid, category: "Transport", wordCount: words.length, wordSearchRev: 8, placements: words.map((word) => ({ word, cells: cells(word) })), messages: [message], timeLimitMs: 120_000, fullByMs: 40_000, ...(level === "normal" ? {} : { level }), ...extra } as unknown as PuzzleData,
    };
  };
  const state = (d: ReturnType<typeof deal>, words: string[], message: string | null, one = true) => {
    const gaps = message ? gapsOf(message) : [];
    return { wsSelections: words.map(d.cells), wsFound: words.map((word) => ({ word, cells: d.cells(word) })), ...(message ? { wsGaps: gaps, wsCursor: one ? gaps[0] : gaps.at(-1) } : {}) };
  };
  const eWords = ["RAILCARS", "BICYCLES", "SAILBOAT", "TRAMWAYS", "ROWBOATS"];
  const eMsg = "ALL ABOARD THE MORNING TRAIN";
  const e = deal("easy", ["ALLABOAR", "RAILCARS", "BICYCLES", "DTHEMORN", "SAILBOAT", "TRAMWAYS", "ROWBOATS", "INGTRAIN"], eWords, eMsg, { wordLengths: [8, 8, 8, 8, 8], messageLengths: [3, 6, 3, 7, 5] });
  const xWords = ["AMBULANCES", "SPACECRAFT", "SKATEBOARD", "FIREENGINES", "MOTORBIKES", "MOTORCYCLE", "AEROPLANES", "HOVERCRAFT", "HELICOPTER", "LOCOMOTIVE"].map((w) => (w === "FIREENGINES" ? "FIREENGINE" : w));
  const xMsg = "THE LAST TRAIN LEAVES AT MIDNIGHT";
  const x = deal("expert", ["TFAHEEALSH", "AIMSLLETKO", "TRBRCORAAV", "IEUNYCOLTE", "HELICOPTER", "ENAARMLVBC", "EGNSOOAAOR", "TICMTTNIAA", "DNENOIEIRF", "GESHMVSTDT", "TFARCECAPS", "MOTORBIKES"], xWords, xMsg, { timeLimitMs: 90_000 });
  const fWords = ["AIRCRAFT", "AEROPLANES", "HELICOPTER", "HOVERCRAFT", "LOCOMOTIVE", "MOTORCYCLE"];
  const fMsg = "EVEN THE LONGEST JOURNEY BEGINS WITH A SINGLE FOOTSTEP";
  const rows = ["REVENTHELO", "SENALPOREA", "NGTESTJOUR", "NEYPBEGINS", "EVITOMOCOL", "MOTORCYCLE", "WITHASIING", "LEFOOTSLTE", "TFARCRIAEP", "TFARCREVOH"];
  const f = deal("normal", rows, fWords, fMsg, { wordLengths: [10, 10, 8, 10, 10, 10], messageWords: 9 });
  const play = (d: typeof e, words: string[], msg: string, limitMs: number): LookRound => ({ type: "wordsearch", view: "play", puzzle: d.puzzle, state: state(d, words, msg), msLeft: limitMs * 0.66, limitMs });
  const base: LookRound = play(f, fWords, fMsg, 120_000);
  const lost = ["AIRCRAFT", "MOTORCYCLE", "HELICOPTER", "HOVERCRAFT"];
  return [
    ...looks(play(e, eWords, eMsg, 120_000), play(x, xWords, xMsg, 90_000), { a: [438, 1266], b: [445, 1273] }, [126, 1052]),
    ...finishes(base, { state: { ...state(f, fWords, fMsg), wsRead: true }, msLeft: 45_000 }, { state: state(f, lost, null), msLeft: 0 }, {
      wide: false,
      ms: { win: 3900, loss: 3500 },
      winAt: [["peak", 0.52], ["settle", 1]],
      lossAt: [["peak", 0.5], ["settle", 1]],
      before: { win: { state: state(f, fWords, fMsg) }, loss: { state: state(f, lost, null), msLeft: 900 } },
      boxes: { win: box(WIN, 185, [["Finish", 150], ["Speed", 15], ["Message", 20]], "6 routes · Message read"), loss: box(LOSS, 87, [["Progress", 87], ["Speed", 0], ["Message", 0]], "4 of 6 routes traced") },
    }),
  ];
}

// ---------------------------------------------------------------------------------------------------- Roundabout

function roundabout(): Panel[] {
  type W = [word: string, row: number, col: number, across: boolean];
  const deal = (level: string, cols: number, rows: number, letters: string, words: W[], limit: number): PuzzleData =>
    ({ type: "letterwheel", cols, rows, letters, slots: words.map(([w, row, col, across]) => ({ row, col, across, len: w.length })), words: words.map(([w]) => w), wheelRev: 7, timeLimitMs: limit, fullByMs: 60_000, ...(level === "normal" ? {} : { level }) }) as unknown as PuzzleData;
  const filled = (words: W[], have: string[]) => ({ lwFilled: words.map(([w]) => (have.includes(w) ? w : undefined)), lwLog: have });
  const eW: W[] = [["PILLOW", 0, 0, true], ["PILL", 0, 0, false], ["LOW", 0, 2, false], ["WILL", 2, 2, true], ["OIL", 0, 4, false], ["ILL", 2, 3, false], ["POLL", 4, 1, true]];
  const xW: W[] = [
    ["BREEDING", 5, 2, true], ["GRID", 0, 0, true], ["GENRE", 0, 0, false], ["BRIDGE", 1, 4, true], ["RIDE", 3, 0, true], ["BEER", 2, 3, false], ["EDGE", 0, 7, false], ["BRED", 3, 5, true], ["RED", 3, 6, false],
    ["NEED", 5, 8, false], ["BEING", 5, 2, false], ["REED", 7, 6, true], ["BRINE", 7, 0, true], ["EDGED", 7, 4, false], ["BIG", 9, 0, true], ["BEND", 9, 0, false], ["GREEN", 10, 3, true], ["BEG", 9, 6, false], ["DEER", 12, 0, true], ["GENE", 12, 6, true],
  ];
  const fW: W[] = [["DISEASE", 6, 1, true], ["SEE", 5, 4, false], ["SEED", 2, 0, false], ["ASIDE", 0, 3, false], ["EASE", 4, 0, true], ["SEASIDE", 0, 1, true], ["AIDE", 2, 2, true], ["IDEA", 0, 5, false], ["SAID", 4, 2, false], ["ADS", 3, 5, true], ["SIDE", 3, 7, false]];
  const trace = (letters: string, word: string, pick?: number) => async (page: Page) => {
    if (pick !== undefined) await page.locator(`[data-lw-cell="${pick}"]`).click();
    const used: number[] = [];
    for (const ch of word) used.push([...letters].findIndex((l, i) => l === ch && !used.includes(i)));
    const discs = await page.locator("[data-lw-wheel] .letter-shuffle-tile").all();
    for (const [k, i] of used.entries()) {
      const b = (await discs[i]!.boundingBox())!;
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
      if (!k) await page.mouse.down();
    }
    await page.waitForTimeout(150);
  };
  const at = (cols: number, row: number, col: number) => row * cols + col;
  const play = (puzzle: PuzzleData, state: Record<string, unknown>): LookRound => ({ type: "letterwheel", view: "play", puzzle, state, msLeft: 79_000, limitMs: 120_000 });
  const f = deal("normal", 8, 8, "ESEDAIS", fW, 120_000);
  const fl = deal("normal", 8, 8, "ESDAIES", fW, 120_000);
  const all = fW.map(([w]) => w);
  const five = ["SEASIDE", "ASIDE", "SEED", "AIDE", "EASE"];
  const base = play(f, filled(fW, all));
  return [
    ...looks(play(deal("easy", 6, 5, "LOIPWL", eW, 120_000), filled(eW, ["ILL", "POLL"])), play(deal("expert", 10, 13, "IEDERNBG", xW, 120_000), filled(xW, ["GRID", "GENRE", "BRIDGE", "RIDE", "BEER", "REED", "DEER", "GENE"])), { a: [24, 436], b: [31, 443] }, [110, 1020], {
      easy: trace("LOIPWL", "PIL", at(6, 0, 1)),
      expert: trace("IEDERNBG", "BRE", at(10, 5, 4)),
    }),
    ...finishes(base, { state: filled(fW, all), msLeft: 45_000 }, { puzzle: fl, state: filled(fW, five), msLeft: 0 }, {
      wide: true,
      ms: { win: 3900, loss: 3400 },
      winAt: [["start", 0.14], ["peak", 0.31], ["follow", 0.52], ["settle", 1]],
      lossAt: [["peak", 0.5], ["settle", 1]],
      before: { win: { state: filled(fW, all.filter((w) => w !== "EASE")), msLeft: 45_000 }, loss: { puzzle: fl, state: filled(fW, five.slice(0, 4)), msLeft: 900 }, actWin: trace("ESEDAIS", "EASE"), actLoss: trace("ESDAIES", "DIS", at(8, 6, 1)) },
      boxes: { win: box(WIN, 185, [["Finish", 150], ["Speed", 15], ["Accuracy", 20]], "All 11 slots filled"), loss: box(LOSS, 59, [["Progress", 59], ["Speed", 0], ["Accuracy", 0]], "5 of 11 slots filled") },
    }),
  ];
}

// ---------------------------------------------------------------------------------------------------- Nucleus

function nucleus(): Panel[] {
  const deal = (level: string, letters: string, target: number): PuzzleData => ({ type: "wordsmith", letters: [...letters], words: [], wordCount: 20, source: "", wordsmithRev: 8, target, usesPar: 10, timeLimitMs: 100_000, fullByMs: 50_000, ...(level === "normal" ? {} : { level }) }) as unknown as PuzzleData;
  const spent = (words: string[]) => ({ wordsmithFound: [...words].reverse().map((word) => ({ word, points: 1 })) });
  const tap = (letters: string, word: string) => async (page: Page) => {
    await page.locator("[data-wordsmith-tile]").first().waitFor();
    // All in the one second a loss has left: a click at a time is too slow for it.
    for (const ch of word) await page.evaluate((k) => document.querySelector<HTMLElement>(`[data-wordsmith-tile="${k}"]`)?.click(), [...letters].indexOf(ch));
    await page.waitForTimeout(150);
  };
  const play = (puzzle: PuzzleData, words: string[]): LookRound => ({ type: "wordsmith", view: "play", puzzle, state: spent(words), msLeft: 66_000, limitMs: 100_000 });
  const ring = "RECTAIONS";
  const f = deal("normal", ring, 18);
  const lost = ["TROSA", "TROCNIA", "TA"];
  return [
    ...looks(play(deal("normal", "RECTAION", 16), ["RTINA", "CRTINOA"]), play(deal("normal", "RECTAIONSLU", 31), ["ATRS", "ATRSECION", "TA"]), { a: [24, 436], b: [31, 443] }, [110, 1020], { easy: tap("RECTAION", "OCEAN"), expert: tap("RECTAIONSLU", "OCEAN") }),
    ...finishes(play(f, []), { state: spent(["RETONSA", "CREATION"]), msLeft: 40_000 }, { puzzle: deal("normal", ring, 21), state: spent(lost), msLeft: 0 }, {
      wide: false,
      ms: { win: 3700, loss: 3400 },
      winAt: [["peak", 0.5], ["settle", 1]],
      lossAt: [["peak", 0.5], ["settle", 1]],
      before: { win: { state: spent(["RETONSA"]), msLeft: 97_000 }, loss: { puzzle: deal("normal", ring, 21), state: spent(lost), msLeft: 900 }, actWin: tap(ring, "CREATION"), actLoss: tap(ring, "OCEAN") },
      boxes: { win: box(WIN, 185, [["Finish", 150], ["Speed", 15], ["Letters", 20]], "Target met in 13 charges"), loss: box(LOSS, 43, [["Progress", 43], ["Speed", 0], ["Letters", 0]], "6 of 18 banked") },
    }),
  ];
}

// ---------------------------------------------------------------------------------------------------- Word Thief

function thief(): Panel[] {
  /** `letters` are out, and the next lands 1.8 s after the picture is taken. */
  const LEAD = 1_300;
  const play = (bank: string[], pool: string, goal: number, more = 4): LookRound => {
    const letters = bank.join("") + pool + "XYZW".slice(0, more);
    const p = { type: "wordthief", thiefRev: 2, letters, letterCount: letters.length, firstMs: 1000, everyMs: 6000, timeLimitMs: 200_000, minLen: 3, goal, bonusSpan: 6, lockMs: 0, fullByMs: 60_000 };
    const now = 1000 + 6000 * (letters.length - more) - 1800 - LEAD;
    let out = 0;
    const moves = bank.map((word) => ({ slot: null, word, ms: 1000 + 6000 * (out += word.length) }));
    return { type: "wordthief", view: "play", puzzle: p as unknown as PuzzleData, state: {}, played: encodeThiefLog(moves), msLeft: 200_000 - now, limitMs: 200_000 };
  };
  const pick = (grow: string | null, word: string) => async (page: Page) => {
    await page.waitForTimeout(500);
    const held = [...(grow ?? "")];
    const slot = grow ? page.locator(`[data-thief-bank] [data-thief-word="${grow}"]`) : null;
    if (slot) await slot.click();
    for (const ch of word) {
      const k = held.indexOf(ch);
      if (k >= 0) held[k] = "";
      await (k >= 0 ? slot!.locator("[data-thief-tile]").nth(k) : page.locator("[data-thief-pool] [data-thief-tile]:not([disabled])").filter({ hasText: ch }).first()).click();
    }
    await page.waitForTimeout(150);
  };
  const settle = (page: Page) => page.waitForTimeout(500);
  const win = play(["REACTOR", "FLIGHT", "SONG", "BIN"], "DUAQ", 12);
  const lost = play(["CART", "LIGHT", "SONG"], "BINDQAE", 12);
  return [
    ...looks(play(["CART", "LIGHT"], "EINBUD", 8), play(["CART", "LIGHT", "SONG", "BIRD", "MEND"], "EORINS", 15), { a: [24, 436], b: [31, 443] }, [110, 1020], { easy: pick("CART", "TRACE"), expert: pick("CART", "REACTOR") }),
    ...finishes(win, win, lost, {
      wide: true,
      ms: { win: 3800, loss: 3500 },
      winAt: [["start", 0.13], ["peak", 0.29], ["follow", 0.56], ["settle", 1]],
      lossAt: [["peak", 0.4], ["settle", 1]],
      before: { win: play(["REACTOR", "FLIGHT", "SONG"], "BINDUAQ", 12), loss: lost, actWin: pick(null, "BIN"), actLoss: pick(null, "BAND") },
      boxes: { win: box(WIN, 190, [["Finish", 150], ["Speed", 20], ["Extra points", 20]], "18 banked · 6 over target"), loss: box(LOSS, 87, [["Progress", 87], ["Speed", 0], ["Extra points", 0]], "8 of 12 banked") },
    }).map((p) => (p.act ? p : { ...p, act: settle })),
  ];
}

const panels = { wordsearch: lookout, letterwheel: roundabout, wordsmith: nucleus, wordthief: thief }[type]().filter((p) => !only.length || only.some((o) => p.name.includes(o)));
if (!existsSync(SIGNED)) throw new Error(`no ${SIGNED}: run signed-compare.ts ${type} --unpack first`);
mkdirSync(OUT, { recursive: true });
const { origin, close } = await newGamesPage("/looks-word-b.html", "scripts/shots/looks-word-b-page.tsx");
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
const shots = new Map<string, Buffer>();
const draw = async (p: Panel) => {
  const { round } = p;
  const ctx = await browser.newContext({ viewport: { width: p.size[0], height: p.size[1] }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`page error ${p.name}:`, String(e).slice(0, 300)));
  const { pub, priv } = splitPuzzle(round.puzzle);
  const full = mergePuzzle(pub, priv);
  await page.exposeFunction("__lookWord", (word: string, found: string[], path: number[]) => wordCheckFor(full, word, found, path));
  await page.exposeFunction("__lookMoves", (moves: string) => checkPuzzleMoves(full, round.played && !/[a-z]{3}/i.test(moves) ? round.played : moves, round.limitMs - round.msLeft + 5000, { practice: true }));
  await page.addInitScript((s: unknown) => {
    (window as unknown as { __look: unknown }).__look = s;
  }, { ...round, puzzle: pub, ...(round.knows ? { answers: full } : {}) });
  await page.goto(`${origin}/looks-word-b.html`, { waitUntil: "load", timeout: 120_000 });
  await page.waitForSelector("[data-game-arena]", { timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await p.act?.(page);
  const at = p.boxAt;
  if (at !== undefined)
    await page.evaluate((ms) => {
      for (const a of document.getAnimations()) {
        if (!((a.effect as KeyframeEffect | null)?.target as Element | null)?.closest("[data-look-box-host]")) continue;
        a.pause();
        a.currentTime = ms;
      }
    }, at);
  const shot = await page.screenshot();
  shots.set(p.name, shot);
  writeFileSync(`${OUT}/${p.name}.png`, shot);
  await ctx.close();
};
await draw(panels[0]!);
const rest = panels.slice(1);
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let p = rest.shift(); p; p = rest.shift()) await draw(p).catch((e: unknown) => console.log("failed:", String(e).slice(0, 300)));
}));

// The sheets: each panel signed, built, and the difference of the two (black is a match), three panels a sheet.
const src = (b: Buffer) => `data:image/png;base64,${b.toString("base64")}`;
const sheet = { look: src(readFileSync(`${SIGNED}/look/sheet.png`)), finish: src(readFileSync(`${SIGNED}/finish/sheet.png`)) };
const drawn = panels.filter((p) => shots.has(p.name));
for (let n = 0; n < drawn.length; n += 2) {
  const group = drawn.slice(n, n + 2);
  const page = await browser.newPage({ viewport: { width: 2 * 1220 + 40, height: 900 } });
  const cell = (p: Panel, layers: string) => `<div style="position:relative;isolation:isolate;overflow:hidden;width:${p.size[0]}px;height:${p.size[1]}px">${layers}</div>`;
  const signed = (p: Panel) => `<img src="${sheet[p.sheet]}" style="position:absolute;left:${-p.x}px;top:${-p.y}px">`;
  const built = (p: Panel, css = "") => `<img src="${src(shots.get(p.name)!)}" style="position:absolute;left:0;top:0;${css}">`;
  await page.setContent(`<body style="margin:0;background:#05060c;color:#f4d27a;font:600 15px sans-serif;display:flex;gap:30px;padding:8px">${group.map((p) => `<div><div style="height:24px">${p.name}: signed, built, difference</div><div style="display:flex;gap:6px">${cell(p, signed(p))}${cell(p, built(p))}${cell(p, signed(p) + built(p, "mix-blend-mode:difference"))}</div></div>`).join("")}</body>`);
  await page.waitForTimeout(200);
  writeFileSync(`${OUT}/sheet-${group.map((p) => p.name).join("+")}.jpg`, await page.screenshot({ type: "jpeg", quality: 88, fullPage: true }));
  await page.close();
}
await browser.close();
await close();
console.log(`${type}: ${drawn.length} of ${panels.length} panels in ${OUT}`);
process.exit(0);
