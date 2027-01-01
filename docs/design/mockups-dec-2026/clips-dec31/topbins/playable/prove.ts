/**
 * Every play that can be dealt has a goal in it. bun prove.ts <level> <kind> <from> <to> : deals each seed, looks for a goal, and keeps the
 * deal only if the lines found, drawn again by a finger on a fresh deal, score. One JSON line a deal: seed, touches, the lines.
 * A deal is kept when a hand that slips a little (4 px) scores it at least 2 times in 4, so no goal hangs on an inch.
 */
import { dealPlay, type Kind } from "./deals"; import { MASTER, playOut, type Player } from "./players";
const [level, kind, from, to] = process.argv.slice(2); const HAND: Player = { ...MASTER, slip: 4, bend: 1.5, pace: 0.07 };
for (let s = +from!; s < +to!; s++) { let n = 0, lines: unknown = null, touches = 0; for (let t = 0; t < 4 && n < 2 && t - n < 3; t++) { const r = playOut({ spec: dealPlay(kind as Kind, s, level!), level: level!, player: HAND, seed: s * 10 + t }); if (r.over === "goal") { n++; lines ??= r.strokes.map((q) => [q.t1, q.kick.type[0], +q.kick.x.toFixed(4), +q.kick.y.toFixed(4), +q.kick.z.toFixed(4), +q.kick.bow.toFixed(4), +q.kick.power.toFixed(4), q.kick.up ? 1 : 0]); touches ||= r.touches; } } console.log(JSON.stringify({ level, kind, s, ok: n >= 2, touches, lines })); }
