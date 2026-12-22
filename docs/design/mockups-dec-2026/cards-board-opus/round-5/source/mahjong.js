/* Mahjong Solitaire: the stack fills the felt from side to side; free tiles in full light, held ones in shadow, a gold rail over the row its capped pair holds down. */
$("screen").insertAdjacentHTML("afterbegin", MJ_DEFS);
const G = (() => {
  const sl = S.slots, btnY = H - 12 - 44, lx = TALL ? 6.5 : 5.5, ly = TALL ? 9.5 : 6;
  const cols = Math.max(...sl.map((s) => s.x2)) / 2 + 1, rowsN = Math.max(...sl.map((s) => s.y2)) / 2 + 1;
  // As large as the felt allows: its width, or the height that is left above the buttons.
  const lift = Math.max(0, ...sl.map((s) => s.z * ly - (s.y2 / 2) * 999)), top = 60, room = btnY - 8 - top - ly - lift;
  const w = Math.min((W - 6 - lx) / cols, (room / rowsN) / 1.12), h = Math.min(room / rowsN, w * 1.38);
  const ox = (W - cols * w - lx) / 2, oy = top + lift + (room - rowsN * h) / 2;
  return { w, h, lx, ly, ox, oy, btnY, at: (i) => { const s = sl[i]; return [ox + (s.x2 / 2) * w - s.z * lx, oy + (s.y2 / 2) * h - s.z * ly]; }, z: (i) => { const s = sl[i]; return 100 + s.z * 400 + s.y2 * 12 + s.x2; } };
})();
const KEYS_OF = new Set(S.keys.flat());
const tile = (i, face, o = {}) => { const [x, y] = G.at(i); return { ...BASE, id: `m${i}`, kind: "tile", face, key: KEYS_OF.has(i), x, y, w: G.w - 1, h: G.h - 1, lx: G.lx, ly: G.ly, z: G.z(i), ...o }; };
function table(p, o = {}) {
  const out = [];
  p.face.forEach((f, i) => { if (f >= 0) out.push(tile(i, f, { sh: p.free[i] ? 0 : 1, gl: o.sel?.includes(i) ? 1 : 0, tap: p.free[i] ? "free tile" : "" })); });
  if (p.down) S.bridges.forEach((row, b) => {
    const a = G.at(row[0]), e = G.at(row[row.length - 1]), len = e[0] + G.w - a[0] + 7;
    out.push(box(`rail${b}`, "tilebox", railMarkup(len, 9), { x: a[0] - 4, y: a[1] - 5, w: len, h: 9, z: G.z(row[row.length - 1]) + 5, to: { y: a[1] - 48, op: 0, z: 7000 } }));
  });
  const bw = 88;
  out.push(box("undo", "btn", "Undo", { x: 10, y: G.btnY, w: bw, h: 44, z: 20, tap: "Undo" }), box("reset", "btn", "Reset", { x: W - 10 - bw, y: G.btnY, w: bw, h: 44, z: 20, tap: "Reset" }));
  return out;
}
/** A pair leaves the board: both lift, meet between their places and go. */
function takePair(prev, next, pair, u, d) {
  const ids = pair.map((i) => `m${i}`), mine = prev.filter((s) => ids.includes(s.id)), rest = tween(prev.filter((s) => !ids.includes(s.id)), next, u - d * 0.45, { t: 0, d: d * 0.6, flat: 1 });
  const mx = (mine[0].x + mine[1].x) / 2, my = (mine[0].y + mine[1].y) / 2, left = mine[0].x <= mine[1].x ? 0 : 1;
  const p1 = EASE.out(seg(u, 0, d * 0.25)), p2 = EASE.io(seg(u, d * 0.12, d * 0.66)), p3 = seg(u, d * 0.68, d);
  mine.forEach((s, k) => { if (p3 < 1) rest.push({ ...s, sh: 0, gl: p1, lf: p1, x: lerp(s.x, mx + (k === left ? -1 : 1) * s.w * 0.5, p2), y: lerp(s.y, my, p2), sc: 1 - 0.35 * p3, op: 1 - EASE.in(p3), z: 7000 + k }); });
  return rest;
}
window.GAME_DEF = {
  size: `${n1(G.w)} x ${n1(G.h)}`,
  still(st) { const p = S[st]; return { list: table(p, st === "mid" ? { sel: [S.keys[0][0]] } : {}), fx: { score: p.score, time: st === "start" ? 1 : 0.63 } }; },
  clip(kind) {
    const st = S[kind], keys = [{ t: 0, d: 0, list: table(st[0]), fx: { score: st[0].score } }];
    let t = 0.5; const per = kind === "win" ? 0.54 : 0.85, d = per - 0.04, upto = kind === "win" ? st.length - 2 : st.length - 1;
    for (let i = 0; i < upto; i++) {
      const next = table(st[i + 1]), pair = st[i].take;
      keys.push({ t, d, fn: (u, prev) => ({ list: takePair(prev, next, pair, u, d), fx: { score: u > d * 0.6 ? st[i + 1].score : st[i].score } }) });
      t += per;
    }
    if (kind === "win") {
      // The last pair rises, comes together in the middle of the table and bursts into light; the light sweeps the felt over the stack's own footprint.
      const t1 = t + 0.25, A = S.last, base = table(st[st.length - 2]), mine = A.map((i) => base.find((s) => s.id === `m${i}`)), rest = base.filter((s) => s.kind !== "tile");
      const cx = W / 2, cy = 52 + (G.btnY - 52) * 0.47, left = mine[0].x <= mine[1].x ? 0 : 1, HIT = 1.75;
      const place = (u) => mine.map((s, k) => {
        const side = k === left ? -1 : 1, up = EASE.out(seg(u, 0, 0.55)), go = EASE.io(seg(u, 0.5, 1.15)), hit = EASE.in(seg(u, 1.38, HIT));
        const wide = 1.5 * s.w, x1 = cx + side * wide - s.w / 2, x2 = cx + (side * s.w * 1.42) / 2 - s.w / 2 + side * 1;
        return { ...s, sh: 0, gl: up, lf: up, sc: lerp(1, 1.42, go), x: lerp(lerp(s.x, x1, go), x2, hit), y: lerp(s.y, cy - s.h / 2, go), r: side * 6 * Math.sin(Math.PI * seg(u, 0.5, HIT)), z: 7000 + k };
      });
      keys.push({ t: t1, d: 5.6, fn: (u) => {
        const list = rest.map((s) => ({ ...s, z: 5 })), v = u - HIT;
        if (v < 0.42) list.push(...place(u).map((s) => ({ ...s, op: 1 - seg(v, 0.12, 0.42) })));
        const R = EASE.out(seg(v, 0, 1.9)) * H * 0.78;
        if (v > 0) {
          const core = 1 - EASE.out(seg(v, 0.05, 1.1));
          list.push(box("wave", "tilebox", `<div style="position:absolute;inset:0;mix-blend-mode:screen;opacity:${n1(1 - seg(v, 0.9, 2.1))};background:radial-gradient(circle at ${n1(cx)}px ${n1(cy)}px, rgba(255,214,130,${n1(0.10 + 0.25 * core)}) 0, rgba(255,206,116,.10) ${n1(R * 0.62)}px, rgba(255,222,146,.62) ${n1(R * 0.93)}px, rgba(255,246,214,.80) ${n1(R)}px, rgba(255,210,120,0) ${n1(R * 1.10)}px)"></div>`, { x: 0, y: 0, w: W, h: H, z: 3 }));
          if (core > 0.01) list.push(box("core", "tilebox", `<div style="position:absolute;inset:0;mix-blend-mode:screen;background:radial-gradient(circle at 50% 50%, rgba(255,255,244,${n1(core)}) 0, rgba(255,236,180,${n1(0.85 * core)}) 16%, rgba(250,204,110,${n1(0.4 * core)}) 40%, rgba(250,200,104,0) 70%)"></div>`, { x: cx - 260, y: cy - 260, w: 520, h: 520, z: 6900, sc: lerp(0.35, 1.15, EASE.out(seg(v, 0, 0.5))) }));
          // Where each tile stood: its mark in the nap catches the light as the wave goes over, then keeps a little of it.
          S.footprint.forEach((s, i) => {
            const w = G.w - 5, h = G.h - 5, x = G.ox + (s.x2 / 2) * G.w + 2, y = G.oy + (s.y2 / 2) * G.h + 2, D = Math.hypot(x + w / 2 - cx, y + h / 2 - cy), on = seg(R, D - 30, D + 30);
            if (on > 0) { const flare = on * (1 - 0.55 * seg(R, D + 60, D + 330)); list.push(box(`f${i}`, "print", "", { x, y, w, h, z: 2, op: flare })); }
          });
        }
        return { list, fx: { win: seg(v, 0, 0.3), score: v > 0 ? 200 : st[st.length - 2].score, warm: 0.15 * seg(u, 0, HIT) + 0.75 * seg(v, 0, 1.6), wr: lerp(60, 110, seg(v, 0, 1.8)), wy: 47 } };
      } });
      return { keys, length: Math.max(10, t1 + HIT + 3.8), still: t1 + HIT + 0.2, clock: clock(0.36, 0.3, 0, t1 + HIT) };
    }
    // The buzzer: the stack turns face down in a ripple from its edge inwards; the pair that was there to take stays lit.
    const t1 = t + 0.5, end = st[st.length - 1], last = table(end), miss = new Set(S.missed.map((i) => `m${i}`));
    keys.push({ t: t1, d: 0.6, list: last, fx: { loss: 1, dark: 0.3 }, flat: 1 });
    const tiles = last.filter((s) => s.kind === "tile"), mx = W / 2, my = G.oy + 4 * G.h, far = Math.max(...tiles.map((s) => Math.hypot(s.x + s.w / 2 - mx, (s.y + s.h / 2 - my) * 0.8)));
    const wait = (s) => (s.kind === "tile" && !miss.has(s.id) ? (1 - Math.hypot(s.x + s.w / 2 - mx, (s.y + s.h / 2 - my) * 0.8) / far) * 2.3 : 0);
    const down = last.map((s) => (s.kind !== "tile" ? s : miss.has(s.id) ? { ...s, sh: 0, gl: 1, z: s.z + 9000 } : { ...s, f: 1, sh: 0.25 }));
    keys.push({ t: t1 + 0.6, d: 2.9, each: 0.5, delay: wait, list: down, fx: { dark: 0.34 }, flat: 1 });
    const t2 = t1 + 3.5;
    // The lit pair rises a little off the stack and stays there.
    keys.push({ t: t2, d: 0.7, list: down.map((s) => (miss.has(s.id) ? { ...s, lf: 0.8 } : s)), fx: { dark: 0.38 }, flat: 1 });
    return { keys, length: Math.max(10, t2 + 2.2), still: t2 + 0.7, clock: clock(0.06, 0, 0, t1) };
  },
};
