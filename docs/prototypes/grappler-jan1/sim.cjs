/**
 * Grappler prototype: the rules. The page and the made-up players run this same file. Rough prototype, not app code: it uses decimals,
 * where a real build is whole numbers on its own stamp.
 *
 * One thumb: `down` (held or not) and `pull` (-1 rope let right out, 0 as caught, 1 pulled right in).
 *   feet on something (trunk, branch, ground): a press springs off it
 *   in the air: a press throws the rope to the lit ring, and holding on hangs from it
 *   lifting lets go, with exactly the speed he had
 *
 * Distances are world units: 640 across the screen, the Captain 128 tall. One step is 1/60 s.
 */
(function (root) {
  const G = 0.48; // the first swing's 0.3 px, in these units
  const REACH = 365, MIN_ROPE = 68, VMAX = 23, MAX_FALL = 19;
  const K = {
    in: 0.28, out: 0.2, reel: 0.027, // how far the rope pulls in and lets out, and how much of it a tick
    ahead: 0.45, // a ring lights only while it is well ahead of him (about 25 degrees), so every catch is a real swing
    keep: 0.6, // share of the speed across the swing that a catch saves (the first swing lost all of it)
    easy: 9.2, fade: 0.05, // above an easy pace, speed fades a little each tick, so it has to be made again
    high: 13, low: 8.3, // that easy pace in the clear air of the canopy, and down in the undergrowth
    wheel: 0.42, // a wheel takes up more rope than a vine does
  };
  const BODY = 30, FOOT = 64;
  const WATER = 1150, CLOCK = 90 * 60;
  const PLANT = 16, MAX_TURNS = 3;
  const WIND = 0.9, SPIN = [0, 0.19, 0.22, 0.25], FLING = [0, 29, 39, 48]; // each turn round a wheel: shorter rope, quicker spin, longer fling
  const RUN = { floor: 6.8, branch: 7 }, SOFT = { floor: 0.022, branch: 0.005 };
  const VINE = 0, WHEEL = 1, SLIDE = 2;
  const COURSE = 46600, BUCKET = 400;
  // Own sums for the curves, so that every browser gets the same answer and a recorded run replays exactly.
  const PI = 3.141592653589793, TAU = PI * 2, HALF = PI / 2;
  function sin(a) { a -= TAU * Math.floor((a + PI) / TAU); if (a > HALF) a = PI - a; else if (a < -HALF) a = -PI - a; const q = a * a; return a * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - q / 110))))); }
  const cos = (a) => sin(a + HALF);
  const length = (x, y) => Math.sqrt(x * x + y * y);
  function atan(t) { if (t > 1) return HALF - atan(1 / t); if (t < -1) return -HALF - atan(1 / t); const h = t / (1 + Math.sqrt(1 + t * t)), q = h * h; return 2 * h * (1 - q * (1 / 3 - q * (1 / 5 - q * (1 / 7 - q * (1 / 9 - q / 11))))); }
  const atan2 = (y, x) => (x > 0 ? atan(y / x) : x < 0 ? (y >= 0 ? PI : -PI) + atan(y / x) : y > 0 ? HALF : y < 0 ? -HALF : 0);
  const power = (r, p) => { const e = r - 1; return 1 + p * e * (1 + ((p - 1) * e) / 2 * (1 + ((p - 2) * e) / 3)); }; // for r close to 1
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ------------------------------------------------------------------ the course, all of it from one seed */
  function rng(seed) { let a = (seed ^ 0x9e3779b9) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function course(seed, far = COURSE) {
    const r = rng(seed), R = (a, b) => a + r() * (b - a), I = (a, b) => Math.floor(R(a, b + 1));
    const c = { seed, length: far, rings: [], plats: [], trunks: [], solids: [], marks: [] };
    const ring = (x, y, kind = VINE, tier = "mid", amp = 0) => c.rings.push({ x, y, kind, tier, amp, ph: R(0, 6.28), sp: R(0.018, 0.026) });
    const plat = (x0, x1, y, kind) => c.plats.push({ x0, x1, y, kind });
    plat(-400, 330, 760, "branch");
    // The middle: figures in a fresh order, no two the same in a row, each with its own gaps and heights.
    let x = 300, y = 540, last = "";
    const next = (a, b, lo = 480, hi = 610, step = 75) => { x += R(a, b); y = clamp(y + R(-step, step), lo, hi); };
    const figures = {
      vines() { for (let n = I(2, 4); n > 0; n--) { next(190, 275); ring(x, y); } },
      climb() { for (let n = 3; n > 0; n--) { x += R(185, 235); y = clamp(y - R(40, 75), 400, 640); ring(x, y); } },
      drop() { y = R(430, 480); for (let n = 3; n > 0; n--) { x += R(215, 285); y = clamp(y + R(35, 70), 430, 650); ring(x, y); } },
      long() { next(330, 400, 470, 560); ring(x, y); next(200, 250); ring(x, y); },
      slide() { for (let n = 2; n > 0; n--) { next(235, 285); ring(x, y, SLIDE, "mid", R(45, 75)); } },
      trunk() {
        x += R(255, 315); const top = y + R(-10, 90); c.trunks.push({ x, y0: top, y1: top + R(230, 290) });
        if (r() < 0.45) { x += R(300, 370); const t2 = clamp(top + R(-150, 40), 430, 690); c.trunks.push({ x, y0: t2, y1: t2 + R(230, 290) }); }
        next(290, 360, 470, 590); ring(x, y);
      },
      branch() {
        const len = R(250, 560), top = R(745, 850), x0 = x + R(200, 270); plat(x0, x0 + len, top, "branch"); c.marks.push([x0 - 120, x0 + len + 120]);
        x = x0 + len; next(215, 290, 490, 600); ring(x, y);
        if (r() < 0.35) { const b0 = x + R(210, 270), l2 = R(200, 320); plat(b0, b0 + l2, R(720, 840), "branch"); c.marks.push([b0 - 120, b0 + l2 + 120]); x = b0 + l2; next(215, 290); ring(x, y); }
      },
      gate() {
        x += R(235, 290); const mid = [R(430, 480), R(560, 610), R(680, 730)][I(0, 2)], half = R(84, 100), w = R(54, 78);
        c.solids.push({ x0: x, x1: x + w, y0: mid - half - R(170, 230), y1: mid - half, kind: "hang" }, { x0: x, x1: x + w, y0: mid + half, y1: Math.min(865, mid + half + R(90, 150)), kind: "root" });
        c.marks.push([x - 150, x + w + 150]); x += w; next(165, 235, 500, 600); ring(x, y);
      },
      wheel() { next(215, 255, 520, 590); ring(x, y, WHEEL); c.wheels = (c.wheels || 0) + 1; c.lastWheel = x; next(250, 310, 520, 600); ring(x, y); },
    };
    const bag = ["vines", "vines", "climb", "drop", "long", "slide", "trunk", "trunk", "trunk", "branch", "branch", "gate", "gate", "gate"];
    next(190, 230); ring(x, y); next(190, 240); ring(x, y);
    let wheelAt = R(2200, 3600), deck = [];
    while (x < far - 900) {
      if (x > wheelAt) { // a wheel, then clear air to be flung through
        figures.wheel(); wheelAt = x + R(3000, 4800); last = "wheel"; for (const f of r() < 0.5 ? ["vines", "drop"] : ["drop", "vines"]) figures[f](); last = "vines"; continue; }
      if (!deck.length) { deck = bag.slice(); for (let i = deck.length - 1; i > 0; i--) { const j = I(0, i); [deck[i], deck[j]] = [deck[j], deck[i]]; } }
      let k = deck.findIndex((f) => f !== last); if (k < 0) k = 0;
      last = deck.splice(k, 1)[0]; figures[last]();
    }
    while (x < far - 260) { next(190, 250); ring(x, y); }
    // The canopy: runs of few rings with clearings between, and a ring half way up to climb by.
    const way = []; // where the way up stands
    for (let cx = R(900, 1700); cx < far - 800;) {
      way.push(cx - R(230, 290));
      let cy = R(205, 235), up = 0;
      for (let n = I(7, 11); n > 0 && cx < far - 200; n--) { if (up > 2 && up % 4 === 3) way.push(cx - R(230, 290)); ring(cx, cy, r() < 0.14 ? SLIDE : VINE, "top", 55); cx += R(285, 385); cy = clamp(cy + (up++ ? R(-60, 60) : R(-70, -20)), 80, 200); }
      cx += R(300, 600);
    }
    for (const wx of way) { ring(wx, R(320, 360), VINE, "up"); ring(wx - R(230, 290), R(400, 440), VINE, "up"); }
    // The forest floor and river bank: long banks, gaps a jump can cross, fallen trunks, and low rings to climb by.
    for (let fx = -500; fx < far + 900;) {
      let len = R(420, 980); const top = 1045 + R(-14, 14);
      for (const b of c.solids) if (b.kind === "root" && b.x0 > fx && b.x0 - 320 < fx + len && b.x1 + 160 > fx + len) len = b.x1 + 200 - fx; // no jump under a low root
      plat(fx, fx + len, top, "floor");
      const lx = fx + R(0.35, 0.6) * len; if (len > 620 && r() < 0.6 && !c.solids.some((b) => b.kind === "root" && Math.abs(b.x0 - lx) < 300)) { c.solids.push({ x0: lx, x1: lx + 62, y0: top - 52, y1: top, kind: "log" }); }
      fx += len + R(105, 165);
    }
    for (let lx = R(500, 900); lx < far - 400; lx += R(430, 740)) if (!c.marks.some(([a, b]) => lx > a && lx < b) && !c.trunks.some((t) => Math.abs(t.x - lx) < 130)) ring(lx, R(730, 765), VINE, "low");
    c.rings.sort((a, b) => a.x - b.x);
    c.rings.forEach((q, i) => (q.i = i)); c.plats.forEach((q, i) => (q.i = i)); c.trunks.forEach((q, i) => (q.i = i));
    c.finish = far;
    return strips(c);
  }
  /** The same course with some rings taken down (to measure what a level is worth). */
  const without = (c, drop) => strips({ ...c, rings: c.rings.filter((q) => !drop(q)).map((q, i) => ({ ...q, i })) });
  /** Everything near a place, looked up by 400 unit strips. */
  function strips(c) {
    c.strips = [];
    for (let i = 0; i <= Math.ceil((c.length + 1600) / BUCKET); i++) {
      const a = i * BUCKET - 500, b = a + BUCKET + 1000;
      c.strips.push({ rings: c.rings.filter((q) => q.x > a - 80 && q.x < b + 80), plats: c.plats.filter((q) => q.x1 > a && q.x0 < b), trunks: c.trunks.filter((q) => q.x > a && q.x < b), solids: c.solids.filter((q) => q.x1 > a && q.x0 < b) });
    }
    return c;
  }
  const strip = (c, x) => c.strips[clamp(Math.floor(x / BUCKET), 0, c.strips.length - 1)];
  const ringX = (q, t) => (q.kind === SLIDE ? q.x + q.amp * sin(q.ph + t * q.sp) : q.x);

  /* ------------------------------------------------------------------ the state */
  const AIR = 0, ROPE = 1, RUNNING = 2, PLANTED = 3, HELD = 4, DONE = 5;
  function start(c, opt = {}) {
    return { c, tick: 0, limit: opt.limit || CLOCK, x: 60, y: 760 - FOOT, vx: 0, vy: 0, mode: RUNNING, on: 0, down: false, pull: 0,
      ring: -1, ax: 0, ay: 0, len: 0, base: 0, clear: 0, th: 0, om: 0, turns: 0, top: 0, caughtV: 0, pullV: 0, was: -1, since: 0, reach: false, coyote: 0, edgeVx: 0, buffer: 0, plant: 0, trunk: -1, skip: -1, flung: 0, bonk: 0,
      falls: 0, wait: 0, bird: false, bx: 0, by: 0, birdRest: 0, finished: 0, quiet: !!opt.quiet, events: [],
      n: { catches: 0, pulls: 0, kicks: 0, leaps: 0, turns: 0, flings: 0, slips: 0, bonks: 0, bird: 0, top: 0, mid: 0, low: 0 } };
  }
  function copy(s) {
    const q = Object.assign({}, s); q.quiet = true; q.events = NONE; q.n = SINK; return q;
  }
  const NONE = [], SINK = { catches: 0, pulls: 0, kicks: 0, leaps: 0, turns: 0, flings: 0, slips: 0, bonks: 0, bird: 0, top: 0, mid: 0, low: 0 };
  const say = (s, k, v = 0) => { if (!s.quiet) s.events.push({ t: s.tick, k, v, x: s.x, y: s.y }); };
  const speed = (s) => (s.mode === ROPE ? Math.abs(s.len * s.om) : length(s.vx, s.vy));

  const RANK = { top: 3, up: 2, mid: 1, low: 0 };
  /** The lit ring: the highest level in reach, then the nearest one ahead. */
  function target(s, x = s.x, y = s.y) {
    const list = strip(s.c, x).rings; let best = null, score = -1e9;
    for (let i = 0; i < list.length; i++) {
      const q = list[i]; if (q.i === s.was) continue;
      const dx = ringX(q, s.tick) - x; if (dx < 12 || dx > REACH) continue;
      const dy = q.y - y; if (dy > -MIN_ROPE) continue;
      if (dx < K.ahead * -dy) continue; const d = dx * dx + dy * dy; if (d > REACH * REACH) continue;
      const v = RANK[q.tier] * 1e6 - d; if (v > score) { score = v; best = q; }
    }
    return best;
  }
  function grab(s, q) {
    const ax = ringX(q, s.tick), dx = s.x - ax, dy = s.y - q.y, len = Math.max(MIN_ROPE, length(dx, dy)), th = atan2(dx, dy);
    const v = length(s.vx, s.vy); let along = s.vx * cos(th) - s.vy * sin(th);
    if (along > 0) along += K.keep * (v - along);
    s.flung = 0; s.mode = ROPE; s.ring = q.i; s.ax = ax; s.ay = q.y; s.len = s.base = len; s.th = th; s.om = along / len; s.turns = 0; s.reach = false; s.buffer = 0; s.since = 0;
    s.caughtV = Math.abs(along); s.pullV = 0;
    // A rope too long for what is under it draws itself up, with no gain.
    let under = WATER - 40; const list = strip(s.c, ax).plats;
    for (let i = 0; i < list.length; i++) { const p = list[i]; if (p.kind === "floor" && p.x1 > ax - 220 && p.x0 < ax + 260 && p.y < under) under = p.y; }
    s.clear = under - FOOT - 6 - q.y;
    s.n.catches++; s.n[q.tier === "top" ? "top" : q.tier === "low" ? "low" : "mid"]++;
    say(s, "catch", v ? along / v : 0);
  }
  function letGo(s, why) {
    let v = s.len * s.om; if (s.turns > 0 && !why && s.om > 0) { v = FLING[s.turns]; s.flung = cos(s.th) > -0.2 ? s.turns : 0; if (s.flung && s.th > 0.95) s.th = 0.95; } // a touch late still flies on, not straight up
    s.vx = v * cos(s.th); s.vy = -v * sin(s.th);
    s.mode = AIR; s.was = s.ring; s.ring = -1; s.since = 0; s.reach = false;
    if (why) say(s, why, v); else { if (s.flung) { s.n.flings++; say(s, "fling", s.turns); } else say(s, "go", v); }
    s.turns = 0;
  }
  function kick(s, q) { s.mode = AIR; s.since = 0; s.vx = Math.min(VMAX, Math.max(7, s.edgeVx * 0.92) + 2.6 * q); s.vy = -(7.2 + 3.8 * q) + Math.min(0, s.vy * 0.25); s.skip = s.trunk; s.was = -1; s.buffer = 0; s.n.kicks++; say(s, "kick", q); }
  function leap(s, edge) { s.mode = AIR; s.since = 0; s.was = -1; s.coyote = 0; s.vx = edge ? Math.min(VMAX, s.vx + 2.4) : s.vx; s.vy = edge ? -11.6 : -9.6; if (edge) s.n.leaps++; say(s, edge ? "leap" : "hop"); }
  function bonk(s) { if (!s.bonk) { s.n.bonks++; say(s, "bonk"); } s.bonk = 30; }
  function fall(s) {
    let p = null; for (const q of strip(s.c, s.x).plats) if (q.kind === "floor" && q.x0 + 60 < s.x && (!p || q.x0 > p.x0)) p = q;
    if (!p) for (const q of s.c.plats) if (q.kind === "floor" && q.x0 + 60 < s.x && (!p || q.x0 > p.x0)) p = q;
    s.wait = Math.min(90, 30 + 15 * s.falls); s.falls++; say(s, "splash", s.wait);
    s.mode = HELD; s.on = p.i; s.x = Math.max(p.x0 + 50, p.x1 - 320); for (const b of strip(s.c, s.x).solids) if (b.kind === "log" && b.x1 > s.x - 40 && b.x0 < p.x1 && b.x0 > p.x0) s.x = b.x1 + 40; s.y = p.y - FOOT; s.vx = s.vy = 0; s.ring = -1; s.was = -1; s.reach = false; s.coyote = 0;
  }
  /** Will he meet a trunk within a few ticks? Then an early tap waits for it. */
  function meeting(s, n) {
    if (s.vx <= 0) return false; const list = strip(s.c, s.x).trunks;
    for (let i = 0; i < list.length; i++) { const q = list[i]; if (q.i === s.skip) continue; const t = (q.x - 34 - s.x) / s.vx; if (t >= 0 && t <= n) { const y = s.y + s.vy * t + 0.5 * G * t * t; if (y > q.y0 - 24 && y < q.y1 + 24) return true; } }
    return false;
  }

  /** The pace the air lets him keep: open in the canopy, thick by the ground. */
  const easy = (y) => (y < 360 ? K.high : y < 480 ? K.high + ((K.easy - K.high) * (y - 360)) / 120 : y < 760 ? K.easy : y < 900 ? K.easy + ((K.low - K.easy) * (y - 760)) / 140 : K.low);

  /* ------------------------------------------------------------------ one tick */
  function step(s, input) {
    if (s.mode === DONE) return s;
    s.tick++; s.since++; if (s.bonk) s.bonk--;
    const press = input.down && !s.down, lift = !input.down && s.down; s.down = !!input.down; s.pull = clamp(input.pull || 0, -1, 1);
    if (lift) { s.reach = false; s.buffer = 0; }
    const oldX = s.x, feet = s.y + FOOT;
    if (s.mode === HELD) { if (--s.wait <= 0) { s.mode = RUNNING; say(s, "up"); } }
    else if (s.mode === ROPE) {
      if (lift) letGo(s);
      else swing(s);
    } else if (s.mode === PLANTED) {
      s.plant++; s.vy = s.vy * 0.86 + 0.16; s.y += s.vy;
      if (press) kick(s, s.plant <= 7 ? 1 : 1 - (s.plant - 7) / 14);
      else if (s.plant >= PLANT) { s.mode = AIR; s.since = 0; s.skip = s.trunk; s.vx = 2.6; s.vy = 1; s.n.slips++; say(s, "slip"); }
    } else if (s.mode === RUNNING) run(s, press);
    if (s.mode === AIR) {
      if (press && s.since > 1) {
        if (s.coyote > 0) leap(s, true); else if (meeting(s, 8)) s.buffer = 9; else s.reach = true;
      }
      if (s.coyote > 0) s.coyote--;
      if (s.buffer > 0) s.buffer--;
      // A thumb that stays down after a spring reaches for a ring as he rises.
      if (s.down && !s.reach && !s.buffer && s.since > 12) s.reach = true;
      if (s.reach) { const q = target(s); if (q) grab(s, q); }
      if (s.mode === AIR) fly(s, feet);
    }
    if (s.mode !== ROPE && s.mode !== HELD && s.y > WATER - 20) fall(s);
    if (!s.bird && s.x > s.c.finish * 0.58) { s.bird = true; s.bx = s.x - 1000; s.by = s.y - 200; say(s, "birdUp"); }
    if (s.bird) bird(s);
    if (s.x >= s.c.finish) { s.mode = DONE; s.finished = s.tick - (s.x - s.c.finish) / Math.max(1, s.x - oldX); say(s, "finish"); }
    else if (s.tick >= s.limit) { s.mode = DONE; say(s, "time"); }
    return s;
  }
  function swing(s) {
    const q = s.c.rings[s.ring];
    s.om -= (G / s.len) * sin(s.th);
    // The pump. All of a pull through the bottom turns into speed; one made early or late only shortens the rope.
    const want = Math.max(MIN_ROPE, s.base * (s.turns ? 0.62 : s.pull > 0 ? 1 - (q.kind === WHEEL ? K.wheel : K.in) * s.pull : 1 - K.out * s.pull));
    if (Math.abs(want - s.len) > 0.5) {
      const old = s.len, next = clamp(want, old * (1 - K.reel), old * (1 + K.reel)), before = Math.abs(s.om * old);
      const gain = next < old ? pumpAt(s.th) : 1; s.len = next; s.om *= power(old / next, 1 + gain);
      if (next < old) { if (!s.pullV) { s.pullV = before; s.n.pulls++; say(s, "pull", s.th); } }
    }
    if (s.len > s.clear && s.clear > MIN_ROPE) { const next = Math.max(s.clear, s.len * 0.972); s.om *= s.len / next; s.base *= next / s.len; s.len = next; }
    const v = Math.abs(s.om * s.len), e = easy(s.y); if (v > e && q.kind !== WHEEL) s.om *= 1 - (K.fade * (v - e)) / v;
    const top = s.turns ? SPIN[s.turns] * 1.1 : VMAX / s.len; s.om = clamp(s.om, -top, top);
    // Hanging nearly still, his legs get him going again.
    if (Math.abs(s.th) < 0.9 && Math.abs(s.om * s.len) < 3.5) s.om += (s.om < 0 ? -0.035 : 0.035) / s.len;
    const was = s.th; s.th += s.om;
    if (q.kind === WHEEL) {
      // Over the top: he keeps the rope tight only if he is fast enough; then it winds round the ring and the spin quickens.
      const c = cos(s.th);
      if (c < 0 && s.len * s.om * s.om + 0.92 * G * c < 0) { place(s); letGo(s, "slack"); s.vx *= 0.5; s.reach = false; return; }
      if (was < PI && s.th >= PI) {
        s.th -= 2 * PI; s.turns++; s.n.turns++; say(s, "turn", s.turns);
        if (s.turns > MAX_TURNS) { place(s); letGo(s, "tight"); s.vx *= 0.2; s.vy = 0; return; }
        s.base *= WIND; s.len = Math.max(MIN_ROPE, s.len * WIND); s.om = SPIN[s.turns];
      } else if (was > -PI && s.th <= -PI) s.th += 2 * PI;
    } else if (Math.abs(s.th) > 1.78) { s.th = Math.sign(s.th) * 1.78; s.om *= -0.2; say(s, "leaves"); }
    const px = s.x, py = s.y; place(s);
    const list = strip(s.c, s.x).solids;
    for (let i = 0; i < list.length; i++) { const b = list[i]; if (touch(s, b)) { s.th = was; s.om *= -0.25; s.x = px; s.y = py; bonk(s); letGo(s, "knocked"); return; } }
    s.vx = s.x - px; s.vy = s.y - py;
  }
  /** What a pull gives at this point of the swing: 1.25 at the bottom, 1 at 20 degrees, nothing by 42. */
  const pumpAt = (th) => (Math.abs(th) > 2.4 ? 0.4 : clamp(1.25 - 2.3 * th * th, 0, 1.25));
  function place(s) { s.x = s.ax + s.len * sin(s.th); s.y = s.ay + s.len * cos(s.th); }
  function touch(s, b) { const nx = clamp(s.x, b.x0, b.x1), ny = clamp(s.y, b.y0, b.y1), dx = s.x - nx, dy = s.y - ny; return dx * dx + dy * dy < BODY * BODY; }
  function run(s, press) {
    const p = s.c.plats[s.on], base = RUN[p.kind];
    if (s.vx > base) s.vx -= (s.vx - base) * SOFT[p.kind]; else s.vx = Math.min(base, s.vx + 0.16);
    if (press) { leap(s, p.x1 - s.x < s.vx * 8); return; }
    s.x += s.vx; s.y = p.y - FOOT; s.vy = 0;
    if (p.kind === "floor") for (const b of strip(s.c, s.x).solids) if (b.kind === "log" && s.x + BODY > b.x0 && s.x < b.x1 && Math.abs(b.y1 - p.y) < 1) { s.x = b.x0 - BODY; say(s, "trip"); s.n.bonks++; s.mode = AIR; s.since = 0; s.vx = 3.4; s.vy = -10.5; s.was = -1; return; }
    if (s.x > p.x1 + 6) { s.mode = AIR; s.since = 2; s.coyote = 6; s.was = -1; s.vy = 0; }
  }
  function fly(s, feet) {
    s.vy = Math.min(MAX_FALL, s.vy + G); const e = easy(s.y); if (s.vx > e && !s.flung) s.vx -= K.fade * (s.vx - e); const px = s.x; s.x += s.vx; s.y += s.vy;
    const here = strip(s.c, s.x);
    if (s.y < -420) { s.y = -420; s.vy = Math.max(0, s.vy); }
    if (s.vx > 0) for (let i = 0; i < here.trunks.length; i++) {
      const q = here.trunks[i], face = q.x - 34;
      if (q.i === s.skip || px > face + 1 || s.x < face || s.y < q.y0 - 24 || s.y > q.y1 + 24) continue;
      s.x = face; s.trunk = q.i; s.edgeVx = s.vx; s.plant = 0; s.flung = 0;
      if (s.buffer > 0) { kick(s, 1); return; }
      // Thumb up, feet first. Thumb still down, his hands are out and he hits it with them.
      if (!s.down) { s.mode = PLANTED; s.vx = 0; s.vy *= 0.5; say(s, "plant"); } else { s.skip = q.i; s.vx = 2.2; s.vy = Math.max(0, s.vy * 0.3); bonk(s); }
      return;
    }
    for (let i = 0; i < here.solids.length; i++) {
      const b = here.solids[i]; if (!touch(s, b)) continue;
      const nx = clamp(s.x, b.x0, b.x1), ny = clamp(s.y, b.y0, b.y1); let dx = s.x - nx, dy = s.y - ny, d = length(dx, dy);
      if (d < 0.01) { dx = -1; dy = 0; d = 1; }
      dx /= d; dy /= d;
      if (dy < -0.3) { s.y = ny + dy * (BODY + 1); s.vy = -6; s.vx = Math.max(s.vx * (b.kind === "log" ? 1 : 0.6), 3); if (b.kind === "log") say(s, "trip"); else bonk(s); return; } // off the top of anything, and onward
      s.x = nx + dx * (BODY + 0.5); s.y = ny + dy * (BODY + 0.5);
      const into = s.vx * dx + s.vy * dy; if (into < 0) { s.vx -= 1.25 * into * dx; s.vy -= 1.25 * into * dy; if (into < -4) { bonk(s); s.vx *= 0.6; } }
    }
    if (s.vy >= 0) for (let i = 0; i < here.plats.length; i++) {
      const p = here.plats[i]; if (s.x < p.x0 - 18 || s.x > p.x1 + 10 || feet > p.y + 1 || s.y + FOOT < p.y) continue;
      s.mode = RUNNING; s.on = p.i; s.y = p.y - FOOT; s.coyote = 0; s.reach = false; s.buffer = 0; s.flung = 0; say(s, "land", s.vy);
      s.vx = Math.max(1, s.vx) * (s.down ? 0.7 : 1); s.vy = 0; s.was = -1; return;
    }
  }
  /** The pterodactyl keeps its own steady pace. It cannot come down to the forest floor. */
  function bird(s) {
    if (s.birdRest > 0) { s.birdRest--; s.bx -= 2; s.by -= 1; return; }
    s.bx += 6.3; s.by += clamp((Math.min(s.y, 800) - 10 - s.by) * 0.05, -5, 5);
    if (s.mode !== HELD && s.mode !== DONE && Math.abs(s.bx - s.x) < 62 && Math.abs(s.by - s.y) < 62) {
      if (s.mode === ROPE) { s.was = -1; s.ring = -1; }
      s.mode = AIR; s.since = 0; s.reach = false; s.vx = 0; s.vy = 2; s.birdRest = 200; s.n.bird++; say(s, "caught");
    } else if (s.bx > s.x + 200) s.bx -= 8;
  }

  const score = (s, best) => (s.finished ? 150 + Math.round(50 * clamp((CLOCK - s.finished) / (CLOCK - best), 0, 1)) : Math.floor(149 * clamp(s.x / s.c.finish, 0, 1)));
  const api = { K, pumpAt, without, G, REACH, VMAX, FOOT, BODY, WATER, CLOCK, PLANT, MAX_TURNS, COURSE, VINE, WHEEL, SLIDE, AIR, ROPE, RUNNING, PLANTED, HELD, DONE, clamp, rng, course, strip, ringX, start, copy, step, target, speed, score, meeting };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.GrapplerSim = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
