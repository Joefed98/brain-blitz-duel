// Rainbow Bridge prototype: the rules. No drawing here. The page and the made-up players (tools/) both run this file.
// Fixed step, 60 ticks a second. World 390 x 730, y down. A prototype: plain numbers, not the app's whole-number engine.
(() => {
  const W = 390, H = 730, R = 18, HALF = 6, REACH = R + HALF;
  const G = 0.15;            // px a tick a tick
  const FRICTION = 3 / 256;  // rolling, as today
  const VMAX = 10.3;         // the hardest throw, px a tick (about 350 px straight up)
  const LEAST_LEN = 28, FULL_LEN = 200;  // px: a bridge pulls further the longer it is, up to FULL_LEN
  const LEAN = 48;           // degrees a throw leans when the pull is at the end of the bridge
  const RATTLE = 34;         // ticks the coin rattles in the spout after Drop
  const FLOOR_Y = 655;       // no ink below this
  const SECONDS = 75;
  const DEG = Math.PI / 180;

  // win: ticks either side of the landing that throw at full strength. see: ticks of the throw shown while pulling.
  const LEVELS = {
    easy:   { name: "Easy",   potW: 96, win: 8, see: 400, ink: 3.2, slack: 1.45, fullLeft: 45, sway: 0,  slide: 38 },
    normal: { name: "Normal", potW: 80, win: 6, see: 75,  ink: 2.6, slack: 1.3,  fullLeft: 44, sway: 0,  slide: 50 },
    hard:   { name: "Hard",   potW: 68, win: 5, see: 42,  ink: 2.1, slack: 1.2,  fullLeft: 40, sway: 22, slide: 58 },
    expert: { name: "Expert", potW: 60, win: 4, see: 24,  ink: 1.8, slack: 1.12, fullLeft: 36, sway: 34, slide: 64 },
  };
  const FADE_EARLY = 12, FADE_LATE = 18, LATE_FLOOR = 0.3;

  const KINDS = ["ramp", "gap", "above", "moving", "bird", "two"];
  const ASK = {
    ramp: "A plain ramp", gap: "Across the gap", above: "A pot above you",
    moving: "A pot that moves", bird: "A bird in the way", two: "Two bridges, one drop",
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- a bridge ---------- */

  /** A finger's points into a bridge. A nearly straight stroke is pulled taut, so a shaky hand never makes a bump. */
  function bridge(raw) {
    const p = raw.filter((q, i) => !i || Math.hypot(q.x - raw[i - 1].x, q.y - raw[i - 1].y) > 0.5);
    if (p.length < 2) return null;
    let a = p[0], b = p[p.length - 1];
    const chord = Math.hypot(b.x - a.x, b.y - a.y);
    if (chord < 6) return null;
    const off = Math.max(...p.map((q) => Math.abs((q.x - a.x) * (b.y - a.y) - (q.y - a.y) * (b.x - a.x)) / chord));
    let pts;
    if (off <= Math.max(8, chord * 0.08)) pts = [a, b];
    else {
      // A real curve: even steps, then smoothed.
      const step = 10, even = [p[0]];
      let left = step;
      for (let i = 1; i < p.length; i++) {
        let from = p[i - 1];
        const to = p[i];
        let d = Math.hypot(to.x - from.x, to.y - from.y);
        while (d >= left) {
          const t = left / d;
          from = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
          even.push(from);
          d -= left;
          left = step;
        }
        left -= d;
      }
      even.push(p[p.length - 1]);
      pts = even;
      for (let k = 0; k < 3; k++) pts = pts.map((q, i) => (!i || i === pts.length - 1 ? q : { x: (pts[i - 1].x + 2 * q.x + pts[i + 1].x) / 4, y: (pts[i - 1].y + 2 * q.y + pts[i + 1].y) / 4 }));
    }
    if (b.x < a.x) {
      pts = [...pts].reverse();
      [a, b] = [b, a];
    }
    const segs = [];
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      const u = pts[i - 1], v = pts[i], l = Math.hypot(v.x - u.x, v.y - u.y);
      if (l < 0.01) continue;
      segs.push({ x: u.x, y: u.y, tx: (v.x - u.x) / l, ty: (v.y - u.y) / l, l });
      len += l;
    }
    const tx = (b.x - a.x) / chord, ty = (b.y - a.y) / chord;
    // nx, ny points up off the bridge.
    return { pts, segs, len, chord, a, b, tx, ty, nx: ty, ny: -tx, most: clamp((chord - LEAST_LEN) / (FULL_LEN - LEAST_LEN), 0.04, 1) };
  }
  const along = (br, x, y) => clamp((x - br.a.x) * br.tx + (y - br.a.y) * br.ty, 0, br.chord);
  /** How far a throw can lean each way (degrees) when the coin lands `at` px along. */
  function leanRoom(br, at) {
    const half = br.chord / 2, side = (d) => LEAN * clamp((d - 8) / half, 0, 1.25);
    return [-side(at), side(br.chord - at)];
  }
  /** Where along the bridge it is held for a lean. */
  const holdAt = (br, at, lean) => clamp(at + (lean / LEAN) * (br.chord / 2), 4, br.chord - 4);
  function throwSpeed(br, pull, lean, share) {
    const v = VMAX * Math.sqrt(clamp(pull, 0, br.most) * share);
    const c = Math.cos(lean * DEG), s = Math.sin(lean * DEG);
    return { vx: (br.nx * c - br.ny * s) * v, vy: (br.nx * s + br.ny * c) * v };
  }

  /* ---------- the coin ---------- */

  const potX = (d, t) => d.pot.x + (d.pot.amp ? d.pot.amp * Math.sin(((t / d.pot.period) + d.pot.phase) * 2 * Math.PI) : 0);
  const birdX = (b, t) => b.x + (b.amp ? b.amp * Math.sin(((t / b.period) + b.phase) * 2 * Math.PI) : 0);

  /** One tick of a coin on firm bridges. Returns null, or what happened: land, pot, bird, gone. */
  function move(c, d, bridges, t) {
    if (c.on >= 0) {
      const br = bridges[c.on];
      let s = br.segs[c.seg];
      c.sp += G * s.ty;
      c.sp -= c.sp * FRICTION;
      if (Math.abs(c.sp) < 0.02 && Math.abs(s.ty) < 0.03) c.sp = 0;
      c.u += c.sp;
      let off = false;
      while (c.u > s.l || c.u < 0) {
        const j = c.u < 0 ? c.seg - 1 : c.seg + 1, n = br.segs[j];
        if (!n) { off = true; break; }
        const dot = s.tx * n.tx + s.ty * n.ty;
        if (dot < 0.2) { off = true; break; }
        c.u = c.u < 0 ? n.l + c.u : c.u - s.l;
        c.sp *= dot > 0.985 ? 1 : dot;
        c.seg = j;
        s = n;
      }
      const u = clamp(c.u, 0, s.l);
      c.x = s.x + s.tx * u + s.ty * REACH;
      c.y = s.y + s.ty * u - s.tx * REACH;
      c.still = Math.abs(c.sp) < 0.05 ? c.still + 1 : 0;
      if (off) {
        c.vx = s.tx * c.sp;
        c.vy = s.ty * c.sp;
        c.left = c.on;
        c.on = -1;
      }
    } else {
      c.vy = Math.min(14, c.vy + G);
      const n = Math.max(1, Math.ceil(Math.hypot(c.vx, c.vy) / 4));
      const was = c.y;
      for (let k = 0; k < n; k++) {
        c.x += c.vx / n;
        c.y += c.vy / n;
        if (c.x < R) { c.x = R; c.vx = Math.max(0, c.vx); }
        if (c.x > W - R) { c.x = W - R; c.vx = Math.min(0, c.vx); }
        const hit = touch(c, bridges);
        if (hit) {
          if (hit.land) {
            const s = bridges[hit.i].segs[hit.seg];
            c.into = -(c.vx * hit.nx + c.vy * hit.ny);
            c.on = hit.i;
            c.seg = hit.seg;
            c.u = hit.u;
            c.sp = c.vx * s.tx + c.vy * s.ty;   // firm: only the speed along the bridge is kept, nothing springs back
            c.still = 0;
            c.x = s.x + s.tx * hit.u + s.ty * REACH;
            c.y = s.y + s.ty * hit.u - s.tx * REACH;
            break;
          }
          c.x = hit.px + hit.nx * REACH;
          c.y = hit.py + hit.ny * REACH;
          const vn = c.vx * hit.nx + c.vy * hit.ny;
          if (vn < 0) { c.vx -= vn * hit.nx; c.vy -= vn * hit.ny; }
        }
      }
      if (c.on < 0 && was < d.pot.y && c.y >= d.pot.y) {
        c.cross = c.x - potX(d, t);
        if (Math.abs(c.cross) <= d.pot.w / 2 + 4) return "pot";   // the rim is kind: a coin on the rim tips in, as today
      }
    }
    for (const b of d.birds) {
      const bx = birdX(b, t), dx = c.x - clamp(c.x, bx - 26, bx + 26), dy = c.y - clamp(c.y, b.y - 16, b.y + 16);
      if (dx * dx + dy * dy < R * R) return "bird";
    }
    if (c.y > H + 40) return "gone";
    return c.on >= 0 && c.into !== undefined ? "land" : null;
  }
  function touch(c, bridges) {
    let best = null;
    for (let i = 0; i < bridges.length; i++) {
      const br = bridges[i];
      for (let j = 0; j < br.segs.length; j++) {
        const s = br.segs[j], rx = c.x - s.x, ry = c.y - s.y;
        const u = clamp(rx * s.tx + ry * s.ty, 0, s.l), px = s.x + s.tx * u, py = s.y + s.ty * u;
        const d = Math.hypot(c.x - px, c.y - py);
        if (d >= REACH - 0.01 || (best && d >= best.d)) continue;
        const nx = d > 0.01 ? (c.x - px) / d : s.ty, ny = d > 0.01 ? (c.y - py) / d : -s.tx;
        const end = (u === 0 && j === 0) || (u === s.l && j === br.segs.length - 1);
        const vn = c.vx * nx + c.vy * ny;
        best = { i, seg: j, u, px, py, nx, ny, d, land: vn < 0 && ny < -0.25 && (!end || Math.abs(nx * s.tx + ny * s.ty) < 0.3) };
        if (vn >= 0 && !best.land && ny < 0 && !end) best = null;   // already leaving
      }
    }
    return best;
  }
  const spoutCoin = (d) => ({ x: d.spout.x, y: d.spout.y, vx: 0, vy: 0, on: -1, seg: 0, u: 0, sp: 0, still: 0, left: -1 });
  const clone = (c) => ({ ...c });

  /** The firm way on from here: to the pot, a bird, rest or the clouds; `stop` ends it at the first landing. */
  function way(c0, d, bridges, t, ticks = 600, stop = false) {
    const c = clone(c0), path = [{ x: c.x, y: c.y }];
    delete c.into;
    for (let i = 1; i <= ticks; i++) {
      const what = move(c, d, bridges, t + i);
      path.push({ x: c.x, y: c.y });
      if (what === "land") {
        delete c.into;
        if (stop) return { path, end: "land", ticks: i, i: c.on, x: c.x, y: c.y };
      } else if (what) return { path, end: what, ticks: i };
      if (c.on >= 0 && c.still > 60) return { path, end: "rest", ticks: i };
    }
    return { path, end: "more", ticks };
  }
  /** The way of a throw made from where the coin meets a bridge. */
  function throwWay(d, bridges, i, x, y, pull, lean, share, t, ticks) {
    const c = { x, y, on: -1, seg: 0, u: 0, sp: 0, still: 0, left: i, ...throwSpeed(bridges[i], pull, lean, share) };
    return way(c, d, bridges, t, ticks, true);
  }

  /* ---------- one drop ---------- */

  /** `t` is the course's own clock (moving pots and birds), which runs while the player draws too. */
  function drop(d, level, bridges, t) {
    const s = { d, L: LEVELS[level], bridges, t, tick: 0, wait: RATTLE, c: spoutCoin(d), hold: null, let: null, bag: null, next: null, end: null, plucks: [], lands: 0, path: [], top: 9999, gone: 0 };
    look(s);
    return s;
  }
  /** Works out which bridge the coin reaches next, and when. */
  function look(s) {
    const w = way(s.c, s.d, s.bridges, s.t + s.wait, 500, true);
    s.next = w.end === "land" ? { i: w.i, x: w.x, y: w.y, at: s.tick + s.wait + w.ticks, t: s.t + s.wait + w.ticks } : null;
  }
  /** The bridge a pull takes hold of now: the one the coin reaches next, or else the one it is on. */
  function target(s) {
    if (s.end) return null;
    if (s.bag) return s.bag;
    if (s.next) return s.next;
    if (s.c.on >= 0) return { i: s.c.on, x: s.c.x, y: s.c.y, at: s.tick, t: s.t };
    return null;
  }
  /** Every bridge the coin will land on if nothing is plucked, in order. */
  function landings(s) {
    const d = s.d, c = clone(s.c), out = [];
    let t = s.t + (s.wait ?? 0), n = s.wait ?? 0;
    delete c.into;
    for (let k = 1; k < 500; k++) {
      const what = move(c, d, s.bridges, t + k);
      if (what === "land") {
        delete c.into;
        out.push({ i: c.on, x: c.x, y: c.y, at: (s.tick ?? 0) + n + k, t: t + k });
      } else if (what || c.still > 60) break;
    }
    return out;
  }
  /** Takes hold: of bridge `i` where one is asked for and the coin will reach it, or else of the next one. */
  function grab(s, i = -1) {
    const g = (i >= 0 && !s.bag && landings(s).find((n) => n.i === i)) || target(s);
    if (!g) return false;
    s.hold = { ...g, pull: 0, lean: 0 };
    if (s.c.on === g.i && !s.next) s.bag = { ...g, late: 40 };
    return true;
  }
  /** pull 0 to 1, lean in degrees; both kept within what this bridge allows. */
  function pull(s, amount, lean) {
    const h = s.hold;
    if (!h) return;
    const br = s.bridges[h.i], [lo, hi] = leanRoom(br, along(br, h.x, h.y));
    h.asked = amount;
    h.pull = clamp(amount, 0, br.most);
    h.lean = clamp(lean, lo, hi);
  }
  function release(s) {
    const h = s.hold;
    s.hold = null;
    if (!h) return null;
    if (h.pull < 0.05) { if (s.bag) unbag(s); return null; }
    if (s.bag) {
      const late = s.bag.late;
      s.bag = null;
      return fling(s, h, late);
    }
    s.let = { ...h, tick: s.tick };
    return { i: h.i, pull: h.pull, lean: h.lean, waiting: true };
  }
  function unbag(s) {
    const g = s.bag;
    s.bag = null;
    s.c.sp = 0;
    s.c.on = g.i;
  }
  /** How much of the pull reaches the coin, `off` ticks late (minus: early). */
  function share(L, off) {
    if (off < -L.win) return clamp(1 - (-off - L.win) / FADE_EARLY, 0, 1);
    if (off > L.win + 1) return Math.max(LATE_FLOOR, 1 - (off - L.win - 1) / FADE_LATE);
    return 1;
  }
  function fling(s, h, off) {
    const m = share(s.L, off), br = s.bridges[h.i];
    const p = { i: h.i, pull: h.pull, lean: h.lean, off, share: m, most: br.most, full: h.pull >= br.most - 0.005, x: s.c.x, y: s.c.y, tick: s.tick };
    s.plucks.push(p);
    if (m < 0.06) return p;
    const v = throwSpeed(br, h.pull, h.lean, m);
    Object.assign(s.c, v, { on: -1, left: h.i, still: 0 });
    delete s.c.into;
    s.top = 9999;
    s.c.cross = undefined;
    look(s);
    p.flew = true;
    return p;
  }

  /** One tick. Returns events: {type: out | land | bag | fling | pot | miss}. */
  function step(s) {
    const ev = [];
    if (s.end) return ev;
    s.tick++;
    s.t++;
    if (s.wait > 0) {
      if (--s.wait === 0) ev.push({ type: "out" });
      return ev;
    }
    const c = s.c;
    if (s.bag) {
      s.bag.late++;
      s.path.push({ x: c.x, y: c.y });
      if (s.bag.late > 420) finish(s, "rest", ev);
      return ev;
    }
    const was = c.on;
    const what = move(c, s.d, s.bridges, s.t);
    s.path.push({ x: c.x, y: c.y });
    s.top = Math.min(s.top, c.y);
    if (what === "land") {
      const speed = c.into;
      delete c.into;
      s.lands++;
      s.next = null;
      const h = s.hold, l = s.let;
      if (h && h.i === c.on) {
        s.bag = { i: c.on, x: c.x, y: c.y, at: s.tick, t: s.t, late: 0 };
        ev.push({ type: "bag" });
      } else if (l && l.i === c.on && share(s.L, l.tick - s.tick) > 0.05) {
        ev.push({ type: "land", speed }, { type: "fling", p: fling(s, l, l.tick - s.tick) });
      } else {
        if (l && l.i === c.on && s.tick - l.tick < 150) s.plucks.push({ i: l.i, pull: l.pull, lean: l.lean, off: l.tick - s.tick, share: 0, most: s.bridges[l.i].most, x: c.x, y: c.y, tick: s.tick });
        ev.push({ type: "land", speed });
        look(s);
      }
      s.let = null;
    } else if (what === "pot") finish(s, "pot", ev);
    else if (what === "bird") finish(s, "bird", ev);
    else if (what === "gone") finish(s, "gone", ev);
    else if (c.on >= 0) {
      if (c.still > 150 && !s.hold) finish(s, "rest", ev);
    } else {
      if (was >= 0) ev.push({ type: "off" });
      // Below the rim with no bridge ahead: it is over, so say so at once.
      if (!s.next && c.vy > 0 && c.y > s.d.pot.y + 26) { if (++s.gone > 9) finish(s, "gone", ev); } else s.gone = 0;
    }
    return ev;
  }
  function finish(s, how, ev) {
    s.end = how === "pot" ? "pot" : "miss";
    s.how = how;
    s.hold = null;
    ev.push({ type: s.end });
  }

  /** Why a drop missed, in one plain line: {head, say, mark?, gap?}. */
  function why(s) {
    const d = s.d, c = s.c, p = s.plucks[s.plucks.length - 1], sec = (k) => (Math.abs(k) / 60).toFixed(2).replace(/0$/, "");
    const px = (v) => Math.max(1, Math.round(Math.abs(v)));
    const pot = potX(d, s.t);
    if (!s.lands) return { head: "Nothing to land on", say: "The coin fell straight past. Draw a bridge under the spout.", mark: { x: c.x, y: Math.min(c.y, H - 60) } };
    if (s.how === "bird") return { head: "Hit the bird", say: p && p.flew ? "The throw was on its way. Go over the bird or round it." : "The coin met the bird. Take it round, or throw it over.", mark: { x: c.x, y: c.y } };
    if (p && p.share === 0) return { head: "Let go too early", say: `${sec(p.off)} s before it landed. The bridge had gone still.`, mark: { x: p.x, y: p.y }, early: true };
    if (p && p.share < 0.97 && p.flew) {
      const pct = Math.round(p.share * 100);
      return { head: p.off < 0 ? "Let go too early" : "Let go too late", say: `${sec(p.off)} s ${p.off < 0 ? "before" : "after"} it landed, so only ${pct}% of your pull reached the coin.`, mark: { x: p.x, y: p.y }, early: p.off < 0 };
    }
    if (p && p.flew) {
      if (s.top > d.pot.y - 2) {
        const low = px(s.top - d.pot.y) + 4;
        return { head: "Not high enough", say: p.full ? `${low} px under the rim, and that was all this bridge had. Draw it longer.` : `Good timing, but ${low} px under the rim. Pull further.`, mark: { x: c.x, y: Math.min(s.top, c.y) }, low: true };
      }
      const dx = c.cross ?? c.x - pot, went = Math.sign(pot - p.x) || 1, short = dx * went < 0;
      const gap = px(Math.abs(dx) - d.pot.w / 2);
      return { head: short ? "Fell short" : "Went too far", say: short ? (p.full ? `Good timing, ${gap} px short, and that was all this bridge had. Draw it longer.` : `Good timing, ${gap} px short of the pot. Pull further.`) : `Good timing, ${gap} px past the pot. Pull less.`, mark: { x: pot + dx, y: d.pot.y }, gap: dx };
    }
    if (s.how === "rest") return { head: "The coin stopped", say: "A firm, flat bridge holds the coin. Slope it, or pluck it.", mark: { x: c.x, y: c.y } };
    const top = Math.min(...s.path.map((q) => q.y));
    if (top > d.pot.y || d.spout.y > d.pot.y) return { head: "No pluck", say: "A rolling coin cannot climb to this pot. Pull the bridge and throw it.", mark: { x: c.x, y: c.y } };
    const dx = c.cross ?? c.x - pot, went = Math.sign(pot - d.spout.x) || 1, short = dx * went < 0, gap = px(Math.abs(dx) - d.pot.w / 2);
    return { head: short ? "Rolled off short" : "Rolled too far", say: short ? `${gap} px short of the pot. Reach further, or pluck it.` : `${gap} px past the pot. Slope it less.`, mark: { x: pot + dx, y: d.pot.y }, gap: dx };
  }

  /* ---------- the deal ---------- */

  const flat = (x, y, len, deg, shift = 0) => {
    const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
    return bridge([{ x: x - (len / 2 - shift) * c, y: y - (len / 2 - shift) * s }, { x: x + (len / 2 + shift) * c, y: y + (len / 2 + shift) * s }]);
  };
  const inside = (br) => br && br.pts.every((p) => p.x >= 6 && p.x <= W - 6 && p.y <= FLOOR_Y && p.y >= 60);

  /** A quick sum before a throw is played out: could it come down anywhere near the pot? */
  function near(d, br, x, y, pull, lean) {
    const v = throwSpeed(br, pull, lean, 1), q = v.vy * v.vy - 2 * G * (y - d.pot.y);
    if (q < 0) return Math.abs(q) < 1;
    const end = x + v.vx * ((-v.vy + Math.sqrt(q)) / G);
    return end < R + 14 || end > W - R - 14 || Math.abs(end - d.pot.x) < d.pot.w / 2 + 16;
  }
  /** The least ink that pots a one-bridge drop with a pluck, found by trying; with some room for a real thumb. */
  function bestPluck(d) {
    let best = null;
    const dir = Math.sign(d.pot.x - d.spout.x);
    const still = { ...d, pot: { ...d.pot, amp: 0 } };
    for (let y = d.spout.y + 130; y <= 610; y += 24) {
      for (let deg = 0; deg <= 42; deg += 6) {
        // Where the coin lands does not depend on the length.
        const w = way(spoutCoin(d), d, [flat(d.spout.x, y, 48, deg * dir)], 0, 300, true);
        if (w.end !== "land") continue;
        const pots = (br, P, lean) => near(still, br, w.x, w.y, P, lean) && throwWay(still, [br], 0, w.x, w.y, P, lean, 1, w.ticks, 300).end === "pot";
        for (let len = 48; len <= 230; len += 6) {
          if (best && len >= best.len) break;
          const br = flat(d.spout.x, y, len, deg * dir);
          if (!inside(br)) break;
          const P = br.most;
          if (pots(br, P * 0.94, 0) && pots(br, P * 0.91, 0) && pots(br, P * 0.97, 0) && pots(br, P * 0.94, 2) && pots(br, P * 0.94, -2)) best = { len, y, deg: deg * dir, pull: P * 0.94, lean: 0 };
        }
      }
    }
    return best;
  }
  /** The least ink that pots it with no pluck: one straight firm bridge. */
  function bestFirm(d, most = 420) {
    let best = null;
    const dir = Math.sign(d.pot.x - d.spout.x), still = { ...d, pot: { ...d.pot, amp: 0 } };
    for (let y = d.spout.y + 60; y <= 600; y += 14)
      for (let deg = 6; deg <= 62; deg += 4)
        for (const back of [18, 40])
          for (let len = 44; len <= most; len += 10) {
            if (best && len >= best.len) break;
            const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
            const a = { x: d.spout.x - dir * back * c, y: y - back * s }, b = { x: d.spout.x + dir * (len - back) * c, y: y + (len - back) * s };
            if (b.x < 6 || b.x > W - 6 || b.y > FLOOR_Y || a.x < 6 || a.x > W - 6) break;
            const w = way(spoutCoin(still), still, [bridge([a, b])], 0, 500);
            if (w.end === "pot") best = { len, a, b };
          }
    return best;
  }
  /** Two bridges: a firm one that rolls the coin under the flock, and one to pluck. */
  function bestTwo(d, tries, r) {
    let best = null;
    const dir = Math.sign(d.pot.x - d.spout.x), least = d.wall + 20;
    for (let k = 0; k < tries; k++) {
      const deg = 14 + r() * 34, back = 16 + r() * 8, len = 48 + r() * 60, y = least - 100 + r() * 130;
      const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
      const one = bridge([{ x: d.spout.x - dir * back * c, y: y - back * s }, { x: d.spout.x + dir * (len - back) * c, y: y + (len - back) * s }]);
      if (!inside(one)) continue;
      const y2 = y + 50 + r() * 130;
      if (y2 > 640) continue;
      // Where the coin comes down to that height.
      const w = way(spoutCoin(d), d, [one], 0, 400);
      if (w.end === "bird") continue;
      const at = w.path.find((q, i) => i > 20 && q.y > y2 - REACH && Math.abs(q.x - d.spout.x) > 40);
      if (!at) continue;
      const len2 = 70 + r() * 140, deg2 = (-8 + r() * 26) * dir;
      if (best && len + len2 >= best.len) continue;
      const two = flat(at.x, y2, len2, deg2);
      if (!inside(two)) continue;
      const all = [one, two], first = way(spoutCoin(d), d, all, 0, 400, true);
      if (first.end !== "land" || first.i !== 0) continue;
      const c1 = spoutCoin(d);
      let hit = null;
      for (let t = 1; t < 400 && !hit; t++) {
        const e = move(c1, d, all, t);
        if (e === "land") { delete c1.into; if (c1.on === 1) hit = { x: c1.x, y: c1.y, t }; }
        else if (e) break;
      }
      if (!hit) continue;
      for (const f of [0.95, 0.85, 0.75]) {
        const ok = [[f, 0], [f * 0.96, 0], [f, 2], [f, -2]].every(([p, l]) => throwWay(d, all, 1, hit.x, hit.y, p * two.most, l, 1, hit.t, 400).end === "pot");
        if (ok) { best = { len: len + len2, one, two, pull: f * two.most, lean: 0 }; break; }
      }
    }
    return best;
  }

  function lay(kind, r, L, level) {
    const u = (a, b) => a + (b - a) * r();
    const d = { kind, spout: { x: 0, y: 84 }, pot: { x: 0, y: 0, w: L.potW, amp: 0, period: 280, phase: r() }, birds: [] };
    const edge = L.potW / 2 + 48;
    if (kind === "ramp") {
      d.spout.x = u(92, 128);
      // The first drop is for everybody: a wide pot, high enough that nearly any slope towards it goes in, at every level.
      d.pot.x = d.spout.x + u(136, 162);
      d.pot.y = u(322, 350);
      d.pot.w = 130;
    } else if (kind === "gap") {
      d.spout.x = u(70, 92);
      d.pot.x = u(272, W - edge);
      d.pot.y = u(262, 296);
    } else if (kind === "above") {
      d.spout.x = u(74, 104);
      d.spout.y = u(236, 262);
      d.pot.x = u(262, W - edge);
      d.pot.y = d.spout.y - u(16, 40);
    } else if (kind === "moving") {
      d.spout.x = u(66, 90);
      d.pot.amp = L.slide;
      d.pot.x = W - edge - d.pot.amp + 6;
      d.pot.y = u(250, 282);
      d.pot.period = level === "expert" ? 240 : level === "hard" ? 270 : 320;
    } else if (kind === "bird") {
      d.spout.x = u(72, 96);
      d.pot.x = u(276, W - edge);
      d.pot.y = u(306, 340);
      const x = (d.spout.x + d.pot.x) / 2 + u(-6, 14), y = d.pot.y - u(76, 96);
      d.birds.push({ x, y, amp: L.sway, period: 220, phase: r() });
      d.birds.push({ x: x + u(-14, 14), y: y + 58, amp: L.sway, period: 220, phase: r() });
    } else {
      d.spout.x = u(56, 66);
      d.pot.x = u(306, W - L.potW / 2 - 24);
      d.pot.y = u(306, 330);
      const x = u(146, 154), foot = u(384, 404);
      for (let y = foot; y > 40; y -= 60) d.birds.push({ x: x + (d.birds.length % 2 ? 6 : -6), y, amp: 0, period: 200, phase: r() });
      d.wall = foot + 16;
    }
    return d;
  }
  function mirror(d) {
    return { ...d, spout: { ...d.spout, x: W - d.spout.x }, pot: { ...d.pot, x: W - d.pot.x, phase: d.pot.phase + 0.5 }, birds: d.birds.map((b) => ({ ...b, x: W - b.x, phase: b.phase + 0.5 })) };
  }
  /** One drop, dealt and proved: tried again until it asks what it should. */
  function dealOne(kind, r, level) {
    const L = LEVELS[level];
    for (let k = 0; ; k++) {
      let d = lay(kind, r, L, level);
      if (r() < 0.5) d = mirror(d);
      let need, firm = null, pluck = null;
      if (kind === "two") {
        const one = bestPluck(d);
        if (one) continue;
        pluck = bestTwo(d, 1500, r);
        if (!pluck) continue;
        need = pluck.len;
      } else {
        pluck = bestPluck(d);
        firm = kind === "above" ? null : bestFirm(d);   // nothing rolls up to a pot above the spout
        if (kind === "ramp") {
          if (!firm || firm.len > 130) continue;
          need = Math.max(64, firm.len);
        } else {
          if (!pluck) continue;
          if (firm && firm.len < pluck.len * 1.35) continue;   // the pluck must be the cheaper way
          need = pluck.len;
        }
      }
      d.goal = Math.round(need * L.slack);
      d.ink = Math.round(Math.max(kind === "ramp" ? 230 : 0, d.goal * L.ink / L.slack * 1.1, d.goal * 1.35));
      d.proof = { pluck, firm, tries: k + 1 };
      return d;
    }
  }
  const deal = (seed, level) => {
    const r = random(seed);
    return KINDS.map((k) => dealOne(k, r, level));
  };

  /* ---------- the score, as today: coins 120, ink 48, speed 32 ---------- */

  const inkPoints = (used, goal) => 8 * clamp(2 - used / goal, 0, 1);
  function score(level, done, secondsLeft) {
    const coins = done.filter(Boolean).length;
    const ink = done.reduce((n, x) => n + (x ? inkPoints(x.used, x.goal) : 0), 0);
    const speed = coins === 6 ? 32 * clamp(secondsLeft / LEVELS[level].fullLeft, 0, 1) : 0;
    return { coins, coinPts: coins * 20, ink: Math.round(ink), speed: Math.round(speed), total: Math.round(coins * 20 + ink + speed) };
  }

  globalThis.RB = {
    W, H, R, HALF, REACH, G, VMAX, FULL_LEN, LEAN, RATTLE, FLOOR_Y, SECONDS, LEVELS, KINDS, ASK, FADE_EARLY, FADE_LATE,
    random, bridge, along, leanRoom, holdAt, throwSpeed, potX, birdX, move, spoutCoin, way, throwWay, flat, landings, drop, target, grab, pull, release, step, share, why,
    deal, dealOne, bestPluck, bestFirm, bestTwo, inkPoints, score, clamp,
  };
})();
