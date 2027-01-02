/*
 * Return to Sender, the one-at-a-time prototype (31 Dec 2026): the rules alone, no drawing, no page.
 * Rough prototype. Nothing in the app imports this. The page (page.js) and the made-up players (players.ts) run this same file.
 * It steps 60 times a second from a seed. It uses decimals, so it is NOT the app's stamped engine: a real build is written again
 * in whole numbers on src/lib/arcade.
 */
var Sender = (function () {
  "use strict";
  var W = 390, H = 780, RUN = 75 * 60, TAU = Math.PI * 2, DEG = Math.PI / 180;
  var DOME_Y = 744, DOME_R = 40, DOME_HITS = 2, REACH = 100;
  var WELL = { left: 10, right: W - 10, top: 350, bottom: 680, speed: 8 };
  var SHIP_R = { gun: 30, twin: 35, heavy: 35, flag: 62 };
  var COOL_LIFT = 4, COOL_SNAP = 60;
  /** Swung this far round, a missile is yours to throw. */
  var READY = 70 * DEG;
  /** The lanes in the well, from the one that goes next inwards, px. */
  var LANES = [80, 60, 44, 31, 21];
  var MAX_HELD = 5;
  /** A lap's length in ticks at the start of lap 1, 2, 3 and from then on: it speeds up all the way round. */
  var LAP = [114, 88, 68, 58];
  /** Laps that make a shot heavy. */
  var HEAVY_LAPS = 3;

  /** The blink, and the other ways of doing it that were tried (players.ts compares them). */
  var FEEL = {
    /** Ticks a thumb may be off and still be a blink (12 = 200 ms). */
    blink: 12,
    /** How near the thumb must come back to where it left, px. */
    near: 110,
    /** While the thumb is off, what is still held all but stops: it moves at this share of its pace. */
    hang: 0.12,
    /** "now": the front one leaves the moment the thumb lifts. "wait": it leaves when the thumb is back and the game is sure. */
    leave: "now",
    /** "queue": the first one caught is next. "lined": whichever will point at its own ship soonest. */
    front: "queue",
  };

  /**
   * speed: a falling missile, px a tick. hold: ticks from the first catch until the well snaps. assist: how far off a line may be
   * and still be turned onto its own ship, degrees. gold: the line goes gold when it would go home. line: its length, px.
   * sway, period: how far ships drift, px, and how long there and back takes, ticks. weave: a second, quicker swing on top.
   * spread: how untidy a volley is, px. gap: ticks from one volley being dealt with to the next. cap: the longest a wave waits.
   */
  var LEVELS = {
    easy: { name: "Easy", speed: 1.75, hold: 480, assist: 13, gold: true, line: 120, sway: 20, period: 420, weave: 0, bob: 0, spread: 16, gap: 46, cap: 900, armour: false, plates: 3,
      waves: [2, 3, 3, 3, 3], twins: 3, heavies: 2 },
    normal: { name: "Normal", speed: 2.05, hold: 430, assist: 10, gold: true, line: 92, sway: 32, period: 360, weave: 0.2, bob: 0, spread: 26, gap: 36, cap: 520, armour: true, plates: 3,
      waves: [2, 3, 3, 4, 4], twins: 4, heavies: 4 },
    hard: { name: "Hard", speed: 2.4, hold: 390, assist: 7.5, gold: false, line: 74, sway: 44, period: 320, weave: 0.35, bob: 6, spread: 36, gap: 28, cap: 430, armour: true, plates: 4,
      waves: [3, 3, 4, 4, 4], twins: 5, heavies: 6 },
    expert: { name: "Expert", speed: 2.7, hold: 370, assist: 6, gold: false, line: 56, sway: 56, period: 290, weave: 0.5, bob: 10, spread: 46, gap: 20, cap: 390, armour: true, plates: 4,
      waves: [3, 4, 4, 4, 4], twins: 6, heavies: 8 },
  };

  var SCORE = { ships: 60, sender: 100, full: 20, city: 20, fullNeed: 2 };

  /* ---------------------------------------------------------------- the deal */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, r) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)), t = list[i];
      list[i] = list[j];
      list[j] = t;
    }
    return list;
  }
  /** Which ships, where and when they fire. Every level has the same ships in every deal; the deal says where and in what company. */
  function deal(seed, level) {
    var o = LEVELS[level], r = rng(seed), n = 0, k;
    for (k = 0; k < o.waves.length; k++) n += o.waves[k];
    // The first wave is always plain gunships.
    var bag = [];
    for (k = 0; k < n - o.waves[0]; k++) bag.push(k < o.heavies ? "heavy" : k < o.heavies + o.twins ? "twin" : "gun");
    shuffle(bag, r);
    var colour = Math.floor(r() * 5), waves = [];
    for (k = 0; k < o.waves.length; k++) {
      var many = o.waves[k], slots = [], ships = [], i;
      for (i = 0; i < many; i++) slots.push(i);
      shuffle(slots, r);
      var up = r() < 0.5 ? 0 : 1;
      for (i = 0; i < many; i++) {
        var kind = k === 0 ? "gun" : bag.pop(), wide = W / many;
        ships.push(plan(kind, wide * (slots[i] + 0.5) + (r() - 0.5) * wide * 0.22, 96 + ((slots[i] + up) % 2) * 92 + (r() - 0.5) * 14, colour++ % 5, o, r));
      }
      waves.push(ships);
    }
    waves.push([plan("flag", W / 2, 158, colour++ % 5, o, r)]);
    return { waves: waves, ships: n + 1, aim: Math.floor(r() * 0x7fffffff) };
  }
  function plan(kind, x, y, colour, o, r) {
    var sway = o.sway * (kind === "twin" ? 1.35 : kind === "flag" ? 1.1 : 1), edge = SHIP_R[kind] + 2;
    sway = Math.min(sway, (W - edge * 2) / 2);
    return {
      kind: kind, colour: colour, y: y, x: Math.max(edge + sway, Math.min(W - edge - sway, x)), sway: sway,
      period: o.period * (kind === "twin" ? 0.8 : kind === "heavy" ? 1.2 : 1) * (0.9 + r() * 0.2), dir: r() < 0.5 ? -1 : 1, phase: r() * TAU,
      weave: kind === "twin" ? o.weave * 1.4 : o.weave, bob: o.bob,
    };
  }
  /** Where a ship is at tick t: a drift from side to side with a quicker weave on top. The parts never add up past its sway. */
  function shipAt(p, t) {
    var a = p.phase + (p.dir * t * TAU) / p.period, w = p.weave;
    return { x: p.x + (p.sway * (Math.sin(a) + w * Math.sin(a * 2.7 + 1))) / (1 + w), y: p.y + p.bob * Math.sin(a * 1.9) };
  }

  /* ---------------------------------------------------------------- small sums */
  function wrap(a) {
    a = (a + Math.PI) % TAU;
    return (a < 0 ? a + TAU : a) - Math.PI;
  }
  function near(ax, ay, bx, by, r) {
    return (ax - bx) * (ax - bx) + (ay - by) * (ay - by) < r * r;
  }
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  /** How fast a missile swings after so many laps, radians a tick. */
  function pace(laps) {
    var k = Math.min(3, laps), i = Math.min(2, Math.floor(k));
    return TAU / (LAP[i] + (LAP[i + 1] - LAP[i]) * (k - i));
  }
  /** How fast it leaves: a half turn is a slow lob, three laps is more than twice that. */
  function throwSpeed(laps) {
    return 3.1 + 1.5 * Math.min(3, laps);
  }
  function laps(m) {
    return m.swept / TAU;
  }
  var missileR = function (m) {
    return m.big ? 12 : 9;
  };

  /* ---------------------------------------------------------------- the state */
  function init(seed, level, feel) {
    var f = {}, k;
    for (k in FEEL) f[k] = feel && k in feel ? feel[k] : FEEL[k];
    return {
      level: level, o: LEVELS[level], feel: f, plan: deal(seed, level), rnd: rng(seed ^ 0x5bd1e995), t: 0, wave: -1, gapT: 0, next: 1,
      ships: [], falling: [], shots: [], held: [], well: null, cool: 0, press: null, domes: [DOME_HITS, DOME_HITS, DOME_HITS],
      volley: 0, volleys: {}, fireAt: 0, firing: [], sunk: 0, returned: 0, full: 0, best: 0, blinks: [], lifts: 0, nearly: [], acted: false, ended: 0, endT: 0, said: [],
    };
  }
  function say(s, k, x, y, more) {
    var m = { t: s.t, k: k, x: x, y: y };
    if (more) for (var i in more) m[i] = more[i];
    s.said.push(m);
  }
  function shipOf(s, colour) {
    for (var i = 0; i < s.ships.length; i++) if (s.ships[i].plan.colour === colour) return s.ships[i];
    return null;
  }
  /** The way a held missile points if it left now: along its circle. */
  function heading(s, m) {
    return wrap(m.th + s.well.dir * Math.PI / 2);
  }
  function ready(m) {
    return m.swept >= READY;
  }

  /** The missile that a blink sends. Null when none has swung far enough yet. */
  function frontOf(s) {
    if (!s.well) return null;
    var best = null, i, m, v, low = Infinity;
    for (i = 0; i < s.held.length; i++) {
      m = s.held[i];
      if (!ready(m)) continue;
      if (s.feel.front === "queue") return m;
      v = untilHome(s, m);
      if (v < low) {
        low = v;
        best = m;
      }
    }
    return best;
  }
  /** Ticks until a held missile next points at its own ship (the "lined" way only). */
  function untilHome(s, m) {
    var q = shipOf(s, m.colour);
    if (!q) return 9999;
    var turn = wrap(Math.atan2(q.y - m.y, q.x - m.x) - heading(s, m)) * s.well.dir;
    if (turn < -0.12) turn += TAU;
    return turn / pace(laps(m));
  }

  /**
   * Where a held missile would go, let go of now. A line that only just passes its own ship is turned onto the ship's edge, leading
   * its drift; a thumb a shade late gets a little more. `home`: it will reach its own ship with nothing in the way.
   */
  function aim(s, m) {
    var a = heading(s, m), v = throwSpeed(laps(m)), q = shipOf(s, m.colour), out = { a: a, v: v, ship: q, home: false };
    if (!q) return out;
    var p = q, d = 0, i;
    for (i = 0; i < 4; i++) {
      d = Math.hypot(p.x - m.x, p.y - m.y);
      p = shipAt(q.plan, s.t + d / v);
    }
    var off = wrap(Math.atan2(p.y - m.y, p.x - m.x) - a), half = Math.atan2(SHIP_R[q.kind] + missileR(m) - 7, d), past = Math.abs(off) - half;
    if (past > 0) {
      var late = off * s.well.dir < 0 ? pace(laps(m)) * 2 : 0;
      if (past > s.o.assist * DEG + late) return out;
      out.a = wrap(a + (off > 0 ? past : -past));
    }
    // Is another ship in the way? A heavy shot goes through.
    if (laps(m) < HEAVY_LAPS) {
      var steps = Math.ceil(d / v);
      for (i = 2; i < steps; i += 2)
        for (var k = 0; k < s.ships.length; k++) {
          var z = s.ships[k];
          if (z === q) continue;
          var at = shipAt(z.plan, s.t + i);
          if (near(at.x, at.y, m.x + Math.cos(out.a) * v * i, m.y + Math.sin(out.a) * v * i, SHIP_R[z.kind] + missileR(m) - 3)) {
            out.a = a;
            out.blocked = true;
            return out;
          }
        }
    }
    out.home = true;
    return out;
  }

  function launch(s, m, how) {
    var i = s.held.indexOf(m), go = aim(s, m), v = s.volleys[m.volley];
    s.held.splice(i, 1);
    m.a = go.a;
    m.v = go.v;
    m.power = Math.floor(laps(m));
    m.heavy = laps(m) >= HEAVY_LAPS;
    m.well = s.well.id;
    m.thrownAt = s.t;
    m.home = go.home;
    m.last = go.home && v && v.size >= 3 && v.home === v.size - 1 && v.well === s.well.id;
    m.hits = [];
    s.shots.push(m);
    say(s, "throw", m.x, m.y, { colour: m.colour, power: m.power, how: how, heavy: m.heavy });
  }
  /** Everything goes: what is yours is thrown, what is only just caught flies on. */
  function letAllGo(s, how) {
    var w = s.well, list = s.held.slice(), i;
    say(s, how, w.x, w.y, { n: list.length });
    for (i = 0; i < list.length; i++) {
      var m = list[i];
      if (how === "lift" && ready(m)) launch(s, m, "all");
      else {
        // It is theirs again, and its volley can no longer all go home.
        m.a = heading(s, m);
        m.v = m.v0;
        m.loose = 40;
        if (how === "snap") {
          // Held too long: what it held comes down on the city.
          m.v = m.v0 * 1.35;
          m.a = Math.atan2(DOME_Y - 14 - m.y, nearestDome(s, m.x) - m.x);
        }
        s.falling.push(m);
        spoil(s, m);
      }
    }
    s.held = [];
    s.well = null;
    s.cool = how === "snap" ? COOL_SNAP : COOL_LIFT;
  }
  function nearestDome(s, x) {
    var best = x, low = Infinity;
    for (var k = 0; k < 3; k++)
      if (s.domes[k] && Math.abs(domeX(k) - x) < low) {
        low = Math.abs(domeX(k) - x);
        best = domeX(k);
      }
    return best;
  }
  function spoil(s, m) {
    var v = s.volleys[m.volley];
    if (v) v.lost = true;
  }

  /* ---------------------------------------------------------------- the thumb */
  /** What the thumb did, in order: {k:"down"|"move"|"up", x, y}, the place where the well should be, world px. */
  function thumb(s, e) {
    var w = s.well;
    if (e.k === "down") {
      s.press = { x: e.x, y: e.y, dx: 0, dy: 0, used: false };
      if (w && w.off > 0) {
        if (near(e.x, e.y, w.lx, w.ly, s.feel.near)) {
          // Back in time: a blink. The well stays where it is and the thumb carries on from there.
          s.press.dx = w.x - e.x;
          s.press.dy = w.y - e.y;
          s.press.used = true;
          if (s.feel.leave === "wait") {
            var f = frontOf(s);
            if (f) {
              launch(s, f, "blink");
              w.sent = true;
            }
          }
          if (w.sent) {
            s.blinks.push(w.off);
            say(s, "blink", w.x, w.y, { ticks: w.off });
          }
          w.off = 0;
          w.sent = false;
        } else {
          // Somewhere else: that was a lift, and this is a new well.
          letAllGo(s, "lift");
          s.cool = 0;
        }
      } else if (s.goneAt && s.t - s.goneAt < 14 && s.goneN) {
        s.nearly.push(s.t - s.goneAt + s.feel.blink);
      }
    } else if (e.k === "move") {
      if (s.press) {
        s.press.x = e.x;
        s.press.y = e.y;
      }
    } else {
      s.press = null;
      if (w && !w.off) {
        w.off = 0.001;
        w.lx = e.x;
        w.ly = e.y;
        w.sent = false;
        if (s.feel.leave === "now") {
          var g = frontOf(s);
          if (g) {
            launch(s, g, "blink");
            w.sent = true;
          }
        }
        // Nothing sent and nothing held: the well simply closes. After the only one has gone, it still waits a blink for the thumb.
        if (!s.held.length && !w.sent) {
          say(s, "lift", w.x, w.y, { n: 0 });
          w.off = s.feel.blink;
        }
      }
    }
  }

  /* ---------------------------------------------------------------- one tick */
  function step(s, events) {
    if (s.ended) return;
    var o = s.o, i, k, m, q, w;
    s.t++;
    if (s.said.length > 80) s.said = s.said.filter(function (e) { return e.t > s.t - 150; });
    if (s.cool) s.cool--;
    if (events) for (i = 0; i < events.length; i++) thumb(s, events[i]);

    /* The well. */
    w = s.well;
    if (w && w.off > 0) {
      w.off++;
      if (w.off > s.feel.blink + 1) {
        s.goneN = s.held.length;
        s.goneAt = s.t;
        if (s.held.length) s.lifts++;
        if (s.held.length) letAllGo(s, "lift");
        else {
          s.well = null;
          s.cool = COOL_LIFT;
        }
      }
    }
    if (!s.well && s.press && !s.press.used && !s.cool) {
      s.press.used = s.acted = true;
      s.well = { id: s.next++, x: clamp(s.press.x, WELL.left, WELL.right), y: clamp(s.press.y, WELL.top, WELL.bottom), t: 0, dir: 0, strain: 0, off: 0, sent: false };
      say(s, "well", s.well.x, s.well.y);
    }
    w = s.well;
    var flow = w && w.off > 0 ? s.feel.hang : 1;
    if (w) {
      w.t++;
      if (s.press && !w.off) {
        var tx = clamp(s.press.x + s.press.dx, WELL.left, WELL.right), ty = clamp(s.press.y + s.press.dy, WELL.top, WELL.bottom), dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy);
        if (d > WELL.speed) {
          dx *= WELL.speed / d;
          dy *= WELL.speed / d;
        }
        w.x += dx;
        w.y += dy;
      }
      if (s.held.length) w.strain += flow;
      else {
        w.strain = 0;
        w.dir = 0;
      }
      if (w.strain > o.hold) {
        letAllGo(s, "snap");
        w = null;
      }
    }

    /* The waves. */
    if (!s.ships.length) {
      if (s.wave >= s.plan.waves.length - 1) {
        // The last shots already on their way still count.
        if (!s.shots.length || s.gapT++ > 60) return end(s, 1);
      } else if (++s.gapT > 22) {
        s.gapT = 0;
        s.wave++;
        for (i = 0; i < s.plan.waves[s.wave].length; i++) {
          var p = s.plan.waves[s.wave][i];
          s.ships.push({ id: s.next++, kind: p.kind, plan: p, x: p.x, y: -80, in: 0, armour: o.armour && p.kind === "heavy" ? 2 : 0, hp: p.kind === "flag" ? o.plates : p.kind === "gun" ? 2 : 3, most: p.kind === "flag" ? o.plates : p.kind === "gun" ? 2 : 3, hit: 0, load: 0 });
        }
        s.firing = [];
        s.fireAt = s.t + 40;
        say(s, "wave", W / 2, 200, { n: s.wave });
      }
    }
    for (i = 0; i < s.ships.length; i++) {
      q = s.ships[i];
      q.in++;
      var at = shipAt(q.plan, s.t), e = q.in < 44 ? 1 - Math.pow(1 - q.in / 44, 3) : 1;
      q.x = at.x;
      q.y = -80 + (at.y + 80) * e;
    }
    volleys(s);

    /* What the well holds. */
    w = s.well;
    if (w && !(w.off > 0))
      for (i = s.falling.length - 1; i >= 0; i--) {
        m = s.falling[i];
        if (m.loose || s.held.length >= MAX_HELD || !near(w.x, w.y, m.x, m.y, REACH)) continue;
        s.falling.splice(i, 1);
        caught(s, m);
      }
    if (w)
      for (i = 0; i < s.held.length; i++) {
        m = s.held[i];
        var lane = LANES[Math.min(i, LANES.length - 1)], was = Math.floor(laps(m));
        m.heldT++;
        m.om += (w.dir * pace(laps(m)) - m.om) * 0.14;
        m.th = wrap(m.th + m.om * flow);
        if (m.om * w.dir > 0) m.swept += Math.abs(m.om) * flow;
        m.r += (lane - m.r) * 0.1 * Math.max(flow, 0.5);
        m.x = w.x + Math.cos(m.th) * m.r;
        m.y = w.y + Math.sin(m.th) * m.r;
        if (!m.said && ready(m)) {
          m.said = true;
          say(s, "yours", m.x, m.y, { colour: m.colour });
        }
        if (Math.floor(laps(m)) > was && was < HEAVY_LAPS) say(s, "lap", m.x, m.y, { colour: m.colour, n: was + 1, front: i === 0 });
      }

    /* What falls. */
    for (i = s.falling.length - 1; i >= 0; i--) {
      m = s.falling[i];
      if (m.loose) m.loose--;
      m.x += Math.cos(m.a) * m.v;
      m.y += Math.sin(m.a) * m.v;
      if (m.x < -30 || m.x > W + 30 || m.y < -60) {
        s.falling.splice(i, 1);
        spoil(s, m);
      } else if (struck(s, m)) {
        s.falling.splice(i, 1);
        spoil(s, m);
      }
    }

    /* What you threw. */
    for (i = s.shots.length - 1; i >= 0; i--) {
      m = s.shots[i];
      m.x += Math.cos(m.a) * m.v;
      m.y += Math.sin(m.a) * m.v;
      var over = m.x < -30 || m.x > W + 30 || m.y < -40;
      if (over || struck(s, m)) {
        s.shots.splice(i, 1);
        if (over) say(s, "wide", clamp(m.x, 14, W - 14), Math.max(14, m.y), { colour: m.colour });
        spoil(s, m);
        continue;
      }
      for (k = s.falling.length - 1; k >= 0; k--) {
        q = s.falling[k];
        if (near(q.x, q.y, m.x, m.y, 15)) {
          s.falling.splice(k, 1);
          spoil(s, q);
          say(s, "burst", q.x, q.y, { colour: q.colour });
        }
      }
      for (k = 0; k < s.ships.length; k++) {
        q = s.ships[k];
        if (m.hits.indexOf(q.id) >= 0 || !near(q.x, q.y, m.x, m.y, SHIP_R[q.kind] + missileR(m))) continue;
        m.hits.push(q.id);
        if (strike(s, m, q)) {
          var n = s.shots.indexOf(m);
          if (n >= 0) s.shots.splice(n, 1);
          break;
        }
        k = s.ships.indexOf(q) < 0 ? k - 1 : k;
      }
    }
    if (!(s.domes[0] || s.domes[1] || s.domes[2])) return end(s, 2);
    if (s.t >= RUN) end(s, 3);
  }
  function end(s, how) {
    s.ended = how;
    s.endT = s.t;
    say(s, how === 1 ? "win" : how === 2 ? "lost" : "time", W / 2, 200);
  }

  function caught(s, m) {
    var w = s.well, dx = m.x - w.x, dy = m.y - w.y, turn = dx * Math.sin(m.a) - dy * Math.cos(m.a);
    // Everything in one well goes round the same way: the first one in decides.
    if (!w.dir) w.dir = turn >= 0 ? 1 : -1;
    m.r = Math.max(8, Math.hypot(dx, dy));
    m.th = Math.atan2(dy, dx);
    m.om = clamp((turn * m.v) / (m.r * m.r), -0.06, 0.06);
    m.swept = 0;
    m.heldT = 0;
    m.said = false;
    s.held.push(m);
    var v = s.volleys[m.volley];
    if (v) {
      if (!v.well) v.well = w.id;
      if (v.well !== w.id) v.lost = true;
      v.caught++;
    }
    say(s, "catch", m.x, m.y, { colour: m.colour, n: s.held.length });
  }

  /** The ships of a wave fire together, one missile each (the flagship fires a whole volley alone). */
  function volleys(s) {
    var i, q, o = s.o, f;
    for (i = 0; i < s.ships.length; i++) s.ships[i].load = 0;
    for (i = s.firing.length - 1; i >= 0; i--) {
      f = s.firing[i];
      q = null;
      for (var k = 0; k < s.ships.length; k++) if (s.ships[k].id === f.ship) q = s.ships[k];
      if (!q) {
        s.firing.splice(i, 1);
        if (s.volleys[f.volley]) s.volleys[f.volley].lost = true;
        continue;
      }
      if (f.t - s.t < 34) q.load = Math.max(q.load, 1 - (f.t - s.t) / 34);
      if (s.t < f.t) continue;
      s.firing.splice(i, 1);
      var x = q.x + f.dx, y = q.y + SHIP_R[q.kind] - 4, big = q.kind === "heavy", v = o.speed * (big ? 0.8 : 1), to = domeFor(s, x, y, f);
      s.falling.push({ id: s.next++, from: q.id, colour: q.plan.colour, big: big, x: x, y: y, a: Math.atan2(DOME_Y - 14 - y, to - x), v: v, v0: v, volley: f.volley, loose: 0, swept: 0 });
      say(s, "fire", x, y, { colour: q.plan.colour });
    }
    if (!s.ships.length || s.firing.length || s.t < s.fireAt) return;
    // The next volley: once the last one has been dealt with, or after so long whatever you do.
    var busy = s.held.length || s.falling.length || s.shots.length;
    if (busy) s.quiet = 0;
    else s.quiet = (s.quiet || 0) + 1;
    if (s.wasVolley === s.wave && s.quiet < o.gap && s.t - s.lastVolley < o.cap) return;
    var r = s.rnd, id = ++s.volley, cx = 145 + r() * 100, order = [], n = 0;
    for (i = 0; i < s.ships.length; i++) order.push(i);
    shuffle(order, r);
    for (i = 0; i < order.length; i++) {
      q = s.ships[order[i]];
      if (q.kind === "flag") for (k = 0; k < o.plates; k++, n++) s.firing.push({ ship: q.id, dx: (k - (o.plates - 1) / 2) * 24, t: s.t + 34 + k * 17, cx: cx, wild: (r() - 0.5) * 2, volley: id });
      // A heavy fires with the rest, and its slower missile comes down last: it is the last one in the well, with the longest to wind up.
      else s.firing.push({ ship: q.id, dx: 0, t: s.t + 34 + (q.kind === "heavy" ? 16 : i * 9 + r() * 12), cx: cx, wild: (r() - 0.5) * 2, volley: id }), n++;
    }
    s.volleys[id] = { size: n, home: 0, caught: 0, well: 0, lost: false, colours: s.firing.map(function (g) { return g.ship; }) };
    s.lastVolley = s.t;
    s.wasVolley = s.wave;
    s.fireAt = s.t + 90;
    s.quiet = 0;
  }
  /** The dome a shot is aimed at: a volley comes in roughly together, more roughly on the higher levels. */
  function domeFor(s, x, y, f) {
    var best = domeX(1), low = Infinity, want = f.cx + f.wild * s.o.spread * 1.6;
    for (var k = 0; k < 3; k++) {
      if (!s.domes[k]) continue;
      var at = x + ((domeX(k) - x) * (480 - y)) / (DOME_Y - 14 - y);
      if (Math.abs(at - want) < low) {
        low = Math.abs(at - want);
        best = domeX(k);
      }
    }
    return best;
  }
  function domeX(k) {
    return 75 + k * 120;
  }
  /** A missile that has come down: on a dome's glass, or on the ground. */
  function struck(s, m) {
    for (var k = 0; k < 3; k++)
      if (s.domes[k] && near(domeX(k), DOME_Y, m.x, m.y, DOME_R + missileR(m))) {
        s.domes[k]--;
        say(s, s.domes[k] ? "crack" : "dome", domeX(k), DOME_Y, { n: k });
        return true;
      }
    if (m.y > DOME_Y) {
      say(s, "burst", m.x, m.y, { colour: m.colour });
      return true;
    }
    return false;
  }

  /** A shot of yours on a ship. True when the shot is spent. */
  function strike(s, m, q) {
    var own = q.plan.colour === m.colour, spent = true;
    q.hit = s.t;
    if (own) {
      if (q.armour && !m.heavy) {
        // Under three laps, even its own only knocks one of the two plates off.
        q.armour--;
        say(s, "strip", m.x, m.y, { colour: m.colour });
      } else {
        if (q.kind === "flag") q.hp--;
        else q.hp = 0;
        if (q.hp > 0) say(s, "hit", m.x, m.y, { colour: m.colour, own: true });
        else sink(s, q, true);
      }
      home(s, m, q);
    } else if (q.armour && !m.heavy) say(s, "armour", m.x, m.y, { colour: m.colour });
    else {
      q.armour = 0;
      q.hp -= m.heavy ? 2 : 1;
      if (q.hp <= 0) sink(s, q, false);
      else say(s, "hit", m.x, m.y, { colour: m.colour });
      spent = !m.heavy;
    }
    if (!own && spent) spoil(s, m);
    return spent;
  }
  function sink(s, q, own) {
    s.ships.splice(s.ships.indexOf(q), 1);
    s.sunk++;
    if (own) s.returned++;
    say(s, "sunk", q.x, q.y, { own: own, kind: q.kind, colour: q.plan.colour });
  }
  /** One has gone home. When the whole volley has, from one well that was never let go of, it is a full house. */
  function home(s, m, q) {
    var v = s.volleys[m.volley];
    if (!v) return;
    if (v.lost || v.well !== m.well) return;
    v.home++;
    if (!v.paths) v.paths = [];
    v.paths.push({ x: q.x, y: q.y, colour: m.colour, kind: q.kind });
    s.best = Math.max(s.best, v.home);
    if (v.home === v.size && v.size >= 3) {
      s.full++;
      say(s, "full", q.x, q.y, { n: v.size, paths: v.paths });
    } else if (v.home > 1) say(s, "chain", q.x, q.y, { n: v.home, of: v.size });
  }

  /* ---------------------------------------------------------------- the score */
  function parts(s) {
    var n = s.plan.ships, city = s.domes[0] + s.domes[1] + s.domes[2];
    return [
      { name: "To sender", got: Math.round((SCORE.sender * s.returned) / n), max: SCORE.sender },
      { name: "Ships", got: Math.round((SCORE.ships * s.sunk) / n), max: SCORE.ships },
      { name: "Full house", got: Math.round((SCORE.full * Math.min(SCORE.fullNeed, s.full)) / SCORE.fullNeed), max: SCORE.full },
      { name: "City", got: s.ended === 1 ? Math.round((SCORE.city * city) / (3 * DOME_HITS)) : 0, max: SCORE.city },
    ];
  }
  function score(s) {
    return parts(s).reduce(function (n, p) { return n + p.got; }, 0);
  }

  return {
    W: W, H: H, RUN: RUN, TAU: TAU, DEG: DEG, REACH: REACH, WELL: WELL, SHIP_R: SHIP_R, DOME_Y: DOME_Y, DOME_R: DOME_R, DOME_HITS: DOME_HITS, HEAVY_LAPS: HEAVY_LAPS, LANES: LANES, LEVELS: LEVELS, FEEL: FEEL, SCORE: SCORE,
    init: init, step: step, aim: aim, frontOf: frontOf, heading: heading, laps: laps, pace: pace, ready: ready, throwSpeed: throwSpeed, shipOf: shipOf, shipAt: shipAt, missileR: missileR, domeX: domeX, parts: parts, score: score, wrap: wrap, clamp: clamp, deal: deal,
  };
})();
globalThis.Sender = Sender;
