// node pictures3d.mjs <out.json> : what studio3d.mjs draws for the 3D master sheet. k is px a unit (he stands two units), yaw how far he has turned from facing us.
import { writeFileSync } from "node:fs";
const P = {}, fig = (n, pose, yaw, o = {}) => { P[n] = { pose, yaw, elev: 5, w: 1240, h: 1160, ratio: 2, k: 380, look: [0, 1.1, 0], ...o }; };
const stand = { w: 760, h: 860, look: [0, 1.0, 0], floor: true };
fig("turn-front", "EASE", 0, stand); fig("turn-three-quarter", "TILT", 40, stand); fig("turn-side", "EASE", 96, stand); fig("turn-back-three-quarter", "EASE", 135, stand); fig("turn-back", "EASE", 180, stand);
const POSES = { run: ["RUN", 58], sprint: ["SPRINT", 58], dip: ["DIP", 58], crouch: ["CROUCH", 58], spring: ["SPRING", 54], "wall-landing": ["WALL", 66], climb: ["CLIMB", 64], "vine-swing": ["SWING", 58], flight: ["FLY", 58], tumble: ["TUMBLE", 54], sneak: ["SNEAK", 54], "loot-1": ["LOOT1", 58], "loot-2": ["LOOT2", 58], "loot-3": ["LOOT3", 58], celebrate: ["CELEBRATE", 46], coil: ["COIL", 66], "run-behind": ["ROOFKEY", 180] };
for (const [n, [p, y]] of Object.entries(POSES)) fig(n, p, y, n === "run-behind" ? { elev: 20 } : {});
for (let i = 0; i < 8; i++) fig(`run-cycle-${i + 1}`, `CYCLE${i}`, 58, { w: 632, h: 540, k: 230, look: [0, 1.0, 0] });
const SMALL = { front: ["EASE", 0], "three-quarter": ["TILT", 40], side: ["EASE", 96], back: ["EASE", 180], ...POSES };
for (const [n, [p, y]] of Object.entries(SMALL)) if (n !== "run-behind") fig("small-" + n, p, y, { w: 460, h: 430, k: 140, ratio: 4 });
fig("head-front", "EASE", 0, { w: 560, h: 480, k: 800, head: "EASE" }); fig("head-three-quarter", "TILT", 40, { w: 560, h: 480, k: 800, head: "TILT" }); fig("head-side", "EASE", 96, { w: 560, h: 480, k: 800, head: "EASE" }); fig("head-back", "EASE", 150, { w: 560, h: 480, k: 800, head: "EASE" });
writeFileSync(process.argv[2], JSON.stringify(P));
