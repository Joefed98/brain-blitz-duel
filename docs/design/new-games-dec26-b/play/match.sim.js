// One Match: light one bomb. Each blasts along its arms to the first bomb still standing. Bombs that have gone leave a gap the next blast flies through.
(function () {
  const G = globalThis.JZ, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const LV = [
    { w: 4, h: 4, n: [7, 8, 9, 9, 10], arms: [0.6, 0.35, 0.05], loose: 0, burn: 17, gaps: 0, slow: 0 },
    { w: 5, h: 5, n: [9, 10, 11, 12, 13], arms: [0.55, 0.38, 0.07], loose: 0, burn: 17, gaps: 1, slow: 0 },
    { w: 5, h: 6, n: [11, 12, 13, 14, 15], arms: [0.55, 0.38, 0.07], loose: 1, burn: 17, gaps: 2, slow: 0 },
    { w: 5, h: 7, n: [13, 14, 15, 16, 18], arms: [0.55, 0.38, 0.07], loose: 1, burn: 17, gaps: 3, slow: 2 },
  ];
  // board: cells[] of null or { arms: 4-bit mask, loose, slow }. Returns the beats of the burn.
  function run(bd, start, mask) {
    const { w, h, cells } = bd, gone = new Uint8Array(w * h), lit = new Int16Array(w * h).fill(-1), beats = []; let count = 0, gaps = 0;
    lit[start] = 0;
    for (let t = 0; t < 80; t++) {
      const now = []; for (let i = 0; i < lit.length; i++) if (lit[i] === t && !gone[i]) now.push(i);
      if (!now.length) { let more = false; for (let i = 0; i < lit.length; i++) if (lit[i] > t && !gone[i]) more = true; if (!more) break; beats.push([]); continue; }
      now.forEach((i) => (gone[i] = 1)); count += now.length; const shots = [];
      now.forEach((i) => {
        const arms = mask && mask[i] != null ? mask[i] : cells[i].arms;
        for (let k = 0; k < 4; k++) if (arms & (1 << k)) {
          let x = (i % w) + DX[k], y = Math.floor(i / w) + DY[k], over = false;
          while (x >= 0 && y >= 0 && x < w && y < h) {
            const j = y * w + x; if (cells[j]) { if (!gone[j]) { const at = t + 1 + (cells[j].slow ? 2 : 0); if (lit[j] < 0 || lit[j] > at) lit[j] = at; if (over) gaps++; shots.push([i, k, j, over]); x = -9; break; } else if (!now.includes(j)) over = true; }
            x += DX[k]; y += DY[k];
          }
          if (x !== -9) shots.push([i, k, -1, false]);
        }
      });
      beats.push({ now, shots });
    }
    return { count, beats, gaps };
  }
  const turn = (arms, q) => { for (let i = 0; i < q; i++) arms = ((arms << 1) & 15) | (arms >> 3); return arms; };
  const spins = (arms) => (arms === 15 ? 1 : arms === 5 || arms === 10 ? 2 : 4);
  // every start (and every quarter turn of the loose bomb): how many blow
  function solve(bd) {
    const ids = bd.cells.map((c, i) => (c ? i : -1)).filter((i) => i >= 0), loose = ids.find((i) => bd.cells[i].loose), out = [];
    const qs = loose === undefined ? 1 : spins(bd.cells[loose].arms);
    for (let q = 0; q < qs; q++) { const mask = loose === undefined ? null : { [loose]: turn(bd.cells[loose].arms, q) }; ids.forEach((i) => { const r = run(bd, i, mask); out.push({ i, q, count: r.count, gaps: r.gaps, beats: r.beats.length }); }); }
    return out;
  }
  // the bombs no arm reaches as the board stands: in the plain pitch, the answer is always the only one
  function unpointed(bd) {
    const hit = new Set(); bd.cells.forEach((c, i) => { if (!c) return; for (let k = 0; k < 4; k++) if (c.arms & (1 << k)) { let x = (i % bd.w) + DX[k], y = Math.floor(i / bd.w) + DY[k]; while (x >= 0 && y >= 0 && x < bd.w && y < bd.h) { const j = y * bd.w + x; if (bd.cells[j]) { hit.add(j); break; } x += DX[k]; y += DY[k]; } } });
    return bd.cells.map((c, i) => (c && !hit.has(i) ? i : -1)).filter((i) => i >= 0);
  }
  const ONE = [1, 2, 4, 8], TWO = [3, 5, 6, 9, 10, 12], THREE = [7, 11, 13, 14];
  function board(r, lv, n) {
    const roll = () => { const p = r(); return p < lv.arms[0] ? r.pick(ONE) : p < lv.arms[0] + lv.arms[1] ? r.pick(TWO) : r.pick(THREE); };
    for (let go = 0; go < 400; go++) {
      const cells = Array(lv.w * lv.h).fill(null), spots = r.shuffle(cells.map((_, i) => i)).slice(0, n);
      spots.forEach((i) => (cells[i] = { arms: roll() }));
      for (let i = 0; i < lv.slow; i++) cells[spots[i + 2]].slow = true;
      const bd = { w: lv.w, h: lv.h, cells, n };
      const rate = () => { const a = solve(bd), m = Math.max(...a.map((o) => o.count)); return { a, m, wins: a.filter((o) => o.count === n) }; };
      let cur = rate();
      // turn or redraw one bomb at a time until one match takes the lot
      for (let k = 0; k < 160 && cur.m < n; k++) { const i = r.pick(spots), was = cells[i].arms; cells[i].arms = roll(); const nx = rate(); if (nx.m >= cur.m) cur = nx; else cells[i].arms = was; }
      if (cur.m < n) continue;
      if (lv.loose) { // one bomb is loose and starts turned the wrong way
        const win = cur.wins[0], can = spots.filter((i) => i !== win.i && spins(cells[i].arms) === 4), pick = can.length ? r.pick(can) : -1; if (pick < 0) continue;
        cells[pick].loose = true; cells[pick].arms = turn(cells[pick].arms, r.int(1, 3)); cur = rate();
        if (cur.wins.some((o) => o.q === 0)) continue;
      }
      if (cur.wins.length !== 1) continue;
      const win = cur.wins[0], bare = unpointed(bd), mean = cur.a.reduce((s, o) => s + o.count, 0) / cur.a.length / n;
      if (win.gaps < lv.gaps || mean > 0.62) continue;
      if (lv.gaps && bare.length === 1 && bare[0] === win.i) continue; // the shortcut must not work
      bd.win = win; bd.bare = bare; bd.mean = mean; bd.all = cur.a; return bd;
    }
    return null;
  }
  const REST = 45, STEP = 15;
  function deal(seed, level) {
    const lv = LV[level], boards = [];
    for (let i = 0, k = 0; i < 5; k++) { const b = board(G.rng(seed * 3571 + level * 83 + i * 977 + k * 31337 + 11), lv, lv.n[i]); if (b) { boards.push(b); i++; } }
    return { game: "match", seed, level, lv, boards, limit: 5 * (lv.burn * 60 + 400) };
  }
  function init(d) { return { t: 0, i: 0, left: d.lv.burn * 60, q: 0, burn: null, blown: [], early: [], over: false, events: [] }; }
  function mask(d, s) { const bd = d.boards[s.i], l = bd.cells.findIndex((c) => c && c.loose); return l < 0 ? null : { [l]: turn(bd.cells[l].arms, s.q) }; }
  function step(d, s, act) {
    if (s.over) return; s.t++; s.events.length = 0; const bd = d.boards[s.i];
    if (s.burn) {
      const b = s.burn; b.t++;
      if (b.t % STEP === 0) { const n = b.t / STEP; if (n < b.run.beats.length) s.events.push({ k: "beat", n, now: b.run.beats[n].now || [] }); }
      if (b.t >= b.run.beats.length * STEP + REST) {
        s.blown.push(b.run.count / bd.n); s.early.push(b.run.count === bd.n ? b.left / (d.lv.burn * 60) : -1); s.burn = null; s.q = 0; s.left = d.lv.burn * 60;
        if (++s.i >= d.boards.length) { s.over = true; s.i--; s.events.push({ k: "end" }); }
      }
      return;
    }
    if (act && act.type === "turn") { s.q = (s.q + 1) % 4; s.events.push({ k: "turn" }); }
    else if (act && act.type === "light" && bd.cells[act.cell]) { s.burn = { t: 0, start: act.cell, left: s.left, run: run(bd, act.cell, mask(d, s)) }; s.events.push({ k: "light", now: [act.cell] }); return; }
    if (--s.left <= 0) { s.blown.push(0); s.early.push(-1); s.q = 0; s.left = d.lv.burn * 60; s.events.push({ k: "out" }); if (++s.i >= d.boards.length) { s.over = true; s.i--; s.events.push({ k: "end" }); } }
  }
  function score(d, s) {
    const blown = s.blown.reduce((a, p) => a + Math.floor(24 * p), 0), full = s.blown.filter((p) => p === 1).length;
    const quick = s.early.reduce((a, e) => a + (e < 0 ? 0 : G.line(8, e, 0.6)), 0);
    const parts = [["Blown", blown, 120], ["Clean sweeps", full * 8, 40], ["Match left", quick, 40]];
    return { parts, total: parts.reduce((a, p) => a + p[1], 0) };
  }
  function bot(d, skill, seed) {
    const r = G.rng(seed); let plan = null;
    return function (s) {
      if (s.burn) { plan = null; return null; }
      if (!plan) {
        const bd = d.boards[s.i], B = d.lv.burn * 60; let pick, at;
        if (skill === "beginner") { // the bomb with most arms, or any
          const arms = bd.cells.map((c, i) => (c ? [i, [1, 2, 4, 8].filter((k) => c.arms & k).length + r() * 1.6] : null)).filter(Boolean).sort((a, b) => b[1] - a[1]); pick = { i: arms[0][0], q: 0 }; at = r.range(0.25, 0.7);
        } else if (skill === "good") { // starts nobody points at, follows a few forward as the board stands, takes the best
          const list = r.shuffle(bd.all.filter((o) => o.q === 0 || r() < 0.4)).sort((a, b) => (bd.bare.includes(b.i) ? 1 : 0) - (bd.bare.includes(a.i) ? 1 : 0)).slice(0, 5); pick = list.sort((a, b) => b.count - a.count)[0]; at = r.range(0.5, 0.95);
        } else { const hit = skill === "perfect" || r() < 0.88 - d.level * 0.04; pick = hit ? bd.win : bd.all.filter((o) => o !== bd.win).sort((a, b) => b.count - a.count)[0]; at = skill === "perfect" ? 0.1 : r.range(0.3, 0.75); }
        plan = { cell: pick.i, turns: pick.q, at: B * (1 - at) };
      }
      if (plan.turns > 0) { plan.turns--; return { type: "turn" }; }
      return s.left <= plan.at ? { type: "light", cell: plan.cell } : null;
    };
  }
  G.games.match = { name: "One Match", input: "board", deal, init, step, score, bot, run, solve, unpointed, turn, mask, STEP };
})();
