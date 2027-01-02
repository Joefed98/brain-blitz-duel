/* The Divide, rough prototype (31 Dec 2026): the rules alone, no drawing. The page (game.js) and the made-up players
 * (players.js) both run this same file. A prototype: it uses ordinary decimals, so a real build needs its own integer sim,
 * its own stamp and its own checks. Nothing in the app imports it.
 *
 * Units: one cell is 1. The open field is 20 across and 34 down; a thin rail (your land) runs round it. Cells are numbered
 * on a 22 x 36 lattice whose outer ring is the rail. 60 ticks a second. `step` changes the state it is given. */
globalThis.Divide = (() => {
  const COLS = 22, ROWS = 36, N = COLS * ROWS, W = 20, H = 34, RAIL = 1 / 3;
  const TICKS = 75 * 60, GOAL = 0.75, LIVES = 3;
  const SPEED = 7 / 60, RUN = 11 / 60; // you: seven cells a second out on the wire, eleven on your own land (ten for both today)
  const R = 0.3; // a spark's core, as drawn
  const REACH = 0.42; // core to the middle of the wire: a touch
  /** Lightning puts out sparks in a pocket this many times bigger than a wire can. Only a cage made with the wire charges you. */
  const BOLT_CAGE = 3;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // up, right, down, left

  /** `speed` cells a second at the start; `rush` how much faster by three quarters claimed; `cage` the biggest pocket that
   * puts a spark out, cells; `smoulder` ticks a touched wire glows before the fire runs, `fire` how fast it then runs; `turn` how hard a hunter turns, radians a second. */
  const LEVELS = {
    easy: { name: "Easy", bouncers: 3, hunters: 1, speed: 5.0, rush: 0.75, patrol: 5, fire: 18, smoulder: 26, cage: 40, turn: 1.5, blocks: 3 },
    normal: { name: "Normal", bouncers: 4, hunters: 2, speed: 5.8, rush: 0.9, patrol: 6, fire: 23, smoulder: 21, cage: 34, turn: 1.9, blocks: 4 },
    hard: { name: "Hard", bouncers: 5, hunters: 3, speed: 6.5, rush: 0.95, patrol: 7, fire: 27, smoulder: 18, cage: 30, turn: 2.3, blocks: 4 },
    expert: { name: "Expert", bouncers: 6, hunters: 4, speed: 7.2, rush: 1.0, patrol: 8, fire: 31, smoulder: 16, cage: 28, turn: 2.7, blocks: 5 },
  };
  /** Score, 200 in all. A cut is worth its size squared: twice the land, four times the points. */
  const SCORE = { cuts: 110, full: 3 * 0.25 * 0.25, beacon: 8, cage: 10, cages: 3, time: 24, life: 6, timeFull: 20 * 60 };

  const cellOf = (c, r) => r * COLS + c;
  const isRail = (i) => i % COLS === 0 || i % COLS === COLS - 1 || i < COLS || i >= N - COLS;
  const mid = (i, n) => (i === 0 ? -RAIL / 2 : i === n + 1 ? n + RAIL / 2 : i - 0.5);
  const CX = new Float64Array(N), CY = new Float64Array(N);
  for (let i = 0; i < N; i++) { CX[i] = mid(i % COLS, W); CY[i] = mid((i / COLS) | 0, H); }
  const clampI = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const at = (x, y) => cellOf(x < 0 ? 0 : x >= W ? COLS - 1 : (x | 0) + 1, y < 0 ? 0 : y >= H ? ROWS - 1 : (y | 0) + 1);
  const move = (cell, d) => {
    const c = (cell % COLS) + DX[d], r = ((cell / COLS) | 0) + DY[d];
    return c < 0 || r < 0 || c >= COLS || r >= ROWS ? -1 : cellOf(c, r);
  };

  function rand(s) {
    let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /* ---------- the deal ---------- */
  function deal(seed, level) {
    const lv = LEVELS[level];
    const s = {
      seed, level, lv, rng: seed | 0, tick: 0, own: new Uint8Array(N), blk: new Uint8Array(N), hall: new Int16Array(N), field: W * H, land: 0,
      cell: cellOf(COLS >> 1, ROWS - 1), to: -1, prog: 0, dir: -1, want: -1, wantT: 0, px: 0, py: 0,
      trail: [], idx: new Uint16Array(N), anchor: -1, wireT: 0, fire: -1, seats: [],
      sparks: [], patrol: null, lives: LIVES, shield: 0, charge: 0, cages: 0, beacons: [], cutPts: 0, cuts: [], hits: [], saves: 0, best: 0,
      ended: "", endTick: 0, events: [],
    };
    s.px = CX[s.cell]; s.py = CY[s.cell];
    for (let i = 0; i < N; i++) if (isRail(i)) s.own[i] = 1;
    const r = () => rand(s), int = (n) => Math.floor(r() * n);
    // Three beacons, one in each third of the board.
    for (let k = 0; k < 3; k++) {
      const c = 3 + int(16), row = 3 + k * 11 + int(k === 2 ? 7 : 9);
      s.beacons.push({ cell: cellOf(c, row), got: 0 });
    }
    // Solid blocks, clear of the rail, the beacons, one another and the way in.
    const shapes = [[2, 4], [4, 2], [3, 3], [2, 3], [3, 2], [5, 2], [2, 5]];
    const boxes = [];
    for (let tries = 0; tries < 400 && boxes.length < lv.blocks; tries++) {
      const [w, h] = shapes[int(shapes.length)];
      const c = 4 + int(W - 5 - w), y = 4 + int(H - 8 - h);
      const clear = (a, b, c2, d) => c > c2 + 3 || c + w - 1 < a - 3 || y > d + 3 || y + h - 1 < b - 3;
      if (!boxes.every((b) => clear(b.c, b.y, b.c + b.w - 1, b.y + b.h - 1))) continue;
      if (s.beacons.some((b) => { const bc = b.cell % COLS, br = (b.cell / COLS) | 0; return bc >= c - 1 && bc <= c + w && br >= y - 1 && br <= y + h; })) continue;
      boxes.push({ c, y, w, h });
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { s.blk[cellOf(c + i, y + j)] = boxes.length; s.field--; }
    }
    s.boxes = boxes;
    // Sparks: spread down the board, none near where you start.
    const total = lv.bouncers + lv.hunters;
    const kinds = [];
    for (let i = 0; i < total; i++) kinds.push(i < lv.hunters ? 1 : 0);
    for (let i = total - 1; i > 0; i--) { const j = int(i + 1); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    for (let i = 0; i < total; i++) {
      let x = 0, y = 0;
      for (let t = 0; t < 200; t++) {
        x = 1.5 + r() * (W - 3); y = 1.5 + ((i + r()) / total) * (H - 9);
        let ok = !s.blk[at(x, y)];
        for (let d = 0; ok && d < 4; d++) if (s.blk[at(x + DX[d] * 0.5, y + DY[d] * 0.5)]) ok = false;
        if (ok && s.sparks.some((p) => Math.hypot(p.x - x, p.y - y) < 3) && t < 120) ok = false;
        if (ok) break;
      }
      const a = (int(4) + 0.2 + 0.6 * r()) * (Math.PI / 2);
      s.sparks.push({ k: kinds[i], x, y, vx: Math.cos(a), vy: Math.sin(a), f: 0.9 + 0.2 * r(), out: 0, awake: 0 });
    }
    // The patrol starts at the far end, going either way round.
    s.patrol = { o: cellOf(3 + int(W - 4), 1), d: 0, sense: r() < 0.5 ? 1 : -1, p: 0, x: 0, y: 0, tx: 0, ty: 0, glide: 0, gx: 0, gy: 0 };
    placePatrol(s);
    label(s);
    return s;
  }

  function clone(s) {
    return {
      ...s, own: s.own.slice(), idx: s.idx.slice(), hall: s.hall.slice(), blk: s.blk, trail: s.trail.slice(), sparks: s.sparks.map((p) => ({ ...p })),
      patrol: { ...s.patrol }, beacons: s.beacons.map((b) => ({ ...b })), cuts: s.cuts.slice(), hits: s.hits.slice(), seats: s.seats.map((f) => ({ ...f })), events: [],
    };
  }

  const solid = (s, i) => s.own[i] || s.blk[i];
  const pct = (s) => s.land / s.field;
  const pace = (s) => 1 + s.lv.rush * Math.min(1, pct(s) / GOAL);
  const out = (s) => s.trail.length > 0;
  /** How far along the wire you are, in cells from where you left. */
  const head = (s) => (s.trail.length ? s.idx[s.cell] + (s.to >= 0 ? s.prog / span(s.cell, s.to) : 0) : 0);
  const span = (a, b) => Math.abs(CX[a] - CX[b]) + Math.abs(CY[a] - CY[b]);

  /* ---------- pockets ---------- */
  const lab = new Int16Array(N), stack = new Int32Array(N);
  /** Names every separate open hall; returns their sizes. `extra` cells count as walls too. */
  function flood(s, extra) {
    lab.fill(-1);
    const sizes = [];
    for (let i = 0; i < N; i++) {
      if (lab[i] >= 0 || solid(s, i) || (extra && extra[i])) continue;
      const id = sizes.length;
      let n = 0, top = 0;
      stack[top++] = i; lab[i] = id;
      while (top) {
        const c = stack[--top];
        n++;
        // Open cells are never on the lattice's outer ring, so the four neighbours always exist.
        for (const m of [c - 1, c + 1, c - COLS, c + COLS]) if (lab[m] < 0 && !solid(s, m) && !(extra && extra[m])) { lab[m] = id; stack[top++] = m; }
      }
      sizes.push(n);
    }
    return sizes;
  }
  function label(s) { flood(s); s.hall.set(lab); }

  /** What closing a wire through `cells` would do now: each pocket's size, its sparks and what becomes of it. */
  function judge(s, cells, bolt) {
    const wall = new Uint8Array(N);
    for (const c of cells) wall[c] = 1;
    const sizes = flood(s, wall);
    const names = lab.slice();
    const held = sizes.map(() => []);
    let live = 0;
    s.sparks.forEach((p, i) => {
      if (p.out) return;
      live++;
      let c = at(p.x, p.y);
      if (names[c] < 0) c = nearestOpen(p.x, p.y, (m) => names[m] >= 0);
      if (c >= 0) held[names[c]].push(i);
    });
    let keep = -1;
    if (!live) sizes.forEach((n, i) => { if (keep < 0 || n > sizes[keep]) keep = i; });
    const fate = sizes.map((n, i) => (held[i].length ? (n <= s.lv.cage * (bolt ? BOLT_CAGE : 1) ? "cage" : "open") : i === keep ? "open" : "claim"));
    let gain = cells.filter((c) => !solid(s, c)).length;
    fate.forEach((f, i) => { if (f !== "open") gain += sizes[i]; });
    return { names, sizes, held, fate, gain, pct: gain / s.field, wall };
  }
  function nearestOpen(x, y, ok) {
    let best = -1, bd = 1e9;
    for (let i = 0; i < N; i++) {
      if (isRail(i) || !ok(i)) continue;
      const d = (CX[i] - x) ** 2 + (CY[i] - y) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  /** The cells a straight line from `cell` crosses before it meets your land (the charged cut goes through blocks). */
  function line(s, cell, d) {
    const cells = [];
    for (let c = move(cell, d); c >= 0; c = move(c, d)) {
      if (s.own[c]) return { cells, end: c };
      cells.push(c);
    }
    return null;
  }

  /* ---------- a cut closes ---------- */
  const cutPoints = (p) => (SCORE.cuts * p * p) / SCORE.full;
  function close(s, cells, end, bolt) {
    const j = judge(s, cells, bolt);
    const took = [];
    for (const c of cells) if (!s.own[c]) { if (!s.blk[c]) took.push(c); s.own[c] = 1; }
    for (let i = 0; i < N; i++) if (j.names[i] >= 0 && j.fate[j.names[i]] !== "open") { s.own[i] = 1; took.push(i); }
    let caged = 0;
    j.fate.forEach((f, k) => {
      if (f !== "cage") return;
      for (const i of j.held[k]) { const p = s.sparks[i]; p.out = s.tick; caged++; s.events.push({ e: "cage", x: p.x, y: p.y, i }); }
    });
    // A block your land touches is yours, all of it (it counts for no land).
    s.boxes.forEach((b, k) => {
      let touch = false;
      const cs = [];
      for (let i = 0; i < b.w; i++) for (let q = 0; q < b.h; q++) {
        const c = cellOf(b.c + i, b.y + q);
        cs.push(c);
        if (s.own[c]) touch = true;
        for (let d = 0; d < 4; d++) { const m = move(c, d); if (s.own[m] && s.blk[m] !== k + 1) touch = true; }
      }
      if (touch) for (const c of cs) s.own[c] = 1;
    });
    s.land += took.length;
    const p = took.length / s.field, pts = cutPoints(p);
    s.cutPts += pts;
    s.cages += caged;
    s.best = Math.max(s.best, p);
    const saved = s.fire >= 0 && !bolt;
    if (saved) s.saves++;
    s.cuts.push({ t: s.tick, n: took.length, p, pts, caged, bolt: bolt ? 1 : 0, saved: saved ? 1 : 0 });
    s.events.push({ e: "cut", end, cells: took, p, pts, caged, bolt, saved, wire: cells.slice() });
    for (const b of s.beacons) if (!b.got && s.own[b.cell]) { b.got = s.tick; s.events.push({ e: "beacon", x: CX[b.cell], y: CY[b.cell] }); }
    for (const c of s.trail) s.idx[c] = 0;
    s.trail = []; s.anchor = -1; s.fire = -1; s.seats = [];
    for (const q of s.sparks) if (!q.out && solid(s, at(q.x, q.y))) {
      const c = nearestOpen(q.x, q.y, (m) => !solid(s, m));
      if (c >= 0) { q.x = CX[c]; q.y = CY[c]; }
    }
    if (caged && !bolt) { s.charge = 1; s.events.push({ e: "charge" }); }
    label(s);
    movePatrolHome(s);
    if (pct(s) >= GOAL) finish(s, "won");
  }
  function finish(s, how) { s.ended = how; s.endTick = s.tick; s.events.push({ e: "end", how }); }

  /* ---------- the patrol: it runs along the line between your land and the open ground ---------- */
  const edgeOk = (s, o, d) => !solid(s, o) && s.own[move(o, d)];
  function placePatrol(s) {
    const q = s.patrol, t = (q.d + (q.sense > 0 ? 1 : 3)) % 4;
    q.tx = DX[t]; q.ty = DY[t];
    q.x = CX[q.o] + DX[q.d] * 0.5 + DX[t] * (q.p - 0.5);
    q.y = CY[q.o] + DY[q.d] * 0.5 + DY[t] * (q.p - 0.5);
  }
  function movePatrolHome(s) {
    const q = s.patrol;
    if (edgeOk(s, q.o, q.d)) return;
    let best = null, bd = 1e9;
    for (let i = 0; i < N; i++) {
      if (solid(s, i)) continue;
      for (let d = 0; d < 4; d++) {
        if (!edgeOk(s, i, d)) continue;
        const x = CX[i] + DX[d] * 0.5, y = CY[i] + DY[d] * 0.5;
        let k = Math.hypot(x - q.x, y - q.y);
        if (Math.hypot(x - s.px, y - s.py) < 6) k += 50; // never dropped on top of you
        if (k < bd) { bd = k; best = [i, d]; }
      }
    }
    if (!best) return;
    q.gx = q.x; q.gy = q.y; q.glide = 24;
    q.o = best[0]; q.d = best[1]; q.p = 0.5;
  }
  function stepPatrol(s) {
    const q = s.patrol;
    if (q.glide > 0) { q.glide--; if (q.glide) return; }
    q.p += (s.lv.patrol * pace(s)) / 60;
    while (q.p >= 1) {
      q.p -= 1;
      const t = (q.d + (q.sense > 0 ? 1 : 3)) % 4;
      const a = move(q.o, t), b = move(a, q.d);
      if (solid(s, a)) { if (s.own[a]) q.d = t; else { q.sense = -q.sense; q.p = 1 - q.p; break; } }
      else if (!solid(s, b)) { q.o = b; q.d = (t + 2) % 4; }
      else if (s.own[b]) q.o = a;
      else { q.sense = -q.sense; break; }
    }
    if (!edgeOk(s, q.o, q.d)) movePatrolHome(s);
    placePatrol(s);
  }

  /* ---------- sparks ---------- */
  /** Nearest point of the wire within `reach` of a spark: [distance, x, y, how far along]. */
  function wireNear(s, x, y) {
    let bd = 1e9, bx = 0, by = 0, bi = 0;
    const seg = (ax, ay, cx, cy, i0, i1) => {
      const dx = cx - ax, dy = cy - ay, l2 = dx * dx + dy * dy;
      const t = l2 ? clampI(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1) : 0;
      const qx = ax + dx * t, qy = ay + dy * t, d = Math.hypot(x - qx, y - qy);
      if (d < bd) { bd = d; bx = qx; by = qy; bi = i0 + (i1 - i0) * t; }
    };
    const c = at(x, y), here = s.idx[s.cell];
    for (let dy = -COLS; dy <= COLS; dy += COLS) for (let dx = -1; dx <= 1; dx++) {
      const m = c + dy + dx, i = m >= 0 && m < N ? s.idx[m] : 0;
      if (!i || i > here) continue;
      const p = i === 1 ? s.anchor : s.trail[i - 2];
      seg(CX[p], CY[p], CX[m], CY[m], i - 1, i);
    }
    if (Math.abs(s.px - x) < 2 && Math.abs(s.py - y) < 2) seg(CX[s.cell], CY[s.cell], s.px, s.py, here, head(s));
    return [bd, bx, by, bi];
  }
  function aim(s, p) {
    let bd = 1e9, bx = s.px, by = s.py;
    const n = Math.min(s.trail.length, s.idx[s.cell]);
    for (let i = 0; i < n; i++) { const c = s.trail[i], d = (CX[c] - p.x) ** 2 + (CY[c] - p.y) ** 2; if (d < bd) { bd = d; bx = CX[c]; by = CY[c]; } }
    if ((s.px - p.x) ** 2 + (s.py - p.y) ** 2 < bd) { bx = s.px; by = s.py; }
    return [bx, by];
  }
  /** One tick of one spark. Returns how far along the wire it touched, or -1. */
  function stepSpark(s, p, spd) {
    const wired = out(s) && s.hall[s.trail[0]] === s.hall[at(p.x, p.y)];
    if (p.k && wired && s.tick - s.wireT > 21) {
      p.awake = 1;
      const [tx, ty] = aim(s, p);
      const wantA = Math.atan2(ty - p.y, tx - p.x), a = Math.atan2(p.vy, p.vx);
      let d = wantA - a;
      if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
      const m = s.lv.turn / 60, na = a + clampI(d, -m, m);
      p.vx = Math.cos(na); p.vy = Math.sin(na);
    } else p.awake = 0;
    const v = spd * p.f;
    const nx = p.x + p.vx * v;
    if (solid(s, at(nx + Math.sign(p.vx) * R, p.y))) p.vx = -p.vx; else p.x = nx;
    const ny = p.y + p.vy * v;
    if (solid(s, at(p.x, ny + Math.sign(p.vy) * R))) p.vy = -p.vy; else p.y = ny;
    if (!wired) return -1;
    const [d, qx, qy, i] = wireNear(s, p.x, p.y);
    if (d >= REACH) return -1;
    const l = d || 1, ax = d ? (p.x - qx) / l : -p.vx, ay = d ? (p.y - qy) / l : -p.vy, dot = p.vx * ax + p.vy * ay;
    if (dot < 0) { p.vx -= 2 * dot * ax; p.vy -= 2 * dot * ay; }
    // Never let a bounce leave a spark running dead straight up and down or across for ever.
    if (Math.abs(p.vx) < 0.18) p.vx = p.vx < 0 ? -0.18 : 0.18;
    if (Math.abs(p.vy) < 0.18) p.vy = p.vy < 0 ? -0.18 : 0.18;
    const n = Math.hypot(p.vx, p.vy); p.vx /= n; p.vy /= n;
    const ox = qx + ax * REACH, oy = qy + ay * REACH;
    if (!solid(s, at(ox, oy))) { p.x = ox; p.y = oy; }
    return i;
  }

  /* ---------- you ---------- */
  function canGo(s, cell, d) {
    const m = move(cell, d);
    if (m < 0) return false;
    if (out(s) && (s.idx[m] || m === s.anchor && s.trail.length < 3 || d === (s.dir + 2) % 4)) return false;
    return true;
  }
  function choose(s) {
    // On a cell's middle: take the turn asked for, else carry on.
    if (s.want >= 0) {
      if (canGo(s, s.cell, s.want)) { s.dir = s.want; s.want = -1; }
      else if (s.tick - s.wantT > 12) s.want = -1;
    }
    if (s.dir < 0) return;
    if (!canGo(s, s.cell, s.dir)) { if (!out(s)) s.dir = -1; s.to = -1; return; }
    const m = move(s.cell, s.dir);
    if (!out(s) && !s.own[m]) {
      if (s.charge) { // the charged cut
        const l = line(s, s.cell, s.dir), from = s.cell;
        s.charge = 0;
        s.events.push({ e: "bolt", from, end: l.end });
        close(s, l.cells, l.end, true);
        s.cell = l.end; s.px = CX[l.end]; s.py = CY[l.end]; s.to = -1; s.dir = -1; s.prog = 0; s.want = -1;
        s.shield = Math.max(s.shield, 45);
        return;
      }
      s.anchor = s.cell; s.wireT = s.tick;
      s.events.push({ e: "leave" });
    }
    if (!s.own[m] && !s.blk[m]) { s.trail.push(m); s.idx[m] = s.trail.length; }
    s.to = m; s.prog = 0;
  }
  function lose(s, why) {
    s.lives--;
    s.hits.push({ t: s.tick, why });
    s.events.push({ e: "hit", why, x: s.px, y: s.py, wire: s.trail.slice(), anchor: s.anchor });
    if (out(s)) { s.cell = s.anchor; for (const c of s.trail) s.idx[c] = 0; }
    s.trail = []; s.anchor = -1; s.fire = -1; s.seats = []; s.to = -1; s.dir = -1; s.prog = 0; s.want = -1;
    s.px = CX[s.cell]; s.py = CY[s.cell]; s.shield = 90;
    if (s.lives <= 0) finish(s, "lives");
  }

  /** `input`: 0 up, 1 right, 2 down, 3 left, 4 stop (on your own land), or undefined. */
  function step(s, input) {
    if (s.ended) return;
    s.tick++;
    if (input === 4) { if (!out(s)) { s.want = -1; s.halt = 1; } }
    else if (input >= 0) { s.want = input; s.wantT = s.tick; s.halt = 0; }
    if (s.shield > 0) s.shield--;
    // You.
    if (s.to < 0) choose(s);
    if (s.ended) return;
    let left = out(s) ? SPEED : RUN;
    while (s.to >= 0 && left > 0) {
      const need = span(s.cell, s.to) - s.prog;
      if (left < need - 1e-9) { s.prog += left; left = 0; break; }
      left -= need;
      const m = s.to;
      s.cell = m; s.to = -1; s.prog = 0;
      if (out(s) && (s.own[m] || s.blk[m])) {
        // Home. A wire that reaches a block is home too: the block is yours.
        s.px = CX[m]; s.py = CY[m];
        close(s, s.trail.slice(), m, false);
        // A swipe made just before home counts only if it runs along your own land: never an accidental second trip.
        s.dir = -1; if (!(s.want >= 0 && s.tick - s.wantT < 8 && s.own[move(m, s.want)])) s.want = -1;
        if (s.ended) return;
        break;
      }
      if (s.halt && !out(s)) { s.halt = 0; s.dir = -1; break; }
      choose(s);
      if (s.ended) return;
    }
    if (s.to >= 0) {
      const f = s.prog / span(s.cell, s.to);
      s.px = CX[s.cell] + (CX[s.to] - CX[s.cell]) * f; s.py = CY[s.cell] + (CY[s.to] - CY[s.cell]) * f;
    } else { s.px = CX[s.cell]; s.py = CY[s.cell]; }
    // Sparks.
    const spd = (s.lv.speed * pace(s)) / 60;
    for (const p of s.sparks) {
      if (p.out) continue;
      const i = stepSpark(s, p, spd);
      // A touch nearer you than any fire so far lights the wire there: it smoulders, then runs towards you.
      if (i >= 0 && !s.seats.some((f) => f.at >= i - 1)) {
        s.seats.push({ at: i, hold: s.lv.smoulder });
        s.events.push({ e: "fire", x: p.x, y: p.y, more: s.seats.length > 1 });
      }
    }
    let front = -1;
    for (const f of s.seats) { if (f.hold > 0) f.hold--; else f.at += s.lv.fire / 60; if (f.at > front) front = f.at; }
    // The foremost flame, smouldering or running (what the page draws); only a running one can catch you.
    s.fire = front;
    if (s.seats.some((f) => f.hold <= 0 && f.at >= head(s))) lose(s, "fire");
    if (s.ended) return;
    stepPatrol(s);
    const q = s.patrol;
    if (!out(s) && !s.shield && !q.glide && Math.hypot(q.x - s.px, q.y - s.py) < 0.62) lose(s, "patrol");
    if (!s.ended && s.tick >= TICKS) finish(s, "time");
  }

  function score(s) {
    const won = s.ended === "won";
    const cuts = Math.min(SCORE.cuts, s.cutPts);
    const beacons = SCORE.beacon * s.beacons.filter((b) => b.got).length;
    const cages = SCORE.cage * Math.min(SCORE.cages, s.cages);
    const time = won ? SCORE.time * clampI((TICKS - s.endTick) / (TICKS - SCORE.timeFull), 0, 1) : 0;
    const lives = won ? SCORE.life * (s.lives - 1) : 0; // the lives you did not need
    return { cuts, beacons, cages, time, lives, total: Math.round(cuts + beacons + cages + time + lives) };
  }

  return { COLS, ROWS, N, W, H, RAIL, TICKS, GOAL, LIVES, SPEED, RUN, R, REACH, DX, DY, LEVELS, SCORE, CX, CY, at, move, solid, isRail, cellOf, deal, clone, step, stepSpark, judge, line, head, out, pct, pace, score, cutPoints, canGo, span };
})();
