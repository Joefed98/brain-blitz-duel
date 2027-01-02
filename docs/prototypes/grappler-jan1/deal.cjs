/**
 * Deals a course against the robot. A learned routine (always pull at the same point, always let go at the same angle, kick and leap on time) is
 * played on three courses made from the room's seed, and the room gets the one on which the best of three such routines does worst.
 * Like the rest of a room's content this would run once, on the server.
 */
const S = require("./sim.cjs");
/** The routine, without a slip. With sd it has a person's thumb: each let go, pull and kick lands early or late by about that many ticks. */
function routine(r) {
  const q = S.rng(r.seed || 5), slip = () => (r.sd ? r.sd * Math.sqrt(-2 * Math.log(1 - q() * 0.9999)) * Math.cos(6.283 * q()) : 0); let pulled = 0, out = 0;
  return (s) => {
    if (s.mode === S.ROPE) { if (s.since < 2) out = slip(); const th = s.th + s.om * out; pulled = th > r.pull && s.om > 0 ? pulled + 1 : 0; return { down: !(s.om > 0 && th > r.go) && s.since < 260, pull: Math.min(1, pulled / 8) }; }
    pulled = 0;
    if (s.mode === S.PLANTED) { if (s.plant <= 1) out = Math.abs(slip()); return { down: !s.down && s.plant >= out, pull: 0 }; }
    if (s.mode === S.RUNNING) return { down: !s.down && s.c.plats[s.on].x1 - s.x < s.vx * 5, pull: 0 };
    if (s.mode === S.AIR) return { down: s.down || (s.since > 6 && !!S.target(s)), pull: 0 };
    return { down: false, pull: 0 };
  };
}
const AGAINST = [{ go: 0.35, pull: -0.45 }, { go: 0.5, pull: -0.45 }, { go: 0.65, pull: -0.45 }];
/** His time home, or the time he would have needed at the pace he was going. */
const pace = (s) => s.finished || S.CLOCK / (s.x / s.c.finish);
function run(c, next) { const s = S.start(c, { quiet: true }); s.n = { ...s.n }; while (s.mode !== S.DONE) S.step(s, next(s)); return s; }
function deal(room) {
  let best = 0, worst = -1;
  for (let k = 0; k < 3; k++) { const seed = room * 3 + k, c = S.course(seed), t = Math.min(...AGAINST.map((r) => pace(run(c, routine(r))))); if (t > worst) { worst = t; best = seed; } }
  return best;
}
module.exports = { deal, routine, run, pace, AGAINST };
