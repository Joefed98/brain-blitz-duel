/*
 * Charge & Bank, playable prototype (31 Dec 2026): the rules, and nothing else. A rough prototype under docs/: nothing in the
 * app imports it. The page loads it as a plain script, the made-up players (bots.mjs) import it; both read globalThis.CB.
 *
 * Time is milliseconds from GO. Everything a run needs is dealt from one seed; the only inputs are the two presses, each with
 * its own time, so a run is its seed, level, beat version and presses.
 */
(function (root) {
"use strict";

const RUN_MS = 60000;
/** Good beats to a multiplier step, and the top step. */
const NOTCHES = 2;
const TOP = 6;
const TOP_NOTCH = NOTCHES * (TOP - 1);

/** What each level changes. Times in ms. */
const LEVELS = {
  easy: {
    name: "Easy", beat: [860, 520], gap: [620, 780], run: [1250, 1800], calm: [2300, 6200], first: [6500, 9500],
    warnings: [8, 9], real: [4, 5], wide: 1.2, catchMs: 70,
  },
  normal: {
    name: "Normal", beat: [800, 460], gap: [440, 660], run: [1000, 1650], calm: [1700, 5600], first: [6000, 9000],
    warnings: [10, 11], real: [5, 6], wide: 1, catchMs: 55,
  },
  hard: {
    name: "Hard", beat: [740, 415], gap: [340, 580], run: [850, 1550], calm: [1300, 4800], first: [5500, 8000],
    warnings: [12, 13], real: [6, 7], wide: 0.88, catchMs: 48,
  },
  expert: {
    name: "Expert", beat: [690, 375], gap: [270, 520], run: [740, 1500], calm: [900, 4300], first: [5000, 7500],
    warnings: [13, 15], real: [7, 8], wide: 0.78, catchMs: 42,
  },
};

/**
 * The versions of the beat. `share` is the window either side of the beat as a share of the beat itself, at ×1 and at the top
 * multiplier (so a big charge is harder to hold); `dead` the perfect window in ms. `glide` and `back` are the most a beat may
 * shorten or lengthen from one to the next (ms); `follow` how far the next beat leans towards your last tap; `learn` the most the
 * window may shift to fit how early or late your thumb runs (ms).
 */
const BEATS = {
  follows: { name: "Follows your thumb", share: [0.2, 0.15], dead: 34, glide: 36, back: 60, follow: 0.3, learn: 70 },
  steady: { name: "Metronome", share: [0.2, 0.15], dead: 34, glide: 36, back: 60, follow: 0, learn: 0 },
  tight: { name: "Tight", share: [0.14, 0.1], dead: 24, glide: 36, back: 60, follow: 0.3, learn: 70 },
  today: { name: "As the game is now", share: [0, 0], dead: 34, glide: 1e9, back: 1e9, follow: 0, learn: 0, fixed: { from: 700, to: 533, early: 100, late: 150 } },
};

const RULES = {
  /** A beat's charge at ×1: dead on, and on the beat. */
  dead: 50,
  on: 40,
  /** Tapping fills the dial to here. Only a catch takes it further, and never past `most`. */
  full: 8000,
  most: 16000,
  /** A bank while the bolts are running in pays this much more, as the game does now. */
  late: 1.25,
  catches: 2,
  /** After the third light a beat this close still counts, and the catch is not live yet. */
  grace: 420,
  /** The catch is live for this long before the bolts meet: the first press in it is the one try. */
  reach: 400,
  /** Nothing answers for this long after a surge takes the dial. */
  stunned: 550,
};

/* ---------------------------------------------------------------- the deal */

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

/** The warnings of one deal: when each light comes, how long the bolts run, and which are real. The last is always real. */
function deal(seed, levelId) {
  const lv = LEVELS[levelId];
  const r = rng((seed ^ 0x5bd1e995) >>> 0);
  const between = ([a, b]) => a + (b - a) * r();
  const whole = ([a, b]) => a + Math.floor(r() * (b - a + 1));
  const finalMeet = 57000 + 1300 * r();
  for (let tries = 0; ; tries++) {
    const n = whole(lv.warnings);
    const reals = whole(lv.real) - 1;
    const kinds = Array.from({ length: n - 1 }, (_, i) => i < reals);
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    kinds.push(true);
    const parts = kinds.map((real, i) => ({ real, gap: between(lv.gap), run: between(lv.run), calm: i ? lv.calm[0] : lv.first[0], share: r() ** 1.4 * (i ? 1 : 0.5) }));
    const used = parts.reduce((s, p) => s + p.calm + 2 * p.gap + p.run, 0);
    const spare = finalMeet - used;
    const shares = parts.reduce((s, p) => s + p.share, 0);
    const most = Math.max(...parts.map((p) => (spare * p.share) / shares + p.calm));
    // Never three alike in a row, no calm that drags, and the first warning in its own range.
    const three = kinds.some((k, i) => i > 1 && k === kinds[i - 1] && k === kinds[i - 2]);
    const first = parts[0].calm + (spare * parts[0].share) / shares;
    if (tries < 400 && (spare < 0 || three || most > lv.calm[1] * 1.6 || first > lv.first[1])) continue;
    let t = 0;
    return parts.map((p) => {
      const l1 = t + p.calm + (Math.max(0, spare) * p.share) / shares;
      const w = { real: p.real, lights: [l1, l1 + p.gap, l1 + 2 * p.gap], launch: l1 + 2 * p.gap, meet: l1 + 2 * p.gap + p.run };
      t = w.meet;
      return w;
    });
  }
}

/* ---------------------------------------------------------------- one run */

const multOf = (notch) => 1 + Math.floor(notch / NOTCHES);

class Run {
  constructor(seed, levelId, beatId, rules) {
    this.seed = seed;
    this.level = LEVELS[levelId];
    this.kind = BEATS[beatId];
    this.rules = rules ? { ...RULES, ...rules } : RULES;
    this.warnings = deal(seed, levelId);
    this.t = 0;
    this.wi = 0;
    this.held = 0;
    this.secured = 0;
    this.notch = 0;
    this.period = this.level.beat[0];
    /** The beat to come ({t}), or null while the beat waits for the first tap. */
    this.beat = null;
    /** The beat before it: {t, hit, tapped}. */
    this.prev = null;
    this.stun = 0;
    this.lean = 0;
    this.taps = [];
    this.streak = 0;
    this.over = false;
    this.done = {};
    this.log = [];
    this.stats = { beats: 0, dead: 0, on: 0, missed: 0, banks: 0, lateBanks: 0, tries: 0, catches: 0, wiped: 0, best: 0, topMult: 1, catchErrs: [] };
  }
  get mult() { return multOf(this.notch); }
  emit(k, t, more) { this.log.push({ k, t, ...more }); }

  /** How long a beat lasts at a notch (or, on today's beat, at a time in the run). */
  target(t) {
    const f = this.kind.fixed;
    if (f) return f.from + ((f.to - f.from) * Math.min(RUN_MS, t)) / RUN_MS;
    const [slow, fast] = this.level.beat;
    return slow + (fast - slow) * ((this.kind.steps ? NOTCHES * (this.mult - 1) : this.notch) / TOP_NOTCH);
  }
  /** How early and how late a tap may be, in ms, for the beat to come. */
  window() {
    const f = this.kind.fixed;
    if (f) return { early: f.early * this.level.wide, late: f.late * this.level.wide };
    const [slack, tight] = this.kind.share;
    const w = this.period * (slack + ((tight - slack) * this.notch) / TOP_NOTCH) * this.level.wide;
    return { early: w, late: w };
  }
  /** The warning on now (or null), and how far on it is. */
  warning(t) {
    const w = this.warnings[this.wi];
    return w && t >= w.lights[0] ? w : null;
  }
  /** The bolts of a real surge are running in. */
  running(t) {
    const w = this.warnings[this.wi];
    return w && w.real && t >= w.launch ? w : null;
  }
  /** From when a press is the catch: the last stretch of the run, so a stray tap as the beat stops costs nothing. */
  liveFrom(w) { return Math.max(w.launch + this.rules.grace, w.meet - this.rules.reach + this.lean); }
  /** A press now is the catch. */
  live(t) {
    const w = this.running(t);
    return w && this.held > 0 && t >= this.liveFrom(w) ? w : null;
  }

  nextBeat(from, err) {
    const goal = this.target(from);
    const d = goal - this.period;
    this.period += d < 0 ? Math.max(d, -this.kind.glide) : Math.min(d, this.kind.back);
    const at = from + this.period + this.kind.follow * err;
    this.beat = this.allowed(at) ? { t: at } : null;
  }
  /** No beat falls while bolts run in: the beat holds its breath. */
  allowed(at) {
    const w = this.warnings[this.wi];
    return !(w && w.real && at > w.launch + this.rules.grace * 0.55);
  }
  /** The beat stops and waits for a tap to start it again. */
  rest() {
    this.beat = null;
    this.prev = null;
    this.period = this.target(this.t);
  }

  good(t, err, dead) {
    const R = this.rules;
    const gain = Math.max(0, Math.min(R.full - this.held, (dead ? R.dead : R.on) * this.mult));
    this.held += gain;
    const before = this.mult;
    this.notch = Math.min(TOP_NOTCH, this.notch + 1);
    this.streak++;
    this.stats.beats++;
    this.stats[dead ? "dead" : "on"]++;
    this.stats.topMult = Math.max(this.stats.topMult, this.mult);
    this.emit("hit", t, { err, dead, gain, mult: this.mult, up: this.mult > before });
  }
  miss(t, why, err) {
    const before = this.mult;
    this.notch = Math.max(0, this.notch - NOTCHES);
    this.streak = 0;
    this.stats.beats++;
    this.stats.missed++;
    this.emit("miss", t, { why, err, mult: this.mult, down: this.mult < before });
  }
  learn(err) {
    if (!this.kind.learn) return;
    this.taps.push(err);
    if (this.taps.length > 8) this.taps.shift();
    const sorted = [...this.taps].sort((a, b) => a - b);
    const mid = sorted.length % 2 ? sorted[sorted.length >> 1] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
    const want = Math.max(-this.kind.learn, Math.min(this.kind.learn, mid * (this.taps.length / (this.taps.length + 2))));
    this.lean += (want - this.lean) * 0.4;
  }

  /** Runs on to `to`: beats that went by untapped, lights, surges, the buzzer. */
  advance(to) {
    while (!this.over) {
      const w = this.warnings[this.wi];
      let at = RUN_MS;
      let what = "end";
      const take = (t, k) => { if (t < at) { at = t; what = k; } };
      if (this.beat) take(this.beat.t + this.lean + this.window().late, "gone");
      if (w) {
        const lit = this.done.lit ?? 0;
        if (lit < 3) take(w.lights[lit], "light");
        else take(w.real ? w.meet + (this.held > 0 ? this.level.catchMs + this.lean : 0) : w.meet, "meet");
      }
      if (at > to) break;
      this.t = Math.max(this.t, at);
      if (what === "end") {
        this.over = true;
        this.lost = this.held;
        this.emit("end", RUN_MS, { lost: this.held });
        break;
      }
      if (what === "gone") {
        const b = this.beat;
        this.miss(at, "gone", null);
        this.prev = { t: b.t, hit: false, tapped: false };
        if (this.notch === 0 && this.gone) { this.gone = false; this.rest(); }
        else { this.gone = true; this.nextBeat(b.t, 0); }
      } else if (what === "light") {
        const i = this.done.lit ?? 0;
        this.done.lit = i + 1;
        this.emit("light", at, { i, real: w.real });
        if (i === 2) {
          this.emit(w.real ? "launch" : "fade", at, { meet: w.meet });
          if (w.real && this.beat && !this.allowed(this.beat.t)) this.beat = null;
        }
      } else {
        this.close();
        if (w.real) this.wipe(at, "missed", null);
        else this.emit("clear", at, {});
      }
    }
    if (!this.over) this.t = Math.max(this.t, to);
  }
  close() { this.wi++; this.done = {}; }
  wipe(t, why, err) {
    const lost = this.held;
    if (lost > 0) this.stats.wiped++;
    this.held = 0;
    this.notch = 0;
    this.streak = 0;
    this.t = t;
    this.rest();
    this.stun = lost > 0 ? t + this.rules.stunned : 0;
    this.emit("wipe", t, { lost, why, err });
  }

  /** CHARGE at time `t`. */
  charge(t) {
    this.advance(t);
    if (this.over || t < this.stun) return;
    const w = this.live(t);
    if (w) return this.reach(t, w);
    if (this.running(t) && !this.beat && !(this.prev && t - this.prev.t < this.period * 0.5)) return this.emit("early", t, {});
    if (!this.beat) {
      if (this.running(t)) return;
      // The beat waits for you: your tap is its first beat.
      this.period = this.target(t);
      this.good(t, 0, true);
      this.prev = { t, hit: true, tapped: true };
      return this.nextBeat(t, 0);
    }
    const b = this.beat;
    const p = this.prev;
    const err = t - b.t - this.lean;
    // A tap just after a beat that went by belongs to that beat; it has cost its step already.
    if (p && t - p.t < b.t - t && err < -this.window().early) {
      if (!p.hit && !p.tapped) {
        p.tapped = true;
        this.learn(t - p.t);
        this.emit("late", t, { err: t - p.t - this.lean });
      }
      return;
    }
    this.gone = false;
    if (err < -this.window().early) {
      this.miss(t, "early", err);
      if (t - b.t > -200) this.learn(t - b.t);
      this.prev = { t: b.t, hit: true, tapped: true };
      return this.nextBeat(b.t, 0);
    }
    this.learn(t - b.t);
    this.good(t, err, Math.abs(err) <= this.kind.dead);
    this.prev = { t: b.t, hit: true, tapped: true };
    this.nextBeat(b.t, err);
  }
  /** The catch: one press, as the bolts meet. */
  reach(t, w) {
    const err = t - w.meet - this.lean;
    this.stats.tries++;
    this.stats.catchErrs.push(Math.round(err));
    this.close();
    if (Math.abs(err) > this.level.catchMs) return this.wipe(t, err < 0 ? "early" : "late", err);
    const was = this.held;
    this.held = Math.min(this.rules.most, was * this.rules.catches);
    this.stats.catches++;
    this.emit("catch", t, { err, was, now: this.held });
    // The catch is the downbeat: the beat picks up from your press.
    this.prev = { t, hit: true, tapped: true };
    this.period = this.target(t);
    this.nextBeat(t, 0);
  }
  /** BANK at time `t`: everything, or nothing. */
  bank(t) {
    this.advance(t);
    if (this.over || t < this.stun || this.held <= 0) return;
    const w = this.running(t);
    const paid = Math.round(this.held * (w ? this.rules.late : 1));
    this.secured += paid;
    this.stats.banks++;
    if (w) this.stats.lateBanks++;
    this.stats.best = Math.max(this.stats.best, paid);
    this.emit("bank", t, { paid, late: Boolean(w), was: this.held });
    this.held = 0;
    this.notch = 0;
    this.streak = 0;
    this.rest();
    // The bolts still run in, through an empty dial: a late bank buys no extra charging time.
    if (w) this.stun = w.meet;
  }
}

/* ---------------------------------------------------------------- the best possible on a deal */

/**
 * Every beat dead on, and the best choices: whether to bank a full dial at once or hold it for the next surge, and at every real
 * surge to bank as the bolts are about to meet, or to catch and either bank at once or carry on. Every line of choices is played
 * on the real rules, surge by surge, dropping any line that another beats on every count.
 */
function best(seed, levelId, beatId, rules) {
  const copy = (r, line) => {
    const c = Object.assign(Object.create(Run.prototype), r);
    c.done = { ...r.done };
    c.beat = r.beat && { ...r.beat };
    c.prev = r.prev && { ...r.prev };
    c.taps = [];
    c.log = [];
    c.stats = { ...r.stats, catchErrs: [] };
    c.line = line ?? r.line;
    return c;
  };
  const play = (r, to, sell) => {
    while (!r.over) {
      if (r.held >= r.rules.full && sell) { r.bank(r.t + 1); r.line += "f"; }
      if (!r.beat) {
        const at = Math.max(r.t, r.stun) + 1;
        if (at >= to || r.running(at)) return;
        r.charge(at);
        if (!r.beat) return;
      }
      if (r.beat.t >= to) return;
      r.charge(r.beat.t);
    }
  };
  const start = new Run(seed, levelId, beatId, rules);
  start.line = "";
  let front = [start];
  for (let wi = 0; wi < start.warnings.length; wi++) {
    const w = start.warnings[wi];
    const out = [];
    const until = w.real ? w.launch + start.rules.grace * 0.55 : w.meet;
    for (const from of front) for (const sell of [false, true]) {
      const r = copy(from);
      play(r, until, sell);
      if (!w.real || !r.held) {
        r.advance(w.meet + 1);
        out.push(r);
        continue;
      }
      const bank = copy(r, r.line + "B");
      bank.bank(w.meet - 40);
      bank.advance(w.meet + 1);
      const ride = copy(r, r.line + "R");
      ride.charge(w.meet);
      const sold = copy(ride, r.line + "C");
      sold.bank(w.meet + 60);
      out.push(bank, ride, sold);
    }
    out.sort((a, b) => b.secured - a.secured || b.held - a.held || b.notch - a.notch);
    front = [];
    for (const r of out) if (!front.some((f) => f.held >= r.held && f.notch >= r.notch && f.secured >= r.secured)) front.push(r);
  }
  let top = { total: 0, line: "" };
  for (const r of front) {
    play(r, RUN_MS - 30, false);
    if (r.held) r.bank(RUN_MS - 20);
    if (r.secured > top.total) top = { total: r.secured, line: r.line };
  }
  return top;
}

const api = { RUN_MS, TOP, NOTCHES, LEVELS, BEATS, RULES, Run, deal, best, multOf, rng };
root.CB = api;
})(globalThis);
