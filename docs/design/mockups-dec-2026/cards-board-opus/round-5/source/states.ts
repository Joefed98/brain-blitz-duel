/*
 * The positions and the plays round 5 draws (a design tool; nothing in the app imports it). Every one is played out from
 * a real deal with the gameplay build's own rules, so a card can only be where play can put it.
 *
 *   BUILD=<checkout of claude/cards-board-gameplay-dec-2026> bun states.ts [game]    writes states-<game>.js beside this file
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BUILD = process.env.BUILD;
if (!BUILD) throw new Error("set BUILD to a checkout of the gameplay build (branch claude/cards-board-gameplay-dec-2026)");
const load = (p: string): Promise<any> => import(join(BUILD, p));
const ok = (c: unknown, what: string) => { if (!c) throw new Error(`not a legal position: ${what}`); };
const rand = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const only = process.argv[2];
const write = (game: string, data: object) => writeFileSync(join(import.meta.dir, `states-${game}.js`), `// Written by states.ts: positions played out from real deals. Do not edit.\n(window.STATES ??= {}).${game} = ${JSON.stringify(data)};\n`);

/* ================ Summit: tripeaksRev 8, Normal ================ */
async function summit() {
  const T = await load("src/lib/arcade/cards/tripeaks.ts");
  const { summitFewestDraws } = await load("scripts/cards/summitParkSolver.ts");
  const { SUMMIT_PARK_DEALS } = await load("src/lib/arcade/cards/summitParkDeals.data.ts");
  const score = (s: any) => T.tripeaksStdParts(s).reduce((a: number, p: any) => a + p.points, 0);
  const act = (s: any, a: number) => { const n = a >= 100 ? T.summitApply(s, T.TP_INPUT_PARK, a - 100) : T.summitApply(s, T.TP_INPUT_TAP, a); ok(n, `Summit action ${a}`); return { ...n, ended: n.clearedCount === 28 ? 1 : 0 }; };
  // The cards of the run now building, oldest first, and the pile under them.
  const trace = (s0: any, line: number[]) => {
    const path = [{ s: s0, run: [] as number[], under: [] as number[] }];
    for (const a of line) {
      const p = path[path.length - 1]!, s = act(p.s, a);
      const drew = a === T.TP_STOCK_PILE, played = !drew && a < 100;
      path.push({ s, run: drew ? [] : played ? [...p.run, s.top] : p.run, under: drew ? [...p.under, ...(p.run.length ? p.run : []), ...(p.run.length ? [] : [])].concat(s.top) : p.under.length ? p.under : [s0.top] });
    }
    return path;
  };
  const snap = (p: any) => {
    const s = p.s;
    return { tab: s.tab, gone: s.cleared, free: s.tab.map((_: number, i: number) => (T.tpFree(s, i) ? 1 : 0)), play: s.tab.map((_: number, i: number) => (T.tpPlayable(s, i) ? 1 : 0)), top: s.top, run: p.run, base: s.stock[s.stockPos - 1], used: s.stock.slice(0, s.stockPos), turns: s.turns, par: s.stockPar, stock: s.stock.length - s.stockPos, next: s.stockPos < s.stock.length ? s.stock[s.stockPos] : -1, parked: s.parked >= 0 ? s.tab[s.parked] : -1, parkUsed: s.parkUsed, last: s.lastPlay, cleared: s.clearedCount, score: score(s) };
  };
  const bank = SUMMIT_PARK_DEALS.normal;
  for (let d = 0; d < bank.length; d++) {
    const [seed, par] = bank[d]!;
    if (par < 5) continue;
    const sol = summitFewestDraws(seed, par, 10, 3_000_000, par);
    if (!sol) continue;
    const s0 = T.summitInit("normal", seed, par, d);
    const path = trace(s0, sol.line);
    const end = path[path.length - 1]!;
    if (score(end.s) !== 200 || end.run.length < 5) continue;
    // Mid-play: a card parked and still waiting, a run of four to six, every peak standing.
    const mid = path.find((p) => p.s.parked >= 0 && p.run.length >= 4 && p.run.length <= 6 && p.s.peaks === 0 && p.s.clearedCount >= 8 && p.s.clearedCount <= 14);
    if (!mid) continue;
    // The loss: someone who takes the first play they see, and the clock.
    let l: number[] = [], s = s0;
    for (;;) {
      const i = s.tab.findIndex((_: number, k: number) => T.tpPlayable(s, k));
      const a = i >= 0 ? i : T.summitParkPlays(s) ? T.TP_PARK_PILE : !s.parkUsed && s.clearedCount >= 9 ? 100 + s.tab.findIndex((_: number, k: number) => T.summitCanPark(s, k)) : s.stockPos < s.stock.length ? T.TP_STOCK_PILE : -1;
      if (a < 0) break;
      s = act(s, a); l.push(a);
      if (s.clearedCount >= 17 && s.peaks >= 1 && a < 28) break;
    }
    if (s.peaks !== 1 || s.clearedCount > 21) continue;
    const lp = trace(s0, l);
    console.log(`Summit: Normal deal ${d}, par ${par}; mid ${mid.s.clearedCount} cleared, run ${mid.run.length}; win ${end.s.turns} draws, last run ${end.run.length}; loss ${s.clearedCount} cleared, ${s.turns} draws`);
    write("tripeaks", { start: snap(path[0]), mid: snap(mid), win: path.slice(-7).map(snap), loss: lp.slice(-4).map(snap) });
    return;
  }
  throw new Error("no Summit deal");
}

/* ================ Free Cell: freecellRev 8, Normal ================ */
async function freecell() {
  const F = await load("src/lib/arcade/cards/freecell.ts");
  const { fcMoves, fcSolve } = await load("src/lib/arcade/cards/freecellSolver.ts");
  const bank = F.fcV8Bank("normal");
  const score = (s: any) => Math.floor((130 * F.fcHomeCount(s)) / 40);
  const snap = (s: any, extra: object = {}) => {
    const all = [...s.cols.flat(), ...s.cells.filter((c: number) => c >= 0), ...s.home.flatMap((n: number, su: number) => Array.from({ length: n }, (_, r) => su * 13 + r))];
    ok(new Set(all).size === 40 && all.length === 40, "Free Cell holds every card once");
    return { cols: s.cols, cells: s.cells, home: s.home, moves: s.moves, par: s.par, score: score(s), ...extra };
  };
  const run = (s: any) => {
    for (let from = 0; from < 8; from++) {
      const col = s.cols[from]; if (!col.length) continue;
      for (let index = F.fcRunStart(col); index < col.length; index++) {
        const n = col.length - index;
        if (n < 3) continue;
        for (let to = 0; to < 8; to++) if (to !== from && s.cols[to].length && F.fcStacks(col[index], s.cols[to].at(-1)) && F.fcLegal(s, from, index, to)) return { from, index, to, n, need: n - 1 };
      }
    }
  };
  for (let d = 0; d < bank.length; d++) {
    const [seed, par] = bank[d]!;
    const s0 = F.fcV8InitFrom("normal", seed, par, d);
    const line = [2.5, 1.8, 1.4, 1.2].map((q) => fcSolve(s0, q, 12_000)).filter((q: any) => q).sort((a: any, b: any) => a.length - b.length)[0] as any[];
    if (!line) continue;
    const path = [s0];
    for (const m of line) path.push(F.fcApply(path[path.length - 1], m[0], m[1], m[2]));
    const end = path[path.length - 1];
    if (F.fcHomeCount(end) !== 40 || end.moves > par) continue;
    // Mid-play, by a player who builds runs first: a run held that fits, a long column, some cards home.
    const rnd = rand(d + 3);
    let mid: any;
    for (let w = 0; w < 400 && !mid; w++) {
      let m = s0;
      for (let k = 0; k < 24; k++) {
        const legal = fcMoves(m).filter((q: any) => F.fcLegal(m, q[0], q[1], q[2]));
        const worth = (q: any) => (q[2] === 12 ? 3 : q[2] < 8 && !m.cols[q[2]].length ? 0.2 : q[2] < 8 ? (q[0] < 8 && q[1] > 0 && F.fcStacks(m.cols[q[0]][q[1]], m.cols[q[0]][q[1] - 1]) ? 0.1 : 2.4) : 0.7);
        const mv = legal.map((q: any) => [q, worth(q) * (0.4 + rnd())]).sort((p: any, q: any) => q[1] - p[1])[0]?.[0];
        if (!mv) break;
        m = F.fcApply(m, mv[0], mv[1], mv[2]);
        const long = Math.max(...m.cols.map((c: number[]) => c.length)), home = F.fcHomeCount(m);
        if (m.cols.some((c: number[]) => !c.length) || home < 5 || home > 14 || long < 8 || long > 9 || !m.cells.some((c: number) => c >= 0)) continue;
        const r = run(m);
        if (r) { mid = { m, r }; break; }
      }
    }
    if (!mid) continue;
    // The loss: the same deal, a careful player, the clock out with a third of it home and nothing in hand.
    const lk = path.findIndex((s) => F.fcHomeCount(s) >= 14);
    if (lk < 3 || F.fcHomeCount(path[lk]) > 22 || path[lk].cols.filter((c: number[]) => c.length).length < 6) continue;
    const wk = path.findIndex((s) => F.fcHomeCount(s) >= 14);
    console.log(`Free Cell: Normal deal ${d}, par ${par}: win ${end.moves}; mid home ${F.fcHomeCount(mid.m)}, moves ${mid.m.moves}, longest ${Math.max(...mid.m.cols.map((c: number[]) => c.length))}, run ${mid.r.n}; loss home ${F.fcHomeCount(path[lk])}; last steps home ${path.slice(-7).map((s) => F.fcHomeCount(s))}; win from ${wk}/${path.length}`);
    const tail = path.slice(-6).map((s) => snap(s));
    tail[tail.length - 1]!.score = 200;
    write("freecell", { start: snap(s0), mid: snap(mid.m, { run: mid.r }), win: tail, loss: path.slice(lk - 3, lk + 1).map((s) => snap(s)) });
    return;
  }
  throw new Error("no Free Cell deal");
}

/* ================ Five Hands: fiveHandsRev 5, Normal ================ */
async function fivehands() {
  const D = await load("src/lib/arcade/cards/fiveHandsDraft.ts");
  const H = await load("src/lib/arcade/cards/fiveHands.ts");
  const proofs = JSON.parse(readFileSync(join(BUILD!, "scripts/fixtures/fivehands-draft-decks.json"), "utf8")).normal as { seed: number; line: [number, number][] }[];
  const name = (cs: number[]) => { const h = H.fhRowHand(cs, 5); return [h.name ?? h.label, h.points]; };
  const snap = (s: any, next?: [number, number]) => {
    const g = s.grid as number[];
    const rows = [0, 1, 2, 3, 4].map((r) => { const cs = g.slice(5 * r, 5 * r + 5); return cs.every((c) => c >= 0) ? name(cs) : null; });
    return { grid: g, rows, turn: s.turn, choice: D.fhPair(s.deck, s.turn) ?? [], next: D.fhPair(s.deck, s.turn + 1) ?? [], pile: s.thrown, take: next ? next[0] : -1, to: next ? next[1] : -1, score: rows.reduce((a, r) => a + (r ? r[1] : 0), 0) };
  };
  let best: any;
  for (const { seed, line } of proofs) {
    const path = [D.fhDraftInit(seed, "normal")];
    for (const [c, q] of line) { const n = D.fhDraftApply(path[path.length - 1], c, q); ok(n, "Five Hands placement"); path.push(n); }
    const all = path.map((s, i) => snap(s, line[i]));
    const end = all[20]!;
    const cols = [0, 1, 2, 3, 4].map((c) => name([0, 1, 2, 3, 4].map((r) => end.grid[5 * r + c]!)));
    const col = cols.reduce((b, c, i) => (c[1] > cols[b]![1] ? i : b), 0);
    const done = (k: number) => all[k]!.rows.filter(Boolean).length;
    const mid = [10, 11, 12, 13].find((k) => done(k) === 1), loss = [14, 15, 16, 17].find((k) => done(k) === 2 && done(k - 2) < 2);
    if (mid === undefined || loss === undefined || cols[col]![1] < 25) continue;
    const kinds = new Set(end.rows.map((r: any) => r[0])).size;
    const lossRows = all[loss]!.rows.filter(Boolean).map((r: any) => r[0]);
    const v = kinds * 3 + (new Set(lossRows).size) * 2 + (cols[col]![0] !== end.rows[0]![0] ? 1 : 0) + (end.rows.every((r: any) => r[1] > 0) ? 2 : 0) + (done(18) >= 3 ? 1 : 0);
    if (!best || v > best.v) best = { v, seed, all, cols, col, mid, loss, end };
  }
  ok(best, "a Five Hands deck");
  const total = Math.min(200, best.end.score + best.cols[best.col][1]);
  console.log(`Five Hands: deck ${best.seed}; rows ${best.end.rows.map((r: any) => r.join(" ")).join(", ")}; column ${best.col + 1} ${best.cols[best.col].join(" ")}; total ${total}; mid turn ${best.mid}, loss turn ${best.loss} ${JSON.stringify(best.all[best.loss].rows)}`);
  write("fivehands", { start: best.all[0], mid: best.all[best.mid], win: best.all.slice(18, 21), cols: best.cols, column: best.col, total, loss: best.all.slice(best.loss - 2, best.loss + 1) });
}

/* ================ Rummy Rush: rummyRev 2, Normal ================ */
async function rummy() {
  const R = await load("src/lib/arcade/cards/rummy.ts");
  const { rummySolve } = await load("src/lib/arcade/cards/rummySolver.ts");
  const { RUMMY_DEALS_V2 } = await load("src/lib/arcade/cards/rummyDealsV2.data.ts");
  const snap = (s: any) => {
    const a = R.rummyArrange(s.hand);
    return { melds: a.melds, loose: a.leftover, pile: s.pile.slice(-4), stock: s.stock ? s.stock.length - s.stockPos : 44 - s.stockPos, turn: s.turns + (s.ended ? 0 : 1), par: s.par, drew: s.drew, drawn: s.drew >= 0 ? s.drawn : -1, score: s.ended === R.RUMMY_OUT ? R.rummyScore({ ...s, acted: 1 }) : 20 * Math.min(7, R.rummyArrange(s.rest).melded) };
  };
  const list = RUMMY_DEALS_V2.normal as [number, number][];
  for (let d = 0; d < list.length; d++) {
    const [seed, par] = list[d]!;
    const s0 = R.rummyInitV2(seed, d, par, "normal");
    if (R.rummyArrange(s0.hand).melded) continue;
    const sol = rummySolve(seed, { discardDraw: true, maxTurns: par });
    if (!sol || sol.length < 5) continue;
    const path = [s0];
    for (const t of sol) { const a = R.rummyApplyDraw(path[path.length - 1], t.from); ok(a, "Rummy draw"); path.push(a); const b = R.rummyApplyDiscard(a, t.discard); ok(b, "Rummy discard"); path.push(b); }
    const end = path[path.length - 1];
    const e = R.rummyArrange(end.hand);
    if (e.melded !== 7 || e.melds.length !== 2 || par > 9) continue;
    const before = R.rummyArrange(path[path.length - 3].hand).melded, b4 = R.rummyArrange(path[path.length - 5].hand).melded;
    if (before === 0 || b4 === 0 || before === 6) continue;
    const seven = path.filter((s) => s.drew < 0);
    const mid = seven.slice(2, -1).find((s) => R.rummyArrange(s.hand).melded === 3 && R.rummyArrange(s.hand).melds.length === 1);
    const k = path.indexOf(seven.slice(1, -1).findLast((s) => R.rummyArrange(s.hand).melded === 3)!);
    if (!mid || k < 0) continue;
    // The last clip turns should make the hand grow: three grouped, then all seven.
    // The loss: the same hand while the stock gives nothing that fits; each card is drawn and thrown back.
    let l = path[k]; const lp = [l]; let bad = false;
    for (let n = 0; n < 6 && !bad; n++) { const a = R.rummyApplyDraw(l, 0); if (!a) { bad = true; break; } const b = R.rummyApplyDiscard(a, a.drawn); if (!b || b.ended || R.rummyArrange(b.hand).melded !== R.rummyArrange(l.hand).melded) { bad = true; break; } lp.push(a, b); l = b; }
    if (bad || l.turns <= par) continue;
    console.log(`Rummy: Normal deal ${d}, par ${par}, out in ${end.turns}: ${JSON.stringify(e.melds)}; mid turn ${mid.turns + 1}; loss grouped ${R.rummyArrange(l.hand).melded}, turn ${l.turns + 1}; score ${R.rummyScore({ ...end, acted: 1 })}`);
    write("rummy", { start: snap(s0), mid: snap(mid), win: path.slice(-5).map(snap), loss: lp.slice(-3).map(snap) });
    return;
  }
  throw new Error("no Rummy deal");
}

/* ================ Mahjong Solitaire: mahjongRev 6, Normal ================ */
async function mahjong() {
  const M = await load("src/lib/arcade/mahjong.ts");
  const src = readFileSync(join(BUILD!, "src/lib/duel/mahjongBridgeDeals.server.ts"), "utf8");
  const seeds = src.match(/normal: \[([\d,\s]+)/)![1]!.split(",").map(Number).filter(Boolean);
  let best: any;
  for (const seed of seeds) {
    const deal = M.mahjongBridgeBuild(seed, "normal");
    const board = (face: number[]) => ({ rev: 6, face, bridges: deal.bridges, keys: deal.keys });
    const lay = M.mahjongLayoutFor(board(deal.face));
    const at = (n: number) => { const f = deal.face.slice(); deal.order.slice(0, n).forEach(([a, b]: number[]) => { f[a!] = f[b!] = -1; }); return f; };
    const snap = (n: number) => { const face = at(n); return { face, free: face.map((_: number, i: number) => (M.mahjongFree(face, i, lay) ? 1 : 0)), down: M.mahjongBridgeDown(face, lay, 0) ? 1 : 0, pairs: n, score: Math.floor((160 * n) / 36), take: deal.order[n] ?? null }; };
    const key = deal.keys[0]!, kn = deal.order.findIndex((p: number[]) => p.includes(key[0]));
    const S = lay.slots;
    // How much of each keystone shows on the full stack (a tile above hides it whole or in part).
    const covered = key.map((k: number) => S.filter((s: any) => s.z > S[k].z && Math.abs(s.x2 - S[k].x2) < 2 && Math.abs(s.y2 - S[k].y2) < 2).length);
    const [p, q] = deal.order[35]!.map((i: number) => S[i]);
    const mid2 = (p.x2 + q.x2) / 2;
    // The final pair stands clear of the edges, one each side, near the middle row.
    const last = Math.abs(p.y2 - q.y2) <= 4 && Math.abs(p.x2 - q.x2) >= 2 && Math.abs(p.x2 - q.x2) <= 6 && Math.abs(mid2 - 5) <= 2 && Math.abs((p.y2 + q.y2) / 2 - 7) <= 3;
    if (!last || covered.some((c: number) => c > 1) || kn < 6) continue;
    const by = deal.bridges[0]!.slots.map((i: number) => S[i]);
    // Loss: a pair still open two pairs after the bridge lifts.
    const ln = kn + 3;
    const f = at(ln), open = f.map((_: number, i: number) => i).filter((i: number) => M.mahjongFree(f, i, lay));
    const pairs = open.flatMap((i: number) => open.filter((j: number) => j > i && f[i] === f[j]).map((j: number) => [i, j]));
    if (!pairs.length) continue;
    const spread = (x: number[]) => Math.abs(S[x[0]!].x2 - S[x[1]!].x2) + Math.abs(S[x[0]!].y2 - S[x[1]!].y2);
    const missed = pairs.sort((a: number[], b: number[]) => spread(a) - spread(b))[0]!;
    const topRow = Math.min(...key.map((k: number) => S[k].z));
    const v = (covered[0] + covered[1] === 1 ? 3 : 0) + (by[0].z > 0 ? 3 : 0) + (p.y2 === q.y2 ? 3 : 0) + (kn >= 7 ? 1 : 0) + topRow;
    if (!best || v > best.v) best = { v, seed, deal, lay, snap, kn, ln, missed, key, covered, by };
  }
  ok(best, "a Mahjong deal");
  const { snap, lay, deal, kn, ln } = best;
  console.log(`Mahjong: Normal deal ${best.seed}: bridge on ${JSON.stringify(best.by)}, keystones ${best.key.map((k: number) => JSON.stringify(lay.slots[k]))} covered ${best.covered}, taken as pair ${kn + 1}; loss at ${ln} pairs, missed ${best.missed}`);
  const base = { slots: lay.slots, bridges: deal.bridges.map((b: any) => b.slots), keys: deal.keys };
  write("mahjong", { ...base, start: snap(0), mid: snap(kn), win: [28, 29, 30, 31, 32, 33, 34, 35, 36].map(snap), last: deal.order[35], lastFace: deal.face[deal.order[35][0]], loss: [kn, kn + 1, kn + 2, ln].map(snap), missed: best.missed, footprint: lay.slots.filter((s: any) => s.z === 0) });
}

const GAMES: Record<string, () => Promise<void>> = { tripeaks: summit, freecell, fivehands, rummy, mahjong };
for (const g of only ? [only] : Object.keys(GAMES)) await GAMES[g]!();
