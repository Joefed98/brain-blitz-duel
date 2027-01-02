/**
 * Flail prototype (31 Dec 2026): the rules on their own, with no drawing. The page and the made-up players (players.cjs)
 * run this same file. A rough prototype: nothing in the app imports it, and it uses decimals where a real build must use
 * whole numbers (AGENTS.md, the deterministic engine).
 *
 * One rule: thumb down, the ball is yours; thumb up, it is away.
 */
(function (root) {
  "use strict";
  const W = 390, H = 730, SHIP_R = 13, HURT_R = 11, BALL_R = 17, CHAIN = 96, SHIP_MAX = 11.5, BALL_MAX = 17;
  const RUN = 75 * 60, WAVES = 6, BLAST = 92, BLAST_SHIP = 62;
  const DRONE = 1, ARMOUR = 2, CHARGER = 3, MINE = 4, BOSS = 5;
  const R = { 1: 13, 2: 21, 3: 13, 4: 14, 5: 46 };
  const CHARGE = { aim: 45, lock: 82, go: 90, brake: 125, cycle: 170 };
  /** Slower than this a lifted thumb does not throw: the ball just hangs, so the thumb can be put down somewhere else. */
  const THROW_MIN = 4.5;
  /** On its chain the ball needs this much speed to break a drone. */
  const KILL = 9;
  /** A throw that breaks this many, out and back together, is a big cut. */
  const CUT = 5, CUTS = 8;
  const BOUNDS = { x0: 16, x1: W - 16, y0: 34, y1: H - 16 };

  /**
   * creep: how fast a formation comes on (px a tick). hold: ticks before it starts to hurry. full: the ball speed of a
   * full-speed throw. help: how far (radians) a throw may be turned to find the best cut. turn: how fast formations turn.
   */
  const LEVELS = {
    easy: { creep: 0.16, hold: 720, full: 12, help: 0.24, turn: 0, shields: 5, bossHp: 2, more: -1, mines: false, chargers: false, armour: [0, 0, 0, 1, 1, 0] },
    normal: { creep: 0.24, hold: 600, full: 13, help: 0.16, turn: 0.002, shields: 4, bossHp: 4, more: 0, mines: false, chargers: false, armour: [0, 0, 1, 1, 2, 0] },
    hard: { creep: 0.33, hold: 520, full: 14, help: 0.1, turn: 0.005, shields: 4, bossHp: 5, more: 1, mines: true, chargers: false, armour: [0, 1, 1, 2, 2, 1] },
    expert: { creep: 0.38, hold: 450, full: 15, help: 0.06, turn: 0.008, shields: 4, bossHp: 6, more: 1, mines: true, chargers: true, armour: [0, 1, 2, 2, 2, 2] },
  };
  /** The ways that were tried. `call`: what brings the ball home. `home`: how it flies. */
  const WAYS = { call: ["touch", "lift"], home: ["bend", "straight", "curve"] };

  const len = Math.hypot;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- The deal ---------------- */

  function shape(kind, n) {
    const out = [];
    if (kind === "line") for (let i = 0; i < n; i++) out.push([(i - (n - 1) / 2) * 37, 0]);
    else if (kind === "ring") for (let i = 0; i < n; i++) out.push([Math.cos((i / n) * Math.PI * 2) * (n * 7.6), Math.sin((i / n) * Math.PI * 2) * (n * 7.6)]);
    else {
      // A cluster: a tight honeycomb, from its middle out.
      const cells = [];
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) cells.push([(a + b / 2) * 38, b * 33]);
      cells.sort((p, q) => len(p[0], p[1]) - len(q[0], q[1]) || p[0] - q[0]);
      for (let i = 0; i < n; i++) out.push(cells[i]);
    }
    return out;
  }

  /** Six waves from a seed: which formations, how many, where they stand and how they lie. */
  function deal(seed, levelName) {
    const lv = LEVELS[levelName];
    const next = rng(seed ^ 0x51f1a);
    const pick = (n) => Math.floor(next() * n);
    const bag = () => {
      const b = ["line", "ring", "cluster"];
      for (let i = 2; i > 0; i--) { const j = pick(i + 1); [b[i], b[j]] = [b[j], b[i]]; }
      return b;
    };
    const [p, q, r, u] = [bag(), bag(), bag(), bag()];
    // The first two waves show each shape; then they come in pairs and threes, and the boss has company.
    const mixes = [[p[0]], [p[1], p[2]], [q[0], q[1]], [q[2], r[0], r[1]], [r[2], u[0], u[1]], ["boss", u[2]]];
    let total = 0;
    const waves = mixes.map((mix, w) => {
      const forms = [];
      mix.forEach((kind, i) => {
        const n = (kind === "line" ? 6 : 7) + lv.more + (w > 3 && kind === "line" ? 1 : 0);
        const f = { kind, cx: 195, cy: 250, angle: next() * Math.PI * 2, at: 1 + i * 55, spots: [], spin: (pick(2) ? 1 : -1) * lv.turn };
        if (kind === "boss") {
          f.spots.push({ x: 0, y: 0, kind: BOSS });
          for (let j = 0; j < n; j++) f.spots.push({ x: Math.cos((j / n) * Math.PI * 2) * 92, y: Math.sin((j / n) * Math.PI * 2) * 92, kind: DRONE });
          f.cx = 130 + next() * 130;
          f.cy = 210 + next() * 80;
        } else {
          for (const [x, y] of shape(kind, n)) f.spots.push({ x, y, kind: DRONE });
          // The clearest of a few places, so a wave's formations stand apart.
          let far = -1;
          for (let k = 0; k < 10; k++) {
            const x = 90 + next() * (W - 180), y = 140 + next() * (H - 260);
            const d = forms.reduce((m, o) => Math.min(m, len(o.cx - x, o.cy - y)), 999);
            if (d > far) { far = d; f.cx = x; f.cy = y; }
          }
        }
        forms.push(f);
      });
      // Armour goes where it blocks a lazy throw: the end of a line, the middle of a ring or a cluster.
      let left = lv.armour[w];
      for (const f of forms) {
        if (left > 0) {
          left--;
          if (f.kind === "boss") { f.spots[1].kind = ARMOUR; continue; }
          if (f.kind === "ring") f.spots.push({ x: 0, y: 0, kind: ARMOUR });
          else f.spots[f.kind === "line" ? Math.floor(f.spots.length / 2) : 0].kind = ARMOUR;
        } else if (lv.mines && w >= 2 && (f.kind === "ring" || f.kind === "cluster")) {
          if (f.kind === "ring") f.spots.push({ x: 0, y: 0, kind: MINE });
          else f.spots[0].kind = MINE;
        }
        if (f.kind === "line") f.spots.forEach((p) => { p.x *= 1.06; });
      }
      const loners = lv.chargers && (w === 2 || w === 4) ? [{ x: next() < 0.5 ? -20 : W + 20, y: 120 + next() * 480, at: 90 }] : [];
      for (const f of forms) for (const p of f.spots) if (p.kind !== MINE) total++;
      total += loners.length;
      return { forms, loners };
    });
    return { seed, level: levelName, waves, total };
  }

  /* ---------------- The state ---------------- */

  function start(seed, levelName, way) {
    const level = LEVELS[levelName] ? levelName : "normal";
    return {
      level, lv: LEVELS[level], plan: deal(seed, level), call: (way && way.call) || "touch", home: (way && way.home) || "bend",
      tick: 0, thumb: false, tx: W / 2, ty: 520, sx: W / 2, sy: 520, svx: 0, svy: 0,
      mode: "chain", bx: W / 2, by: 610, bvx: 0, bvy: 0, spin: 1, age: 0, hot: false, thrown: 0, decel: 0, from: null, side: 1,
      cut: 0, outCut: 0, cuts: 0, best: 0, throws: 0, onChain: 0,
      wave: -1, waveTick: 0, forms: [], foes: [], nextId: 1, late: 0, speedPts: [], shields: LEVELS[level].shields, inv: 0, killed: 0, ended: 0, cause: 0, away: 0,
      events: [],
    };
  }

  const speedOf = (s) => len(s.bvx, s.bvy);
  /** How far a throw at this speed goes, and the speed it leaves with. */
  const reachOf = (v) => 2.6 * v * v;
  const LAUNCH = 1.2;
  /** How much of the ship's turning goes into the ball. */
  const WIND = 0.34;

  /** One tick of a ball flying out. It digs in at the arena's edge, sliding only a little. */
  function flyOut(b) {
    const v = len(b.vx, b.vy);
    const k = v > b.decel ? (v - b.decel) / v : 0;
    b.vx *= k; b.vy *= k;
    b.x += b.vx; b.y += b.vy;
    if (b.x < BALL_R || b.x > W - BALL_R) { b.x = clamp(b.x, BALL_R, W - BALL_R); b.vx = 0; b.vy *= 0.85; }
    if (b.y < BALL_R || b.y > H - BALL_R) { b.y = clamp(b.y, BALL_R, H - BALL_R); b.vy = 0; b.vx *= 0.85; }
  }

  /** One tick of a ball coming home to (sx, sy). */
  function flyHome(b, sx, sy, home) {
    b.age++;
    const dx = sx - b.x, dy = sy - b.y, d = Math.max(1, len(dx, dy)), ux = dx / d, uy = dy / d;
    // It comes in past the ship's side, so the chain takes it straight into the next swing.
    let off = 72 * clamp(1 - (d - 100) / 200, 0, 1);
    if (home === "curve") off += b.span * 0.42 * clamp((d - 90) / Math.max(1, b.span), 0, 1);
    const ax = dx - uy * off * b.side, ay = dy + ux * off * b.side, ad = Math.max(1, len(ax, ay));
    const want = Math.min(17.5, 3 + b.age * 0.42);
    if (home === "straight") { b.vx = (ax / ad) * want; b.vy = (ay / ad) * want; }
    else {
      // It has weight: it is pulled round, not turned on the spot, so moving away bends its way home.
      const px = (ax / ad) * want - b.vx, py = (ay / ad) * want - b.vy, pd = len(px, py), pull = 0.62 + b.age * 0.022;
      const k = pd > pull ? pull / pd : 1;
      b.vx += px * k; b.vy += py * k;
    }
    b.x += b.vx; b.y += b.vy;
    b.x = clamp(b.x, BALL_R, W - BALL_R); b.y = clamp(b.y, BALL_R, H - BALL_R);
    return len(sx - b.x, sy - b.y) <= CHAIN;
  }

  /** What a thrown ball loses on a ship: null when it stops there. */
  const passes = (hot, kind) => (kind === BOSS ? (hot ? 1 : 0) : kind === ARMOUR ? (hot ? 0.96 : 0) : hot ? 0.985 : 1);
  const DRAIN = 2.7;

  /** The way a throw from here at this heading would go, with everything standing still. */
  function lookOut(s, vx, vy) {
    const v = len(vx, vy), hot = v >= s.lv.full;
    const b = { x: s.bx, y: s.by, vx: vx * LAUNCH, vy: vy * LAUNCH, decel: ((v * LAUNCH) ** 2) / (2 * reachOf(v)) };
    const path = [[b.x, b.y]], hits = new Set();
    let worth = 0, stop = false;
    for (let i = 0; i < 90 && !stop; i++) {
      flyOut(b);
      for (const e of s.foes) {
        if (hits.has(e.id) || len(b.x - e.x, b.y - e.y) >= R[e.kind] + BALL_R) continue;
        const keep = passes(hot, e.kind);
        if (!keep) { stop = true; break; }
        hits.add(e.id);
        worth += e.kind === ARMOUR || e.kind === BOSS ? 2 : 1;
        if (!hot) stop = !drain(b);
      }
      path.push([b.x, b.y]);
      if (len(b.vx, b.vy) < 0.15) break;
    }
    return { path, hits, worth, hot, v };
  }
  function drain(b) {
    const v = len(b.vx, b.vy), left = v - DRAIN;
    if (left < 4) { b.vx = b.vy = 0; return false; }
    b.vx *= left / v; b.vy *= left / v;
    return true;
  }
  /** The way it would come home if it were called now and the ship stayed at (x, y). */
  function lookHome(s, x, y) {
    const b = { x: s.bx, y: s.by, vx: s.bvx, vy: s.bvy, age: s.mode === "home" ? s.age : 0, side: s.mode === "home" ? s.side : sideFor(s, x, y), span: s.mode === "home" ? s.span : len(s.bx - x, s.by - y) };
    const path = [[b.x, b.y]], hits = new Set();
    let worth = 0;
    for (let i = 0; i < 130; i++) {
      const got = flyHome(b, x, y, s.home);
      for (const e of s.foes) {
        if (hits.has(e.id) || len(b.x - e.x, b.y - e.y) >= R[e.kind] + BALL_R) continue;
        if (!s.hot && (e.kind === ARMOUR || e.kind === BOSS)) continue;
        hits.add(e.id);
        worth += e.kind === ARMOUR || e.kind === BOSS ? 2 : 1;
      }
      path.push([b.x, b.y]);
      if (got) break;
    }
    return { path, hits, worth, ticks: path.length, hot: s.hot };
  }
  /** Which side of the ship it comes in on: the way it is already leaning, or the way it was last swung. */
  function sideFor(s, x, y) {
    const dx = x - s.bx, dy = y - s.by;
    const lean = dx * s.bvy - dy * s.bvx;
    return Math.abs(lean) > 60 ? (lean > 0 ? 1 : -1) : -s.spin;
  }
  /** Where a throw let go now would really head: the ball's own way, turned a little if that cuts more. */
  function aim(s) {
    const a = Math.atan2(s.bvy, s.bvx), v = speedOf(s);
    let best = null, bestScore = -1;
    for (let i = 0; i <= 8; i++) {
      const o = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (s.lv.help / 4);
      const look = lookOut(s, Math.cos(a + o) * v, Math.sin(a + o) * v);
      const score = look.worth - (Math.abs(o) / s.lv.help) * 0.6;
      if (score > bestScore + 1e-9) { best = look; best.angle = a + o; bestScore = score; }
    }
    return best;
  }

  /* ---------------- A tick ---------------- */

  /** `inp`: { down, x, y }, the thumb and where it wants the ship. Changes `s` in place. */
  function step(s, inp) {
    if (s.ended) return s;
    s.tick++;
    const say = (k, x, y, n, vx, vy) => { s.events.push({ t: s.tick, k, x, y, n: n || 0, vx: vx || 0, vy: vy || 0 }); };
    if (s.events.length && s.events[0].t < s.tick - 120) s.events = s.events.filter((e) => e.t >= s.tick - 120);
    const wentDown = inp.down && !s.thumb, wentUp = !inp.down && s.thumb;
    s.thumb = inp.down;
    if (inp.down) { s.tx = clamp(inp.x, BOUNDS.x0, BOUNDS.x1); s.ty = clamp(inp.y, BOUNDS.y0, BOUNDS.y1); }

    // Let go: it flies the way it was travelling.
    if (wentUp && s.mode === "chain" && speedOf(s) >= THROW_MIN) {
      const v = speedOf(s), go = aim(s), a = go.angle;
      s.mode = "out"; s.age = 0; s.hot = v >= s.lv.full; s.thrown = v; s.throws++; s.cut = 0; s.outCut = 0; s.landed = false;
      s.from = { x: s.bx, y: s.by };
      s.bvx = Math.cos(a) * v * LAUNCH; s.bvy = Math.sin(a) * v * LAUNCH;
      s.decel = ((v * LAUNCH) ** 2) / (2 * reachOf(v));
      // The ship stops where it is: the thumb is off it.
      s.tx = clamp(s.sx, BOUNDS.x0, BOUNDS.x1); s.ty = clamp(s.sy, BOUNDS.y0, BOUNDS.y1);
      say("throw", s.bx, s.by, s.hot ? 3 : v >= 8 ? 2 : 1, s.bvx, s.bvy);
    } else if (wentUp && s.mode === "chain") {
      if (speedOf(s) > 1.5) say("slow", s.bx, s.by);
    } else if (s.mode === "out" && (s.call === "touch" ? wentDown : wentUp)) {
      s.side = sideFor(s, s.sx, s.sy); s.span = len(s.bx - s.sx, s.by - s.sy);
      s.mode = "home"; s.age = 0; s.outCut = s.cut;
      for (const e of s.foes) e.hit = 0;
      say("call", s.bx, s.by, 0);
    }

    // The ship flies straight at the thumb's target.
    let dx = s.tx - s.sx, dy = s.ty - s.sy, d = len(dx, dy);
    if (d > SHIP_MAX) { dx *= SHIP_MAX / d; dy *= SHIP_MAX / d; }
    // How hard the ship is turning, and which way: that is what winds the ball up (below).
    const bend = d > 0.5 ? (s.svx * dy - s.svy * dx) / Math.max(2, len(dx, dy)) : 0;
    s.svx = dx; s.svy = dy; s.sx += dx; s.sy += dy;
    if (s.inv > 0) s.inv--;
    if (s.mode !== "chain") s.away++;

    // The ball.
    if (s.mode === "chain") {
      s.bvx *= 0.9945; s.bvy *= 0.9945;
      s.bx += s.bvx; s.by += s.bvy;
      dx = s.bx - s.sx; dy = s.by - s.sy; d = Math.max(0.01, len(dx, dy));
      if (d > CHAIN) {
        s.bx = s.sx + (dx * CHAIN) / d; s.by = s.sy + (dy * CHAIN) / d;
        const out = ((s.bvx - s.svx) * dx + (s.bvy - s.svy) * dy) / d;
        if (out > 0) { s.bvx -= (out * dx) / d; s.bvy -= (out * dy) / d; }
      }
      // Today's ball only picks up speed from wide, well-timed circles. Any steady turn winds this one up in the turn's own direction.
      if (d > CHAIN * 0.6) { const wind = Math.abs(bend) < 0.12 ? 0 : (bend > 0 ? 1 : -1) * Math.min(1.4, 0.75 + Math.abs(bend)) * WIND; s.bvx -= (wind * dy) / d; s.bvy += (wind * dx) / d; }
      const v = speedOf(s);
      if (v > BALL_MAX) { s.bvx *= BALL_MAX / v; s.bvy *= BALL_MAX / v; }
      const round = dx * (s.bvy - s.svy) - dy * (s.bvx - s.svx);
      if (Math.abs(round) > 150) s.spin = round > 0 ? 1 : -1;
    } else {
      s.age++;
      const b = { x: s.bx, y: s.by, vx: s.bvx, vy: s.bvy, decel: s.decel, age: s.age - 1, side: s.side, span: s.span };
      let got = false;
      if (s.mode === "out") {
        flyOut(b);
        if (!s.landed && len(b.vx, b.vy) < 0.15) { s.landed = true; say("hang", b.x, b.y); }
      } else got = flyHome(b, s.sx, s.sy, s.home);
      s.bx = b.x; s.by = b.y; s.bvx = b.vx; s.bvy = b.vy;
      if (got) {
        s.mode = "chain";
        const v = speedOf(s), keep = Math.min(v, 14) / Math.max(1, v);
        s.bvx *= keep; s.bvy *= keep;
        say("catch", s.bx, s.by, s.cut);
        if (s.cut > s.best) s.best = s.cut;
      }
    }

    waves(s, say);
    foes(s, say);

    if (!s.ended && s.tick >= RUN) { s.ended = 3; say("lost", s.sx, s.sy, 0); }
    return s;
  }

  /** What a wave's speed is worth: 10 at its par or sooner, nothing by the time the next one comes. */
  const TOP = [10, 12, 12, 12, 12, 12];
  const PAR = [3, 5, 5, 6, 6, 6.5], LATE = 12.5;
  const wavePoints = (w, ticks) => Math.round(TOP[w] * clamp((LATE - ticks / 60) / (LATE - PAR[w]), 0, 1));

  function waves(s, say) {
    const plan = s.plan.waves;
    const left = s.foes.some((e) => e.kind !== MINE) || s.forms.some((f) => !f.come) || (s.loners && s.loners.length);
    if (s.wave < 0 || !left || (s.waveTick > LATE * 60 && s.wave < WAVES - 1)) {
      if (s.wave >= 0 && !left) {
        const pts = wavePoints(s.wave, s.waveTick);
        // A wave left to pile up on the next has already lost its own points.
        s.speedPts[s.wave] = pts;
        say("clear", s.sx, s.sy, pts);
      }
      if (s.wave === WAVES - 1) { s.ended = 1; say("win", s.bx, s.by); return; }
      s.wave++; s.waveTick = 0;
      s.forms = s.forms.filter((f) => f.count > 0).concat(plan[s.wave].forms.map((f) => ({ ...f, come: false, t: 0, count: 0, x: 0, y: 0, a: f.angle })));
      s.loners = (s.loners || []).concat(plan[s.wave].loners);
      say("wave", 0, 0, s.wave + 1);
    }
    s.waveTick++;
    for (const f of s.forms) {
      if (f.come || s.waveTick < f.at) continue;
      f.come = true;
      // Its dealt place, moved off the ship if they would land on it, and in from the side that is nearest and clear.
      const wide = f.kind === "boss" ? 150 : 120;
      const gap = len(f.cx - s.sx, f.cy - s.sy), need = wide + 65;
      if (gap < need && !f.stay) {
        const lowSide = s.sy > H / 2;
        f.cy = clamp(s.sy + (lowSide ? -need : need), 130, H - 110);
      }
      const ways = [[0, -1, f.cy], [0, 1, H - f.cy], [-1, 0, f.cx], [1, 0, W - f.cx]].map(([x, y, d]) => ({ x, y, d: d + (x * (s.sx - f.cx) + y * (s.sy - f.cy) > 60 ? 500 : 0) }));
      ways.sort((p, q) => p.d - q.d);
      f.x = f.cx + ways[0].x * (ways[0].d % 500 + wide); f.y = f.cy + ways[0].y * (ways[0].d % 500 + wide);
      f.count = f.spots.filter((p) => p.kind !== MINE).length;
      f.full = f.count;
      const c = Math.cos(f.a), n = Math.sin(f.a);
      for (const p of f.spots) s.foes.push({ id: s.nextId++, kind: p.kind, x: f.x + p.x * c - p.y * n, y: f.y + p.x * n + p.y * c, vx: 0, vy: 0, hp: p.kind === BOSS ? s.lv.bossHp : 1, hit: 0, form: f, ox: p.x, oy: p.y, clock: 0, fx: 0, fy: 1 });
    }
    s.loners = (s.loners || []).filter((q) => {
      if (s.waveTick < q.at) return true;
      s.foes.push({ id: s.nextId++, kind: CHARGER, x: q.x, y: q.y, vx: 0, vy: 0, hp: 1, hit: 0, form: null, ox: 0, oy: 0, clock: 0, fx: 0, fy: 1 });
      return false;
    });
    for (const f of s.forms) {
      if (!f.come) continue;
      f.t++;
      if (f.t < 62) { f.x += (f.cx - f.x) * 0.085; f.y += (f.cy - f.y) * 0.085; }
      else {
        // It comes on slowly, quicker the longer it is left and when only two or three are left of it.
        const few = f.kind !== "boss" && f.count <= 3 ? 0.5 + s.lv.creep : 0;
        const pace = s.lv.creep + few + Math.max(0, f.t - s.lv.hold) * 0.004;
        const dx = s.sx - f.x, dy = s.sy - f.y, d = Math.max(1, len(dx, dy)), go = Math.min(f.kind === "boss" ? 0.7 : 1.9, pace);
        if (f.shy > 0) { f.shy--; f.x -= (dx / d) * 2.2; f.y -= (dy / d) * 2.2; }
        else { f.x += (dx / d) * go; f.y += (dy / d) * go; }
        f.x = clamp(f.x, 50, W - 50); f.y = clamp(f.y, 90, H - 60);
      }
      f.a += f.spin;
      // The ranks close up over their losses, so what is left is always something to cut.
      if (f.gap > 0 && --f.gap === 0 && f.kind !== "boss") {
        const own = s.foes.filter((e) => e.form === f && e.kind !== MINE);
        const c = Math.cos(f.a), n = Math.sin(f.a);
        let mx = 0, my = 0;
        for (const e of own) { mx += e.x / own.length; my += e.y / own.length; }
        f.x = mx; f.y = my;
        const kind = own.length <= 3 ? "line" : f.kind;
        const free = shape(kind, own.length);
        for (const e of own) {
          const lx = (e.x - mx) * c + (e.y - my) * n, ly = (e.y - my) * c - (e.x - mx) * n;
          let k = 0;
          free.forEach((p, i) => { if (len(p[0] - lx, p[1] - ly) < len(free[k][0] - lx, free[k][1] - ly)) k = i; });
          const [p] = free.splice(k, 1);
          e.ox = p[0] * 1.04; e.oy = p[1] * 1.04;
        }
        for (const e of s.foes) if (e.form === f && e.kind === MINE) { const lx = e.x - mx, ly = e.y - my; e.ox = lx * c + ly * n; e.oy = ly * c - lx * n; }
      }
    }
  }

  function foes(s, say) {
    const lv = s.lv, dead = new Set();
    const hurt = (why) => {
      if (s.inv || s.ended) return;
      s.shields--; s.inv = 100; s.cause = why;
      say("hurt", s.sx, s.sy, why);
      if (s.shields <= 0) { s.ended = 2; say("lost", s.sx, s.sy, why); }
    };
    const wreck = (e) => {
      if (dead.has(e.id)) return;
      dead.add(e.id);
      const away = s.mode !== "chain";
      if (e.kind !== MINE) {
        s.killed++;
        // Broken on the chain, a ship knocks its formation back: room to wind up again.
        if (!away && e.form) e.form.shy = Math.max(e.form.shy || 0, 20);
        if (e.form) { e.form.count--; e.form.gap = 45; }
        if (away) {
          s.cut++;
          if (s.cut === CUT) { s.cuts++; say("cut", e.x, e.y, s.cuts); }
        } else s.onChain++;
      }
      say("kill", e.x, e.y, e.kind, s.bvx, s.bvy);
      if (e.kind === MINE) {
        say("blast", e.x, e.y);
        for (const q of s.foes) {
          if (dead.has(q.id) || len(q.x - e.x, q.y - e.y) >= BLAST) continue;
          if (q.kind === BOSS) bossHit(q); else wreck(q);
        }
        if (len(s.sx - e.x, s.sy - e.y) < BLAST_SHIP) hurt(MINE);
      }
    };
    const bossHit = (e) => { e.hp--; e.hit = 24; say("bossHit", e.x, e.y, e.hp, s.bvx, s.bvy); if (e.hp <= 0) wreck(e); };

    for (const e of s.foes) {
      if (dead.has(e.id)) continue;
      const r = R[e.kind];
      if (e.hit > 0) e.hit--;
      const ax = s.sx - e.x, ay = s.sy - e.y, ad = Math.max(1, len(ax, ay));
      const wasX = e.x, wasY = e.y;
      if (e.kind === CHARGER) {
        const c = ++e.clock % CHARGE.cycle;
        if (c < CHARGE.go) {
          e.vx = (clamp(e.x, 40, W - 40) - e.x) / 20; e.vy = (clamp(e.y, 60, H - 50) - e.y) / 20;
          if (c > CHARGE.aim && c < CHARGE.lock) { e.fx = ax / ad; e.fy = ay / ad; }
        } else {
          if (c === CHARGE.go) { e.vx = e.fx * 7.6; e.vy = e.fy * 7.6; }
          if (c > CHARGE.brake) { e.vx *= 0.9; e.vy *= 0.9; }
        }
        e.x += e.vx; e.y += e.vy;
      } else {
        const f = e.form, c = Math.cos(f.a), n = Math.sin(f.a);
        const wx = f.x + e.ox * c - e.oy * n, wy = f.y + e.ox * n + e.oy * c;
        // Near a side the formation folds against it, so nobody is ever out of reach.
        e.vx = (f.t < 62 ? wx : clamp(wx, r + 4, W - r - 4)) - e.x; e.vy = (f.t < 62 ? wy : clamp(wy, r + 30, H - r - 4)) - e.y;
        const v = len(e.vx, e.vy), top = f.t < 62 ? 60 : 3.4;
        if (v > top) { e.vx *= top / v; e.vy *= top / v; }
        e.x += e.vx; e.y += e.vy;
      }
      e.mx = e.x - wasX; e.my = e.y - wasY;

      // The ball on it.
      const cx = s.bx - e.x, cy = s.by - e.y, cd = Math.max(0.01, len(cx, cy)), reach = r + BALL_R;
      if (cd < reach && !e.hit) {
        const v = speedOf(s), heavy = e.kind === ARMOUR || e.kind === BOSS;
        const bounce = () => {
          const into = (s.bvx * cx + s.bvy * cy) / cd;
          if (into < 0) { s.bvx -= (1.5 * into * cx) / cd; s.bvy -= (1.5 * into * cy) / cd; }
          s.bx = e.x + (cx * (reach + 0.5)) / cd; s.by = e.y + (cy * (reach + 0.5)) / cd;
          if (into < -2) say("clang", s.bx - (cx * BALL_R) / cd, s.by - (cy * BALL_R) / cd, e.kind);
        };
        if (s.mode === "chain") {
          // On its chain every ship it breaks takes the speed out of it: that is what makes circling the slow way.
          if (e.kind === MINE ? v > 1.5 : v >= (heavy ? lv.full : KILL)) {
            if (e.kind === BOSS) { bossHit(e); bounce(); s.bvx *= 0.35; s.bvy *= 0.35; }
            else { const k = heavy ? 0.08 : 0.15; s.bvx *= k; s.bvy *= k; wreck(e); }
          } else if (e.kind !== MINE) bounce();
        } else if (s.mode === "out") {
          const keep = passes(s.hot, e.kind);
          if (s.landed) { if (!heavy) wreck(e); }
          else if (!keep) { bounce(); s.bvx *= 0.25; s.bvy *= 0.25; s.decel = 0.3; e.hit = 20; }
          else if (e.kind === BOSS) bossHit(e);
          else {
            s.bvx *= keep; s.bvy *= keep;
            wreck(e);
            if (!s.hot) { const b = { vx: s.bvx, vy: s.bvy }; drain(b); s.bvx = b.vx; s.bvy = b.vy; }
          }
        } else if (heavy && !s.hot) {
          // A cool ball glances off armour on the way home and keeps coming.
          e.hit = 30; say("clang", s.bx, s.by, e.kind); s.bvx *= 0.55; s.bvy *= 0.55;
        } else if (e.kind === BOSS) bossHit(e);
        else { s.bvx *= 0.96; s.bvy *= 0.96; wreck(e); }
      }
      // It on the ship.
      if (!dead.has(e.id) && !(e.form && e.form.t < 45) && len(s.sx - e.x, s.sy - e.y) < r + HURT_R) {
        if (e.kind === MINE) wreck(e);
        else { hurt(e.kind); if (e.form) e.form.shy = 34; }
      }
    }
    if (dead.size) s.foes = s.foes.filter((e) => !dead.has(e.id));
  }

  /* ---------------- The score: 70 + 70 + 40 + 20 ---------------- */

  function score(s) {
    const wrecked = Math.floor((70 * s.killed) / s.plan.total);
    let speed = 0;
    for (let i = 0; i < WAVES; i++) speed += s.speedPts[i] || 0;
    const cuts = 5 * Math.min(CUTS, s.cuts);
    const shields = s.ended === 1 ? Math.round(20 * Math.min(1, s.shields / (s.lv.shields - 1))) : 0;
    return { wrecked, speed, cuts, shields, total: Math.max(s.throws || s.killed ? 1 : 0, wrecked + speed + cuts + shields) };
  }

  const api = { W, H, SHIP_R, BALL_R, CHAIN, RUN, WAVES, TOP, BLAST, BLAST_SHIP, DRONE, ARMOUR, CHARGER, MINE, BOSS, R, CHARGE, THROW_MIN, CUT, CUTS, BOUNDS, LEVELS, WAYS, PAR, deal, start, step, score, aim, lookOut, lookHome, speedOf, reachOf, clamp, rng };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FlailSim = api;
})(typeof window !== "undefined" ? window : globalThis);
