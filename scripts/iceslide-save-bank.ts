/**
 * Builds Skid's boards for slideRev 6 (22 Dec 2026, docs/gameplay/games/iceslide.md): every board has a key decision, a
 * slide over thin ice that looks shorter but spends the ice the way out needs later. Rules and numbers per level:
 * SLIDE_SAVE_LEVELS (src/lib/levels/pattern/iceslide.levels.ts). Easy keeps its rocks-only bank.
 *
 * Seeded: entry i climbs a random board one piece at a time towards the level's rules under its own seed. Each board is
 * searched whole over (square, broken ice), a fall putting the ball back on the start with the ice mended.
 *
 *   bun scripts/iceslide-save-bank.ts --level=normal --from=0 --step=1 --count=10 --raw=<file>
 *   bun scripts/iceslide-save-bank.ts --merge=<dir>          write the bank from <dir>/<level>-*
 */
import { appendFileSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { SLIDE_SAVE_LEVELS, type SlideSaveLevel, type SlideSaveSettings } from "../src/lib/levels/pattern/iceslide.levels";
import { saltSeed, seededRng, type SeededRng } from "../src/lib/duel/seededRng";

export const SAVE_BANK_FILE = "src/lib/duel/iceSlideSaveBank.server.ts";
const LEVELS: SlideSaveLevel[] = ["normal", "hard", "expert"];
/** The board's squares: 0 ice, 1 rock, 2 hole, 3–6 chevron U D L R, 7 thin ice, 8 + pair portal. */
interface Layout { kind: Uint8Array; start: number; exit: number }
const DIRS = "UDLR";

function analyse(l: Layout, s: SlideSaveSettings) {
  const { cols, rows } = s;
  const cells = cols * rows;
  const thinBit = new Map<number, number>();
  const twin = new Map<number, number>();
  const ends = new Map<number, number>();
  for (let c = 0; c < cells; c++) {
    const k = l.kind[c]!;
    if (k === 7) thinBit.set(c, thinBit.size);
    if (k >= 8) {
      const o = ends.get(k);
      if (o === undefined) ends.set(k, c);
      else { twin.set(c, o); twin.set(o, c); }
    }
  }
  const step = [-cols, cols, -1, 1];
  const can = (c: number, d: number) => (d === 0 ? c >= cols : d === 1 ? c < cells - cols : d === 2 ? c % cols > 0 : c % cols < cols - 1);
  let loop = false;
  /** Where a slide ends: [state, crossed bits, fell, touched squares], null when blocked. */
  const slide = (state: number, dir: number, breaks: boolean) => {
    let cell = state % cells;
    const mask = Math.floor(state / cells);
    let d = dir, broke = 0, moved = false;
    const touched: number[] = [];
    for (let guard = 0; guard < 200; guard++) {
      if (!can(cell, d) || l.kind[cell + step[d]!] === 1) break;
      cell += step[d]!;
      moved = true;
      const k = l.kind[cell]!;
      const bit = k === 7 ? 1 << thinBit.get(cell)! : 0;
      if (k) touched.push(cell);
      if (k === 2 || (breaks && bit && mask & bit)) return { to: l.start, broke, fell: true, touched };
      broke |= bit;
      if (cell === l.exit) break;
      if (k >= 8) cell = twin.get(cell)!;
      else if (k >= 3 && k <= 6) d = k - 3;
      if (guard === 199) loop = true;
    }
    if (!moved) return null;
    return { to: (breaks ? mask | broke : 0) * cells + cell, broke, fell: false, touched };
  };
  type S = NonNullable<ReturnType<typeof slide>>;
  const explore = (breaks: boolean) => {
    const idx = new Map([[l.start, 0]]);
    const states = [l.start];
    const outs: (S | null)[][] = [];
    for (let i = 0; i < states.length; i++) {
      const row = states[i]! % cells === l.exit ? [] : [0, 1, 2, 3].map((d) => slide(states[i]!, d, breaks));
      outs.push(row);
      for (const o of row) if (o && !idx.has(o.to)) { idx.set(o.to, states.length); states.push(o.to); }
    }
    const dist = (withFalls: boolean) => {
      const into: number[][] = states.map(() => []);
      outs.forEach((row, i) => { for (const o of row) if (o && (withFalls || !o.fell)) into[idx.get(o.to)!]!.push(i); });
      const d = states.map((x) => (x % cells === l.exit ? 0 : -1));
      let edge = d.flatMap((x, i) => (x === 0 ? [i] : []));
      for (let n = 1; edge.length; n++) {
        const next: number[] = [];
        for (const i of edge) for (const j of into[i]!) if (d[j] === -1) { d[j] = n; next.push(j); }
        edge = next;
      }
      return d;
    };
    return { idx, outs, dist };
  };
  const real = explore(true);
  if (loop) return null;
  const all = real.dist(true);
  const safe = real.dist(false);
  const min = all[0]!;
  if (min < 0) return { min: -1, score: -1, done: false, route: "" };
  // The stored route: the first best slide in U D L R order, never a fall.
  const path = [0];
  const route: number[] = [];
  while (all[path.at(-1)!] !== 0) {
    const i = path.at(-1)!;
    const d = real.outs[i]!.findIndex((o) => o && all[real.idx.get(o.to)!] === all[i]! - 1);
    route.push(d);
    path.push(real.idx.get(real.outs[i]![d]!.to)!);
  }
  const slides = route.map((d, k) => real.outs[path[k]!]![d]!);
  const relaxed = explore(false);
  const easyDist = relaxed.dist(true);
  // The key decision on the route: a slide over ice the route needs later, which looks shorter with ice that never broke.
  let key = false, detours = 0;
  for (let k = 0; k < route.length - 1; k++) {
    const later = slides.slice(k + 1).reduce((m, x) => m | x.broke, 0);
    const stateId = path[k]!;
    real.outs[stateId]!.forEach((o, d) => {
      if (!o || o.fell || d === route[k] || !(o.broke & later)) return;
      const looks = easyDist[relaxed.idx.get(o.to % cells)!];
      const real2 = safe[real.idx.get(o.to)!]!;
      if (looks === undefined || looks < 0 || looks + 1 >= min - k) return;
      if (real2 >= 0 && real2 + 1 < min - k + s.trapCost) return;
      key = true;
      const others = real.outs[stateId]!.filter((x, e) => x && !x.fell && e !== d && e !== route[k] && safe[real.idx.get(x.to)!]! >= 0).length;
      detours = Math.max(detours, others);
    });
  }
  const openings = real.outs[0]!.filter((o) => o && !o.fell && safe[real.idx.get(o.to)!]! >= 0 && safe[real.idx.get(o.to)!]! + 1 <= min + s.openingOver).length;
  // Every hazard earns its place: something the ball can really meet, thin ice also once broken.
  const met = new Set<number>(), brokenMet = new Set<number>();
  for (const row of real.outs) for (const o of row) if (o) {
    for (const c of o.touched) met.add(c);
    const last = o.touched.at(-1);
    if (o.fell && l.kind[last!] === 7) brokenMet.add(last!);
  }
  let idle = 0;
  for (let c = 0; c < cells; c++) {
    const k = l.kind[c]!;
    if (k < 2) continue;
    if (k === 7 ? !brokenMet.has(c) : k >= 8 ? !met.has(c) && !met.has(twin.get(c)!) : !met.has(c)) idle++;
  }
  const onRoute = new Set(slides.flatMap((o) => o.touched.map((c) => l.kind[c]!)));
  const turn = [3, 4, 5, 6].some((k) => onRoute.has(k));
  const portal = [...onRoute].some((k) => k >= 8);
  const crossed = new Set(slides.flatMap((o) => o.touched.filter((c) => l.kind[c] === 7))).size;
  const needs = [
    [min >= s.minMoves[0] && min <= s.minMoves[1], 6 - Math.min(6, min > s.minMoves[1] ? min - s.minMoves[1] : Math.max(0, s.minMoves[0] - min))],
    [key, key ? 8 : 0],
    [idle === 0, 3 - Math.min(3, idle)],
    [openings >= s.openings, 2 * Math.min(openings, s.openings)],
    [!s.turn || turn, turn ? 2 : 0],
    [detours >= s.detours, Math.min(detours, s.detours) * 2],
    [!s.portal || portal, portal ? 2 : 0],
    [crossed >= s.crossings, Math.min(crossed, s.crossings) * 2],
  ] as const;
  return { min, score: needs.reduce((a, [, x]) => a + x, 0), done: needs.every(([ok]) => ok), route: route.map((d) => DIRS[d]).join("") };
}

const between = (rng: SeededRng, [a, b]: readonly [number, number]) => a + rng.below(b - a + 1);

export function buildSave(level: SlideSaveLevel, index: number): string | null {
  const s = SLIDE_SAVE_LEVELS[level];
  const cells = s.cols * s.rows;
  const rng = seededRng(saltSeed(index * 7919 + 29, `iceslide-save:${level}`));
  const edge = (c: number) => c < s.cols || c >= cells - s.cols || c % s.cols === 0 || c % s.cols === s.cols - 1;
  for (let attempt = 0; attempt < 6; attempt++) {
    const l: Layout = { kind: new Uint8Array(cells), start: 0, exit: 0 };
    const free = () => { for (;;) { const c = rng.below(cells); if (!l.kind[c] && c !== l.start && c !== l.exit) return c; } };
    do l.exit = rng.below(cells); while (!edge(l.exit));
    do l.start = rng.below(cells); while (l.start === l.exit);
    const put = (n: number, kind: () => number) => { for (let i = 0; i < n; i++) l.kind[free()] = kind(); };
    put(between(rng, s.walls), () => 1);
    put(between(rng, s.holes), () => 2);
    put(between(rng, s.arrows), () => 3 + rng.below(4));
    put(between(rng, s.thin), () => 7);
    const pairs = between(rng, s.portals);
    for (let p = 0; p < pairs; p++) put(2, () => 8 + p);
    const badTurn = () => { for (let c = 0; c < cells; c++) { const k = l.kind[c]!; if (k < 3 || k > 6) continue; const d = k - 3; const n = d === 0 ? c - s.cols : d === 1 ? c + s.cols : d === 2 ? (c % s.cols ? c - 1 : -1) : (c + 1) % s.cols ? c + 1 : -1; if (n < 0 || n >= cells || l.kind[n] === 1) return true; } return false; };
    let now = badTurn() ? null : analyse(l, s);
    for (let step = 0; step < 2500 && !now?.done; step++) {
      const kind = l.kind.slice();
      const { start, exit } = l;
      const what = rng.below(12);
      if (what === 0) l.start = free();
      else if (what === 1) { let c = free(); while (!edge(c)) c = free(); l.exit = c; }
      else {
        const pieces = [...l.kind.keys()].filter((c) => l.kind[c]! > (what < 6 ? 1 : 0));
        const from = pieces[rng.below(pieces.length)]!;
        const k = l.kind[from]!;
        if (k >= 3 && k <= 6 && rng.below(2)) l.kind[from] = 3 + rng.below(4);
        else { const to = free(); l.kind[from] = 0; l.kind[to] = k; }
      }
      const next = badTurn() ? null : analyse(l, s);
      if (next && (!now || next.score >= now.score)) now = next;
      else { l.kind = kind; l.start = start; l.exit = exit; }
    }
    if (!now?.done) continue;
    const list = (k: number) => [...l.kind.keys()].filter((c) => l.kind[c] === k);
    return [list(1).join(","), list(2).join(","), [3, 4, 5, 6].flatMap((k) => list(k).map((c) => `${c}${DIRS[k - 3]}`)).join(","), Array.from({ length: pairs }, (_, p) => list(8 + p).join("-")).join(","), list(7).join(","), l.start, l.exit, now.min, now.route].join("|");
  }
  return null;
}

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const merge = arg("merge");
  if (merge) {
    const body = LEVELS.map((level) => {
      const rows = new Map<number, string>();
      let reach = Infinity;
      for (const f of readdirSync(merge).filter((x) => x.startsWith(`${level}-`))) {
        const lines = readFileSync(`${merge}/${f}`, "utf8").split("\n").filter(Boolean).map((x) => [Number(x.slice(0, x.indexOf(" "))), x.slice(x.indexOf(" ") + 1)] as const);
        for (const [i, x] of lines) rows.set(i, x);
        reach = Math.min(reach, Math.max(...lines.map(([i]) => i)));
      }
      const want = SLIDE_SAVE_LEVELS[level].bank;
      const list = [...rows].filter(([i]) => i <= reach).sort((a, b) => a[0] - b[0]).slice(0, want).map(([, x]) => x);
      if (list.length !== want || new Set(list).size !== want) throw new Error(`${level}: ${list.length} entries, or a repeat`);
      return `  ${level}: [\n${list.map((x) => `    ${JSON.stringify(x)},`).join("\n")}\n  ],`;
    });
    writeFileSync(SAVE_BANK_FILE, `/**\n * Skid's boards on slideRev 6, generated by scripts/iceslide-save-bank.ts:\n * "rocks|holes|chevrons|portal pairs|thin ice|start|exit|fewest slides|one shortest route".\n */\nexport const ICESLIDE_SAVE_BANK: Record<"normal" | "hard" | "expert", readonly string[]> = {\n${body.join("\n")}\n};\n`);
    console.log(`wrote ${SAVE_BANK_FILE}`);
  } else {
    const level = arg("level") as SlideSaveLevel;
    const from = Number(arg("from") ?? 0), count = Number(arg("count") ?? 5), step = Number(arg("step") ?? 1), raw = arg("raw");
    for (let i = from; i < from + count * step; i += step) {
      const e = buildSave(level, i);
      if (e) raw ? appendFileSync(raw, `${i} ${e}\n`) : console.log(i, e);
    }
  }
}
