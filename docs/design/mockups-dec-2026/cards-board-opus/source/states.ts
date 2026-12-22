/**
 * The positions the mockups draw (a design tool, not a check; nothing in the app imports it). Every position is played
 * out from a real deal with the live game's own rules in src/lib/arcade, so a card can only be where play can put it;
 * the rules of the December records that the live sims don't have yet (Summit's reserve, the free Five Hands grid, the
 * Mahjong bridge) are played here, and every position is asserted before it is written.
 *
 *   bun docs/design/mockups-dec-2026/cards-board-opus/source/states.ts <game>      writes states-<game>.js beside this file
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { cardLabel, NO_CARD, rankOf, shuffledDeck, suitOf } from "../../../../../src/lib/arcade/cards/cards";
import { tpApply, tpCoveredBy, tpFree, tpInitFrom, tpPlayable, TP_STOCK_PILE, type TpState } from "../../../../../src/lib/arcade/cards/tripeaks";
import { tpSolve } from "../../../../../src/lib/arcade/cards/tripeaksSolver";
import { TP_DEALS } from "../../../../../src/lib/arcade/cards/tripeaksDeals.data";
import { TP_STOCK_PARS } from "../../../../../src/lib/arcade/cards/tripeaksStockPar.data";
import { fcApply, fcCapacity, fcHomeCount, fcInitFrom, fcLegal, fcRunStart, fcStacks, type FcState } from "../../../../../src/lib/arcade/cards/freecell";
import { fcMoves, fcSolve } from "../../../../../src/lib/arcade/cards/freecellSolver";
import { FC_DEALS_V4 } from "../../../../../src/lib/arcade/cards/freecellDealsV4.data";
import { FC_DEALS_EASY } from "../../../../../src/lib/arcade/cards/freecellDealsLevels.data";
import { FC_DEALS_EXPERT_V6 } from "../../../../../src/lib/arcade/cards/freecellDealsLevelsV6.data";
import { rummyArrange, rummyDealCards } from "../../../../../src/lib/arcade/cards/rummy";
import { rummySolve } from "../../../../../src/lib/arcade/cards/rummySolver";
import { mahjongFree, TURTLES, type MahjongLayout } from "../../../../../src/lib/arcade/mahjong";

const ok = (c: unknown, what: string) => { if (!c) throw new Error(`not a legal position: ${what}`); };
/** A small seeded generator for the searches (this is a design tool; the app's own PRNG is not needed). */
const rand = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const only = process.argv[2] ?? "";
const out: Record<string, Record<string, unknown>> = { tripeaks: {}, freecell: {}, fivehands: {}, rummy: {}, mahjong: {} };

/* ================================ Summit ================================ */
if (only === "tripeaks") {
  const score = (s: TpState, best: number, parkedLeft: boolean, par: number) =>
    5 * s.clearedCount + Math.min(30, 3 * best) + (s.clearedCount === 28 && !parkedLeft ? Math.max(0, 30 - 3 * Math.max(0, s.turns - par)) : 0);
  const snap = (s: TpState, par: number, reserve = NO_CARD, lift = -1) => {
    const used = s.stock.slice(0, s.stockPos);
    return { tab: s.tab, gone: s.cleared, free: s.tab.map((_, i) => (tpFree(s, i) ? 1 : 0)), top: s.top, run: s.run, turns: s.turns, par, stock: 24 - s.stockPos, next: s.stockPos < 24 ? s.stock[s.stockPos] : NO_CARD, reserve, lift, under: used.slice(0, 3), score: score(s, s.bestRun, reserve >= 0, par) };
  };
  // A deal whose par line has a good run part-way through and few enough turns.
  let done = false;
  for (let d = 0; d < 120 && !done; d++) {
    const par = TP_STOCK_PARS[d]!;
    if (par < 11 || par > 14) continue;
    const s0 = tpInitFrom(TP_DEALS[d]!, d, 2, par);
    const line = tpSolve(s0, 10, 400_000, par);
    if (!line) continue;
    const path = [s0];
    for (const a of line) path.push(tpApply(path[path.length - 1]!, a)!);
    const mid = path.findIndex((s, i) => i > 0 && s.clearedCount >= 9 && s.clearedCount <= 14 && s.run >= 4 && s.peaks === 0 && [18, 27].some((e) => !s.cleared[e]));
    if (mid < 0) continue;
    const m = path[mid]!;
    // The card being parked: uncovered, not playable now, and its going opens at least one card.
    const park = m.tab.findIndex((_, i) => tpFree(m, i) && !tpPlayable(m, i) && m.tab.some((__, j) => !m.cleared[j] && tpCoveredBy(j).includes(i) && tpCoveredBy(j).every((k) => k === i || m.cleared[k])));
    if (park < 0) continue;
    const end = path[path.length - 1]!;
    ok(end.clearedCount === 28 && end.turns <= par, "Summit win");
    out.tripeaks!["start"] = { ...snap(s0, par), t: 1 };
    out.tripeaks!["mid"] = { ...snap(m, par, NO_CARD, park), t: 0.62 };
    out.tripeaks!["win"] = { ...snap(end, par), t: 0.36 };
    // The loss: a player who always takes the first play, on the same deal, parking a stuck card once.
    let l = s0;
    let reserve = NO_CARD;
    for (;;) {
      const i = [...l.tab.keys()].find((k) => tpPlayable(l, k));
      if (i !== undefined) { l = tpApply(l, i)!; continue; }
      if (reserve < 0 && l.clearedCount >= 8) {
        const p = l.tab.findIndex((_, k) => tpFree(l, k));
        reserve = l.tab[p]!;
        const cleared = l.cleared.slice();
        cleared[p] = 1;
        l = { ...l, cleared };
        continue;
      }
      const n = tpApply(l, TP_STOCK_PILE);
      if (!n) break;
      l = n;
    }
    if (l.clearedCount < 12 || l.clearedCount > 22 || l.peaks !== 1) { delete out.tripeaks!["start"]; continue; }
    out.tripeaks!["loss"] = { ...snap(l, par, reserve), t: 0, peaks: [0, 1, 2].map((k) => l.cleared[k]) };
    out.tripeaks!["win"] = { ...(out.tripeaks!["win"] as object), peaks: [1, 1, 1] };
    ok(l.clearedCount + (reserve >= 0 ? 1 : 0) + l.cleared.filter((c) => !c).length === 28, "Summit loss count");
    done = true;
    console.log(`Summit deal ${d}, par ${par}: mid ${m.clearedCount} cleared run ${m.run}, win ${end.turns} draws best ${end.bestRun}, loss ${l.clearedCount} cleared`);
  }
  ok(done, "a Summit deal");
}

/* ================================ Free Cell ================================ */
if (only === "freecell") {
  const snap = (s: FcState, par: number, cards: number, extra: object = {}) => {
    const all = [...s.cols.flat(), ...s.cells.filter((c) => c !== NO_CARD), ...s.home.flatMap((n, su) => Array.from({ length: n }, (_, r) => su * 13 + r))];
    ok(new Set(all).size === cards && all.length === cards, "Free Cell holds every card once");
    return { cols: s.cols, cells: s.cells, home: s.home, moves: s.moves, par, cards, score: Math.floor((130 * fcHomeCount(s)) / cards), ...extra };
  };
  /** Every run of `min` or more lying on a column, with a column that would take it. */
  const runs = (s: FcState, min: number) => {
    const found: { from: number; index: number; to: number; n: number; need: number; fits: boolean }[] = [];
    s.cols.forEach((col, from) => {
      const start = fcRunStart(col);
      for (let index = start; index < col.length; index++) {
        const n = col.length - index;
        if (n < min) continue;
        s.cols.forEach((d, to) => { if (to !== from && d.length && fcStacks(col[index]!, d[d.length - 1]!)) found.push({ from, index, to, n, need: n - 1, fits: fcLegal(s, from, index, to) }); });
      }
    });
    return found;
  };
  const hunt = (bank: readonly (readonly [number, number])[], top: number, cells: number, cards: number, fits: boolean, lo: number, hi: number) => {
    for (let d = 0; d < bank.length; d++) {
      const [seed, par] = bank[d]!;
      const s0 = fcInitFrom(seed, par, d, 5, top, cells);
      // Played forward by a player who builds runs first, sends cards home when they can go and uses a cell when stuck.
      const rnd = rand(d + 1);
      for (let walk = 0; walk < 60; walk++) {
      let m = s0;
      for (let k = 0; k < 26; k++) {
        const legal = fcMoves(m).filter((q) => fcLegal(m, q[0], q[1], q[2]));
        const worth = (q: readonly [number, number, number]) => {
          if (q[2] === 12) return 3;
          if (q[2] < 8 && m.cols[q[2]]!.length === 0) return 0.2;
          if (q[2] < 8) return q[0] < 8 && q[1] > 0 && fcStacks(m.cols[q[0]]![q[1]]!, m.cols[q[0]]![q[1] - 1]!) ? 0.1 : 2.4;
          return 0.7;
        };
        const mv = legal.map((q) => [q, worth(q) * (0.4 + rnd())] as const).sort((p, q) => q[1] - p[1])[0]?.[0];
        if (!mv) break;
        m = fcApply(m, mv[0], mv[1], mv[2])!;
        const empties = m.cols.filter((c) => !c.length).length;
        const home = fcHomeCount(m);
        if (empties || home < lo || home > hi) continue;
        if (!m.cells.some((c) => c !== NO_CARD)) continue;
        if (Math.max(...m.cols.map((c) => c.length)) > 9) continue;
        const r = runs(m, 3).find((x) => x.fits === fits && (fits || x.need === cells));
        if (r) return { d, par, s0, m, r };
      }
      }
    }
    throw new Error("no Free Cell position");
  };
  const n = hunt(FC_DEALS_V4, 10, 4, 40, true, 5, 16);
  out.freecell!["start"] = { ...snap(n.s0, n.par, 40), t: 1 };
  out.freecell!["mid"] = { ...snap(n.m, n.par, 40, { run: n.r }), t: 0.64 };
  const best = [2.5, 1.8, 1.4, 1.2].map((q) => fcSolve(n.s0, q, 12_000)).filter((q) => q !== null).sort((a, b) => a!.length - b!.length)[0]!;
  let w = n.s0;
  for (const mv of best) w = fcApply(w, mv[0], mv[1], mv[2])!;
  ok(fcHomeCount(w) === 40 && w.moves <= n.par, "Free Cell win at par or better");
  out.freecell!["win"] = { ...snap(w, n.par, 40), score: 200, t: 0.5 };
  // The loss: the same deal, part-way home when the clock runs out.
  let l = n.s0;
  for (const mv of best) { l = fcApply(l, mv[0], mv[1], mv[2])!; if (fcHomeCount(l) >= 12) break; }
  ok(fcHomeCount(l) < 34, "Free Cell loss is unfinished");
  out.freecell!["loss"] = { ...snap(l, n.par, 40), t: 0 };
  const e = hunt(FC_DEALS_EASY, 8, 5, 32, true, 3, 12);
  out.freecell!["easy"] = { ...snap(e.m, e.par, 32, { run: e.r }), t: 0.7 };
  const x = hunt(FC_DEALS_EXPERT_V6, 12, 2, 48, false, 4, 20);
  ok(x.r.n > fcCapacity(x.m.cells, x.m.cols, false), "the Expert run doesn't fit");
  out.freecell!["expert"] = { ...snap(x.m, x.par, 48, { run: x.r }), t: 0.45 };
  console.log(`Free Cell: normal deal ${n.d} home ${fcHomeCount(n.m)} run ${n.r.n}, win ${w.moves}/${n.par}, loss home ${fcHomeCount(l)}; easy run ${e.r.n}; expert run ${x.r.n} longest column ${Math.max(...x.m.cols.map((c) => c.length))}`);
}

/* ================================ Five Hands ================================ */
if (only === "fivehands") {
  const NAMES: [string, number][] = [["High card", 0], ["Pair", 15], ["Two pair", 20], ["Three of a kind", 25], ["Straight", 30], ["Flush", 35], ["Full house", 40], ["Four of a kind", 45], ["Straight flush", 50]];
  const hand = (cs: number[]): number => {
    const r = cs.map(rankOf).sort((a, b) => a - b);
    const counts = [...new Set(r)].map((v) => r.filter((q) => q === v).length).sort((a, b) => b - a);
    const flush = new Set(cs.map(suitOf)).size === 1;
    const straight = counts.length === 5 && (r[4]! - r[0]! === 4 || (r[0] === 1 && r[1] === 10));
    if (straight && flush) return 8;
    if (counts[0] === 4) return 7;
    if (counts[0] === 3 && counts[1] === 2) return 6;
    if (flush) return 5;
    if (straight) return 4;
    if (counts[0] === 3) return 3;
    if (counts[0] === 2 && counts[1] === 2) return 2;
    return counts[0] === 2 ? 1 : 0;
  };
  const pts = (cs: number[]) => NAMES[hand(cs)]![1];
  const diag = [0, 6, 12, 18, 24];
  const slots = Array.from({ length: 25 }, (_, i) => i).filter((i) => !diag.includes(i));
  type Plan = { pick: number[]; at: number[] };
  const gridOf = (deck: number[], p: Plan, upto = 20) => {
    const g = new Array<number>(25).fill(NO_CARD);
    diag.forEach((c, i) => (g[c] = deck[i]!));
    for (let t = 0; t < upto; t++) g[p.at[t]!] = deck[5 + 2 * t + p.pick[t]!]!;
    return g;
  };
  const row = (g: number[], r: number) => g.slice(5 * r, 5 * r + 5);
  const col = (g: number[], c: number) => [0, 1, 2, 3, 4].map((r) => g[5 * r + c]!);
  const total = (g: number[]) => [0, 1, 2, 3, 4].reduce((a, r) => a + pts(row(g, r)), 0) + Math.max(...[0, 1, 2, 3, 4].map((c) => pts(col(g, c))));
  const doneRows = (g: number[]) => [0, 1, 2, 3, 4].filter((r) => row(g, r).every((c) => c >= 0));
  let found = false;
  for (let seed = 21; seed < 60 && !found; seed++) {
    const { deck } = shuffledDeck(seed);
    const rnd = rand(seed);
    let p: Plan = { pick: slots.map(() => 0), at: slots.slice() };
    let v = total(gridOf(deck, p));
    let best = { p, v };
    // A good deal, well played: about the cap, with at least four different hands in the rows and a column worth having.
    let varied: Plan | null = null;
    const N = 120_000;
    for (let i = 0; i < N; i++) {
      const q: Plan = { pick: p.pick.slice(), at: p.at.slice() };
      const a = Math.floor(rnd() * 20);
      if (rnd() < 0.4) q.pick[a]! ^= 1;
      else { const b = Math.floor(rnd() * 20); [q.at[a], q.at[b]] = [q.at[b]!, q.at[a]!]; }
      const nv = total(gridOf(deck, q));
      if (nv >= v || rnd() < Math.exp((nv - v) / (12 * (1 - i / N) + 0.3))) { p = q; v = nv; if (v > best.v) best = { p, v }; }
      if (i % 5 === 0 && v >= 195 && v <= 215) {
        const g = gridOf(deck, p);
        const midOk = [12, 13, 14].some((t) => doneRows(gridOf(deck, p, t)).length === 1);
        const lossOk = [15, 16, 17].some((t) => doneRows(gridOf(deck, p, t)).length === 2);
        if (midOk && lossOk && new Set([0, 1, 2, 3, 4].map((r) => hand(row(g, r)))).size >= 4) { varied = p; break; }
      }
    }
    if (!varied) continue;
    p = varied;
    const midT = [12, 13, 14].find((t) => doneRows(gridOf(deck, p, t)).length === 1);
    const lossT = [15, 16, 17].find((t) => doneRows(gridOf(deck, p, t)).length === 2);
    if (midT === undefined || lossT === undefined) continue;
    const at = (t: number) => {
      const g = gridOf(deck, p, t);
      const rows = [0, 1, 2, 3, 4].map((r) => { const cs = row(g, r); return cs.every((c) => c >= 0) ? NAMES[hand(cs)] : null; });
      ok(new Set(g.filter((c) => c >= 0)).size === 5 + t, "Five Hands places each card once");
      return { grid: g, rows, turn: t, choice: t < 20 ? [deck[5 + 2 * t], deck[6 + 2 * t]] : [], next: t < 19 ? [deck[7 + 2 * t], deck[8 + 2 * t]] : [], pile: Array.from({ length: t }, (_, k) => deck[5 + 2 * k + (1 - p.pick[k]!)]!), pickNow: t < 20 ? p.pick[t] : -1, to: t < 20 ? p.at[t] : -1, score: rows.reduce((a, r) => a + (r ? r[1] : 0), 0) };
    };
    const full = at(20);
    const cols = [0, 1, 2, 3, 4].map((c) => NAMES[hand(col(full.grid, c))]!);
    const pick = cols.reduce((b, c, i) => (c[1] > cols[b]![1] ? i : b), 0);
    out.fivehands!["start"] = { ...at(0), t: 1 };
    out.fivehands!["mid"] = { ...at(midT), t: 0.58 };
    out.fivehands!["pick"] = { ...full, cols, t: 0.24 };
    out.fivehands!["win"] = { ...full, cols, column: pick, score: Math.min(200, full.score + cols[pick]![1]), t: 0.22 };
    out.fivehands!["loss"] = { ...at(lossT), t: 0 };
    found = true;
    console.log(`Five Hands seed ${seed}: rows ${full.rows.map((r) => r![0]).join(", ")}, column ${pick + 1} ${cols[pick]![0]}; mid turn ${midT}, loss turn ${lossT}`);
  }
  ok(found, "a Five Hands deal");
}

/* ================================ Rummy Rush ================================ */
if (only === "rummy") {
  type S = { hand: number[]; pile: number[]; pos: number; turn: number };
  const why = [0, 0];
  let done = false;
  for (let d = 0; d < 300 && !done; d++) {
    // Today's bank always deals a finished group. The December record says Normal starts with none, so these are fresh deals.
    const seed = 7000 + d;
    const deal = rummyDealCards(seed);
    if (rummyArrange(deal.hand).melded) continue;
    const sol = rummySolve(seed, { discardDraw: true, maxTurns: 9 });
    if (!sol || sol.length < 6) { why[1]++; continue; }
    const turns = sol.length + 1;
    const path: (S & { drawn?: number; eight?: number[] })[] = [{ hand: deal.hand, pile: [deal.discard], pos: 0, turn: 1 }];
    for (const t of sol) {
      const p = path[path.length - 1]!;
      const drawn = t.from === 0 ? deal.stock[p.pos]! : p.pile[p.pile.length - 1]!;
      const eight = [...p.hand, drawn];
      ok(eight.includes(t.discard), "Rummy discards a card it holds");
      p.drawn = drawn;
      p.eight = eight;
      path.push({ hand: eight.filter((c) => c !== t.discard), pile: [...(t.from === 1 ? p.pile.slice(0, -1) : p.pile), t.discard], pos: p.pos + (t.from === 0 ? 1 : 0), turn: p.turn + 1 });
    }
    const snap = (s: S, hand = s.hand) => {
      const a = rummyArrange(hand);
      return { melds: a.melds, loose: a.leftover, discard: s.pile[s.pile.length - 1], under: s.pile.slice(-4, -1), stock: 44 - s.pos, turn: s.turn, par: turns, score: 20 * Math.min(7, rummyArrange(s.hand).melded) };
    };
    const mid = path.find((s, i) => i > 2 && i < path.length - 1 && rummyArrange(s.hand).melded === 3);
    const near = path.find((s, i) => i > 1 && i < path.length - 1 && rummyArrange(s.hand).melded >= 4);
    const end = path[path.length - 1]!;
    if (!mid || !near) { why[0]++; continue; }
    const e = rummyArrange(end.hand);
    ok(e.melded === 7 && sol.length <= turns, "Rummy goes out within par");
    out.rummy!["start"] = { ...snap(path[0]!), t: 1 };
    out.rummy!["mid"] = { ...snap(mid), t: 0.6 };
    out.rummy!["drawn"] = { ...snap(mid, mid.eight), drawn: mid.drawn, stock: 44 - path[path.indexOf(mid) + 1]!.pos, t: 0.58, discard: path[path.indexOf(mid) + 1]!.pos > mid.pos ? mid.pile[mid.pile.length - 1] : mid.pile[mid.pile.length - 2] ?? NO_CARD };
    out.rummy!["win"] = { ...snap(end), turn: sol.length, score: 200, t: 0.42 };
    // The loss: the same hand, where the last cards never came: the draws go on and are thrown straight back.
    const extra = 5;
    ok(near.pos + extra < 44, "stock left");
    const throws = deal.stock.slice(near.pos, near.pos + extra);
    const stays = throws.every((c) => rummyArrange([...near.hand, c]).melded < 7);
    const lp = { ...near, pile: [...near.pile, ...throws], pos: near.pos + extra, turn: near.turn + extra };
    if (!stays) { out.rummy = {}; continue; }
    out.rummy!["loss"] = { ...snap(lp), t: 0 };
    done = true;
    console.log(`Rummy deal ${d}: par ${turns}, out in ${sol.length}; mid ${mid.hand.map(cardLabel).join(" ")}, win ${e.melds.map((m) => m.map(cardLabel).join("")).join(" + ")}`);
  }
  ok(done, `a Rummy deal ${why}`);
}

/* ================================ Mahjong Solitaire ================================ */
if (only === "mahjong") {
  type Bridge = { keys: [number, number]; locks: number[] };
  const slotAt = (lay: MahjongLayout, x2: number, y2: number, z: number) => { const i = lay.slots.findIndex((s) => s.x2 === x2 && s.y2 === y2 && s.z === z); ok(i >= 0, `place ${x2},${y2},${z}`); return i; };
  const isFree = (face: number[], i: number, lay: MahjongLayout, br: Bridge[]) => mahjongFree(face, i, lay) && !br.some((b) => b.locks.includes(i) && b.keys.some((k) => face[k]! >= 0));
  const build = (lay: MahjongLayout, br: Bridge[], quads: number, hold: number, seed: number) => {
    const rnd = rand(seed);
    const keyOf = new Map(br.flatMap((b) => [[b.keys[0], b.keys[1]], [b.keys[1], b.keys[0]]] as [number, number][]));
    for (let t = 0; t < 4000; t++) {
      const f = new Array<number>(lay.tiles).fill(0);
      const order: [number, number][] = [];
      while (order.length < lay.pairs) {
        const free = f.map((_, i) => i).filter((i) => isFree(f, i, lay, br));
        const plain = free.filter((i) => !keyOf.has(i));
        const keys = free.filter((i) => keyOf.has(i) && free.includes(keyOf.get(i)!));
        let a: number;
        let b: number;
        if (keys.length && order.length >= hold && (plain.length < 2 || rnd() < 0.25)) { a = keys[0]!; b = keyOf.get(a)!; }
        else if (plain.length >= 2) {
          // Upper tiles go first a little more often, so the stack comes down evenly.
          const w = plain.map((i) => [i, rnd() * (1 + 0.7 * lay.slots[i]!.z)] as const).sort((p, q) => q[1] - p[1]);
          a = w[0]![0];
          b = w[1]![0];
        } else break;
        f[a] = f[b] = -1;
        order.push([a, b]);
      }
      if (order.length < lay.pairs) continue;
      const kinds = Array.from({ length: 34 }, (_, i) => i).sort(() => rnd() - 0.5);
      const faces: number[] = [];
      for (let i = 0; i < quads; i++) faces.push(kinds[i]!, kinds[i]!);
      for (let i = quads; faces.length < lay.pairs; i++) faces.push(kinds[i]!);
      faces.sort(() => rnd() - 0.5);
      // A keystone pair's face is dealt once, so there is only ever one pair to match.
      const once = (v: number) => faces.filter((q) => q === v).length === 1;
      order.forEach(([a], i) => { if (keyOf.has(a) && !once(faces[i]!)) { const j = faces.findIndex((v, k) => once(v) && !keyOf.has(order[k]![0])); [faces[i], faces[j]] = [faces[j]!, faces[i]!]; } });
      const face = new Array<number>(lay.tiles).fill(-1);
      order.forEach(([a, b], i) => { face[a] = face[b] = faces[i]!; });
      // Played forwards it clears.
      const p = face.slice();
      for (const [a, b] of order) { ok(isFree(p, a, lay, br) && isFree(p, b, lay, br) && p[a] === p[b], "Mahjong order"); p[a] = p[b] = -1; }
      return { face, order };
    }
    throw new Error("no Mahjong build");
  };
  const snap = (lay: MahjongLayout, br: Bridge[], full: number[], order: [number, number][], n: number, extra: object = {}) => {
    const face = full.slice();
    order.slice(0, n).forEach(([a, b]) => { face[a] = face[b] = -1; });
    return { slots: lay.slots, face, free: face.map((_, i) => (isFree(face, i, lay, br) ? 1 : 0)), bridges: br, up: br.map((b) => (b.keys.some((k) => face[k]! >= 0) ? 1 : 0)), pairs: n, all: lay.pairs, score: Math.floor((160 * n) / lay.pairs), ...extra };
  };
  const freed = (lay: MahjongLayout, br: Bridge[], face: number[], pair: number[]) => {
    const after = face.slice();
    pair.forEach((i) => (after[i] = -1));
    return face.map((_, i) => i).filter((i) => after[i]! >= 0 && isFree(after, i, lay, br) && !isFree(face, i, lay, br));
  };
  const N = TURTLES.normal;
  const nb: Bridge[] = [{ keys: [slotAt(N, 0, 7, 0), slotAt(N, 10, 7, 0)], locks: [2, 4, 6, 8].map((x) => slotAt(N, x, 12, 1)) }];
  // The first deal whose last pair sits side by side near the middle, so the win's burst has the table round it.
  let b = build(N, nb, 6, 13, 5);
  for (let seed = 6; seed < 400; seed++) {
    const [p, q] = b.order[35]!.map((i) => N.slots[i]!);
    if (Math.abs(p!.x2 - q!.x2) <= 6 && p!.y2 === q!.y2 && p!.x2 > 0 && p!.x2 < 10 && q!.x2 > 0 && q!.x2 < 10 && p!.y2 >= 6 && p!.y2 <= 8) break;
    b = build(N, nb, 6, 13, seed);
  }
  out.mahjong!["start"] = { ...snap(N, nb, b.face, b.order, 0), t: 1 };
  const mid = snap(N, nb, b.face, b.order, 11);
  const gain = freed(N, nb, mid.face, nb[0]!.keys);
  ok(gain.length > 0 && nb[0]!.keys.every((k) => mid.free[k]), "the keystones can be held");
  out.mahjong!["mid"] = { ...mid, hold: nb[0]!.keys, freed: gain, t: 0.66 };
  out.mahjong!["win"] = { ...snap(N, nb, b.face, b.order, 36), score: 200, last: b.order[35], lastFace: b.face[b.order[35]![0]], t: 0.4 };
  let missed: number[] | undefined;
  let n = 26;
  for (; n < 33; n++) {
    const s = snap(N, nb, b.face, b.order, n);
    const f = s.face.map((_, i) => i).filter((i) => s.free[i]);
    missed = f.flatMap((i) => f.filter((j) => j > i && s.face[i] === s.face[j]).map((j) => [i, j]))[0];
    if (missed) { out.mahjong!["loss"] = { ...s, missed, t: 0 }; break; }
  }
  ok(missed, "a missed pair");
  // Expert: two bridges that depend on each other. The first one's beam lies on a keystone of the second.
  const X = TURTLES.expert;
  const xb: Bridge[] = [
    { keys: [slotAt(X, 0, 7, 0), slotAt(X, 10, 7, 0)], locks: [3, 5, 7].map((x) => slotAt(X, x, 12, 2)) },
    { keys: [slotAt(X, 3, 12, 2), slotAt(X, 7, 14, 0)], locks: [3, 5, 7].map((x) => slotAt(X, x, 2, 2)) },
  ];
  const xd = build(X, xb, 10, 8, 9);
  out.mahjong!["expert"] = { ...snap(X, xb, xd.face, xd.order, 0), t: 1 };
  ok(X.tiles === 88 && N.tiles === 72, "stack sizes");
  console.log(`Mahjong: mid frees ${gain.length}, loss at ${n} pairs, Expert ${X.tiles} tiles`);
}

const mine = out[only]!;
ok(mine && ["start", "mid", "win", "loss"].every((s) => mine[s]), "the game has its four screens");
writeFileSync(join(import.meta.dir, `states-${only}.js`), `// Written by states.ts: positions played out from real deals. Do not edit.
(window.STATES ??= {}).${only} = ${JSON.stringify(mine)};
`);
