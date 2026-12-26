// One More Flip: a rocket bike and six craters. One button.
(function () {
  const G = globalThis.JZ, DEG = Math.PI / 180, DT = 1 / 60;
  const LV = [
    { gyro: 110, ok: 48, clean: 16, g: 8.6, slope: [24, 28], drop: [-2, 1] },
    { gyro: 60, ok: 38, clean: 13, g: 9.4, slope: [22, 32], drop: [-4, 3] },
    { gyro: 30, ok: 30, clean: 11, g: 10.2, slope: [18, 38], drop: [-6, 5] },
    { gyro: 0, ok: 23, clean: 9, g: 10.8, slope: [12, 44], drop: [-8, 6] },
  ];
  const ROLL = 15, AMP = 1.5, ROLLS = 4, RAMP = 11;
  const value = (n) => (n * (n + 1)) / 2;
  function deal(seed, level) {
    const r = G.rng(seed * 7919 + level * 101 + 1), lv = LV[level], jumps = [];
    let x = 0;
    for (let i = 0; i < 6; i++) {
      const lip = r.range(58, 66), slope = r.range(...lv.slope), drop = r.range(...lv.drop) - i * 0.6;
      const start = x, rampAt = x + ROLL * ROLLS + 6, lipX = rampAt + RAMP;
      // the far wall starts where a slow bike lands
      const v = 17.5, vy = v * Math.sin(lip * DEG), vx = v * Math.cos(lip * DEG);
      const air = (vy + Math.sqrt(vy * vy + 2 * lv.g * Math.max(0, 5 - drop + 5))) / lv.g;
      const landX = lipX + vx * air * 0.8, landLen = 46;
      jumps.push({ start, rampAt, lipX, lip, slope, drop, landX, landLen, end: landX + landLen + 10 });
      x = landX + landLen + 10;
    }
    const base = [0]; jumps.forEach((j, i) => (base[i + 1] = base[i] + ground(j, j.end - 1e-6).y));
    return { game: "flip", seed, level, lv, jumps, base, limit: 95 * 60 };
  }
  // ground height and slope (radians); null over a crater
  function ground(j, x) {
    if (x < j.rampAt) {
      const u = x - j.start, len = j.rampAt - j.start;
      const fade = Math.min(1, u / 6, (len - u) / 3);
      const p = (u / ROLL) * 2 * Math.PI, f = Math.max(0, fade);
      return { y: AMP * f * (1 - Math.cos(p)), a: Math.atan((AMP * f * Math.sin(p) * 2 * Math.PI) / ROLL) };
    }
    if (x <= j.lipX) {
      const u = (x - j.rampAt) / RAMP, t = Math.tan(j.lip * DEG);
      return { y: (t * RAMP * u * u * u) / 3, a: Math.atan(t * u * u) };
    }
    if (x < j.landX) return null;
    const top = lipY(j) + j.drop, s = Math.tan(j.slope * DEG), u = Math.min(1, (x - j.landX) / j.landLen);
    const w = x - j.landX;
    if (u < 0.86) return { y: top - s * w, a: -j.slope * DEG };
    const y0 = top - s * j.landLen * 0.86, k = Math.min(1, (u - 0.86) / 0.14), run = j.landLen * 0.14;
    return { y: y0 - s * run * (k - (k * k) / 2) , a: -j.slope * DEG * (1 - k) };
  }
  const lipY = (j) => (Math.tan(j.lip * DEG) * RAMP) / 3;
  function init(d) {
    return { t: 0, i: 0, mode: "ground", x: d.jumps[0].start, y: 0, v: 18, a: 0, w: 0, spin: 0, charge: 0, pop: 0, held: false,
      flips: [], clean: 0, landed: 0, topV: 0, wait: 0, over: false, events: [], air: 0, hold: 0 };
  }
  function step(d, s, hold) {
    if (s.over) return;
    s.t++; s.events.length = 0;
    const j = d.jumps[s.i], lv = d.lv;
    if (s.mode === "ground") {
      const g = ground(j, s.x), up = g.a > 0;
      const past = s.x > j.landX;
      s.v += (-Math.sin(g.a) * (hold ? 26 : up ? 8 : 9) + (21 - s.v) * 0.42) * DT;
      s.v = G.clamp(s.v, 13, 34);
      if (hold) s.charge = Math.min(1, s.charge + 1 / 24);
      else { if (s.held) s.pop = s.charge; s.charge = 0; s.pop = Math.max(0, s.pop - 1 / 14); }
      s.x += s.v * Math.cos(g.a) * DT;
      if (!past && s.x >= j.lipX) {
        const pop = hold ? 0 : s.pop, v = s.v + 4.2 * pop;
        s.mode = "air"; s.air = 0; s.x = j.lipX; s.y = lipY(j);
        s.vx = v * Math.cos(j.lip * DEG); s.vy = v * Math.sin(j.lip * DEG);
        s.a = j.lip * DEG; s.a0 = s.a; s.w = 0; s.launch = v; s.popped = pop; s.topV = Math.max(s.topV, v);
        s.events.push({ k: "launch", pop });
      } else if (past && s.x >= j.end) {
        if (s.i === 5) { s.over = true; s.events.push({ k: "end" }); }
        else { s.i++; s.x = d.jumps[s.i].start; }
      } else { const q = ground(j, s.x); if (q) { s.y = q.y; s.a = q.a; } }
    } else if (s.mode === "air") {
      s.air++;
      s.vy -= lv.g * DT; s.x += s.vx * DT; s.y += s.vy * DT;
      const max = 0.95 * 2 * Math.PI;
      if (hold) s.w += (max - s.w) * 0.11;
      else {
        s.w *= 0.875;
        const want = -j.slope * DEG, turn = 2 * Math.PI, diff = ((want - s.a + Math.PI * 3) % turn + turn) % turn - Math.PI;
        if (Math.abs(s.w) < 1.2) s.a += G.clamp(diff, -lv.gyro * DEG * DT, lv.gyro * DEG * DT);
      }
      s.a += s.w * DT;
      const g = s.x >= j.landX ? ground(j, s.x) : null;
      const pit = lipY(j) + j.drop - 30;
      if (g && s.y <= g.y) {
        const turn = 2 * Math.PI, off = Math.abs((((s.a - g.a + Math.PI * 3) % turn) + turn) % turn - Math.PI) / DEG;
        const n = Math.max(0, Math.round((s.a - g.a) / turn)); s.off = off;
        if (off <= lv.ok) {
          const clean = off <= lv.clean; s.flips.push(n); s.landed++; if (clean) s.clean++;
          s.mode = "ground"; s.y = g.y; s.a = g.a; s.v = G.clamp((clean ? 27 : 21) , 13, 34); s.pop = 0; s.charge = 0;
          s.events.push({ k: "land", n, clean, off });
        } else crash(s, off);
      } else if (s.y < pit - (g ? 60 : 0)) crash(s, 180);
    } else if (--s.wait <= 0) {
      if (s.i === 5) { s.over = true; s.events.push({ k: "end" }); }
      else { s.i++; s.mode = "ground"; s.x = d.jumps[s.i].start; s.y = 0; s.a = 0; s.v = 17; s.w = 0; s.pop = 0; s.charge = 0; }
    }
    s.held = hold;
    if (s.t >= d.limit) s.over = true;
  }
  function crash(s, off) { s.flips.push(-1); s.mode = "crash"; s.wait = 80; s.events.push({ k: "crash", off }); }
  function score(d, s) {
    let got = 0, par = 0;
    s.flips.forEach((n) => (got += n > 0 ? value(n) : 0));
    (d.par || (d.par = findPar(d))).forEach((n) => (par += value(n)));
    const parts = [["Flips", G.line(140, got, par), 140], ["Clean landings", s.clean * 5, 30], ["Craters cleared", s.landed * 5, 30]];
    return { parts, total: parts.reduce((a, p) => a + p[1], 0), got, par };
  }
  // seconds until touchdown if nothing changes but gravity
  function airLeft(d, s) {
    const j = d.jumps[s.i]; let x = s.x, y = s.y, vy = s.vy;
    for (let t = 1; t < 600; t++) { vy -= d.lv.g * DT; x += s.vx * DT; y += vy * DT; if (x >= j.landX) { const g = ground(j, x); if (g && y <= g.y) return t; } if (y < -60) return t; }
    return 600;
  }
  // a test player. react: ticks of lateness; spread: random error; nerve: how much spare air it wants before one more flip
  function bot(d, skill, seed) {
    const r = G.rng(seed), K = { beginner: { pump: 0.35, pop: 0.2, err: 13, spare: 18, read: 0.45 }, good: { pump: 0.75, pop: 0.6, err: 5.5, spare: 12, read: 0.9 }, great: { pump: 0.97, pop: 0.95, err: 2, spare: 5, read: 1 }, perfect: { pump: 1, pop: 1, err: 0, spare: 0, read: 1 } }[skill];
    let plan = null, roll = {}, stop = null;
    const gauss = () => (r() + r() + r() - 1.5) * 1.4;
    return function (s) {
      const j = d.jumps[s.i];
      if (s.mode === "ground") {
        stop = null;
        if (s.x > j.rampAt) {
          if (plan !== s.i) { plan = s.i; roll.pop = r() < K.pop; roll.off = gauss() * K.err * 0.5; }
          const left = ((j.lipX - s.x) / Math.max(8, s.v * 0.75)) * 60;
          return roll.pop ? left > 1.5 + roll.off && s.x > j.lipX - 6.5 : r() < 0.3;
        }
        const g = ground(j, s.x), key = Math.floor((s.x - j.start) / ROLL * 2) + ":" + s.i;
        if (roll.key !== key) { roll.key = key; roll.good = r() < K.pump; }
        return roll.good ? g.a < -0.02 : r() < 0.4;
      }
      if (s.mode !== "air") return false;
      if (stop === null) {
        const T = airLeft(d, s) * (skill === "beginner" ? r.range(0.75, 1.25) : r.range(1 - (1 - K.read) * 0.8, 1 + (1 - K.read) * 0.5));
        // turns possible if held until 'spare' ticks before landing
        let a = s.a, w = 0, best = 0, t = 0; stop = 0;
        const want = -j.slope * DEG;
        for (t = 1; t < T - K.spare; t++) {
          w += (0.95 * 2 * Math.PI - w) * 0.11; a += w * DT;
          let ea = a, ew = w; for (let q = 0; q < 40; q++) { ew *= 0.875; ea += ew * DT; }
          const n = Math.floor((ea - want) / (2 * Math.PI));
          if (n > best) { best = n; stop = t; }
        }
        stop = Math.max(0, Math.round(stop + gauss() * K.err)); roll.t0 = s.air;
        if (skill === "beginner" && r() < 0.3) stop = Math.round(r.range(20, 60));
      }
      return s.air - roll.t0 < stop;
    };
  }
  // the best run there is: pumps every roller, pops every lip, then tries every moment to let go and keeps the best one
  function perfect(d) {
    let stop = null; const pump = bot(d, "perfect", 1);
    return function (s) {
      if (s.mode !== "air") { stop = null; return pump(s); }
      if (stop === null) {
        let best = [-1, 0, 999]; const T = airLeft(d, s);
        for (let k = 0; k < T; k++) {
          const c = { ...s, flips: [], events: [] }; let u = 0; while (c.mode === "air") step(d, c, u++ < k);
          const n = c.flips[0], clean = c.off <= d.lv.clean ? 1 : 0; if (n < 0) continue;
          if (clean > best[1] || (clean === best[1] && (n > best[0] || (n === best[0] && c.off < best[2])))) { best = [n, clean, c.off]; stop = s.air + k; }
        }
        if (stop === null) stop = s.air;
      }
      return s.air < stop;
    };
  }
  function findPar(d) {
    const s = init(d), b = perfect(d);
    while (!s.over) step(d, s, b(s));
    return s.flips.map((n) => Math.max(1, n));
  }
  const anyBot = (d, skill, seed) => (skill === "perfect" ? perfect(d) : bot(d, skill, seed));
  G.games.flip = { name: "One More Flip", input: "hold", deal, init, step, score, bot: anyBot, ground, lipY, airLeft, findPar, value };
})();
