/**
 * Grappler prototype: the camera. It only watches. Everything it does goes through its own speed, and that speed can only change a little
 * each tick, so a catch, a release or a fall can never jerk the picture. measure.cjs holds it to that.
 */
(function (root) {
  const WIDE = 625, LEFT = 0.28, PUSH = 2; // world units across at rest, where he is held, the most its speed may change in a tick
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  function make(s, w, h) { const c = { x: 0, y: 0, z: 1, vx: 0, vy: 0, px: s.x, hold: s.x, w, h }; const v = size(c); c.x = s.x - v.w * LEFT; c.y = wantY(s, v); return c; }
  const size = (c) => { const k = (c.w / WIDE) * c.z; return { k, w: c.w / k, h: c.h / k }; };
  const wantY = (s, v) => { const mid = s.y * 0.62 + 590 * 0.38; return clamp(mid - v.h * 0.5, Math.min(-90, 1262 - v.h, s.y - 250), Math.max(1262 - v.h, -90 - v.h * 0.15)); };
  function step(c, s, sim) {
    const rope = s.mode === sim.ROPE, spin = rope && (s.turns > 0 || s.th > 1.7), dx = s.x - c.px; c.px = s.x;
    // Round a wheel it watches the wheel, not the man going round it. Otherwise it follows him.
    const goal = spin ? s.ax - 105 : s.x, pace = spin || Math.abs(dx) > 60 ? 0 : clamp(dx, -14, 40);
    const fast = spin ? 14 : Math.max(0, sim.speed(s) - 10), high = clamp((430 - s.y) / 260, 0, 1);
    const z = s.flung ? 0.78 : clamp(1 - fast * 0.012 - high * 0.1, 0.82, 1);
    c.z += clamp((z - c.z) * 0.035, -0.006, 0.006);
    const v = size(c), err = goal - v.w * LEFT - c.x;
    const back = s.mode === sim.HELD, more = pace + err * (back ? 0.16 : 0.07) - c.vx, brake = back || (more < 0 && c.vx > 4 && (s.mode !== sim.AIR || s.bonk > 0)); // after a fall or a bump it may move harder, never at a release
    c.vx += clamp(more * (brake ? 0.3 : 0.17), brake ? -PUSH * 2.5 : -PUSH, back ? PUSH * 2.5 : PUSH); c.x += c.vx;
    c.vy += clamp(((wantY(s, v) - c.y) * 0.05 - c.vy) * 0.12, -PUSH * 0.6, PUSH * 0.6); c.y += c.vy;
    return c;
  }
  const api = { make, step, size, WIDE, LEFT, PUSH };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.GrapplerCamera = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
