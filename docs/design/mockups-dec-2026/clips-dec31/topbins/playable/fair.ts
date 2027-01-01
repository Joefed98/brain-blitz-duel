/**
 * bun fair.ts [n]: nobody in red knows the line before it is drawn. The same moment of the same play is played on with no line, and with
 * lines to everywhere; until the boot, and for `react` after it, every one of theirs must do exactly the same whatever was drawn.
 */
import { dealPlay, KINDS } from "./deals"; import { MASTER, playOut } from "./players"; import { LEVELS, WIND, clone, deal, step, type World } from "./rules"; import { R, type Kick } from "./strike";
const n = +(process.argv[2] ?? 40); let bad = 0;
const red = (w: World): string => w.men.filter((m) => m.team).map((m) => [m.x, m.z, m.vx, m.vz, m.task, m.mark].join()).join("|");
for (const level of ["easy", "normal", "hard"]) {
  const L = LEVELS[level]!; let moments = 0, before = 0, after = 0, keeper = 0, touched = 0;
  for (const kind of KINDS.slice(0, 3)) for (let s = 1; s <= n; s++) for (const wait of [30, 70]) {
    const w = deal(dealPlay(kind, s, level), L); for (let i = 0; i < wait; i++) step(w); if (w.over || w.holder < 0) continue; moments++;
    const b = w.ball, lines: (Kick | null)[] = [null, ...w.men.filter((m) => !m.team && m !== w.men[w.holder]).map((m): Kick => ({ type: "pass", x: m.x + m.vx * 0.5, y: R, z: m.z + m.vz * 0.5, bow: 0, power: 0.5 })), { type: "pass", x: b.x - 9, y: R, z: b.z - 6, bow: 1.5, power: 1 }, { type: "lob", x: b.x + 6, y: 1.85, z: b.z - 12, bow: 0, power: 0.4 }];
    const all = lines.map((k) => { const v = clone(w), out: string[] = []; v.queued = k; let hit = false; for (let i = 0; i < WIND + Math.ceil(L.react * 60) - 1; i++) { step(v); for (const m of v.men) if (m.team === 1) for (const o of v.men) if (!o.team && Math.hypot(m.x - o.x, m.z - o.z) < 0.63) hit = true; out.push(v.over ? "over" : red(v)); } return { out, hit }; });
    const base = all[0]!; for (const a of all.slice(1)) for (let i = 0; i < base.out.length; i++) { if (a.out[i] === "over" || base.out[i] === "over") break; if (a.hit || base.hit) { touched++; break; } if (a.out[i] !== base.out[i]) { if (i < WIND) before++; else { const x = a.out[i]!.split("|"), y = base.out[i]!.split("|"); if (x.slice(0, -1).join() !== y.slice(0, -1).join()) after++; else if (i - WIND < L.keepReact * 60 - 1) keeper++; } break; } }
  }
  bad += before + after + keeper; console.log(`${level}: ${moments} moments, 5 to 8 lines each. Different before the boot: ${before}. Defenders different inside their ${L.react} s: ${after}. Keeper different inside his ${L.keepReact} s: ${keeper}. Left out, two men bumping: ${touched}.`);
}
let drift = 0, lines = 0, moving = 0; for (const kind of KINDS) for (let s = 1; s <= 6; s++) { const r = playOut({ spec: dealPlay(kind, s, "normal"), level: "normal", player: { ...MASTER, mind: "sees some" }, seed: s }); drift += r.drift; lines += r.strokes.length; moving += r.strokes.filter((q) => q.moving > 2).length; }
console.log(`The picture moved on ${drift} ticks while ${lines} lines were being drawn. It was still settling when the thumb went down for ${moving} of them.`); process.exit(bad || drift ? 1 : 0);
