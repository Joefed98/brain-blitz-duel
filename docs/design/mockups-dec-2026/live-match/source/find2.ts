/** Scripted Puck Rush and Curl Champ matches, on the live rules: bun find2.ts <puck|curl> <from> <to> [skill] [d]. */
import { PuckRushBot } from "../../../../../scripts/live-puck-rush-bot";
import { CURL_SKILLS, playCurlChamp } from "../../../../../scripts/live-curlchamp-bots";
import { playSim } from "../../../../../scripts/live-field-sim";
import { decodeFieldRecord } from "../../../../../src/lib/live/field/record";
import { puckRushLiveGame } from "../../../../../src/lib/live/games/puckrush/game";
import { curlChampLiveGame } from "../../../../../src/lib/live/games/curlchamp/game";
import type { Row, Run } from "./find";
const row = (e: any): Row => [e.t, e.k, e.a, e.b ?? 0, e.c ?? 0, e.d ?? 0];
export async function puck(seed: number, decider = false): Promise<Run> {
  const g = puckRushLiveGame, r = await playSim({ game: g, seed, bots: [new PuckRushBot(seed * 2 + 1), new PuckRushBot(seed * 2 + 2)], links: [{ ms: 12 }, { ms: 12 }], setup: { level: "normal", decider } as never, ranked: decider }), { record, result } = r.row.done!;
  const d = decodeFieldRecord(record!, 2, g.runTicks), logs = d.logs.map((l) => l.map(row)) as [Row[], Row[]]; let s = g.init(seed, { level: "normal", decider } as never), i = [0, 0], note = "";
  while (!g.isOver(s)) { const inp = [0, 1].map((k) => { const e = logs[k]![i[k]!]; if (!e || e[0] !== s.tick + 1) return null; i[k]!++; return { t: e[0], k: e[1], a: e[2], b: e[3], c: e[4] }; }); const was = s.goals; s = g.step(s, inp as never); if (was[0] !== s.goals[0] || was[1] !== s.goals[1]) note += ` ${s.goals.join("-")}@${(s.tick / 60).toFixed(1)}`; }
  return { game: "puckrush", seed, decider, logs, end: s.tick, points: [...s.goals], winner: result!.winner, note };
}
export function curl(seed: number, skill: "casual" | "club" | "expert", decider = false): Run {
  const S = CURL_SKILLS[skill], m = playCurlChamp(seed, [S, S], "normal", decider), g = curlChampLiveGame, logs = m.logs.map((l) => l.map(row)) as [Row[], Row[]]; let s = g.init(seed, { level: "normal", decider } as never), i = [0, 0], note = "", call: unknown = null;
  while (!g.isOver(s)) { const inp = [0, 1].map((k) => { const e = logs[k]![i[k]!]; if (!e || e[0] !== s.tick + 1) return null; i[k]!++; return { t: e[0], k: e[1], a: e[2], b: e[3], c: e[4], d: e[5] }; }); const op = s.openedAt; s = g.step(s, inp as never); if (!op && s.openedAt) note += `open@${(s.tick / 60).toFixed(1)} first ${s.play.turn};`; const c = s.openedAt ? s.play.table.call : null; if (c && c !== call) { call = c; note += ` ${(s.tick / 60).toFixed(1)}:${c.seat}${c.what} ${s.play.table.points.join("-")}`; } }
  return { game: "curlchamp", seed, decider, logs, end: s.tick, points: [...g.standing(s).points], winner: g.standing(s).winner, note };
}
if (import.meta.main) { const [g, a, b, k, d] = process.argv.slice(2) as string[]; for (let s = Number(a); s <= Number(b); s++) { const r = g === "puck" ? await puck(s, k === "d") : curl(s, (k ?? "club") as never, d === "d"); console.log(g, s, r.points.join("-"), (r.end / 60).toFixed(1), "w", r.winner, r.note); } }
