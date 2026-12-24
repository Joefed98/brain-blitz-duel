// node shots.mjs <out.json> [ratio] : every Roofbound picture as a moment of the dealt course (course.json), at both phone sizes.
import { writeFileSync } from "node:fs";
const [out, ratio = 4] = process.argv.slice(2);
const F = 2.8; // half the tunnel
// a long lens from well back: he is small and low, and the gates ahead stand large above his head
const base = { camUp: 4.45, camBack: 11.8, centre: 0.345, fov: 37.7, scale: 0.92, streak: 1, side: 0 };
const last = { course: "last", mouth: 3440 };
const M = {
  start: { course: "start", tick: 0, pose: "READY", streak: 0 },
  mid: { course: "choice", tick: 825, pose: "ROOFKEY", cross: [[801, 19, 3, 1]] }, // the gold way on the left, the safe one on the right, rough rock past the lava
  "win-1": { ...last, tick: 3374, pose: "ROOFKEY", cross: [[3328, 38, 1, -1]] },
  "win-2": { ...last, tick: 3440, scale: 1.38, fov: 62, view: "front", pose: "CELEBRATE", at: [-0.2, -F + 1.5, -6.2], turn: [-14, 12, 0], eye: [1.5, -F + 1.5, -13.2], target: [0.0, -F + 4.1, 0], centre: 0.5, trail: [[-0.2, -F + 2.2, -5.9], [-0.6, -F + 1.7, -4.2], [-0.8, -F + 0.6, -1.6], [-0.2, -F + 0.12, 2.5], [0, -F + 0.12, 9]] },
  "win-3": { ...last, tick: 3440, scale: 1.38, fov: 62, view: "out", pose: "VICTOR", at: [0.8, -F + 0.12, -19], eye: [-1.0, -F + 3.6, -12.2], target: [2.2, -F + 1.9, -30], centre: 0.44, trail: [[0.8, -F + 0.2, -18.9], [0.5, -F + 0.2, -16], [0.15, -F + 0.2, -13], [-0.5, -F + 0.2, -10]] },
  "loss-1": { ...last, tick: 3308, pose: "ROOF4", door: 0.42, cross: [[3278, 19, 3, 1]] },
  "loss-2": { ...last, tick: 3316, pose: "SKID", door: 1, dust: 1, cross: [[3278, 19, 3, 1]] },
  "loss-3": { ...last, tick: 3318, pose: "SPENT", turn: [0, -38, 0], door: 1, dust: 0.4, tail: 70, cross: [[3259, 19, 3, 1]] },
  "crash-1": { course: "mid", tick: 957, pose: "ROOFKEY", cross: [[930, 19, 1, -1]] },
  "crash-2": { course: "mid", tick: 966, pose: "TUMBLE", streak: 0.5, hit: 1, cross: [[930, 19, 1, -1], [961, 24, 0, -1]] },
  "crash-3": { course: "mid", tick: 988, pose: "LANDED", streak: 0, cross: [[961, 24, 0, -1]] },
  "wall-1": { course: "mid", tick: 1000, pose: "ROOFKEY", cross: [[975, 19, 3, 1], [1002, 19, 0, 1]] },
  "wall-2": { course: "mid", tick: 1007.4, pose: "PUSH", cross: [[975, 19, 3, 1], [1002, 19, 0, 1]] },
  "wall-3": { course: "mid", tick: 1011.6, pose: "TUCK", cross: [[975, 19, 3, 1], [1002, 19, 0, 1]] },
  "wall-4": { course: "mid", tick: 1017.5, pose: "LANDED", cross: [[975, 19, 3, 1], [1002, 19, 0, 1]] },
  "wall-5": { course: "mid", tick: 1025, pose: "ROOF4", cross: [[975, 19, 3, 1], [1002, 19, 0, 1]] },
  "over-1": { course: "last", tick: 3240, pose: "ROOFKEY", cross: [[3216, 19, 1, -1], [3242, 10, 0, 2]] },
  "over-2": { course: "last", tick: 3245.3, pose: "PUSH", cross: [[3216, 19, 1, -1], [3242, 10, 0, 2]] },
  "over-3": { course: "last", tick: 3247.2, pose: "TUCK", cross: [[3216, 19, 1, -1], [3242, 10, 0, 2]] },
  "over-4": { course: "last", tick: 3250.2, pose: "LANDED", tail: 0.4, cross: [[3216, 19, 1, -1], [3242, 10, 0, 2]] },
  "over-5": { course: "last", tick: 3257, pose: "ROOF4", tail: 2, cross: [[3216, 19, 1, -1], [3242, 10, 0, 2]] },
};
const shots = {};
for (const [n, m] of Object.entries(M))
  for (const [w, h] of [[390, 792], [375, 615]]) {
    if (w === 375 && /^(wall|over)/.test(n)) continue;
    const s = { ...base, ...m, w, h, ratio: Number(ratio) };
    if (w === 375 && !s.view) Object.assign(s, { camUp: 4.35, camBack: 14 }); // the shorter screen
    if (w === 375) s.fov = (2 * Math.atan(((Math.tan((s.fov * Math.PI) / 360) * 390) / 792) * (615 / 375) * 1.06) * 180) / Math.PI; // the same width of tunnel
    shots[`${n}-${w}`] = s;
  }
writeFileSync(out, JSON.stringify(shots));
