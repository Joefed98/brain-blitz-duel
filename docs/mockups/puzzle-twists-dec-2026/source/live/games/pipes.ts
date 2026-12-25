// Pipeline · controlled water release: the source's valve stays shut until the player taps it. Then the water runs one
// pipe on every second along joined pipes, and a wet pipe locks. Drawn on today's live board (the intro example, 7 × 7,
// source bottom right): today's lit pipes ARE the water, so a dry pipe is drawn as today's unlit steel.
//
// Worked out from the example's solution (water distance from the source, solution orientations):
//   distance ≤ 2: cells 48, 47, 41, 46, 40, 34 · cell 33 (row 5, col 6) is distance 3, its solution ┐ (south, west),
//   dealt └ (north, east). One tap gives ┌ (east, south): it joins the water through its south arm (cell 40 opens
//   north), so today's counter goes up, but its east arm faces cell 34, a north-south straight: an open end.
import { rotateMask, tileOpenings, pipeNeighbour } from "../../../../../../src/lib/duel/logic";
import type { Ctx, Frame, Game } from "../lib";

const BOARD = ".pipes-play-board";
const OPP: Record<number, number> = { 1: 4, 4: 1, 2: 8, 8: 2 };

function shape(ctx: Ctx) {
  const p = ctx.puzzle;
  const start: number[] = p.tiles.map((t: any) => tileOpenings(t));
  const sol: number[] = p.solution;
  const turns = start.map((s, c) => [0, 1, 2, 3].find((t) => rotateMask(s, t) === sol[c]) ?? 0);
  const dist = new Map<number, number>([[p.source, 0]]);
  const q = [p.source as number];
  while (q.length) {
    const c = q.shift()!;
    for (const b of [1, 2, 4, 8]) {
      if (!(sol[c]! & b)) continue;
      const n = pipeNeighbour(c, b, 7, 7);
      if (n == null || !(sol[n]! & OPP[b]!) || dist.has(n)) continue;
      dist.set(n, dist.get(c)! + 1);
      q.push(n);
    }
  }
  return { start, sol, turns, dist, source: p.source as number };
}

async function tap(ctx: Ctx, cell: number, times: number) {
  for (let i = 0; i < times; i++) {
    await ctx.page.locator(`${BOARD} [data-pipe-index="${cell}"]`).first().click();
    await ctx.wait(220);
  }
}

/** Turns every tile within `upTo` water steps of the source to its solution (fewest clockwise taps). */
async function solveTo(ctx: Ctx, upTo: number, skip: number[] = []) {
  const s = shape(ctx);
  const cells = [...s.dist.entries()].filter(([c, d]) => d <= upTo && !skip.includes(c)).sort((a, b) => a[1] - b[1]).map(([c]) => c);
  for (const c of cells) await tap(ctx, c, s.turns[c]!);
  await ctx.wait(1200);
}

interface Water {
  /** Cells holding water (today's lit look); every other tile is drawn dry. */
  wet: number[];
  valve: "shut" | "open" | "spilled";
  /** Dashed rings: the next pipes the water reaches. */
  next?: number[];
  /** A red ring and a puddle at this cell's arm (bit). */
  spill?: { cell: number; arm: number };
  note?: { text: string; tone: "good" | "bad" };
  /** Padlocks on wet pipes (off on a full board, where every pipe is wet). */
  locks?: boolean;
}

const water = (ctx: Ctx, w: Water) =>
  ctx.draw(
    (tw, a: any) => {
      const tile = (c: number) => document.querySelector(`${a.board} [data-pipe-index="${c}"]`) as HTMLElement;
      // Dry pipes: today's unlit steel (no water layer, no leak caps). Wet pipes keep today's lit look.
      for (const el of document.querySelectorAll<HTMLElement>(`${a.board} [data-pipe-index]`)) {
        const c = Number(el.dataset.pipeIndex);
        if (a.wet.includes(c)) continue;
        el.removeAttribute("data-lit");
        el.querySelectorAll("[data-wet]").forEach((n) => n.removeAttribute("data-wet"));
        el.querySelectorAll<HTMLElement>(".pipe-leak, .pipe-ends").forEach((n) => (n.style.display = "none"));
        // Today's lit hub ring sits on its own top layer, which unlit tiles never have.
        el.querySelectorAll<HTMLElement>('[data-pipe-layer="top"]').forEach((n) => (n.parentElement!.style.display = "none"));
      }
      tw.css(`.ring{border-radius:9px;border:3px solid #E5484D;box-shadow:0 0 12px #E5484D99}
        .ring.next{border:2.5px dashed #7FD8FF;box-shadow:none}
        .lockp{width:18px;height:18px;border-radius:5px;display:flex;align-items:center;justify-content:center;background:#0B1020D9;border:1px solid #7FD8FF88}
        .valve{display:flex;align-items:center;gap:6px;height:32px;padding:0 10px 0 6px;border-radius:16px;font-weight:900;font-size:14px;white-space:nowrap;
          background:#0B1020EE;box-shadow:0 2px 8px #000000a0}
        .valve.shut{border:2px solid #E5484D;color:#FFC2C8}.valve.open{border:2px solid #45B8FF;color:#BFE9FF}.valve.spilled{border:2px solid #E5484D;color:#FFB3BE}`);
      const lock = `<svg width="11" height="12" viewBox="0 0 11 12"><rect x="1" y="5" width="9" height="7" rx="1.5" fill="#9FE3FF"/><path d="M3 5V3.6a2.5 2.5 0 0 1 5 0V5" stroke="#9FE3FF" stroke-width="1.6" fill="none"/></svg>`;
      // Wet pipes lock: a small padlock in each wet tile's corner.
      if (a.valve !== "shut" && a.locks !== false)
        for (const c of a.wet) {
          const r = tile(c).getBoundingClientRect();
          tw.add(`<div class="lockp" style="left:${r.left + 2}px;top:${r.top + 2}px">${lock}</div>`);
        }
      for (const c of a.next ?? []) {
        const r = tile(c).getBoundingClientRect();
        tw.add(`<div class="ring next" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px"></div>`);
      }
      if (a.spill) {
        const r = tile(a.spill.cell).getBoundingClientRect();
        tw.add(`<div class="ring" style="left:${r.left - 1}px;top:${r.top - 1}px;width:${r.width + 2}px;height:${r.height + 2}px"></div>`);
        const at: any = { 1: [0.5, 0], 2: [1, 0.5], 4: [0.5, 1], 8: [0, 0.5] };
        const [fx, fy] = at[a.spill.arm];
        const x = r.left + fx * r.width, y = r.top + fy * r.height;
        // Spray from the open end and the puddle it falls into (today's loss pool colours).
        tw.svg(`<g opacity=".95"><path d="M${x} ${y} q 8 4 10 16" stroke="#5CC8FF" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M${x} ${y + 2} q 4 6 3 18" stroke="#9FE3FF" stroke-width="2" fill="none" stroke-linecap="round"/>
          <circle cx="${x + 12}" cy="${y + 24}" r="2.6" fill="#9FE3FF"/><ellipse cx="${x + 6}" cy="${y + 34}" rx="17" ry="5.5" fill="#2E8BFF" fill-opacity=".75" stroke="#9FE3FF" stroke-width="1.2"/></g>`);
      }
      // The valve: today's red wheel on the source tile, with its state; the tile is the tap target.
      const s = tile(a.source).getBoundingClientRect();
      tw.add(`<div data-hit style="left:${s.left + s.width / 2 - 22}px;top:${s.top + s.height / 2 - 22}px;width:44px;height:44px"></div>`);
      const b = tw.rect(a.board);
      const label = a.valve === "shut" ? "Valve shut · tap to open" : a.valve === "open" ? "Valve open · 1 s a step" : "Spill · valve shut";
      const wheel = `<svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="7" fill="none" stroke="${a.valve === "open" ? "#45B8FF" : "#E5484D"}" stroke-width="2.4"/><path d="M5 5l10 10M15 5L5 15" stroke="${a.valve === "open" ? "#45B8FF" : "#E5484D"}" stroke-width="2.4"/></svg>`;
      tw.add(`<div class="valve ${a.valve}" style="right:${innerWidth - b.r}px;top:${b.b + 6}px">${wheel}${label}</div>`);
      if (a.note) tw.add(`<div class="tw-note ${a.note.tone}" style="left:${b.cx}px;top:${b.y - 40}px;transform:translateX(-50%);width:${b.w - 16}px">${a.note.text}</div>`);
    },
    { board: BOARD, ...w, source: ctx.puzzle.source },
  );

const near = (ctx: Ctx, d: number) => [...shape(ctx).dist.entries()].filter(([, k]) => k <= d).map(([c]) => c);
const at = (ctx: Ctx, d: number) => [...shape(ctx).dist.entries()].filter(([, k]) => k === d).map(([c]) => c);
const all = (ctx: Ctx) => [...shape(ctx).dist.keys()];

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: the valve on the source starts shut. Turn pipes while they are dry; tap the valve when you choose. The water then moves one pipe on every second, and a wet pipe locks.",
    hud: { secondsLeft: 112, score: { label: "Best", value: 181 } },
    overlay: (ctx) => water(ctx, { wet: [], valve: "shut", note: { text: "Dry pipes turn as today · wet pipes lock", tone: "good" } }),
  },
  {
    id: "great",
    title: "Great move: the corner round the source set first, then the valve opened. The water follows pipes already right while the next ones are turned just ahead of it.",
    hud: { secondsLeft: 94, score: { label: "Best", value: 181 }, race: { me: 0.3, rivals: [0.22] } },
    play: (ctx) => solveTo(ctx, 4),
    overlay: (ctx) => water(ctx, { wet: near(ctx, 2), valve: "open", next: at(ctx, 3), note: { text: "Water 6 pipes in; the next four are already right", tone: "good" } }),
  },
  {
    id: "average",
    title: "Average move: one tap turns the pipe above the water so it joins (today’s counter goes up). The water runs in and locks it, and its other arm faces the side of a straight: a spill.",
    hud: { secondsLeft: 94, score: { label: "Best", value: 181 }, race: { me: 0.22, rivals: [0.3] } },
    play: async (ctx) => {
      await solveTo(ctx, 4, [33]);
      await tap(ctx, 33, 1);
      await ctx.wait(900);
    },
    overlay: (ctx) => water(ctx, { wet: [...near(ctx, 2), 33], valve: "spilled", spill: { cell: 33, arm: 2 }, note: { text: "Joined, wet and locked the wrong way round", tone: "bad" } }),
  },
  {
    id: "win",
    title: "Win: every pipe right and the water reaches the last one with no spill. The board fills as today, and its edge lights gold.",
    hud: { secondsLeft: 38, score: { label: "Score", value: 193 }, race: { me: 1, rivals: [0.7] } },
    play: async (ctx) => {
      await solveTo(ctx, 99);
      await ctx.wait(2500);
    },
    overlay: (ctx) => water(ctx, { wet: all(ctx), valve: "open", locks: false }),
    finish: "win",
    edge: BOARD,
  },
  {
    id: "loss",
    title: "Loss: the average line. The locked pipe spilled and shut the valve, draining it back cost the time, and the clock ran out with the top half dry.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 52 }, race: { me: 0.45, rivals: [1] } },
    play: async (ctx) => {
      await solveTo(ctx, 6, [33]);
      await tap(ctx, 33, 1);
      await ctx.wait(900);
    },
    overlay: (ctx) => water(ctx, { wet: [...near(ctx, 2), 33], valve: "spilled", spill: { cell: 33, arm: 2 } }),
    finish: "loss",
    edge: BOARD,
    toast: { text: "Time ran out · the water spilled at a locked pipe", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the solution full of water, the red wheel marking the valve, and the summary row saying when it was opened.",
    play: async (ctx) => {
      await solveTo(ctx, 99);
      await ctx.wait(2500);
    },
    overlay: (ctx) => water(ctx, { wet: all(ctx), valve: "open", locks: false }),
    reveal: {
      score: 193, tier: "Supercharged", detail: "Solved · 150 + speed 23 + par turns 20", clock: "7s", board: BOARD,
      summary: ["Yours: solved", "Valve at 0:18", "No spill"], legend: ["Lit pipes: water, locked", "Red wheel: the valve"],
    },
  },
];

const game: Game = { id: "pipes", name: "Pipeline", category: "pattern", clock: 120, best: 181, twist: "controlled water release", frames };
export default game;
