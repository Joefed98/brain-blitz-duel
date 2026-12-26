/* Shared by the playable page, the test players and the picture maker. Every game here is a small sim that runs in
   fixed steps of a sixtieth of a second from one seed, so the same seed and the same thumb give the same round. */
globalThis.G = globalThis.G || {};
var K = {
  W: 390, H: 792, LEVELS: ["easy", "normal", "hard", "expert"],
  rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; },
  ri: (r, a, b) => a + Math.floor(r() * (b - a + 1)),
  pick: (r, a) => a[Math.floor(r() * a.length)],
  shuffle(r, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  clamp: (v, a, b) => v < a ? a : v > b ? b : v,
  lerp: (a, b, t) => a + (b - a) * t,
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; },
  line: (max, got, of) => Math.floor(max * K.clamp(got / of, 0, 1) + 1e-9),
  speed: (max, sec, fullAt, zeroAt) => Math.floor(max * K.clamp((zeroAt - sec) / (zeroAt - fullAt), 0, 1) + 1e-9),
  lv: (level) => K.LEVELS.indexOf(level),
  idle: () => ({ down: false, x: 0, y: 0, dx: 0, dy: 0, tap: null, swipe: null, press: false, release: false, held: 0 }),
  gauss(r) { return (r() + r() + r() + r() - 2) * 1.0; },
  total: (parts) => K.clamp(parts.reduce((n, p) => n + p[1], 0), 0, 200),
};
globalThis.K = K;
