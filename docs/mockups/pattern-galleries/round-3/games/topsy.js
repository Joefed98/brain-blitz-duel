/* Pattern galleries round 3: Topsy-Turvy. Joe's round-3 verdict: "the agreed 3D tipping board with rolling balls (round 2
   is still flat). Swipe-only with arrows as an option under Controls stays as round 2."
   Today's 9×9 dark board, raised grey blocks, coloured ring holes and glossy balls, drawn as a real slab in CSS 3D: it
   leans back on its front edge (the near edge is today's full width, the far edge recedes), has a visible front face,
   casts a shadow, and tips toward each swipe while the balls roll (a turning band on each ball) and drop into their
   holes. Every board phone is a 4 s loop of one tilt (frozen mid-tip at 0.3 in the gallery); the win and loss finishes
   are 4 s loops told in frames, no text. Input stays round 2's: a swipe on the board tips it (arrows an option under
   Settings › Controls; arrow keys on a computer). Mockup only: boards are illustrative, not proved by the game's solver
   (a small stand-in of its tilt rule runs). */
(function () {
  "use strict";
  const { S, H, rng, shuffle, svg, buttons, GAMES } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;
  const D4 = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  const N = 9;
  const BALLS = [["#FFF3C4", "#F2B52A", "#6e4b0c"], ["#C9FFF6", "#16C2AE", "#06504a"], ["#FFD1EC", "#F0479A", "#6e0c3d"], ["#E6D4FF", "#8A4FE0", "#331168"],
    ["#D4E8FF", "#2F7DE1", "#0e2c66"], ["#FFD9C4", "#F0702A", "#6e2a0c"], ["#EDFFC9", "#7CC72A", "#38560a"], ["#FFFFFF", "#C9D3EA", "#5b6478"]];

  function roll(walls, balls, homes, locked, dir) {
    // Every free ball rolls until a wall, the edge or another ball; a ball that reaches its own hole drops in and then
    // blocks (today's rule).
    const [dx, dy] = D4[dir];
    const order = balls.map((b, i) => i).sort((a, b) => (balls[b][0] * dx + balls[b][1] * dy) - (balls[a][0] * dx + balls[a][1] * dy));
    const pos = balls.map((p) => p.slice()), lock = locked.slice();
    for (const i of order) {
      if (lock[i]) continue;
      for (;;) {
        const nx = pos[i][0] + dx, ny = pos[i][1] + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N || walls.has(nx + "," + ny) || pos.some((p, j) => j !== i && p[0] === nx && p[1] === ny)) break;
        pos[i] = [nx, ny];
        if (homes[i][0] === nx && homes[i][1] === ny) { lock[i] = true; break; }
      }
    }
    return { pos, lock };
  }
  // Scattered holes (from the round-2 alternative): each ball's hole is where it rests after one of the tilts, so the
  // holes sit all over the board rather than all against the last tilt's wall.
  function level(seed, par, nBalls, opts = {}) {
    for (let s = seed; s < seed + 20000; s++) {
      const r = rng(s);
      const walls = new Set();
      while (walls.size < 17) walls.add(Math.floor(r() * N) + "," + Math.floor(r() * N));
      const free = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!walls.has(x + "," + y)) free.push([x, y]);
      const starts = shuffle(free, r).slice(0, nBalls);
      let pos = starts.map((p) => p.slice());
      const seq = [], none = starts.map(() => [-9, -9]);
      const when = starts.map(() => 1 + Math.floor(r() * par));
      const homes = starts.map(() => null);
      for (let m = 0; m < par; m++) {
        const d = shuffle(["U", "D", "L", "R"], r).filter((x) => x !== seq[seq.length - 1])[0];
        pos = roll(walls, pos, none, starts.map(() => false), d).pos;
        seq.push(d);
        pos.forEach((p, i) => { if (when[i] === m + 1) homes[i] = p.slice(); });
      }
      if (homes.some((p, i) => Math.abs(p[0] - starts[i][0]) + Math.abs(p[1] - starts[i][1]) < 2)) continue;
      if (new Set(homes.map(String)).size < nBalls) continue;
      let st = { pos: starts.map((p) => p.slice()), lock: starts.map(() => false) };
      const frames = [st];
      for (const d of seq) { st = roll(walls, st.pos, homes, st.lock, d); frames.push(st); }
      if (!st.lock.every(Boolean)) continue;
      // The pictures need balls on the move: the level phone's tilt moves most balls, the last tilt sends several home.
      const moved = (a, b) => a.pos.filter((p, i) => p + "" !== b.pos[i] + "").length;
      if (opts.mid && moved(frames[opts.mid - 1], frames[opts.mid]) < Math.ceil(nBalls * 0.6)) continue;
      if (opts.lastHome && frames[par].lock.filter((x, i) => x && !frames[par - 1].lock[i]).length < opts.lastHome) continue;
      if (opts.lossOut && frames[par - 1].lock.filter((x) => !x).length < opts.lossOut) continue;
      return { walls, starts, homes, seq, frames, par };
    }
    throw new Error("topsy level");
  }
  const T = {
    easy: { ...level(3, 3, 3, { mid: 1 }), moves: 1, time: 59, board: "Board 1 of 2" },
    normal: { ...level(11, 4, 6, { mid: 2 }), moves: 2, time: 52, board: "Board 1 of 3" },
    expert: { ...level(29, 4, 8, { mid: 2, lastHome: 3, lossOut: 3 }), moves: 2, time: 41, board: "Board 1 of 3" },
  };

  // The camera: the slab leans back REST degrees on its front edge (the near edge stays today's full width).
  const REST = 20, PERSP = 1000, ORIGIN_Y = 0.2;
  const TIP = { U: [REST + 10, 0], D: [REST - 9, 0], L: [REST + 1, -9], R: [REST + 1, 9] };
  const tf = ([rx, ry]) => `rotateX(${rx}deg) rotateY(${ry}deg)`;
  const LEG = 26, GAP = 8, SKIRT = 14;
  // How far the far edge drops on screen at a lean of rx (perspective from the stage's origin).
  function farEdge(side, rx) {
    const a = (rx * Math.PI) / 180, oy = side * ORIGIN_Y;
    return oy + (side - side * Math.cos(a) - oy) * PERSP / (PERSP + side * Math.sin(a));
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const LOOP = 4000, STEPS = 200;
  // One ball's story over a loop: where it starts, the rolls (times are fractions of the loop) and the reset at the end.
  function track(i, tilts, reset) {
    const t = { a0: tilts[0].from.pos[i], sunk0: tilts[0].from.lock[i], segs: [], reset };
    for (const k of tilts) {
      const a = k.from.pos[i], b = k.to.pos[i], dist = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
      const end = dist ? Math.min(k.t0 + k.k * Math.sqrt(dist), k.tMax ?? 0.98) : k.t0;
      t.segs.push({ a, b, dist, dir: k.dir, start: k.t0, end, sinks: !!k.to.lock[i] && !k.from.lock[i] });
    }
    return t;
  }
  function sample(tr, t, cell, r, phase) {
    let x = tr.a0[0], y = tr.a0[1], s = tr.sunk0 ? 1 : 0, phi = 0, dir = tr.segs[0]?.dir ?? "R", op = 1, moving = false, tu = 0, tdir = dir;
    if (tr.reset && t >= tr.reset[1]) { op = clamp((t - tr.reset[1]) / (1 - tr.reset[1]), 0, 1); }
    else {
      for (const g of tr.segs) {
        if (t < g.start) break;
        if (g.dist) {
          const u = clamp((t - g.start) / (g.end - g.start), 0, 1), e = u * u; // gravity: speeding up until it stops
          x = g.a[0] + (g.b[0] - g.a[0]) * e; y = g.a[1] + (g.b[1] - g.a[1]) * e;
          phi = (g.dist * cell * e) / r; dir = g.dir; moving = u > 0 && u < 1;
          if (moving) { tu = u * Math.min(1, g.dist / 3); tdir = g.dir; }
        }
        if (g.sinks) s = clamp((t - g.end) / 0.04, 0, 1);
      }
      if (tr.reset && t >= tr.reset[0]) op = 1 - clamp((t - tr.reset[0]) / (tr.reset[1] - tr.reset[0]), 0, 1);
    }
    const sign = dir === "L" || dir === "U" ? -1 : 1;
    const p = ((((phi * sign + phase) % Math.PI) + Math.PI) % Math.PI) - Math.PI / 2; // the front half of the band
    return { x, y, s, op, moving, tu, tdir, vert: dir === "L" || dir === "R", off: r * Math.sin(p), sc: Math.max(0.12, Math.cos(p)), dir };
  }

  function slab(d, cell, state, phoneEl, rim) {
    const side = N * cell + rim * 2, W = N * cell;
    const r = cell * 0.36, size = r * 2, lift = r * 0.55;
    const top = farEdge(side, REST);
    // The board element: the legend, then the slab drawn to its seen height, so the whole is centred as it looks.
    const wrap = H("div", "tt-wrap");
    const seenH = side - top + SKIRT;
    wrap.style.cssText = `width:${side}px;height:${LEG + GAP + seenH}px;position:relative`;
    const floor = H("div", "");
    floor.style.cssText = `position:absolute;left:${side * 0.03}px;width:${side * 0.94}px;top:${LEG + GAP + seenH - SKIRT - 6}px;height:${SKIRT + 18}px;border-radius:50%;background:rgb(0 0 0 / 0.55);filter:blur(10px)`;
    const stage = H("div", "tt-stage");
    stage.style.cssText = `position:absolute;left:0;top:${LEG + GAP - top}px;width:${side}px;height:${side}px;perspective:${PERSP}px;perspective-origin:50% ${ORIGIN_Y * 100}%`;
    const tray = H("div", "tt-tray");
    tray.style.cssText = `width:${side}px;height:${side}px;transform-origin:50% 100%;transition:none`;
    stage.append(tray);
    wrap.append(floor, stage);

    const api = svg(side, side);
    api.lin("frame", [[0, "#323c5c"], [1, "#1a2033"]]);
    api.lin("tile", [[0, "#1d2438"], [1, "#121726"]]);
    api.lin("blockTop", [[0, "#c3c8d3"], [1, "#8d94a3"]]); // today's mid-grey blocks, lit from the top
    api.lin("blockFront", [[0, "#5f6575"], [1, "#363b48"]]);
    api.rad("hole", [[0, "#000"], [0.75, "#05070d"], [1, "#2a3350"]]);
    api.glow("ring", cell * 0.1, 1.6);
    const root = api.root;
    root.append(S("rect", { width: side, height: side, rx: 12, fill: api.ref("frame") }));
    root.append(S("rect", { x: 1, y: 1, width: side - 2, height: side - 2, rx: 11, fill: "none", stroke: "#fff", "stroke-opacity": 0.28 }));
    root.append(S("rect", { x: 3, y: 3, width: side - 6, height: 3, rx: 1.5, fill: "#fff", opacity: 0.12 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    b.append(S("rect", { width: W, height: W, rx: 4, fill: "#090c16" }));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      b.append(S("rect", { x: x * cell + 1.4, y: y * cell + 1.4, width: cell - 2.8, height: cell - 2.8, rx: cell * 0.14, fill: api.ref("tile") }));
      b.append(S("rect", { x: x * cell + 3, y: y * cell + 1.6, width: cell - 6, height: 1, rx: 0.5, fill: "#fff", opacity: 0.08 }));
    }
    // Holes: today's coloured dashed rings round a dark hole.
    const flares = [];
    d.homes.forEach((h, i) => {
      const cx = h[0] * cell + cell / 2, cy = h[1] * cell + cell / 2, c = BALLS[i];
      b.append(S("circle", { cx, cy, r: cell * 0.36, fill: api.ref("hole") }));
      b.append(S("circle", { cx, cy, r: cell * 0.38, fill: "none", stroke: c[1], "stroke-width": 2.2, "stroke-dasharray": `${cell * 0.13} ${cell * 0.07}`, filter: api.ref("ring") }));
      b.append(S("circle", { cx, cy, r: cell * 0.08, fill: c[1], opacity: 0.55 }));
      const fl = S("circle", { cx, cy, r: cell * 0.47, fill: "none", stroke: c[0], "stroke-width": 3, filter: api.ref("ring"), opacity: 0 });
      b.append(fl); flares.push(fl);
    });
    // Today's grey blocks, raised: a light top over a darker front face.
    const bl = cell * 0.16;
    for (const k of d.walls) {
      const [x, y] = k.split(",").map(Number);
      b.append(S("rect", { x: x * cell + 1.5, y: y * cell + 1.5 + bl * 0.5, width: cell - 3, height: cell - 3, rx: cell * 0.12, fill: "#000", opacity: 0.45 }));
      b.append(S("rect", { x: x * cell + 1.5, y: y * cell + 1.5, width: cell - 3, height: cell - 3, rx: cell * 0.12, fill: api.ref("blockFront") }));
      b.append(S("rect", { x: x * cell + 1.5, y: y * cell + 1.5 - bl, width: cell - 3, height: cell - 3, rx: cell * 0.12, fill: api.ref("blockTop") }));
      b.append(S("rect", { x: x * cell + 4, y: y * cell + 2.5 - bl, width: cell - 8, height: 1.6, rx: 0.8, fill: "#fff", opacity: 0.45 }));
    }
    tray.append(root);
    root.style.position = "absolute"; root.style.inset = "0";
    // The slab's thickness: a front face hanging from the near edge, turned to face the camera so it reads as depth.
    const front = H("div", "");
    front.style.cssText = `position:absolute;left:4px;right:4px;top:${side - 8}px;height:${SKIRT + 8}px;transform-origin:50% 8px;transform:rotateX(${-REST}deg);border-radius:0 0 14px 14px;
      background:linear-gradient(#3a4566 0, #252d46 40%, #0d111d 100%);box-shadow:inset 0 1px 0 rgb(255 255 255 / 0.18)`;
    tray.append(front);
    // The slab's own light: a sheen that brightens toward the side the board tips down to.
    const sheen = H("div", "");
    sheen.style.cssText = `position:absolute;inset:0;border-radius:12px;pointer-events:none;opacity:0;transform:translateZ(0.5px)`;
    tray.append(sheen);
    const veil = H("div", "");
    veil.style.cssText = `position:absolute;inset:0;border-radius:12px;pointer-events:none;background:#04060c;opacity:0;transform:translateZ(0.6px)`;
    tray.append(veil);

    // The balls: each a wrapper on the board (its shadow on the surface), the ball lifted off it, a band that turns.
    const n = d.starts.length, rnd = rng(7 + n);
    const phases = d.starts.map(() => rnd() * Math.PI);
    const halos = [], balls = [];
    for (let i = 0; i < n; i++) {
      const c = BALLS[i];
      const halo = H("div", "");
      halo.style.cssText = `position:absolute;left:0;top:0;width:${cell}px;height:${cell}px;opacity:0;pointer-events:none`;
      halo.innerHTML = `<div style="position:absolute;inset:1px;border-radius:50%;border:3px solid var(--jz-loss);box-shadow:0 0 12px var(--jz-loss), inset 0 0 10px var(--jz-loss)"></div>`;
      tray.append(halo); halos.push(halo);
    }
    for (let i = 0; i < n; i++) {
      const c = BALLS[i];
      const w = H("div", "");
      w.style.cssText = `position:absolute;left:0;top:0;width:${cell}px;height:${cell}px;transform-style:preserve-3d;pointer-events:none`;
      const sh = H("div", "");
      sh.style.cssText = `position:absolute;left:${(cell - size * 0.9) / 2 + size * 0.08}px;top:${(cell - size) / 2 + size * 0.6}px;width:${size * 0.9}px;height:${size * 0.5}px;border-radius:50%;background:rgb(0 0 0 / 0.55);filter:blur(2.5px)`;
      const trail = H("div", "");
      trail.style.cssText = `position:absolute;left:${cell / 2 - cell * 1.6}px;top:${cell / 2 - r * 0.8}px;width:${cell * 1.6}px;height:${r * 1.6}px;transform-origin:100% 50%;border-radius:${r}px;
        background:linear-gradient(to right, transparent, ${c[1]}88 70%, ${c[0]}cc);filter:blur(2px);opacity:0;transform:scaleX(0)`;
      const ball = H("div", "");
      ball.style.cssText = `position:absolute;left:${(cell - size) / 2}px;top:${(cell - size) / 2}px;width:${size}px;height:${size}px;border-radius:50%;overflow:hidden;
        background:radial-gradient(circle at 50% 50%, ${c[0]} 0, ${c[1]} 58%, ${c[2]} 100%);box-shadow:inset -3px -4px 7px rgb(0 0 0 / 0.4)`;
      const band = H("div", "");
      band.style.cssText = `position:absolute;border-radius:50%;background:rgb(255 255 255 / 0.55);box-shadow:0 0 2px rgb(255 255 255 / 0.4)`;
      const gloss = H("div", "");
      gloss.style.cssText = `position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 34% 28%, rgb(255 255 255 / 0.95) 0 9%, rgb(255 255 255 / 0.25) 20%, transparent 42%)`;
      ball.append(band, gloss);
      w.append(sh, trail, ball);
      tray.append(w);
      balls.push({ w, sh, trail, ball, band });
    }
    function paint(o, i) {
      const B = balls[i], bw = size * 0.2;
      return {
        w: { transform: `translate(${rim + o.x * cell}px, ${rim + o.y * cell}px)`, opacity: o.op },
        ball: { transform: `translateZ(${lift * (1 - o.s) - 3 * o.s}px) scale(${1 - 0.42 * o.s})`, filter: `brightness(${1 - 0.3 * o.s})` },
        sh: { opacity: 1 - o.s },
        trail: { transform: `rotate(${{ R: 0, L: 180, D: 90, U: -90 }[o.tdir]}deg) scaleX(${o.tu})`, opacity: 0.75 * Math.min(1, o.tu * 3) },
        band: o.vert
          ? { left: `${(size - bw) / 2}px`, top: "-2%", width: `${bw}px`, height: "104%", transform: `translateX(${o.off}px) scaleX(${o.sc})` }
          : { left: "-2%", top: `${(size - bw) / 2}px`, width: "104%", height: `${bw}px`, transform: `translateY(${o.off}px) scaleY(${o.sc})` },
      };
    }
    function setStatic(st, dir, tilt) {
      tray.style.transform = tf(tilt ?? [REST, 0]);
      st.pos.forEach((p, i) => {
        const tr = { a0: p, sunk0: st.lock[i], segs: [{ a: p, b: p, dist: 0, dir, start: 0, end: 0 }] };
        const o = paint(sample(tr, 0, cell, r, phases[i]), i);
        for (const k of ["w", "ball", "sh", "trail", "band"]) Object.assign(balls[i][k].style, o[k]);
      });
    }

    // One loop (or one live tilt): the tray's tip, then each ball sampled through the same timeline.
    let anims = [];
    const stop = () => { anims.forEach((a) => a.cancel()); anims = []; };
    function play(tilts, opts) {
      const { duration = LOOP, iterations = Infinity, reset = null } = opts;
      const go = (el, keys, extra = {}) => anims.push(el.animate(keys, { duration, iterations, ...extra }));
      // The tray: rest, tip toward each tilt, back to rest.
      const tk = [{ offset: 0, transform: tf([REST, 0]) }];
      for (const k of tilts) {
        tk.push({ offset: k.tip[0], transform: tf([REST, 0]), easing: "cubic-bezier(.3,.6,.3,1)" });
        tk.push({ offset: k.tip[1], transform: tf(TIP[k.dir]) });
        tk.push({ offset: k.tip[2], transform: tf(TIP[k.dir]), easing: "cubic-bezier(.4,0,.3,1)" });
        tk.push({ offset: k.tip[3], transform: tf([REST, 0]) });
      }
      tk.push({ offset: 1, transform: tf([REST, 0]) });
      go(tray, tk);
      // The floor shadow slides the opposite way to the far edge, the sheen lights the low side.
      const fk = [{ offset: 0, transform: "none" }], sk = [{ offset: 0, opacity: 0 }];
      for (const k of tilts) {
        const [dx, dy] = D4[k.dir];
        fk.push({ offset: k.tip[0], transform: "none" }, { offset: k.tip[1], transform: `translate(${dx * 10}px, ${dy * 4}px) scaleX(${1 - Math.abs(dy) * 0.04})` },
          { offset: k.tip[2], transform: `translate(${dx * 10}px, ${dy * 4}px) scaleX(${1 - Math.abs(dy) * 0.04})` }, { offset: k.tip[3], transform: "none" });
        sk.push({ offset: k.tip[0], opacity: 0 }, { offset: k.tip[1], opacity: 1 }, { offset: k.tip[2], opacity: 1 }, { offset: k.tip[3], opacity: 0 });
      }
      fk.push({ offset: 1, transform: "none" }); sk.push({ offset: 1, opacity: 0 });
      go(floor, fk); go(sheen, sk);
      const ld = tilts[tilts.length - 1].dir, ang = { R: 90, L: 270, U: 0, D: 180 }[ld];
      sheen.style.background = `linear-gradient(${ang}deg, transparent 35%, rgb(255 255 255 / 0.10) 100%)`;
      const ends = [];
      for (let i = 0; i < n; i++) {
        const tr = track(i, tilts, reset);
        const K = { w: [], ball: [], sh: [], trail: [], band: [] };
        for (let s = 0; s <= STEPS; s++) {
          const t = s / STEPS, o = paint(sample(tr, t, cell, r, phases[i]), i);
          for (const k in K) K[k].push({ offset: t, ...o[k] });
        }
        for (const k in K) go(balls[i][k], K[k]);
        ends.push(tr.segs[tr.segs.length - 1]);
      }
      return ends;
    }

    const L = d.seq.length;
    const idx = state === "win" ? L : state === "loss" ? L - 1 : d.moves;
    let cur = d.frames[Math.min(idx, d.frames.length - 1)];
    cur = { pos: cur.pos.map((p) => p.slice()), lock: cur.lock.slice() };
    setStatic(cur, d.seq[Math.max(0, idx - 1)]);
    const tipT = (t0) => [t0, t0 + 0.1, t0 + 0.4, t0 + 0.55];
    if (state === "win") {
      // The last two tilts: the balls roll, the ones on their line drop home, the rings flare, all home.
      const fr = d.frames;
      const tilts = [
        { from: fr[L - 2], to: fr[L - 1], dir: d.seq[L - 2], t0: 0.08, k: 0.07, tMax: 0.36, tip: [0.02, 0.1, 0.3, 0.4] },
        { from: fr[L - 1], to: fr[L], dir: d.seq[L - 1], t0: 0.44, k: 0.07, tMax: 0.7, tip: [0.4, 0.47, 0.66, 0.76] },
      ];
      play(tilts, { reset: [0.92, 0.96] });
      // Each hole's ring flares as its ball drops in, then all flare together.
      d.homes.forEach((_, i) => {
        let tIn = null;
        tilts.forEach((k) => { if (k.to.lock[i] && !k.from.lock[i]) tIn = track(i, [k], null).segs[0].end; });
        const keys = [{ offset: 0, opacity: tIn === null ? 0.5 : 0 }];
        if (tIn !== null) keys.push({ offset: tIn, opacity: 0 }, { offset: Math.min(tIn + 0.03, 0.77), opacity: 1 }, { offset: Math.min(tIn + 0.08, 0.78), opacity: 0.5 });
        keys.push({ offset: 0.78, opacity: 0.5 }, { offset: 0.8, opacity: 1 }, { offset: 0.9, opacity: 1 }, { offset: 0.94, opacity: 0 }, { offset: 1, opacity: tIn === null ? 0.5 : 0 });
        anims.push(flares[i].animate(keys, { duration: LOOP, iterations: Infinity }));
        flares[i]._in = tIn;
      });
    } else if (state === "loss") {
      // The time runs out on a tilt that leaves balls out: the board settles, dims, and the balls left out ring red.
      const fr = d.frames;
      const tilts = [{ from: fr[L - 2], to: fr[L - 1], dir: d.seq[L - 2], t0: 0.08, k: 0.08, tMax: 0.42, tip: [0.02, 0.1, 0.3, 0.42] }];
      play(tilts, { reset: [0.92, 0.96] });
      anims.push(veil.animate([{ offset: 0, opacity: 0 }, { offset: 0.44, opacity: 0 }, { offset: 0.52, opacity: 0.32 }, { offset: 0.9, opacity: 0.32 }, { offset: 0.96, opacity: 0 }, { offset: 1, opacity: 0 }], { duration: LOOP, iterations: Infinity }));
      fr[L - 1].pos.forEach((p, i) => {
        if (fr[L - 1].lock[i]) return;
        const h = halos[i], tr = `translate(${rim + p[0] * cell}px, ${rim + p[1] * cell}px) translateZ(1px)`;
        h.style.transform = tr;
        anims.push(h.animate([
          { offset: 0, opacity: 0, transform: `${tr} scale(1.4)` }, { offset: 0.46, opacity: 0, transform: `${tr} scale(1.4)` },
          { offset: 0.52, opacity: 1, transform: `${tr} scale(1)` }, { offset: 0.62, opacity: 0.55, transform: `${tr} scale(1.08)` },
          { offset: 0.72, opacity: 1, transform: `${tr} scale(1)` }, { offset: 0.82, opacity: 0.55, transform: `${tr} scale(1.08)` },
          { offset: 0.9, opacity: 1, transform: `${tr} scale(1)` }, { offset: 0.94, opacity: 0, transform: `${tr} scale(1)` }, { offset: 1, opacity: 0, transform: `${tr} scale(1.4)` },
        ], { duration: LOOP, iterations: Infinity }));
      });
    } else if (d.moves > 0) {
      // A level phone: the tilt just swiped, looping; frozen at 0.3 it is mid-tip with the balls rolling.
      const m = d.moves;
      play([{ from: d.frames[m - 1], to: d.frames[m], dir: d.seq[m - 1], t0: 0.16, k: 0.12, tMax: 0.6, tip: tipT(0.04) }], { reset: [0.86, 0.93] });
      const k = { from: d.frames[m - 1], to: d.frames[m], dir: d.seq[m - 1], t0: 0.16, k: 0.12, tMax: 0.6 };
      d.homes.forEach((_, i) => {
        const was = k.from.lock[i] ? 0.5 : 0;
        if (!k.to.lock[i] || k.from.lock[i]) { flares[i].setAttribute("opacity", was); return; }
        const tIn = track(i, [k], null).segs[0].end;
        anims.push(flares[i].animate([{ offset: 0, opacity: 0 }, { offset: tIn, opacity: 0 }, { offset: tIn + 0.03, opacity: 1 }, { offset: tIn + 0.12, opacity: 0.5 },
          { offset: 0.86, opacity: 0.5 }, { offset: 0.93, opacity: 0 }, { offset: 1, opacity: 0 }], { duration: LOOP, iterations: Infinity }));
      });
    }

    // Live play: a swipe on the board tips it (the arrow keys too on a computer).
    const history = [], first = { pos: cur.pos.map((p) => p.slice()), lock: cur.lock.slice() };
    function tilt(dir) {
      if (state === "win" || state === "loss") return;
      stop();
      setStatic(cur, dir);
      history.push(cur);
      const next = roll(d.walls, cur.pos, d.homes, cur.lock, dir);
      play([{ from: cur, to: next, dir, t0: 0.12, k: 0.16, tMax: 0.8, tip: [0, 0.16, 0.6, 0.95] }], { duration: 900, iterations: 1 });
      const mine = anims;
      cur = next;
      mine[0].finished.then(() => { if (anims === mine) { stop(); setStatic(cur, dir); paintHoles(); } }).catch(() => {});
      bump(1);
    }
    function paintHoles() { cur.lock.forEach((x, i) => flares[i].setAttribute("opacity", x ? 0.5 : 0)); }
    function bump(k) {
      const fig = phoneEl()?.querySelector(".fig .n");
      if (!fig) return;
      const v = Math.max(0, Number(fig.textContent) + k);
      fig.textContent = v;
      fig.closest(".fig").dataset.tone = v < d.par ? "under" : v === d.par ? "at" : "over";
    }
    wrap._tilt = tilt;
    wrap._undo = () => { if (history.length) { stop(); cur = history.pop(); setStatic(cur, "R"); paintHoles(); bump(-1); } };
    wrap._reset = () => { if (history.length) { stop(); bump(-history.length); history.length = 0; cur = first; setStatic(cur, "R"); paintHoles(); } };
    wrap._flares = flares;
    wrap.prepend(legend(d, state, flares));
    return wrap;
  }

  // Today's legend above the board: one ring per ball, filled once that ball is home; the board count beside it.
  function legend(d, state, flares) {
    const L = d.seq.length;
    const st = d.frames[state === "win" ? L - 2 : state === "loss" ? L - 1 : d.moves];
    const el = H("div", "");
    el.style.cssText = `position:absolute;left:0;right:0;top:0;height:${LEG}px;display:flex;align-items:center;justify-content:space-between;padding:0 4px`;
    el.innerHTML = `<span style="font-size:13px;font-weight:700;color:var(--jz-text-2);white-space:nowrap">${d.board}</span><span class="rings" style="display:flex;gap:5px"></span>`;
    const rings = el.querySelector(".rings");
    d.starts.forEach((_, i) => {
      const c = BALLS[i], home = st.lock[i];
      const ring = H("span", "");
      ring.style.cssText = `position:relative;width:18px;height:18px;border-radius:50%;border:2px dashed ${c[1]};display:inline-block;box-sizing:border-box`;
      const fill = H("span", "");
      fill.style.cssText = `position:absolute;inset:-2px;border-radius:50%;border:2px solid ${c[1]};background:radial-gradient(circle at 35% 30%, #fff 0 10%, ${c[0]} 20%, ${c[1]} 60%, ${c[2]});opacity:${home ? 1 : 0}`;
      ring.append(fill); rings.append(ring);
      if (state === "win" && !home) {
        const tIn = flares[i]._in ?? 0.5;
        fill.animate([{ offset: 0, opacity: 0 }, { offset: tIn, opacity: 0 }, { offset: Math.min(tIn + 0.03, 0.9), opacity: 1 }, { offset: 0.92, opacity: 1 }, { offset: 0.96, opacity: 0 }, { offset: 1, opacity: 0 }],
          { duration: LOOP, iterations: Infinity });
      }
    });
    return el;
  }

  GAMES.topsy = {
    name: "Topsy-Turvy", endLevel: "expert",
    frames: { win: [0.16, 0.52, 0.6, 0.84], loss: [0.14, 0.26, 0.54, 0.74] },
    text: {
      joe: "the agreed 3D tipping board with rolling balls (round 2 is still flat). Swipe-only with arrows as an option under Controls stays as round 2.",
      pick: `<b>Round 3:</b> today's 9×9 dark board, raised grey blocks, coloured ring holes and glossy balls, now a real slab in 3D. It leans back on its front edge (the near edge is today's full width), shows its front face and casts a shadow, and <b>tips toward each swipe</b>: the balls roll, a turning band on each, and drop into their holes. Today's ring legend and "Board n of N" stay above, and the whole board is centred between the figure and the dock. The big figure counts tilts against par. <b>Swipe only</b>, as round 2: no arrow pad; arrows stay an option under Settings › Controls, arrow keys on a computer. Finishes are in the world, no text. Input only, no new stamp.`,
      stamp: false,
      notes: {
        easy: "9×9, three balls, par 3 (board 1 of 2); caught mid-tip, the balls rolling; the first board's swipe hint",
        normal: "9×9, six balls, par 4 (board 1 of 3); caught mid-tip",
        expert: "9×9, eight balls, par 4 (board 1 of 3); caught mid-tip",
        win: "The last two tilts: the slab tips, the balls roll and drop into their holes, each ring flares and fills in the legend",
        loss: "Time runs out on a tilt: the board settles and dims, the balls left out ring red",
      },
    },
    build(level, state, size) {
      const d = T[level];
      // The rim takes the width's remainder, so 9 quarter-pixel squares and the rim fill exactly today's width.
      const inner = (size?.W ?? 390) - 24, rim = (inner - 2.25 * Math.floor((inner - 16) / 2.25)) / 2;
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 2 : d.moves;
      let stage = null, phoneEl = null;
      return {
        cols: N, rows: N, rim, extraH: LEG + GAP, dockH: 6 + 52 + 8 + 16 + 12, moves, par: d.par, unit: "tilts",
        time: state === "win" ? 18 : state === "loss" ? 0 : d.time, total: 60,
        board: (cell) => { stage = slab(d, cell, state, () => phoneEl, rim); return stage; },
        dock: (dk) => {
          const row = buttons(dk, ["↶ Undo", "Reset"]);
          row.children[0].onclick = () => stage._undo();
          row.children[1].onclick = () => stage._reset();
          dk.append(H("div", "hint", "Swipe the board to tip it · arrows under Settings › Controls"));
        },
        after(el, board) {
          phoneEl = el;
          const play = el.querySelector(".play");
          let start = null;
          play.style.touchAction = "none";
          play.addEventListener("pointerdown", (e) => { start = [e.clientX, e.clientY]; });
          play.addEventListener("pointerup", (e) => {
            if (!start) return;
            const dx = e.clientX - start[0], dy = e.clientY - start[1];
            start = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
            board._tilt(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : (dy > 0 ? "D" : "U"));
          });
          if (document.body.classList.contains("solo")) {
            window.addEventListener("keydown", (e) => { const k = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R" }[e.key]; if (k) board._tilt(k); });
          }
          if (state === "easy") {
            // The first board's one-time swipe hint: a finger trail across the board.
            const hint = H("div", "");
            hint.style.cssText = "position:absolute;left:50%;top:60%;width:120px;height:44px;transform:translate(-50%,-50%);pointer-events:none;opacity:0.9";
            hint.innerHTML = `<svg width="120" height="44" viewBox="0 0 120 44"><path d="M 10 30 Q 60 8 104 22" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>
              <path d="M 96 14 L 108 23 L 95 30" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="30" r="8" fill="#fff" opacity="0.5"/></svg>`;
            play.append(hint);
          }
        },
      };
    },
  };
})();
