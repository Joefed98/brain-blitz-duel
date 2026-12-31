/** Can it be learned by heart? The master's own thumb, recorded on one deal and played back: on the same deal late, and on other deals. */
import { deal, step, place } from "./play"; import { MASTER, run, type Tick } from "./players";
const play = (seed: number, t: Tick[], late: number) => { const s = deal(seed); place(s); for (let i = 0; i < 75 * 60 && !s.done; i++) step(s, t[i - late] ?? { ax: 0, ay: 0 }); return s.done ? `sun at ${s.done.toFixed(1)} s` : `size ${s.r.toFixed(0)} of 170 at 75 s, swallowed ${s.falls} times`; };
const from = Number(process.argv[2] ?? 10), r = run(deal(from), MASTER, from, 90); console.log(`deal ${from}: ${r.done.toFixed(1)} s | played back exactly: ${play(from, r.ticks, 0)} | a tenth of a second late: ${play(from, r.ticks, 6)}`);
for (let i = 1; i <= 8; i++) console.log(`the same thumb on deal ${from + i}: ${play(from + i, r.ticks, 0)}`);
// Parking: a skim paid by the second, or by how far round you fly.
