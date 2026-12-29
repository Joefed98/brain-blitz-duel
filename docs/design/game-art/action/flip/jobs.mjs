// node jobs.mjs <out.json>
import { writeFileSync } from "node:fs";
const J = {};
for (const s of [0, 1, 2]) for (const [n, k] of [["", 14], ["far", 32]]) J[`face${s}${n}`] = { p: "face", side: s, k, i: k > 20 ? (s === 2 ? 9 : s ? 4 : 0) : 0, w: 1120, h: 4400 };
J.lava = { p: "lava", w: 512, h: 512 };
// The mouth of the cave from the play camera, 26 units off: the day beyond it, and the stone that shuts it.
const mouth = { p: "shoot", course: "last", tick: 3440 - 14.2 / 0.13125, mouth: 3440, pose: "ROOFKEY", scale: 0.01, at: [0, -90, 0], camUp: 4.45, camBack: 11.8, streak: 0, w: 512, h: 512, ratio: 2, fov: (2 * Math.atan(2.8 / 26) * 180) / Math.PI, centre: 1.15 / 5.6 };
J.day = { ...mouth };
J.door = { ...mouth, door: 1 };
for (const i of [1, 2, 3, 4, 5]) J[`pad${i}`] = { p: "patch", i, w: 1040, h: 2200 };
for (const i of [0, 1, 2, 3, 4, 5]) J[`row${i}`] = { p: "row", i: i + 2, w: 1400, h: 400 };
J.sill = { p: "sill", w: 1400, h: 125 };
for (const i of [5, 6, 7]) J[`cluster${i}`] = { p: "cluster", i, w: 560, h: 560 };
for (const n of ["ROOFKEY", ...Array.from({ length: 8 }, (_, i) => `ROOF${i}`), "PUSH", "TUCK", "LANDED", "READY", "TUMBLE", "SKID", "SPENT"]) J[`him-${n}`] = { p: "him", pose: n, w: 700, h: 700 };
writeFileSync(process.argv[2], JSON.stringify(J));
