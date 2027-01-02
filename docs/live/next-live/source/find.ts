/** Looks for scripted matches with a story to draw, no network between the two: bun find.ts <game> <from> <to> [d] [error]. */
import { BotThumb, BOT_SHARP, BOT_STEADY } from "../../../../../scripts/live-blockzone-bot";
import { CUE_SKILLS, playCueBall } from "../../../../../scripts/live-cueball-bots";
import { simRandom } from "../../../../../scripts/live-field-sim";
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../../../../src/lib/arcade/engine";
import { rallyLiveGame, rallyLiveTurn } from "../../../../../src/lib/live/games/rally/game";
import { blockzoneLiveGame, waitingRows } from "../../../../../src/lib/live/games/blockzone/game";
export type Row = number[]; // tick, k, a, b, c, d
export interface Run { game: string; seed: number; decider: boolean; logs: [Row[], Row[]]; end: number; points: number[]; winner: number | null; note: string }
const row = (e: ArcadeInputEvent): Row => [e.t, e.k, e.a, (e as any).b ?? 0, (e as any).c ?? 0, (e as any).d ?? 0];
export function rally(seed: number, decider: boolean, err = 62): Run {
  const g = rallyLiveGame, setup = { level: "normal", decider } as never, logs: [Row[], Row[]] = [[], []], rnd = [simRandom(seed * 7 + 1), simRandom(seed * 13 + 5)], aim = [0, 0], seen = [-1, -1];
  let s = g.init(seed, setup), story = "";
  while (!g.isOver(s)) {
    const inp = ([0, 1] as const).map((i) => {
      const v = i ? rallyLiveTurn(s) : s;
      if (v.rally !== seen[i]) { seen[i] = v.rally; aim[i] = rnd[i]!(2 * err + 1) - err; }
      const at = v.paddle[0], to = v.vy > 0 ? v.x / 256 + aim[i]! : 210 + (rnd[i]!(3) - 1), next = Math.round(at + Math.max(-9, Math.min(9, (to - at) * 0.22)));
      if (next === at) return null;
      const e = { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: i ? 420 - next : next } as ArcadeInputEvent; logs[i]!.push(row(e)); return e;
    });
    const was = s.points; s = g.step(s, inp as never);
    if (was !== s.points && (was[0] !== s.points[0] || was[1] !== s.points[1])) story += ` ${s.points.join("-")}@${(s.tick / 60).toFixed(1)}`;
  }
  return { game: "rally", seed, decider, logs, end: s.tick, points: [...s.points], winner: g.standing(s).winner, note: story };
}
export function blockzone(seed: number, decider: boolean, a = BOT_SHARP, b = BOT_STEADY): Run {
  const g = blockzoneLiveGame, logs: [Row[], Row[]] = [[], []], th = [new BotThumb(seed * 14 + 1, a), new BotThumb(seed * 14 + 8, b)];
  let s = g.init(seed, { level: "normal", decider, mustWin: decider } as never), story = "", sent = [0, 0];
  while (!g.isOver(s)) {
    const inp = ([0, 1] as const).map((i) => { const p = s.tick < 1 ? null : th[i]!.press(s.seats[i].well, s.tick); if (!p) return null; const e = { t: s.tick + 1, k: p.k, a: p.a } as ArcadeInputEvent; logs[i]!.push(row(e)); return e; });
    s = g.step(s, inp as never);
    for (const i of [0, 1] as const) if (s.seats[i].sent !== sent[i]) { story += ` ${"AB"[i]}+${s.seats[i].sent - sent[i]!}@${(s.tick / 60).toFixed(1)}(w${waitingRows(s.seats[0])}/${waitingRows(s.seats[1])})`; sent[i] = s.seats[i].sent; }
  }
  const st = g.standing(s); return { game: "blockzone", seed, decider, logs, end: s.tick, points: [...st.points], winner: st.winner, note: story };
}
export function cueball(seed: number, decider: boolean, a = CUE_SKILLS.club, b = CUE_SKILLS.club): Run {
  const m = playCueBall(seed, [a, b], "normal", decider); const st = (m.state.play.table as any);
  return { game: "cueball", seed, decider, logs: m.logs.map((l) => l.map(row)) as never, end: m.state.tick, points: [], winner: null, note: `${m.calls.join(",")} blackTo ${st.blackTo} timeUp ${st.timeUp}` };
}
if (import.meta.main) {
  const [game, a, b, d, e] = process.argv.slice(2) as string[];
  for (let s = Number(a); s <= Number(b); s++) { const r = game === "rally" ? rally(s, d === "d", Number(e ?? 62)) : game === "blockzone" ? blockzone(s, d === "d", e === "ss" ? BOT_SHARP : e === "tt" ? BOT_STEADY : BOT_SHARP, e === "ss" ? BOT_SHARP : BOT_STEADY) : cueball(s, d === "d", e === "xx" ? CUE_SKILLS.expert : e === "cc" ? CUE_SKILLS.casual : CUE_SKILLS.club, e === "xx" ? CUE_SKILLS.expert : e === "cc" ? CUE_SKILLS.casual : CUE_SKILLS.club); console.log(game, s, r.points.join("-"), (r.end / 60).toFixed(1), "w", r.winner, r.note.slice(0, 420)); }
}
