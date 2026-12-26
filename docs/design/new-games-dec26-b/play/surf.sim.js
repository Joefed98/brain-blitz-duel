// Solar Surf: a wave of fire, one button. x is the gap to the break (0 = swallowed, 1 = far out in front), y the height up the face (0 trough, 1 lip).
(function () {
  const G = globalThis.JZ, DEG = Math.PI / 180, DT = 1 / 60;
  const LV = [
    { b: 0.56, swing: 0.08, pocket: 0.46, tubeLen: 330 },
    { b: 0.6, swing: 0.13, pocket: 0.4, tubeLen: 300 },
    { b: 0.63, swing: 0.17, pocket: 0.35, tubeLen: 285 },
    { b: 0.66, swing: 0.21, pocket: 0.31, tubeLen: 275 },
  ];
  const LEN = 75 * 60;
  function deal(seed, level) {
    const r = G.rng(seed * 6151 + level * 97 + 3), lv = LV[level], knots = [], tubes = [];
    let t = 0, sign = r() < 0.5 ? 1 : -1;
    while (t < LEN + 200) { knots.push({ t, v: lv.b + sign * r.range(0.35, 1) * lv.swing }); sign = -sign; t += r.int(110, 210); }
    knots[0].v = lv.b - lv.swing * 0.5;
    [16, 36, 57].forEach((at) => tubes.push({ from: Math.round((at + r.range(-3, 3)) * 60), len: lv.tubeLen + r.int(-20, 40) }));
    return { game: "surf", seed, level, lv, knots, tubes, limit: LEN };
  }
  function breakSpeed(d, t) {
    // the break slows a little while it throws a tube over
    let i = 0; while (i < d.knots.length - 2 && d.knots[i + 1].t <= t) i++;
    const a = d.knots[i], b = d.knots[i + 1], u = G.clamp((t - a.t) / (b.t - a.t), 0, 1), e = u * u * (3 - 2 * u);
    return a.v + (b.v - a.v) * e;
  }
  // the tube's roof reaches from the break out to `reach`; at the end it slams shut from the back
  function tubeAt(d, t) {
    for (let i = 0; i < d.tubes.length; i++) {
      const q = d.tubes[i], u = t - q.from;
      if (u >= -70 && u < q.len) {
        const grow = G.clamp((u + 70) / 90, 0, 1), shut = G.clamp((u - q.len + 80) / 80, 0, 1);
        return { i, reach: 0.44 * grow, back: 0.5 * shut, shut, u, len: q.len, warn: u < 0 };
      }
    }
    return null;
  }
  function init(d) {
    return { t: 0, x: 0.36, y: 0.6, a: 0, s: 0.75, air: false, out: 0, pocket: 0, carves: 0, low: false, falls: 0, inTube: 0, tubePts: [0, 0, 0], tubeIn: [0, 0, 0], tubeOut: [false, false, false], over: false, events: [], run: 0 };
  }
  function step(d, s, hold) {
    if (s.over) return;
    s.t++; s.events.length = 0;
    const lv = d.lv, B = breakSpeed(d, s.t), tube = tubeAt(d, s.t);
    s.B = B;
    if (s.out > 0) { if (--s.out === 0) { s.x = 0.42; s.y = 0.75; s.a = -20 * DEG; s.s = 0.8; s.low = false; } if (s.t >= d.limit) end(s); return; }
    // steer: the nose swings down while you hold, up when you let go
    s.w = (s.w || 0) + ((hold ? -3.6 : 3.6) - (s.w || 0)) * 0.16;
    s.a = G.clamp(s.a + s.w * DT, -68 * DEG, 68 * DEG);
    if (Math.abs(s.a) >= 68 * DEG) s.w = 0;
    const steep = G.clamp(1.15 - s.x * 0.9, 0.3, 1.1);
    s.s += (-Math.sin(s.a) * 1.25 + 0.42 * steep - 0.30 * s.s * s.s - (s.y < 0.06 ? 0.5 : 0)) * DT;
    s.s = G.clamp(s.s, 0.32, 1.5);
    s.y += Math.sin(s.a) * s.s * 0.95 * DT;
    s.x += (Math.cos(s.a) * s.s - B) * 0.42 * DT;
    if (s.y <= 0.02) { s.y = 0.02; if (s.a < 0) { s.a *= 0.8; if (hold) s.s *= 0.992; } if (!s.low) { s.low = true; } }
    if (s.y >= 0.98) { s.y = 0.98; if (s.a > 0) { s.a = -s.a * 0.35; s.w = 0; s.s *= 0.9; } s.events.push({ k: "lip" }); }
    if (s.y < 0.2) s.low = true;
    const inPocket = s.x < lv.pocket;
    if (s.low && s.y > 0.8) { s.low = false; if (inPocket) { s.carves++; s.events.push({ k: "carve", n: s.carves }); } }
    if (s.x > 1) { s.x = 1; s.s *= 0.985; }
    const covered = tube && !tube.warn && s.x < tube.reach && s.x > tube.back - 0.02 && s.y > 0.1 && s.y < 0.86;
    if (covered) { s.inTube++; s.tubeIn[tube.i]++; if (s.inTube === 1) s.events.push({ k: "in" }); }
    else if (s.inTube > 0) {
      if (s.x >= 0 && !(tube && s.x <= tube.back)) {
        const i = tube ? tube.i : s.lastTube; if (s.tubeIn[i] >= 45) { s.tubeOut[i] = true; s.events.push({ k: "out", n: s.tubeIn[i] }); }
      }
      s.inTube = 0;
    }
    if (tube) s.lastTube = tube.i;
    if (inPocket) s.pocket++;
    if (s.x <= 0 || (tube && tube.back > 0 && s.x < tube.back && s.y > 0.02 && s.inTube === 0 && s.x < tube.reach * 0.98 && s.x < tube.back - 0.02)) {
      s.falls++; s.out = 110; s.inTube = 0; if (tube) { s.tubeIn[tube.i] = 0; s.tubeOut[tube.i] = false; }
      s.events.push({ k: "fall" });
      if (s.falls >= 4) { s.lost = true; end(s); }
    }
    if (s.t >= d.limit) end(s);
  }
  function end(s) { s.over = true; s.events.push({ k: "end" }); }
  const TARGET = 46 * 60, CARVES = 14, DEEP = 120;
  function score(d, s) {
    let tubes = 0; for (let i = 0; i < 3; i++) if (s.tubeOut[i]) tubes += 8 + G.line(12, s.tubeIn[i], DEEP);
    const parts = [["In the glow", G.line(84, s.pocket, TARGET), 84], ["Full carves", G.line(56, s.carves, CARVES), 56], ["Tubes", tubes, 60]];
    return { parts, total: parts.reduce((a, p) => a + p[1], 0) };
  }
  function bot(d, skill, seed) {
    const r = G.rng(seed), K = { beginner: { lag: 16, n: 0.2, bold: 0.25, aim: 0.5, tube: 0.3 }, good: { lag: 9, n: 0.08, bold: 0.7, aim: 0.27, tube: 0.75 }, great: { lag: 4, n: 0.025, bold: 1, aim: 0.2, tube: 1 }, perfect: { lag: 0, n: 0, bold: 1, aim: 0.19, tube: 1 } }[skill];
    const past = []; let up = false, noise = 0, bold = true, go = {};
    return function (s) {
      past.push([s.x, s.y, s.a, s.s]); const [x, y, a, v] = past[Math.max(0, past.length - 1 - K.lag)];
      if (s.t % 25 === 0) noise = (r() - 0.5) * 2 * K.n;
      const tube = tubeAt(d, s.t); let aim = K.aim, hi = 0.86, lo = 0.12;
      if (tube) {
        if (go[tube.i] === undefined) go[tube.i] = r() < K.tube;
        if (go[tube.i]) { aim = tube.len - tube.u < 120 ? 0.62 : 0.24; hi = 0.7; lo = 0.22; } else aim = 0.6;
      }
      // steep carves cost ground on the break, flat ones win it back
      const err = x + noise - aim; let steep = G.clamp(48 + err * 170, 10, 66); if (!bold) steep = Math.min(steep, 34);
      if (!bold) { hi = 0.66; lo = 0.34; }
      const flip = 0.16 * v * Math.sin(Math.abs(a));
      if (up && y + flip > hi) { up = false; bold = r() < K.bold; } else if (!up && y - flip < lo) up = true;
      return a > (up ? steep : -steep) * DEG;
    };
  }
  G.games.surf = { name: "Solar Surf", input: "hold", deal, init, step, score, bot, breakSpeed, tubeAt };
})();
