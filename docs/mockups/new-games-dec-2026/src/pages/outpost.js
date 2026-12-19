// title: Outpost (mockup)
// captions: {"start": "Round 4: the lit diorama fills the field, no slab. Towers stand twice as tall; every socket still answers a 48 px circle (dashed). Tap one, then pick a tower.", "play-a": "Wave 3: hold a Bolt to upgrade. The tray turns into its two paths; Lance pierces the armour coming in wave 4.", "play-b": "Wave 6: the Glacier Frost's ring was full, a tap fires Freeze and the pack is held in ice; its ring refills from empty.", "win": "Wave 8 cleared: the core blazes gold with rising halos, the road and the rock's veins run gold, the towers stand lit.", "loss": "All four hearts gone with 9 s left (red countdown): the core crystal snaps, smoke rises, the veins and the light turn red.", "reveal": "Reveal: score at the top, the final diorama (six towers upgraded) with where Freeze and the Arc Chain landed and the hearts kept.", "easy": "Easy: 6 waves, one short road, 8 sockets, grunts and runners.", "normal": "Normal: 8 waves, one long road, 8 sockets, armoured orbs join.", "hard": "Hard: 10 waves, two portals that join, 10 sockets, flyers cut across.", "expert": "Expert: 12 waves, two portals and a fork, 10 sockets, shielded orbs.", "clip": "Clip (Blender frames): a wave walks in, a tap on a full Frost ring freezes a pack, then the Arc Bolt's Chain hits the pack at once."}
// Outpost, round 4 (look round): a real 3D diorama rendered in Blender (src/3d/outpost.py) from the 3D-SCENE block below; in
// the app the 3D engine draws the same models live with three.js. Open violet rock with faint glowing veins fills the whole
// field under a high three-quarter camera (no slab, no dark band); a glowing road runs from the portal to the core crystal,
// hex sockets with lit rims, crystal towers that throw real light (Bolt a gold prism, Frost cyan shards, Mortar an ember
// dome), glass-orb enemies. The HUD is HTML/SVG projected from the same camera numbers: cooldown rings (full: tap to fire
// Chain, Freeze or Barrage), health bars, tap targets, lightning. Hold a tower to pick one of two upgrade paths in the tray.
// ==3D-SCENE== Everything the 3D render and the HTML overlay share: the camera, the ground, the roads, the sockets, the
// towers, the orbs and the clip's little sim, all in world units (metres on the ground; z up, the ground at z = 0). The
// Blender script src/3d/outpost.py runs this block through node and builds the scene from it; the page projects its overlay
// (cooldown rings, health bars, tap targets, lightning) with OP3.project, the same pinhole maths Blender's camera uses.
// Round 4: no slab. A high three-quarter camera looks down on open rock that runs past every edge of the field; the map is
// laid out in the field's own space (u across, v down the play area under the HUD) and dropped onto the ground through the
// camera, so the road and sockets use the whole field at every size and the towers stand about twice as tall as round 3's.
// Plain JS only: no kit helpers in here.
const OP3 = (() => {
  const FIELD = { play: { 375: [359, 471], 390: [374, 632] }, fin: { 375: [359, 599], 390: [374, 776] }, reveal: { 375: [359, 426], 390: [374, 603] } };
  // span: metres of ground across the field's width at the screen's middle row (sets the scale: 359 px / 6.6 m ≈ 54 px a metre)
  const VIEW = { pitch: 58, yaw: 0, lens: 45, sensor: 24, span: 6.6 };
  // the play area inside the field: top and bottom insets (the pills and wave strip; the finish plaque), and a side margin
  const INSET = { play: [96, 10], fin: [80, 10], reveal: [16, 12], side: 8 };
  // towers are built 1.15× round 3's models across and 1.35× in height (TS, TZ); the core 1.0× across and 1.2× tall (CS, CZ)
  const ROADW = 0.84, PADR = 0.5, TS = 1.15, TZ = 1.35, CS = 1.0, CZ = 1.2, RING = 0.6;
  const TW = { bolt: { range: 2.2, cd: 12 }, frost: { range: 1.8, cd: 15 }, mortar: { range: 2.0, cd: 18 } };
  const ORB_R = { g: 0.33, r: 0.29, a: 0.36, f: 0.31, s: 0.33 };

  // every level in the play area's own coordinates: u 0..1 across, v 0..1 down. Roads run from a gate to the core.
  const LAY = {
    easy: {
      roads: [[[0.1, 0.13], [0.35, 0.08], [0.7, 0.1], [0.9, 0.22], [0.86, 0.38], [0.6, 0.47], [0.3, 0.51], [0.12, 0.63], [0.16, 0.79], [0.4, 0.85], [0.66, 0.84]]],
      pads: [[0.3, 0.25], [0.56, 0.27], [0.88, 0.58], [0.47, 0.63], [0.1, 0.37], [0.28, 0.67], [0.76, 0.28], [0.11, 0.93]],
    },
    normal: {
      roads: [[[0.1, 0.11], [0.35, 0.06], [0.7, 0.07], [0.9, 0.16], [0.88, 0.31], [0.66, 0.38], [0.32, 0.39], [0.11, 0.47], [0.11, 0.6], [0.32, 0.68], [0.62, 0.69], [0.8, 0.74], [0.79, 0.85]]],
      pads: [[0.26, 0.23], [0.5, 0.23], [0.71, 0.22], [0.35, 0.53], [0.58, 0.53], [0.84, 0.53], [0.18, 0.84], [0.44, 0.85]],
    },
    hard: {
      roads: [
        [[0.1, 0.1], [0.4, 0.07], [0.72, 0.08], [0.9, 0.18], [0.88, 0.32], [0.66, 0.39], [0.36, 0.4], [0.15, 0.46], [0.1, 0.57]],
        [[0.07, 0.95], [0.05, 0.76], [0.1, 0.57]],
        [[0.1, 0.57], [0.24, 0.67], [0.5, 0.69], [0.7, 0.7], [0.8, 0.85]],
      ],
      pads: [[0.08, 0.26], [0.28, 0.24], [0.48, 0.24], [0.68, 0.24], [0.38, 0.54], [0.56, 0.54], [0.74, 0.54], [0.91, 0.54], [0.24, 0.87], [0.45, 0.87]],
    },
    expert: {
      roads: [
        [[0.1, 0.1], [0.4, 0.07], [0.72, 0.08], [0.9, 0.18], [0.88, 0.32], [0.66, 0.39], [0.36, 0.4], [0.15, 0.46], [0.1, 0.57]],
        [[0.07, 0.95], [0.05, 0.76], [0.1, 0.57]],
        [[0.1, 0.57], [0.24, 0.67], [0.5, 0.69], [0.7, 0.7], [0.8, 0.85]],
        [[0.88, 0.32], [0.95, 0.5], [0.9, 0.7], [0.8, 0.85]],
      ],
      pads: [[0.08, 0.26], [0.28, 0.24], [0.48, 0.24], [0.68, 0.24], [0.4, 0.54], [0.58, 0.54], [0.76, 0.54], [0.2, 0.87], [0.36, 0.87], [0.52, 0.87]],
    },
  };
  const GATES = { easy: [0], normal: [0], hard: [0, 1], expert: [0, 1] };

  const rand = (seed) => { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => a.map((v) => v * k), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); } };
  function basis(cam) { const f = V.norm(V.sub(cam.target, cam.loc)), r = V.norm(V.cross(f, [0, 0, 1])), u = V.cross(r, f); return { f, r, u }; }
  function project(cam, w, h, P) {
    const B = basis(cam), d = V.sub(P, cam.loc), z = V.dot(d, B.f), k = (h / 2) / (cam.sensor / 2 / cam.lens);
    return [w / 2 + (V.dot(d, B.r) / z) * k, h / 2 - (V.dot(d, B.u) / z) * k, z];
  }
  // the ground point (z = 0) under a screen point
  function unproject(cam, w, h, sx, sy) {
    const B = basis(cam), k = (h / 2) / (cam.sensor / 2 / cam.lens);
    const d = V.add(B.f, V.add(V.mul(B.r, (sx - w / 2) / k), V.mul(B.u, -(sy - h / 2) / k)));
    const t = -cam.loc[2] / d[2];
    return [cam.loc[0] + d[0] * t, cam.loc[1] + d[1] * t];
  }
  // the camera: a fixed high three-quarter angle, aimed at the ground under the play area's middle, at the distance that
  // gives VIEW.span metres across the width there
  function camFor(w, h, kind) {
    const [top, bot] = INSET[kind], k = (h / 2) / (VIEW.sensor / 2 / VIEW.lens), dist = (k * VIEW.span) / w;
    const pt = (VIEW.pitch * Math.PI) / 180, yw = (VIEW.yaw * Math.PI) / 180, o = [Math.sin(yw) * Math.cos(pt), -Math.cos(yw) * Math.cos(pt), Math.sin(pt)];
    let cam = { loc: [o[0] * dist, o[1] * dist, o[2] * dist], target: [0, 0, 0], lens: VIEW.lens, sensor: VIEW.sensor };
    // shift the camera so the play area's middle row sits where the screen's middle is (the HUD inset pushes it down)
    const midY = (top + h - bot) / 2, g = unproject(cam, w, h, w / 2, midY);
    cam = { loc: cam.loc.map((v, i) => r3(v + (i < 2 ? g[i] : 0))), target: [r3(g[0]), r3(g[1]), 0], lens: VIEW.lens, sensor: VIEW.sensor, pitch: VIEW.pitch };
    return cam;
  }

  // Catmull-Rom through screen points, sampled about every 5 px, then dropped onto the ground
  function sampleScreen(P, cam, w, h) {
    const out = [], n = P.length, at = (i) => P[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n - 1; i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      const steps = Math.max(3, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 5));
      for (let k = 0; k < steps; k++) {
        const t = k / steps, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push(P[n - 1].slice());
    const pts = out.map((q) => unproject(cam, w, h, q[0], q[1]));
    let L = 0; const S = [0];
    for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); S.push(L); }
    return { pts, S, L };
  }
  function at(R, f) {
    const d = cl(f, 0, 1) * R.L; let i = 1;
    while (i < R.S.length - 1 && R.S[i] < d) i++;
    const k = (d - R.S[i - 1]) / Math.max(1e-6, R.S[i] - R.S[i - 1]);
    return [R.pts[i - 1][0] + (R.pts[i][0] - R.pts[i - 1][0]) * k, R.pts[i - 1][1] + (R.pts[i][1] - R.pts[i - 1][1]) * k];
  }
  const cache = {};
  function map(level, w, h, kind) {
    const key = [level, w, h, kind].join(":");
    if (cache[key]) return cache[key];
    const cam = camFor(w, h, kind), [top, bot] = INSET[kind], sd = INSET.side;
    const S = (q) => [sd + q[0] * (w - 2 * sd), top + q[1] * (h - top - bot)];
    const G = (q) => { const p = S(q); return unproject(cam, w, h, p[0], p[1]).map(r3); };
    const lay = LAY[level];
    const roads = lay.roads.map((R) => sampleScreen(R.map(S), cam, w, h)), all = roads.flatMap((r) => r.pts);
    const last = roads[roads.length - 1], core = last.pts[last.pts.length - 1].map(r3);
    const gates = GATES[level].map((i) => roads[i].pts[0].map(r3));
    const pads = lay.pads.map(G);
    const dRoad = (x, y) => { let m = 1e9; for (const p of all) m = Math.min(m, Math.hypot(p[0] - x, p[1] - y)); return m; };
    // decor over everything the camera sees (the screen's corners dropped onto the ground, plus a margin), off the road,
    // the sockets, the core and the gates: low rocks, crystal clusters, and a few big boulders and spires near the edges
    const c = [[0, 0], [w, 0], [0, h], [w, h]].map((q) => unproject(cam, w, h, q[0], q[1]));
    const X0 = Math.min(...c.map((q) => q[0])) - 1, X1 = Math.max(...c.map((q) => q[0])) + 1, Y0 = Math.min(...c.map((q) => q[1])) - 1.5, Y1 = Math.max(...c.map((q) => q[1])) + 1;
    const rr = rand(level.length * 131 + 7), rocks = [];
    const free = (x, y, k) => dRoad(x, y) > ROADW / 2 + 0.25 * k && pads.every((p) => Math.hypot(p[0] - x, p[1] - y) > 0.85 * k) && Math.hypot(x - core[0], y - core[1]) > 1.6 * k && gates.every((g) => Math.hypot(g[0] - x, g[1] - y) > 1.0 * k);
    for (let i = 0; i < 400 && rocks.length < 70; i++) {
      const x = X0 + rr() * (X1 - X0), y = Y0 + rr() * (Y1 - Y0), q = rr(), rot = rr() * 6.28;
      const sp = project(cam, w, h, [x, y, 0]), edge = Math.min(sp[0], w - sp[0], sp[1] - top + 10, h - sp[1]) < 20; // near or past the play area's edge
      const big = edge && q < 0.45, s = big ? 0.42 + rr() * 0.4 : 0.14 + rr() * 0.2;
      const kind = q < (big ? 0.2 : 0.3) ? (rr() < 0.5 ? "cy" : "vi") : "rock";
      if (!free(x, y, big ? 1.5 : 1)) continue;
      if (rocks.some((o) => Math.hypot(o[0] - x, o[1] - y) < (o[2] + s) * 1.2)) continue;
      rocks.push([r3(x), r3(y), r3(s), kind, r3(rot)]);
    }
    return (cache[key] = { cam, roads, gates, core, pads, rocks, dRoad, bounds: [X0, X1, Y0, Y1].map(r3) });
  }

  /* ── the clip's sim: wave 6 of Normal, deterministic in t ── */
  const CLIP_TW = [["bolt", 0, 0.55, null], ["frost", 1, 1, "glacier"], ["mortar", 2, 0.45, null], ["mortar", 3, 0.8, "cluster"], ["bolt", 4, 1, "arc"], ["frost", 5, 0.7, null], ["bolt", 6, 0.3, null], ["bolt", 7, 0.5, "lance"]];
  const CLIP_EN = "gagrgargagrgagrg";
  const SPD = { g: 0.034, r: 0.047, a: 0.027 }, HPX = { g: 1, r: 0.8, a: 1.7 };
  const TF = 2.6, TC = 5.4, FREEZE = 2.2, BASE = -24;
  function sim(t, M) {
    const R = M.roads[0];
    const towers = CLIP_TW.map(([k, p, c0, br]) => ({ t: k, p, c0, br, x: M.pads[p][0], y: M.pads[p][1], rng: TW[k].range }));
    const en = [...CLIP_EN].map((ty, i) => ({ ty, t0: BASE + Math.floor(i / 4) * 6.5 + (i % 4) * 0.7, f: 0, hp: HPX[ty], max: HPX[ty], dead: null, frozen: false }));
    let frostI = -1, boltI = -1, chainT = [];
    const inR = (tw, e, k = 1) => { const p = at(R, e.f); return Math.hypot(p[0] - tw.x, p[1] - tw.y) < tw.rng * k; };
    const dt = 0.05;
    for (let n = 0; ; n++) {
      const tt = BASE + n * dt;
      if (tt > t + 1e-6) break;
      if (frostI < 0 && tt >= TF - 1e-6) {
        let best = -1, bi = 1;
        towers.forEach((tw, i) => { if (tw.t !== "frost") return; const c = en.filter((e) => !e.dead && tt >= e.t0 && e.f < 1 && inR(tw, e, 1.4)).length; if (c > best) { best = c; bi = i; } });
        frostI = bi;
        en.forEach((e) => { if (!e.dead && tt >= e.t0 && e.f < 1 && inR(towers[bi], e, 1.4)) e.frozen = true; });
      }
      if (boltI < 0 && tt >= TC - 1e-6) {
        let best = -1, bi = 4;
        towers.forEach((tw, i) => { if (tw.br !== "arc") return; const c = en.filter((e) => !e.dead && tt >= e.t0 && inR(tw, e, 1.3)).length; if (c > best) { best = c; bi = i; } });
        boltI = bi;
        const tw = towers[bi];
        chainT = en.filter((e) => !e.dead && tt >= e.t0 && e.f < 1 && inR(tw, e, 1.6)).sort((a, b) => { const pa = at(R, a.f), pb = at(R, b.f); return Math.hypot(pa[0] - tw.x, pa[1] - tw.y) - Math.hypot(pb[0] - tw.x, pb[1] - tw.y); }).slice(0, 6);
        chainT.forEach((e) => { e.hp = 0; e.dead = tt + 0.1; e.chain = at(R, e.f); });
      }
      for (const e of en) {
        if (tt < e.t0 || e.dead != null || e.f >= 1) continue;
        const held = e.frozen && tt >= TF && tt < TF + FREEZE;
        let slow = 1;
        for (const tw of towers) {
          if (!inR(tw, e)) continue;
          const rate = tw.t === "bolt" ? (e.ty === "a" ? (tw.br === "lance" ? 0.04 : 0.016) : 0.034) : tw.t === "frost" ? 0.012 : (e.ty === "a" ? 0.04 : 0.024);
          e.hp -= rate * dt * (held ? 1.4 : 1);
          if (tw.t === "frost") slow = 0.6;
        }
        if (!held) e.f += SPD[e.ty] * slow * dt;
        if (e.hp <= 0) e.dead = tt;
      }
    }
    return { towers, en, frostI, boltI, chainT, R };
  }
  function clipScene(t, M) {
    const S = sim(t, M), enemies = [], pops = [];
    let kills = 0;
    for (const e of S.en) {
      if (t < e.t0 || e.f >= 1) continue;
      const p = e.chain || at(S.R, e.f);
      if (e.dead != null) { kills++; const age = t - e.dead; if (age < 0.7) pops.push({ ty: e.ty, x: r3(p[0]), y: r3(p[1]), age: r3(age), chain: !!e.chain }); continue; }
      enemies.push({ ty: e.ty, x: r3(p[0]), y: r3(p[1]), hp: r3(Math.max(0.05, e.hp / e.max)), frozen: e.frozen && t >= TF + 0.15 && t < TF + FREEZE });
    }
    const towers = S.towers.map((tw, i) => {
      let cd = Math.min(1, tw.c0 + t / TW[tw.t].cd);
      if (i === S.frostI && t >= TF) cd = (t - TF) / TW.frost.cd;
      if (i === S.boltI && t >= TC) cd = (t - TC) / TW.bolt.cd;
      if (tw.br === "arc" && t < TC) cd = 1;
      if (tw.br === "glacier" && t < TF) cd = 1;
      return { pad: tw.p, type: tw.t, br: tw.br, cd: r3(cd) };
    });
    const fx = {};
    const fT = S.towers[S.frostI >= 0 ? S.frostI : 1], bT = S.towers[S.boltI >= 0 ? S.boltI : 4];
    if (t >= TF - 0.35 && t < TF + 0.45) fx.tap = { pad: fT.p, f: r3((t - TF + 0.35) / 0.8) };
    if (t >= TC - 0.35 && t < TC + 0.45) fx.tap = { pad: bT.p, f: r3((t - TC + 0.35) / 0.8) };
    if (t >= TF && t < TF + 0.8) fx.nova = { x: fT.x, y: fT.y, r: r3(fT.rng * 1.4), f: r3((t - TF) / 0.8) };
    if (t >= TF && t < TF + 1.3) fx.word = { pad: fT.p, word: "FREEZE", col: "#bff6ff", f: r3((t - TF) / 1.3) };
    if (t >= TC && t < TC + 0.5 && S.chainT.length) fx.chain = { pad: bT.p, pts: S.chainT.map((e) => e.chain.map(r3)), f: r3((t - TC) / 0.5) };
    if (t >= TC && t < TC + 1.3) fx.word = { pad: bT.p, word: `CHAIN ×${S.chainT.length}  +${S.chainT.length * 5}`, col: "#fff0a0", f: r3((t - TC) / 1.3) };
    return { enemies, pops, towers, fx, kills };
  }

  /* ── every picture's scene ── */
  const LEVELS = ["easy", "normal", "hard", "expert"];
  const B = (list) => list.map(([type, pad, br, cd]) => ({ type, pad, br: br || null, cd: cd == null ? 1 : cd }));
  function onRoad(M, ri, f, ty, hp, extra) { const p = at(M.roads[ri], f); return Object.assign({ ty, x: r3(p[0]), y: r3(p[1]), hp }, extra || {}); }
  function scene(state, t, w, h) {
    const level = LEVELS.includes(state) ? state : "normal";
    const kind = state === "reveal" ? "reveal" : ["win", "loss"].includes(state) ? "fin" : "play";
    const M = map(level, w, h, kind);
    const sc = { state, level, kind, w, h, fin: state === "win" || state === "reveal" ? "win" : state === "loss" ? "loss" : "", towers: [], enemies: [], pops: [], fx: {}, sel: null, flow: 0, kills: 0 };
    if (state === "start") sc.sel = { pad: 4 };
    else if (state === "play-a") {
      sc.towers = B([["bolt", 4, null, 0.6], ["frost", 1, null, 1], ["bolt", 0, null, 0.35], ["mortar", 2, null, 0.8]]);
      sc.sel = { pad: 4, tower: true };
      sc.enemies = [onRoad(M, 0, 0.03, "r", 1), onRoad(M, 0, 0.08, "g", 0.9), onRoad(M, 0, 0.16, "a", 0.8), onRoad(M, 0, 0.23, "g", 0.5), onRoad(M, 0, 0.3, "r", 0.7), onRoad(M, 0, 0.4, "a", 0.6), onRoad(M, 0, 0.48, "g", 1)];
    } else if (state === "play-b" || state === "clip") {
      const C = clipScene(state === "play-b" ? 3.1 : t, M);
      Object.assign(sc, C); sc.flow = state === "play-b" ? 3.1 : t;
    } else if (state === "win" || state === "reveal") {
      sc.towers = B([["bolt", 0, "lance"], ["frost", 1, "glacier"], ["bolt", 2, "arc"], ["mortar", 3, "cluster"], ["mortar", 4], ["frost", 5, "shatter"], ["bolt", 6], ["bolt", 7, "lance"]]);
    } else if (state === "loss") {
      sc.towers = B([["bolt", 0], ["frost", 1], ["bolt", 2], ["mortar", 3], ["bolt", 4]]);
      sc.enemies = [[0.995, "g", 0.5], [0.975, "r", 0.3], [0.95, "a", 0.4], [0.915, "r", 0.6], [0.88, "a", 0.8], [0.845, "g", 1], [0.8, "a", 1], [0.75, "r", 1], [0.69, "a", 1]].map(([f, ty, hp]) => onRoad(M, 0, f, ty, hp));
    } else {
      sc.towers = B([["bolt", 1, null, 0.7], ["frost", 4, null, 0.4]]);
      const mix = { easy: "g3 r3", normal: "g3 a3", hard: "a3 f3", expert: "s3 f3" }[level].split(" ").map((q) => [q[0], +q[1]]);
      const lanes = level === "hard" || level === "expert" ? [0, 1] : [0];
      let i = 0;
      for (const [ty, n] of mix) for (let q = 0; q < n; q++, i++) {
        const lane = lanes[i % lanes.length], k = Math.floor(i / lanes.length), f = lane === 1 ? 0.3 + k * 0.28 : 0.05 + k * (lanes.length > 1 ? 0.13 : 0.07);
        const e = onRoad(M, lane, f, ty, 1);
        if (ty === "f") { e.x = r3(e.x + 0.6); e.y = r3(e.y - 0.8); }
        sc.enemies.push(e);
      }
    }
    sc.cam = M.cam; sc.ts = [TS, TZ]; sc.cs = [CS, CZ]; sc.orbR = ORB_R; sc.roadW = ROADW; sc.padR = PADR;
    sc.map = { roads: M.roads.map((R) => R.pts.map((p) => [r3(p[0]), r3(p[1])])), gates: M.gates, core: M.core, pads: M.pads, rocks: M.rocks, bounds: M.bounds };
    return sc;
  }
  function size(state, phoneW) { const k = state === "reveal" ? "reveal" : ["win", "loss"].includes(state) ? "fin" : "play"; return FIELD[k][phoneW]; }
  return { scene, size, project, unproject, map, VIEW, ROADW, PADR, TS, TZ, CS, CZ, RING, ORB_R, TW, FREEZE, TF, TC, FIELD, LAY };
})();
// ==END 3D-SCENE==

const WAVES = {
  easy: ["g5", "g4 r2", "g6 r3", "r6 g4", "g8 r4", "g10 r5"],
  normal: ["g5", "g4 a2", "r5 a2", "a4 g6", "r6 a3", "g8 a4", "a5 r6", "a6 g8"],
  hard: ["g6", "g4 f3", "a3 f4", "r6 f5", "a5 g6", "f6 r6", "a6 f5", "r8 f6", "a7 g8", "f8 a6"],
  expert: ["g6 r2", "s2 f4", "s4 a3", "f6 r5", "s5 a4", "r8 f6", "s6 a5", "f8 s5", "a7 r8", "s8 f6", "a8 s6", "f10 s8"],
};
const LV = {
  easy: { waves: 6, pads: 8, seed: 5 },
  normal: { waves: 8, pads: 8, seed: 12 },
  hard: { waves: 10, pads: 10, seed: 21 },
  expert: { waves: 12, pads: 10, seed: 34 },
};
const LV_TAG = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
const TW = {
  bolt: { name: "Bolt", cost: 60, col: "#ffd23f", range: 100, sp: "Chain", cd: 12, role: "fast, one target" },
  frost: { name: "Frost", cost: 75, col: "#5ee6ff", range: 78, sp: "Freeze", cd: 15, role: "slows a pack" },
  mortar: { name: "Mortar", cost: 90, col: "#ff7a3d", range: 88, sp: "Barrage", cd: 18, role: "splash, cracks armour" },
};
const OC = { // enemy orbs: light core, dark rim
  g: ["#b8ffcc", "#3ee27a", "#13603a"], r: ["#ffe6a8", "#ffb43a", "#8a4708"], a: ["#e4ecff", "#8fa6dc", "#2c3a6a"],
  f: ["#ead6ff", "#b07bff", "#4a2196"], s: ["#c8fff0", "#4fe0b8", "#126552"],
};
const EN = { g: "Grunt", r: "Runner", a: "Armoured", f: "Flyer", s: "Shielded" };

/* ───────── small drawing parts ───────── */
function heartPath(cx, cy, k) {
  return `M${cx} ${cy + 4.6 * k}L${cx - 4.3 * k} ${cy + 0.4 * k}A2.7 2.7 0 0 1 ${cx} ${cy - 2.6 * k}A2.7 2.7 0 0 1 ${cx + 4.3 * k} ${cy + 0.4 * k}Z`;
}
function hexPts(cx, cy, rx, ry) {
  let d = "";
  for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i; d += (i ? "L" : "M") + (cx + rx * Math.cos(a)).toFixed(1) + " " + (cy + ry * Math.sin(a)).toFixed(1); }
  return d + "Z";
}
function starPath(cx, cy, ro, ri) {
  let d = "";
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 4, rr = i % 2 ? ri : ro; d += (i ? "L" : "M") + (cx + rr * Math.cos(a)).toFixed(1) + " " + (cy + rr * Math.sin(a)).toFixed(1); }
  return d + "Z";
}
function orbDefs() {
  const d = [];
  for (const [k, [c0, c1, c2]] of Object.entries(OC)) d.push(s("radialGradient", { id: "og-" + k, cx: "38%", cy: "32%", r: "70%" }, s("stop", { offset: 0, "stop-color": c0 }), s("stop", { offset: 0.45, "stop-color": c1 }), s("stop", { offset: 1, "stop-color": c2 })));
  d.push(
    s("linearGradient", { id: "tg-bolt", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff6c4" }), s("stop", { offset: 0.5, "stop-color": "#ffd23f" }), s("stop", { offset: 1, "stop-color": "#9a6a00" })),
    s("linearGradient", { id: "tg-frost", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#e8fdff" }), s("stop", { offset: 0.5, "stop-color": "#5ee6ff" }), s("stop", { offset: 1, "stop-color": "#11699a" })),
    s("radialGradient", { id: "tg-ember", cx: "40%", cy: "35%", r: "65%" }, s("stop", { offset: 0, "stop-color": "#fff0d0" }), s("stop", { offset: 0.4, "stop-color": "#ffa050" }), s("stop", { offset: 1, "stop-color": "#c0300c" })),
    s("linearGradient", { id: "tg-core", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fffbe6" }), s("stop", { offset: 0.45, "stop-color": "#e2c07a" }), s("stop", { offset: 1, "stop-color": "#6a52e8" })),
    s("linearGradient", { id: "tg-dead", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#5a5470" }), s("stop", { offset: 1, "stop-color": "#1c1830" })),
  );
  return d;
}
// an enemy: a glowing glass orb with eyes; o = { frozen, pop (0..1), bar }
function towerBody(type, dim) {
  const g = s("g", dim ? { style: "filter:grayscale(0.85) brightness(0.5)" } : {}), col = TW[type].col;
  g.append(s("circle", { cx: 0, cy: -24, r: 18, fill: col, opacity: 0.3, filter: "url(#gl8)" }));
  g.append(s("path", { d: "M-10 0 L-8 -7 H8 L10 0Z", fill: "#241f52", stroke: "#4c43a0", "stroke-width": 1.2, "stroke-linejoin": "round" }));
  if (type === "bolt") {
    g.append(s("path", { d: "M0 -46 L8 -24 L0 -6 L-8 -24Z", fill: "url(#tg-bolt)", stroke: "#fff6c4", "stroke-width": 1, "stroke-linejoin": "round" }),
      s("path", { d: "M0 -46 L8 -24 L0 -6Z", fill: "#7a5200", opacity: 0.35 }),
      s("path", { d: "M2 -36 L-2.5 -26 L1.5 -26 L-1.5 -16", stroke: "#fffbe0", "stroke-width": 1.6, fill: "none", "stroke-linecap": "round" }));
  } else if (type === "frost") {
    g.append(s("path", { d: "M-9 -6 L-14 -24 L-6 -14Z", fill: "url(#tg-frost)", stroke: "#e8fdff", "stroke-width": 0.9, "stroke-linejoin": "round" }),
      s("path", { d: "M9 -6 L15 -27 L6 -15Z", fill: "url(#tg-frost)", stroke: "#e8fdff", "stroke-width": 0.9, "stroke-linejoin": "round" }),
      s("path", { d: "M0 -42 L6 -22 L0 -6 L-6 -22Z", fill: "url(#tg-frost)", stroke: "#e8fdff", "stroke-width": 1, "stroke-linejoin": "round" }),
      s("path", { d: "M0 -42 L6 -22 L0 -6Z", fill: "#0b4a70", opacity: 0.35 }));
  } else {
    g.append(s("path", { d: "M-13 -6 Q-13 -20 0 -20 Q13 -20 13 -6Z", fill: "#3a1a2a", stroke: "#ff9a62", "stroke-width": 1.3 }),
      s("path", { d: "M-8 -9h3M5 -9h3", stroke: "#ffb070", "stroke-width": 2, "stroke-linecap": "round" }),
      s("circle", { cx: 0, cy: -25, r: 7.5, fill: "url(#tg-ember)", stroke: "#ffd0a0", "stroke-width": 1 }),
      s("circle", { cx: -2.4, cy: -27.5, r: 2, fill: "#fff", opacity: 0.8 }));
  }
  return g;
}
// a build socket: a flattened hex with a lit rim
function icon(type, size) {
  const sv = s("svg", { width: size, height: size, viewBox: "0 0 30 30" });
  const [c0, c1, c2] = OC[type];
  sv.append(s("circle", { cx: 15, cy: 15, r: 10, fill: c1, stroke: c0, "stroke-width": 1.4 }), s("circle", { cx: 15, cy: 15, r: 10, fill: "none", stroke: c2, "stroke-width": 0, opacity: 0 }),
    s("ellipse", { cx: 11.5, cy: 10.5, rx: 3.4, ry: 2.2, fill: "#fff", opacity: 0.7 }),
    s("circle", { cx: 12.4, cy: 16, r: 1.9, fill: "#0b0a1e" }), s("circle", { cx: 17.6, cy: 16, r: 1.9, fill: "#0b0a1e" }));
  if (type === "a") sv.append(s("path", { d: "M5 15A10 10 0 0 1 25 15", fill: "none", stroke: "#1a2246", "stroke-width": 3 }));
  if (type === "f") sv.append(s("path", { d: "M5 12 L0 8 L2 15Z M25 12 L30 8 L28 15Z", fill: c1 }));
  if (type === "s") sv.append(s("path", { d: hexPts(15, 15, 14, 14), fill: "none", stroke: "#8ff4ff", "stroke-width": 1.5 }));
  return sv;
}
function towerIcon(type, size) {
  const sv = s("svg", { width: size, height: size * 1.2, viewBox: "0 0 40 48" });
  sv.append(s("defs", {}, ...orbDefs(), s("filter", { id: "gl8", x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: 5 }))),
    s("path", { d: hexPts(20, 42, 17, 5.5), fill: "#1a1642", stroke: "#8e80ff", "stroke-width": 1.2 }), s("g", { transform: "translate(20 42) scale(0.85)" }, towerBody(type)));
  return sv;
}

function wavesText(level, from, n) {
  return WAVES[level].slice(from, from + n).map((t, i) => ({ n: from + i + 1, mix: t.split(" ").map((q) => [q[0], +q.slice(1)]) }));
}
(() => {
  const css = document.createElement("style");
  css.textContent = `
  .pills .pill{padding:0 9px;gap:5px}
  .pill.lvl{color:var(--jz-text);font-weight:800;background:color-mix(in srgb,var(--grp) 34%,rgb(4 6 12 / .7))}
  .pips{display:inline-flex;gap:2px;align-items:center}
  .wstrip{position:absolute;z-index:4;left:10px;right:10px;top:46px;height:38px;display:flex;gap:6px}
  .wchip{flex:1 1 0;min-width:0;height:38px;border-radius:12px;background:rgb(6 5 20 / .78);border:1px solid rgb(142 128 255 / .3);display:flex;align-items:center;gap:3px;padding:0 6px}
  .wchip.next{border-color:#a99bff;box-shadow:0 0 10px rgb(142 128 255 / .45)}
  .wchip .wn{font-size:13px;font-weight:800;color:var(--jz-text-2);margin-right:2px}
  .wchip .ei{display:flex;align-items:center}
  .wchip .ei b{font-size:14px;font-weight:800;color:var(--jz-text);margin-left:-1px;margin-right:3px}
  .wchip.last{flex:0 0 auto;padding:0 10px;font-size:13px;font-weight:700;color:var(--jz-gold);border-color:rgb(226 192 122 / .6)}
  .op-band{flex-direction:column;align-items:stretch;justify-content:flex-end;gap:8px}
  .op-row{display:flex;gap:8px}
  .tb{flex:1 1 0;min-width:0;border-radius:12px;background:rgb(10 8 32 / .82);border:1px solid rgb(142 128 255 / .35);box-shadow:0 3px 0 var(--jz-ledge-2);display:flex;align-items:center;gap:4px;padding:0 6px 0 2px}
  .tb.sel{border:2px solid var(--jz-cyan);background:rgb(24 40 96 / .9);box-shadow:0 0 14px rgb(34 228 255 / .4),0 3px 0 var(--jz-ledge-2)}
  .tb.dim{opacity:.5}
  .tb svg{flex:none}
  .tb .tt{display:flex;flex-direction:column;min-width:0;gap:1px}
  .tb .tn{font-size:14px;line-height:16px;font-weight:800;color:var(--jz-text);white-space:nowrap}
  .tb .tc{display:flex;align-items:center;gap:3px;font-size:13px;line-height:15px;font-weight:800;color:var(--jz-gold)}
  .tb.dim .tc{color:var(--jz-loss)}
  .tb .ts{font-size:13px;line-height:15px;font-weight:700;white-space:nowrap}
  .send{flex:1 1 auto;height:44px;gap:10px;font-size:16px;font-weight:800}
  .send small{font-size:13px;font-weight:700;opacity:.8}
  .send.off{opacity:.45}
  .op-call{position:absolute;z-index:5;transform:translate(-50%,-100%);padding:6px 10px;border-radius:12px;background:rgb(6 5 20 / .92);border:1.5px solid #ff9a62;box-shadow:0 0 14px rgb(255 122 61 / .4);display:flex;flex-direction:column;white-space:nowrap}
  .op-call b{font-size:14px;line-height:17px;font-weight:800;color:#ffb38a}
  .op-call span{font-size:13px;line-height:16px;font-weight:600;color:var(--jz-text-2)}
  .op-word{position:absolute;z-index:5;transform:translate(-50%,-50%);font-size:20px;font-weight:900;letter-spacing:.6px;font-stretch:115%;white-space:nowrap;text-shadow:0 0 12px currentColor,0 2px 3px #000}
  `;
  document.head.append(css);
})();
function coinSvg(sz) {
  return s("svg", { width: sz, height: sz, viewBox: "0 0 12 12" }, s("circle", { cx: 6, cy: 6, r: 5.4, fill: "#e2c07a", stroke: "#a8843e", "stroke-width": 1 }), s("circle", { cx: 6, cy: 6, r: 3, fill: "none", stroke: "#fbedc4", "stroke-width": 1 }));
}
function heartSvg(on) {
  return s("svg", { width: 15, height: 14, viewBox: "0 0 10 9" }, s("path", { d: "M5 9 L1.1 5.1 A2.45 2.45 0 0 1 5 1.9 A2.45 2.45 0 0 1 8.9 5.1Z", fill: on ? "#ff5a6e" : "rgb(255 255 255 / 0.2)" }));
}
document.head.append(h("style", {}, `
  .op-art{position:absolute;inset:0}
  .op-art>img.art,.op-art>svg.art{position:absolute;inset:0;width:100%;height:100%;display:block}
  .op-hint{position:absolute;left:0;right:0;bottom:8px;z-index:4;display:flex;flex-direction:column;align-items:center;gap:1px}
  .op-hint small{font-size:11px;line-height:13px;font-weight:700;color:#7ff4ff}
  .tb.up .ts{color:var(--jz-text-2)}
  .tb.hint{border-color:rgb(127 244 255 / .7)}
  .field{background:#04030f}
`));

/* ───────── the 3D art and the overlay projected from the same camera ───────── */
const UPG = {
  bolt: [["arc", "Arc", 80, "Chain hits 6"], ["lance", "Lance", 80, "Pierces armour"]],
  frost: [["glacier", "Glacier", 90, "Longer Freeze"], ["shatter", "Shatter", 90, "Frozen take ×2"]],
  mortar: [["cluster", "Cluster", 100, "Wider splash"], ["sky", "Skyburst", 100, "Hits flyers"]],
};
const BR_NAME = { arc: "Arc", lance: "Lance", glacier: "Glacier", shatter: "Shatter", cluster: "Cluster", sky: "Skyburst" };
const phoneW = () => (innerWidth < 382 ? 375 : 390);
function artSrc(state, t) {
  if (state === "clip") return `.cache/3d/outpost/clip/f${String(clamp(Math.round(t * 20), 0, 159)).padStart(4, "0")}.jpg`;
  const [W, H] = OP3.size(state, phoneW());
  return `assets/3d/outpost/${state}-${W}x${H}.webp`;
}
// a closed path round a ground circle, projected point by point (starts at the back and runs clockwise as seen from above)
function groundRing(P, x, y, z, r, n = 56) {
  let d = "";
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 - (i / n) * Math.PI * 2, p = P([x + r * Math.cos(a), y + r * Math.sin(a), z]); d += (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }
  return d;
}
function ghostThumb(x, y, ang = -28) {
  // a soft see-through thumb coming up from the lower right, tip on (x, y)
  return s("g", { transform: `translate(${x} ${y}) rotate(${ang})`, opacity: 0.9 },
    s("path", { d: "M-15 0 C-15 -18 15 -18 15 0 L17 58 C8 64 -8 64 -15 58Z", fill: "rgb(241 214 196 / 0.32)", stroke: "#ffffff", "stroke-width": 1.6 }),
    s("path", { d: "M-8 -4 C-8 -12 8 -12 8 -4 C4 -1 -4 -1 -8 -4Z", fill: "rgb(255 255 255 / 0.5)" }));
}
function overlaySvg(w, hh, sc, t) {
  const P = (q) => OP3.project(sc.cam, w, hh, q);
  const svg = svgEl(w, hh, "art op-ov");
  svg.append(s("defs", {},
    s("filter", { id: "gl3", x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: 2.5 })),
    s("filter", { id: "gl8", x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: 7 }))));
  const M = sc.map, dim = sc.fin === "loss";
  // the selected / held thing's range, on the ground
  if (sc.state === "play-a") {
    const tw = sc.towers.find((q) => q.pad === sc.sel.pad), p = M.pads[sc.sel.pad];
    const d = groundRing(P, p[0], p[1], 0.04, OP3.TW[tw.type].range);
    svg.append(s("path", { d, fill: "rgb(255 210 63 / 0.1)", stroke: "#ffd23f", "stroke-width": 2, "stroke-dasharray": "7 6", opacity: 0.9 }));
  }
  // the special's cooldown ring round each tower's socket: an arc that fills; full = a glowing ready ring
  for (const tw of sc.towers) {
    if (dim || tw.cd == null || sc.kind !== "play") continue;
    const p = M.pads[tw.pad], d = groundRing(P, p[0], p[1], 0.13, OP3.RING), col = TW[tw.type].col, cd = tw.cd;
    if (cd >= 1) svg.append(s("path", { d, fill: "none", stroke: col, "stroke-width": 7, opacity: 0.5, filter: "url(#gl3)" }));
    svg.append(s("path", { d, fill: "none", stroke: "rgb(6 5 20 / 0.7)", "stroke-width": 5 }), s("path", { d, fill: "none", stroke: "rgb(255 255 255 / 0.18)", "stroke-width": 3 }));
    if (cd > 0.005) svg.append(s("path", { d, fill: "none", stroke: col, "stroke-width": cd >= 1 ? 3.6 : 3, pathLength: 100, "stroke-dasharray": `${(Math.min(1, cd) * 100).toFixed(1)} 100`, "stroke-linecap": "round" }));
    if (tw.br) { const q = P([p[0] + OP3.RING * 0.8, p[1] - OP3.RING * 0.62, 0.13]); svg.append(s("circle", { cx: q[0], cy: q[1], r: 7, fill: "#0c0a24", stroke: "#e2c07a", "stroke-width": 1.4 }), s("text", { x: q[0], y: q[1] + 3.6, "text-anchor": "middle", "font-size": 10, "font-weight": 900, fill: "#e2c07a" }, "II")); }
  }
  // tap targets: every socket and tower answers a 48 px circle round its middle (drawn in the start picture)
  if (sc.state === "start") {
    M.pads.forEach((p, i) => { const q = P([p[0], p[1], 0.3]); svg.append(s("circle", { cx: q[0], cy: q[1], r: 24, fill: i === 2 ? "rgb(127 244 255 / 0.16)" : "none", stroke: i === 2 ? "#7ff4ff" : "rgb(255 255 255 / 0.45)", "stroke-width": 1.4, "stroke-dasharray": "4 4" })); });
  }
  // orbs: health bars above, projected from each orb's top
  for (const e of sc.enemies) {
    const r = OP3.ORB_R[e.ty], z = (e.ty === "f" ? 1.35 : r + 0.08) + r + 0.28, q = P([e.x, e.y, z]);
    if (dim && e.hp >= 1) continue;
    const col = e.hp > 0.6 ? "#46dd75" : e.hp > 0.3 ? "#ffb547" : "#ff5a6e";
    svg.append(s("rect", { x: q[0] - 11, y: q[1] - 2.5, width: 22, height: 5, rx: 2.5, fill: "#06051a", stroke: "rgb(255 255 255 / 0.35)", "stroke-width": 0.8 }), s("rect", { x: q[0] - 10, y: q[1] - 1.5, width: Math.max(1.5, 20 * e.hp), height: 3, rx: 1.5, fill: col }));
  }
  // ordinary fire in the clip and play 2: Bolt zaps and Mortar shells, on a fixed beat per tower
  if (sc.kind === "play" && sc.flow) {
    const tt = sc.flow, alive = sc.enemies;
    sc.towers.forEach((tw, i) => {
      if (tw.type === "frost") return;
      const per = tw.type === "bolt" ? 0.6 : 1.6, ph = ((tt + i * 0.23) % per) / per, p = M.pads[tw.pad];
      const tgt = alive.filter((e) => Math.hypot(e.x - p[0], e.y - p[1]) < OP3.TW[tw.type].range).sort((a, b) => Math.hypot(a.x - p[0], a.y - p[1]) - Math.hypot(b.x - p[0], b.y - p[1]))[0];
      if (!tgt) return;
      const A = P([p[0], p[1], (tw.type === "bolt" ? 1.3 : 0.75) * OP3.TZ]), Bq = P([tgt.x, tgt.y, 0.42]);
      if (tw.type === "bolt" && ph < 0.22) {
        const pts = [A]; for (let k = 1; k < 5; k++) { const q = k / 5; pts.push([lerp(A[0], Bq[0], q) + (k % 2 ? 5 : -5), lerp(A[1], Bq[1], q) + (k % 2 ? -3 : 4)]); } pts.push(Bq);
        const d = "M" + pts.map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L");
        svg.append(s("path", { d, fill: "none", stroke: "#ffd23f", "stroke-width": 7, opacity: 0.5, filter: "url(#gl3)" }), s("path", { d, fill: "none", stroke: "#fffbe0", "stroke-width": 2 }));
      }
      if (tw.type === "mortar" && ph < 0.4) {
        const q = ph / 0.4, sx = lerp(A[0], Bq[0], q), sy = lerp(A[1], Bq[1], q) - 46 * Math.sin(Math.PI * q);
        svg.append(s("path", { d: `M${A[0]} ${A[1]}Q${(A[0] + Bq[0]) / 2} ${Math.min(A[1], Bq[1]) - 80} ${Bq[0]} ${Bq[1]}`, fill: "none", stroke: "#ff9a62", "stroke-width": 1.4, "stroke-dasharray": "3 6", opacity: 0.6 }),
          s("circle", { cx: sx, cy: sy, r: 9, fill: "#ff7a3d", opacity: 0.5, filter: "url(#gl3)" }), s("circle", { cx: sx, cy: sy, r: 4, fill: "#ffd0a0" }));
      }
    });
  }
  // the special that was fired: chain lightning from the Arc tower's crystal through each orb it hit
  if (sc.fx.chain) {
    const c = sc.fx.chain, p = M.pads[c.pad], pts = [P([p[0], p[1], 1.4 * OP3.TZ]), ...c.pts.map((q) => P([q[0], q[1], 0.45]))];
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 4; k++) { const q = k / 4; d += `L${(lerp(pts[i - 1][0], pts[i][0], q) + (k < 4 ? (k % 2 ? 6 : -6) : 0)).toFixed(1)} ${(lerp(pts[i - 1][1], pts[i][1], q) + (k < 4 ? (k % 2 ? -4 : 5) : 0)).toFixed(1)}`; }
    const op = 1 - c.f * 0.7;
    svg.append(s("path", { d, fill: "none", stroke: "#ffd23f", "stroke-width": 12, opacity: 0.55 * op, filter: "url(#gl3)" }), s("path", { d, fill: "none", stroke: "#fffbe0", "stroke-width": 3, opacity: op, "stroke-linejoin": "round" }));
    for (const q of pts.slice(1)) svg.append(s("path", { d: starPath(q[0], q[1], 11, 3.5), fill: "#fff6c4", opacity: op }));
  }
  // the tap: a fingertip ring on the tower's crystal
  if (sc.fx.tap) {
    const p = M.pads[sc.fx.tap.pad], q = P([p[0], p[1], 0.8 * OP3.TZ]), f = sc.fx.tap.f;
    svg.append(s("circle", { cx: q[0], cy: q[1], r: 24 + f * 18, fill: "none", stroke: "#ffffff", "stroke-width": 3 * (1 - f) + 0.5, opacity: 1 - f }),
      s("circle", { cx: q[0], cy: q[1], r: 24, fill: "rgb(255 255 255 / 0.16)", stroke: "#fff", "stroke-width": 1.6, opacity: f < 0.6 ? 0.9 : (1 - f) * 2.2 }));
  }
  // the core's hearts, floating above the crystal
  const cq = P([M.core[0], M.core[1], (dim ? 1.9 : 2.3) * OP3.CZ]);
  for (let i = 0; i < 4; i++) svg.append(s("path", { d: heartPath(cq[0] - 27 + i * 18, cq[1] - 6, 1.35), fill: i < sc.hearts ? "#ff5a6e" : "rgb(255 255 255 / 0.22)", stroke: "#2a1018", "stroke-width": 1.2 }));
  // the thumb: start (tapping a socket) and play 1 (holding a tower); the readouts sit above it or in the band, never under it
  if (sc.state === "start" || sc.state === "play-a") {
    const p = M.pads[sc.sel.pad], q = P([p[0], p[1], 0.3]);
    if (sc.state === "play-a") svg.append(s("circle", { cx: q[0], cy: q[1], r: 27, fill: "none", stroke: "#ffffff", "stroke-width": 3, "stroke-dasharray": "52 200", transform: `rotate(-90 ${q[0]} ${q[1]})` }));
    svg.append(ghostThumb(q[0] + 4, q[1] + 6));
  }
  return svg;
}

/* ───────── scenes: the shared 3D scene plus the HUD's numbers ───────── */
function hud(state, t) {
  const lvKey = isLevel(state) ? state : "normal", L = LV[lvKey];
  const u = { lvKey, L, wave: 0, coins: 150, hearts: 4, score: 0, timer: 0.98, strip: [], secs: null };
  if (state === "start") { u.strip = wavesText("normal", 0, 3); u.hint = "Tap a socket, then pick a tower"; }
  else if (state === "play-a") { Object.assign(u, { wave: 3, coins: 140, score: 41, timer: 0.7 }); u.strip = wavesText("normal", 3, 3); }
  else if (state === "play-b" || state === "clip") { Object.assign(u, { wave: 6, hearts: 3, timer: 0.34 - (state === "clip" ? t : 3.1) * 0.004 }); u.strip = wavesText("normal", 6, 2); }
  else if (state === "win" || state === "reveal") Object.assign(u, { wave: 8, coins: 40, hearts: 3, score: 169, timer: 0.06 });
  else if (state === "loss") Object.assign(u, { wave: 6, coins: 12, hearts: 0, score: 69, timer: 0.24, secs: 9 });
  else { Object.assign(u, { wave: 2, coins: 130, score: 14, timer: 0.9 }); u.strip = wavesText(lvKey, 2, 3); }
  return u;
}
function worldNode(state, t, w, hh, u) {
  const sc = OP3.scene(state, t, w, hh);
  sc.hearts = u.hearts;
  if (sc.kills != null && (state === "clip" || state === "play-b")) { u.coins = 85 + sc.kills * 5; u.score = 96 + sc.kills * 4; }
  const box = h("div", { class: "art op-art" }, h("img", { class: "art", src: artSrc(state, t), alt: "" }), overlaySvg(w, hh, sc, t));
  box.__sc = sc;
  return box;
}
function revealMarks(svg, sc, w, hh) {
  const P = (q) => OP3.project(sc.cam, w, hh, q), M = sc.map;
  const tag = (x, y, txt, col) => {
    const wd = txt.length * 6.6 + 16, xx = clamp(x - wd / 2, 6, w - wd - 6);
    svg.append(s("rect", { x: xx, y: y - 13, width: wd, height: 20, rx: 10, fill: "rgb(6 5 20 / 0.9)", stroke: col, "stroke-width": 1.5 }),
      s("text", { x: xx + wd / 2, y: y + 1.5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: col }, txt));
  };
  const f = M.pads[1], b = M.pads[2];
  svg.append(s("path", { d: groundRing(P, f[0], f[1], 0.05, OP3.TW.frost.range * 1.4), fill: "rgb(94 230 255 / 0.08)", stroke: "#5ee6ff", "stroke-width": 1.6, "stroke-dasharray": "5 5" }));
  const fq = P([f[0], f[1], 0]), bq = P([b[0], b[1], 0]), cq = P([M.core[0], M.core[1], 0]);
  // both tags sit on the road just under the top row of towers, left and right, so neither covers a crystal
  tag(fq[0] - 60, fq[1] + 38, "Freeze ×3: held 21", "#5ee6ff");
  tag(bq[0] + 30, bq[1] + 38, "Arc Chain ×2: 11 hit", "#ffd23f");
  tag(cq[0] + 70, cq[1] + 8, "3 of 4 hearts", "#ff8a9a");
}

page({
  kind: "arcade",
  grp: "strategy",
  motif: '<path d="M14 3 20 12 14 25 8 12Z" fill="currentColor"/><path d="M3 25h22" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M5 13 7 8M23 13l-2-5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  render(state, t) {
    const u = hud(state, t), L = u.L, fin = state === "win" || state === "loss";
    if (state === "reveal") {
      return {
        name: "Outpost",
        reveal: {
          score: 169, title: "Outpost held", sub: "8 of 8 waves", mode: "Practice · Normal",
          left: "8 towers, 6 upgraded, 5 specials", right: "1 heart lost",
          board: (w, hgt) => { const n = worldNode("reveal", 99, w, hgt, u); revealMarks(n.querySelector("svg"), n.__sc, w, hgt); return n; },
        },
      };
    }
    let sc = null;
    const band = fin ? 0 : innerHeight < 760 ? 128 : 144;
    const p = {
      name: "Outpost", score: u.score, timer: u.timer, secs: u.secs, band,
      finish: fin ? state : null,
      pills: [["Wave", `${u.wave}/${L.waves}`, state === "win" ? "good" : "acc"], ["", null], ["", null], "sp", [LV_TAG[u.lvKey], null, "", "lvl"]],
      world: (w, hgt) => { const n = worldNode(state, t, w, hgt, u); sc = n.__sc; return n; },
      controls(bandEl) {
        bandEl.classList.add("op-band");
        const row = h("div", { class: "op-row", style: { height: band - 62 + "px" } });
        if (state === "play-a") {
          // the held Bolt's two paths: the tray turns into the upgrade fork
          for (const [k, name, cost, what] of UPG.bolt) row.append(h("div", { class: "tb up" + (k === "lance" ? " sel" : "") }, towerIcon("bolt", 34),
            h("div", { class: "tt" }, h("span", { class: "tn" }, `Bolt II: ${name}`), h("span", { class: "tc" }, coinSvg(12), String(cost)), h("span", { class: "ts" }, what))));
        } else {
          for (const k of ["bolt", "frost", "mortar"]) {
            const T = TW[k];
            row.append(h("div", { class: "tb" + (u.coins < T.cost ? " dim" : "") + (state === "start" && k === "frost" ? " hint" : "") }, towerIcon(k, 34),
              h("div", { class: "tt" }, h("span", { class: "tn" }, T.name), h("span", { class: "tc" }, coinSvg(12), String(T.cost)), h("span", { class: "ts", style: { color: T.col } }, T.sp))));
          }
        }
        const off = state === "start";
        bandEl.append(row, h("div", { class: "op-row" }, h("div", { class: "btn gold send" + (off ? " off" : "") }, "Send early", h("small", {}, off ? "no wave yet" : `+20 coins, wave ${u.wave + 1} now`))));
      },
      overlay(field, w, hgt) {
        const pills = field.querySelector(".pills");
        pills.children[1].append(coinSvg(15), h("b", { class: "gold" }, String(u.coins)));
        pills.children[2].append(h("span", { class: "pips" }, [0, 1, 2, 3].map((i) => heartSvg(i < u.hearts))));
        const hb = document.querySelector(".hz-r b"); if (hb) hb.textContent = String(u.score);
        const P = (q) => OP3.project(sc.cam, w, hgt, q), M = sc.map;
        for (const pp of sc.pops || []) if (pp.age < 0.7 && !pp.chain) { const q = P([pp.x, pp.y, 0.9]); field.append(h("div", { class: "juice", style: { left: q[0] + 8 + "px", top: q[1] - pp.age * 22 + "px", color: "#e2c07a", fontSize: "14px" } }, "+5")); }
        const fw = sc.fx.word;
        if (fw) { const pd = M.pads[fw.pad], q = P([pd[0], pd[1], 2.7 * OP3.TZ]); field.append(h("div", { class: "op-word", style: { left: clamp(q[0], 84, w - 84) + "px", top: Math.max(112, q[1] - 14 - fw.f * 14) + "px", color: fw.col, opacity: String(Math.min(1, (1 - fw.f) * 3)) } }, fw.word)); }
        if (fin) return;
        const strip = h("div", { class: "wstrip" });
        u.strip.forEach((wv, i) => strip.append(h("div", { class: "wchip" + (i === 0 ? " next" : "") }, h("span", { class: "wn" }, "W" + wv.n), ...wv.mix.map(([ty, n]) => h("span", { class: "ei" }, icon(ty, 22), h("b", {}, String(n)))))));
        if (u.strip.length < 3) strip.append(h("div", { class: "wchip last" }, "Final wave"));
        field.append(strip);
        if (u.hint) field.append(h("div", { class: "ctl-hint op-hint" }, u.hint, h("small", {}, "every target 48 px")));
        if (state === "play-a") {
          const pd = M.pads[sc.sel.pad], q = P([pd[0], pd[1], 2.25 * OP3.TZ]);
          field.append(h("div", { class: "op-call", style: { left: clamp(q[0], 104, w - 104) + "px", top: q[1] - 8 + "px" } }, h("b", {}, "Bolt: pick a path"), h("span", {}, "armour in wave 4: Lance pierces it")));
        }
      },
    };
    if (state === "win") p.run = { win: true, title: "Outpost held", sub: "8 of 8 waves, one heart lost", score: "169", y: 0.075 };
    if (state === "loss") p.run = { win: false, title: "Outpost fell", sub: "wave 6 of 8, all hearts lost", score: "69", y: 0.075 };
    return p;
  },
});
