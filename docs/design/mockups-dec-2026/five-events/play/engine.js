// The five controls as small fixed-step games, 60 steps a second. A rough test of feel, not the app's engine: it uses plain
// decimals. Each game takes one thumb: { d: down, p: pressed this step, r: let go this step, x, y } in a 390-wide space.
(function (root) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, S = 60;
  const rng = (n) => { let s = n >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const pts = (v) => clamp(Math.floor(v + 1e-6), 0, 40);
  class Game {
    constructor(seed, H) { this.R = rng(seed); this.H = H; this.t = 0; this.live = false; this.done = false; this.fx = []; this.best = 0; this.score = 0; this.notes = []; this.job = true; this.wait = 0; this.longest = 0; this.waited = 0; }
    say(text, good) { this.fx.push({ text, good, t: this.t }); }
    note(cost, text) { this.notes.push([cost, text]); }
    step(i) {
      if (this.done) return;
      if (!this.live) { if (!i.p) return; this.live = true; }
      this.t++; this.job = true; this.play(i);
      if (this.job) { this.longest = Math.max(this.longest, this.wait); this.wait = 0; } else { this.wait++; this.waited++; }
    }
    tip() { return this.notes.sort((a, b) => b[0] - a[0])[0]?.[1] ?? "Nothing to fix there"; }
  }
  // ---- 1. Sprint: hold in the blocks, let go on the gun, tap every stride, hold the last light through the line
  const LAG = 2; // steps between what the eye sees and what the glass reports
  class Sprint extends Game {
    constructor(s, H) {
      super(s, H); this.gun = Math.round(lerp(60, 118, this.R())); this.ph = "set"; this.dist = 0; this.v = 0; this.lock = 0; this.kick = 15 + Math.floor(this.R() * 7); this.settle = 9 + Math.floor(this.R() * 4); this.pace = 16 + Math.floor(this.R() * 2);
      this.beats = []; this.q = []; this.i = 0; this.streak = 0; this.time = 0; this.dip = null; this.errs = [];
    }
    gap(i) { return Math.round(i < this.settle ? lerp(25, this.pace, i / this.settle) : i >= this.kick && i < this.kick + 7 ? this.pace - 3 : this.pace); }
    play(i) {
      if (this.ph === "set") {
        if (this.t < this.gun) { if (i.r) { this.lock = 18; this.false_ = true; this.say("Too soon", 0); this.note(3, "You left the blocks before the gun"); } }
        else { if (this.t === this.gun) this.say("Go", 1); if ((!i.d || i.r) && this.t >= this.gun + this.lock) { this.react = this.t - this.gun; this.ph = "run"; let b = this.t + 22; for (let k = 0; k < 90; k++) { this.beats.push(b); b += this.gap(k); } this.note((this.react - 12) / 6, "Slow off the gun, " + (this.react / S).toFixed(2) + " s"); } }
        if (this.t >= this.gun) this.time = (this.t - this.gun) / S; this.v = 0; return;
      }
      this.time = (this.t - this.gun) / S;
      if (this.ph === "run") {
        const b = this.beats, j = this.i, e = this.t - LAG - b[j], half = this.gap(j) / 2;
        if (i.p && e > -half) { if (this.q[j] == null) { const a = Math.abs(e), q = a <= 2 ? 1 : a <= 3 ? .9 : a <= 4 ? .75 : a <= 6 ? .4 : 0; this.q[j] = q; this.errs.push(e); this.streak = q >= .75 ? this.streak + 1 : 0; this.say(q === 1 ? "In step" : e < 0 ? "Early" : "Late", q); } else { this.q[j] = 0; this.streak = 0; this.say("One tap a stride", 0); } }
        else if (i.p) { this.q[j] = 0; this.streak = 0; this.say("Early", 0); }
        if (this.t - LAG >= b[j] + half) { if (this.q[j] == null) { this.q[j] = 0; this.streak = 0; this.say("Missed", 0); } this.i++; }
        const L = this.q.slice(-4), q = L.length ? L.reduce((x, y) => x + y, 0) / L.length : 0, k = this.i;
        const top = lerp(6.4, 11.72, clamp(k / 11, 0, 1)) * (.50 + .50 * q); this.v += (top - this.v) * .10;
        if (this.dist > 91) { this.ph = "dip"; this.dipHeld = false; }
      } else if (this.ph === "dip") { if (i.p) this.dipHeld = true; if (i.r && this.dipHeld && this.dip == null) this.dip = this.dist; }
      this.dist += this.v / S;
      if (this.dist >= 100.6 || this.time >= 14.4) {
        const off = this.dip == null ? 9 : Math.abs(this.dip - 100), gain = .16 * clamp(1 - Math.max(0, off - .45) / 2.2, 0, 1), avg = this.q.reduce((x, y) => x + y, 0) / this.q.length; this.finish = Math.max(9.85, Math.round((this.time - .6 / Math.max(4, this.v) - gain) * 100) / 100); if (this.time >= 14.4) this.finish = 14.4;
        this.score = pts((14 - this.finish) * 10 + 1e-6); this.mark = this.finish.toFixed(2) + " s"; const m = this.errs.reduce((x, y) => x + y, 0) / (this.errs.length || 1);
        this.note((1 - avg) * 14, Math.abs(m) < 1.2 ? "Some strides slipped off the beat" : m < 0 ? "You tap a little early" : "You tap a little late"); this.note((.16 - gain) * 10, this.dip == null ? "Hold the long light, then let go on the line" : "Let go right on the line"); this.done = true;
      }
    }
  }
  // ---- 2. Long jump: hold and ease to keep the needle in the gold, press at the board, hold for height, press to reach
  class Jump extends Game {
    constructor(s, H) { super(s, H); this.wind = Math.round((this.R() * 4 - 2) * 10) / 10; this.ideal = 23 + this.wind * 3; this.tries = 2; this.no = 0; this.marks = []; this.sway = [this.R() * 6, this.R() * 6]; this.next(); }
    next() { this.no++; this.ph = "run"; this.k = 0; this.n = .22; this.nv = 0; this.good = 0; this.sum = 0; this.foul = false; this.ang = 4; this.x = null; this.reach = 0; this.pressed = false; this.gap = null; this.dist = null; }
    zone(k = this.k) { const u = k / 250; return { c: .30 + .40 * u + .11 * Math.sin(k / 23 + this.sway[0] + this.no) * (.4 + .6 * u) + .05 * Math.sin(k / 11 + this.sway[1]), w: lerp(.13, .085, u) }; }
    toLine() { return (286 - this.k) / S * 6; } // metres left to the red line
    end(text, cm) { this.ph = "show"; this.k = 0; this.dist = cm; this.marks.push(cm); if (cm > this.best) this.best = cm; this.say(text, cm > 0 ? 1 : 0); }
    play(i) {
      this.k++;
      if (this.ph === "run") {
        this.nv += ((i.d ? 1.05 : -1.0) - this.nv) * .13; this.n = clamp(this.n + this.nv / S, 0, 1); const z = this.zone(), d = Math.abs(this.n - z.c), g = clamp(1 - (d - z.w) / .16, 0, 1), w = this.k > 40 ? 1 : .3; this.inside = d <= z.w; this.good += g * w; this.sum += w;
        if (this.k >= 246) { this.ph = "glide"; this.drive = this.good / this.sum; }
      } else if (this.ph === "glide") {
        if (i.p) { this.gap = this.toLine(); if (this.gap < -.02) { this.note(12, "Over the red line by " + Math.round(-this.gap * 100) + " cm"); return this.end("Foul", 0); } this.ph = "rise"; this.k = 0; this.say(this.gap < .3 ? "On the board" : Math.round(this.gap * 100) + " cm early", this.gap < .5 ? 1 : .5); }
        else if (this.toLine() < -.9) { this.note(12, "Press at the board to take off"); return this.end("Ran through", 0); }
      } else if (this.ph === "rise") {
        this.ang = Math.min(46, 4 + this.k * .82); if (i.r || !i.d || this.ang >= 46) { this.ph = "fly"; this.k = 0; this.T = Math.round(lerp(42, 62, this.ang / 46)); }
      } else if (this.ph === "fly") {
        const at = this.T - 9; this.job = this.k > at - 24; if (i.p && !this.pressed) { this.pressed = true; const e = Math.abs(this.k - LAG - at); this.reach = .40 * clamp(1 - Math.max(0, e - 2) / 12, 0, 1); this.say(e <= 3 ? "Full reach" : this.k < at ? "Legs early" : "Legs late", this.reach / .4); }
        if (this.k >= this.T) {
          const off = this.ang - this.ideal, f = 1 - Math.pow(off / 34, 2), full = (3.4 + 4.76 * this.drive) * clamp(f, .4, 1), m = Math.max(0, Math.round((full - this.gap + this.reach) * 100) / 100);
          this.note((1 - this.drive) * 45, "Keep the needle in the gold for longer"); this.note(this.gap * 10, "Take off closer to the red line, you gave away " + Math.round(this.gap * 100) + " cm"); this.note((1 - f) * 80, off > 0 ? "Too high for this wind, let go sooner" : "Too flat for this wind, hold a little longer"); this.note((.4 - this.reach) * 10, "Press again just before the sand"); this.end(m.toFixed(2) + " m", m);
        }
      } else { this.job = false; if (this.k >= (this.no < this.tries ? 24 : 40)) { if (this.no < this.tries) this.next(); else { this.score = pts((this.best - 4.4) * 10); this.mark = this.best ? this.best.toFixed(2) + " m" : "No mark"; this.done = true; } } }
    }
  }
  // ---- 3. High jump: one unbroken slide, round the bend, up at the plant and over the bar
  class High extends Game {
    constructor(s, H) { super(s, H); this.side = this.R() < .5 ? -1 : 1; this.tight = this.R(); this.bar = 1.8; this.no = 0; this.tries = 3; this.marks = []; this.next(); }
    next() {
      this.no++; this.ph = "ready"; this.k = 0; this.cur = null; const H = this.H, s = this.side, X = 195, by = H * .36, P = [], tight = lerp(.8, 1.25, this.tight), sx = X + s * 128, sy = H * .86, px = X + s * 26, py = H * .56, A = [[sx, sy], [sx + s * 8, lerp(sy, py, .55)], [sx - s * 18 * tight, py + 6 - 10 * tight], [px, py]];
      for (let k = 0; k <= 60; k++) { const u = k / 60, m = 1 - u; P.push([0, 1].map((c) => m * m * m * A[0][c] + 3 * m * m * u * A[1][c] + 3 * m * u * u * A[2][c] + u * u * u * A[3][c])); }
      this.plant = 60; for (let k = 1; k <= 40; k++) { const a = Math.PI * k / 40; P.push([px - s * 46 * (1 - Math.cos(a)) / 1, py - (py - by + 52) * Math.sin(a) + (by + 34 - py) * (k / 40) * (k > 20 ? (k - 20) / 20 : 0)]); }
      this.by = by; this.P = P; this.len = [0]; for (let k = 1; k < P.length; k++) this.len.push(this.len[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); this.run = 0; this.rn = 0; this.pl = 0; this.pn = 0; this.ar = 0; this.an = 0; this.h = null; this.err = 0; this.off = null;
    }
    at(d) { const L = this.len; let k = 1; while (k < L.length - 1 && L[k] < d) k++; const u = clamp((d - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1); return [lerp(this.P[k - 1][0], this.P[k][0], u), lerp(this.P[k - 1][1], this.P[k][1], u)]; }
    where(k = this.k) { const R = 162, A = 58, lp = this.len[this.plant], le = this.len[this.len.length - 1]; return k <= R ? lp * (.45 * (k / R) + .55 * Math.pow(k / R, 2)) : lerp(lp, le, clamp((k - R) / A, 0, 1)); }
    play(i) {
      this.k++;
      if (this.ph === "ready") { this.job = true; if (!i.d) { if (this.k < 90) return; } this.ph = "run"; this.k = 0; this.cur = [...this.P[0]]; this.last = i.d ? [i.x, i.y] : null; return; }
      if (this.ph === "run") {
        if (i.d) { if (this.last) { this.cur[0] += (i.x - this.last[0]) * 1.5; this.cur[1] += (i.y - this.last[1]) * 1.5; } this.last = [i.x, i.y]; } else this.last = null;
        this.pulse = this.at(this.where(Math.max(0, this.k - LAG))); const e = Math.hypot(this.cur[0] - this.pulse[0], this.cur[1] - this.pulse[1]), q = clamp(1 - (e - 13) / 50, 0, 1); this.err = e; this.q = q;
        if (this.k > 162) { this.ar += q; this.an++; } else { this.run += q; this.rn++; } if (Math.abs(this.k - 164) <= 7) { this.pl += q; this.pn++; }
        if (this.k === 162) this.say("Up", 1);
        if (this.k >= 220) {
          const a = this.run / this.rn, b = this.pl / this.pn, c = this.ar / this.an, Q = clamp((.5 * a + .2 * b + .3 * c) / .985, 0, 1); this.h = Math.round((1.5 + .92 * Q) * 100) / 100; this.ph = "show"; this.k = 0; this.clear = this.h >= this.bar; this.note((1 - a) * 20, "Stay with the light round the bend"); this.note((1 - b) * 16, "Turn upward the moment the light does"); this.note((1 - c) * 14, "Follow it all the way over the bar");
          if (this.clear) { const m = Math.min(this.h, Math.round((this.bar + .2) * 100) / 100); this.best = Math.max(this.best, m); this.old = this.bar; this.bar = m; this.marks.push(m); this.say(m.toFixed(2) + " m", 1); } else { this.marks.push(0); this.say("Bar down", 0); }
        }
      } else { this.job = false; if (this.k >= (this.no < this.tries ? 26 : 44)) { if (this.no < this.tries) this.next(); else { this.score = pts((this.best - 1.6) * 50); this.mark = this.best ? this.best.toFixed(2) + " m" : "No height"; this.done = true; } } }
    }
  }
  // ---- 4. Hammer: circle, keeping your thumb ahead of the ball, and let go in the gold
  class Hammer extends Game {
    constructor(s, H) { super(s, H); this.dir = this.R() < .5 ? -1 : 1; this.tilt = this.R() * 6.28; this.wind = (this.R() * 2 - 1) * .3; this.no = 0; this.marks = []; this.c = [195, H * .60]; this.next(); }
    next() { this.no++; this.k = 0; this.ph = "spin"; this.th = this.dir > 0 ? Math.PI / 2 : Math.PI / 2; this.w = 2.6; this.turn = 0; this.lead = null; this.leadSum = 0; this.leadN = 0; }
    gold() { return { a: (this.dir > 0 ? Math.PI : 0) + this.wind, hw: lerp(.86, .56, clamp((this.w - 3) / 8, 0, 1)) }; }
    play(i) {
      this.k++; if (this.fly) { this.fly.k++; if (this.fly.k > 70) this.fly = null; }
      if (this.ph === "spin") {
        let f = 0; if (i.d) { const a = Math.atan2(i.y - this.c[1], i.x - this.c[0]), L = wrap(a - this.th) * this.dir * 57.3; this.lead = L; this.phi = a; f = L < 0 ? -Math.min(1, -L / 40) * .6 : L < 45 ? L / 45 : L <= 95 ? 1 : L < 130 ? (130 - L) / 35 : -.4; this.leadSum += clamp(f, 0, 1); this.leadN++; this.ok = L > 38 && L < 100; } else { this.lead = null; this.ok = false; }
        this.w = Math.max(1.2, this.w + (f * 6.6 - this.w * .52 + .9 * Math.sin((this.th - this.tilt)) * this.dir) / S); this.th = wrap(this.th + this.dir * this.w / S); this.turn += this.w / S / 6.283;
        if (i.r && this.turn > 1.6) {
          const g = this.gold(), back = this.th - this.dir * this.w * LAG / S, e = wrap(back - g.a) * this.dir, pow = clamp((this.w - 2.6) / 9.0, 0, 1.03), rel = Math.abs(e) / g.hw; let m = 0; this.no_ = this.no;
          if (rel <= 1) m = Math.round((40 + 45.5 * pow * (1 - .30 * rel * rel)) * 100) / 100; this.marks.push(m); this.best = Math.max(this.best, m); this.fly = { k: 0, m, e, dir: this.dir }; this.say(m ? m.toFixed(1) + " m" : e < 0 ? "Too soon, into the net" : "Too late, into the net", m ? 1 : 0); this.note((1 - this.leadSum / this.leadN) * 30, "Keep your thumb further ahead of the ball"); this.note((1 - pow) * 24, "Stay in for one more turn"); this.note(m ? rel * rel * 9 : 16, e < 0 ? "Let go a touch later" : "Let go a touch sooner"); this.ph = "away"; this.k = 0;
        } else if (this.k > 384) { this.marks.push(0); this.say("Out of time", 0); this.note(20, "Let go before the clock ring closes"); this.ph = "away"; this.k = 0; }
      } else { this.job = false; const more = this.t < 570; if (this.k >= (more ? 20 : 50)) { if (more) this.next(); else { this.score = pts(this.best - 44); this.mark = this.best ? this.best.toFixed(1) + " m" : "No throw"; this.done = true; } } }
    }
  }
  // ---- 5. Pole vault: balance the pole while the bar climbs, pull to plant, let go as it springs straight
  class Vault extends Game {
    constructor(s, H) { super(s, H); this.f = [this.R() * 6, this.R() * 6, 1.5 + this.R() * .6, 3.1 + this.R() * .8]; this.stiff = Math.round(lerp(50, 64, this.R())); this.no = 0; this.marks = []; this.next(); }
    next() { this.no++; this.ph = "ready"; this.k = 0; this.a = 0; this.bar = 4; this.sum = 0; this.u = 0; this.base = null; this.depth = 0; this.up = 0; }
    fail(text, cost, tip) { this.marks.push(0); this.say(text, 0); this.note(cost, tip); this.ph = "show"; this.k = 0; this.clear = false; }
    play(i) {
      this.k++;
      if (this.ph === "ready") { if (i.d || this.k > 100) { this.ph = "carry"; this.k = 0; this.x0 = i.x; this.base = i.d ? i.y : null; } return; }
      if (this.ph === "carry") {
        const t = this.k / S; this.bar = Math.min(6, Math.round((4 + t * .5) * 100) / 100); if (i.d) { if (this.base == null) { this.x0 = i.x - this.u * 74; this.base = i.y; } this.u = clamp((i.x - this.x0) / 74, -1.6, 1.6); }
        const r = lerp(1.2, 2.9, clamp(t / 4, 0, 1)), g = lerp(.16, .62, clamp(t / 4, 0, 1)) * (Math.sin(t * this.f[2] * 1.6 + this.f[0] + this.no) + .7 * Math.sin(t * this.f[3] * 1.5 + this.f[1])); this.a += (r * (this.a - this.u) + g) / S; this.sum += Math.abs(this.a);
        if (Math.abs(this.a) > 1) return this.fail("Pole dropped", 14, "Move your thumb under the tip, a little past it");
        if (i.d) { const pull = i.y - this.base, room = Math.max(70, this.H - 14 - this.base); if (pull > Math.min(58, room * .42)) { this.far = clamp((this.H - 14 - i.y) * .8, 22, 70); this.ph = "bend"; this.steady = this.sum / this.k; this.k = 0; this.y0 = i.y; this.ap = this.a; this.say("Planted at " + this.bar.toFixed(2), 1); return; } this.base += clamp(i.y - this.base, -9, 1.1) * (i.y < this.base ? .5 : 1) * .8; } else this.base = null;
        if (this.k > 270) return this.fail("Ran out of runway", 14, "Pull down to plant before the bar stops");
      } else if (this.ph === "bend") {
        if (i.d) this.depth = Math.max(this.depth, clamp((i.y - this.y0) / this.far, 0, 1)); if (i.r || !i.d) {
          const e = this.k - LAG - this.stiff, E = 6.30 - 1.5 * this.steady - .5 * Math.abs(this.ap) - .35 * (1 - this.depth) - .035 * Math.max(0, Math.abs(e) - 2); this.E = E; this.clear = E >= this.bar && Math.abs(e) < 24; this.note(this.steady * 14, "Smaller, quicker moves keep the pole level"); this.note((1 - this.depth) * 6, "Keep pulling down while the pole bends"); this.note(Math.max(0, Math.abs(e) - 2) * .8, e < 0 ? "Let go a little later, as the pole straightens" : "Let go a little sooner"); this.ph = "fly"; this.k = 0;
        } else if (this.k > this.stiff + 26) return this.fail("Held on too long", 12, "Let go as the ring closes");
      } else if (this.ph === "fly") { this.job = false; if (this.k >= 24) { this.ph = "show"; this.k = 0; if (this.clear) { this.marks.push(this.bar); if (this.bar > this.best) this.best = this.bar; this.say(this.bar.toFixed(2) + " m", 1); } else { this.marks.push(0); this.say("Bar down", 0); if (this.E < this.bar) this.note(5, "That bar needed a steadier carry, or plant sooner"); } } }
      else { this.job = false; if (this.k >= (this.t < 640 ? 12 : 30)) { if (this.t < 640) this.next(); else { this.score = pts((this.best - 4) * 20); this.mark = this.best ? this.best.toFixed(2) + " m" : "No height"; this.done = true; } } }
    }
  }
  // ---- two made-up players, to watch and to test with. slack is how many steps they miss by; both see the screen late
  class Bot {
    constructor(g, level, seed) { this.g = g; this.L = level; this.R = rng(seed ^ 0x9e37); this.x = 195; this.y = g.H * .8; this.d = false; this.plan = null; this.hist = []; }
    n(s) { return this.L === "perfect" ? 0 : (this.R() + this.R() + this.R() - 1.5) * 1.15 * s; }
    think() { // returns { d, x, y }
      const g = this.g, gr = this.L !== "good", a = gr ? 2.3 : 3.6, H = g.H; let d = this.d;
      if (!g.live) { this.w = (this.w ?? 0) + 1; return { d: this.w > 12, x: 195, y: H * .8 }; }
      if (g instanceof Sprint) {
        if (g.ph === "set") { this.rt ??= Math.round((gr ? 11 : 17) + this.n(1)); return { d: g.t < g.gun + this.rt, x: 195, y: H * .8 }; }
        if (g.ph === "run") { const j = g.i; if (this.j !== j) { this.j = j; this.e = Math.round(this.n(a)) + LAG; } d = g.q[j] == null && g.t + 1 >= g.beats[j] + this.e; if (g.q[j] != null) d = false; return { d, x: 195, y: H * .8 }; }
        this.de ??= this.n(gr ? .25 : 1.6); return { d: g.dist > 92 && g.dist < 99.9 + this.de, x: 195, y: H * .8 };
      }
      if (g instanceof Jump) {
        if (g.ph === "run") { if (g.k < 2) this.f = null; const lag = gr ? 5 : 11, z = g.zone(g.k + (gr ? 4 : 0)), look = g.n + g.nv * lag / S * (gr ? 1 : .3); this.hist.push(look < z.c + this.n(gr ? .01 : .05)); return { d: this.hist[this.hist.length - 1 - (gr ? 1 : 7)] ?? true, x: 195, y: H * .8 }; }
        if (g.ph === "glide") { this.f ??= gr ? .13 + Math.abs(this.n(.3)) : .45 + Math.abs(this.n(.5)); this.hold = g.ideal + this.n(gr ? 4 : 8) + (this.L === "perfect" ? 0 : gr ? (g.no === 2 ? 0 : 3) : 5); this.la = this.n(gr ? 2 : 8); return { d: g.k > 258 && g.toLine() <= this.f, x: 195, y: H * .8 }; }
        if (g.ph === "rise") return { d: g.ang < this.hold, x: 195, y: H * .8 }; if (g.ph === "fly") return { d: g.k >= g.T - 9 + LAG + this.la, x: 195, y: H * .8 }; return { d: false, x: 195, y: H * .8 };
      }
      if (g instanceof High) {
        if (g.ph !== "run") { this.s = null; this.back = (this.back ?? 0) + 1; return { d: g.ph === "ready" && g.k > 6, x: 195 + g.side * 60, y: H * .88 }; }
        const w = g.at(g.where(Math.max(0, g.k + 1 - (gr ? 3 : 8)))); this.ox = (this.ox ?? 0) * .93 + this.n(gr ? 2 : 3.4); this.oy = (this.oy ?? 0) * .93 + this.n(gr ? 2 : 3.4); this.s ??= [this.x, this.y]; return { d: true, x: this.s[0] + (w[0] - g.P[0][0]) / 1.5 + this.ox, y: this.s[1] + (w[1] - g.P[0][1]) / 1.5 + this.oy };
      }
      if (g instanceof Hammer) {
        if (g.ph !== "spin") { this.q = null; return { d: false, x: this.x, y: this.y }; } this.q ??= { t: this.L === "perfect" ? 5.5 : gr ? 4.7 : 3.5, e: this.n(gr ? .16 : .3) }; this.wob = (this.wob ?? 0) * .95 + this.n(gr ? .8 : 5); const L = (gr ? 66 : 46) + this.wob, an = g.th + g.dir * L / 57.3, go = g.k / S > this.q.t && Math.abs(wrap(g.th - g.dir * g.w * (LAG - 1) / S - g.gold().a) * g.dir - this.q.e) < g.w / S * .62;
        return { d: !go, x: g.c[0] + 82 * Math.cos(an), y: g.c[1] + 82 * Math.sin(an) };
      }
      if (g.ph === "ready") { this.o = null; return { d: g.k > 8, x: 195, y: H * .70 }; }
      if (g.ph === "carry") { this.o ??= { b: this.L === "perfect" ? 5.99 : gr ? [5.5, 5.85, 5.95][Math.min(2, g.no - 1)] : [4.8, 5.2, 5.4, 5.4][Math.min(3, g.no - 1)], e: Math.round(this.n(gr ? 2.5 : 5)) }; this.hist.push(g.a); const lag = gr ? 6 : 11, s = this.hist[this.hist.length - lag] ?? 0, s2 = this.hist[this.hist.length - lag - 4] ?? s, u = clamp(s * (gr ? 1.75 : 1.65) + (s - s2) * (gr ? 2.6 : 2.0) + this.n(gr ? .10 : .3), -1.5, 1.5); if (g.k < 3) this.hist = []; this.dy = g.bar >= this.o.b ? (this.dy ?? 0) + 13 : 0; this.bx = 195 + u * 74; return { d: true, x: this.bx, y: H * .70 + this.dy }; }
      if (g.ph === "bend") { this.dy = Math.min(150, this.dy + (gr ? 5 : 3)); return { d: g.k < g.stiff + LAG + this.o.e, x: this.bx, y: H * .70 + this.dy }; }
      return { d: false, x: 195, y: H * .70 };
    }
    next() { const o = this.think(), i = { d: o.d, p: o.d && !this.d, r: !o.d && this.d, x: o.x, y: o.y }; this.d = o.d; this.x = o.x; this.y = o.y; return i; }
  }
  const api = { Sprint, Jump, High, Hammer, Vault, Bot, S, LAG, clamp, lerp, wrap, ORDER: [Sprint, Jump, High, Hammer, Vault] };
  root.Five = api;
})(globalThis);
