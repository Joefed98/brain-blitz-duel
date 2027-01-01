{
const g = G.slam, S = g.S, F = L.F; let M = null; const pop = Array(5).fill(0);
g.title = "Slam"; g.say = "Hold a rod to hold it back. Let go to slam it."; g.tips = ["Slam in the gold. The later you let go, the better.", "Each slam kicks the rods beside it up. Slam those too before the light fades and the roll pays ×2, ×4, ×7, ×12."];
g.master = "Holds two rods back while the rest catch up, then lets them go so each kick lifts the next into the gold: all five in one roll.";
g.layout = (W, H) => { const gap = 6, w = (W - 24 - gap * 4) / 5, core = { x: W / 2, y: K.lerp(84, 110, K.clamp((H - 600) / 180, 0, 1)), r: K.lerp(46, 62, K.clamp((H - 600) / 180, 0, 1)) }, top = core.y + core.r + 40, pad = 84; M = { W, H, w, core, cols: [0, 1, 2, 3, 4].map(i => 12 + i * (w + gap)), top, foot: H - pad - 18, pad, tt: top + 12, tf: H - pad - 30 }; };
const Y = (h) => K.lerp(M.tf, M.tt + 10, h);
g.back = (c) => { for (const x of M.cols) { L.steel(c, x, M.top, M.w, M.foot - M.top, 9); const mx = x + M.w / 2; L.steel(c, mx - 21, M.tt, 42, M.tf - M.tt + 4, 5, "#03060B", 1.5, 0); const n = 34, st = (M.tf - M.tt) / n; for (let i = 0; i < n; i++) { c.fillStyle = L.lin(c, mx - 17, 0, mx + 17, 0, [[0, "#101A27"], [.5, "#223141"], [1, "#101A27"]]); c.fillRect(mx - 17, M.tt + i * st + 2.4, 34, st - 1.3); } } };
const at = (i) => [M.cols[i] + M.w / 2, M.H - M.pad / 2 - 6];
g.draw = (c, s, t) => {
  const live = s.t - s.rollAt <= S.ROLL && s.roll > 0, hot = live ? s.roll / 5 : 0; L.lamps(c, M.W / 2, 20, S.LAMPS, s.lamps);
  L.core(c, M.core.x, M.core.y, M.core.r, L.mix(L.CY, L.GO, hot ? .4 + hot * .6 : 0), Math.min(1, s.pw / S.FULL), hot, t);
  L.pill(c, M.W / 2, M.core.y + M.core.r + 20, 138, [["Output", 12, "#B9CAD6"], [Math.min(100, Math.floor(100 * s.pw / S.FULL)) + "%", 15, "#9BF1F8"], ["×" + (live ? S.MULT[Math.min(5, s.roll + 1)] : 1), 14, live ? "#FFD584" : L.INK]], live ? L.GO : null);
  for (let i = 0; i < 5; i++) {
    const x = M.cols[i], mx = x + M.w / 2, h = s.h[i], gold = h >= S.HOT, warm = h >= S.WARM, brink = s.fuse[i] > 0, y = Y(h), yh = Y(S.HOT), yt = Y(1), held = s.down[i], dx = (brink ? 3 : held && gold ? 1.2 : 0) * Math.sin(t * 1.9 + i); pop[i] *= .86;
    c.fillStyle = "rgba(255,200,92,.13)"; c.fillRect(x + 4, yt, M.w - 8, yh - yt); L.corners(c, x + 6, yt, M.w - 12, yh - yt, 9, "rgba(255,214,130,.9)", 1.8); c.fillStyle = L.rgba(L.RE, brink ? .6 + .4 * Math.sin(t * .9) : .9); c.fillRect(mx - 21, yt - 1.5, 42, 3);
    if (s.dead[i]) { const a = s.dead[i] / 100; L.glow(c, mx, M.tf - 20, 60, L.RE, a); c.globalAlpha = .5 + .5 * Math.sin(t * .4); L.words(c, "Blown", mx, (M.tt + M.tf) / 2, 14, "#FF7086"); c.globalAlpha = 1; }
    else {
      const col = brink ? [255, 236, 240] : gold ? L.GO : warm ? L.CY : [58, 124, 148]; L.glow(c, mx + dx, y, gold ? 62 : 44, brink ? L.RE : col, warm ? .6 : .25);
      c.save(); c.beginPath(); c.rect(mx - 17 + dx, y, 34, M.tf - y + 2); c.clip(); c.fillStyle = L.lin(c, mx - 17, 0, mx + 17, 0, [[0, L.rgba(L.mix(col, [0, 0, 0], .45), 1)], [.28, L.rgba(col, 1)], [.5, L.rgba(L.mix(col, L.WH, .62), 1)], [.72, L.rgba(col, 1)], [1, L.rgba(L.mix(col, [0, 0, 0], .45), 1)]]); c.fillRect(mx - 20, y, 40, M.tf - y + 2); c.fillStyle = "rgba(3,8,14,.55)"; const st = (M.tf - M.tt) / 34; for (let q = 0; q < 35; q++) c.fillRect(mx - 20, M.tt + q * st + 1, 40, 1.3); c.restore();
      c.fillStyle = "#fff"; L.rr(c, mx - 22 + dx, y - 2.5, 44, 5, 2.5); c.fill();
      if (held) { c.strokeStyle = gold ? "#FFE7A8" : "#9BF1F8"; c.lineWidth = 3; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(mx + q * 31, y - 8); c.lineTo(mx + q * 25, y); c.lineTo(mx + q * 31, y + 8); c.stroke(); } }
    }
    const wn = g.warn(s, i); if (wn) { c.lineWidth = 2.4; c.lineCap = "round"; for (let q = 0; q < 3; q++) { const u = (t / 40 + q / 3) % 1, yy = K.lerp(M.tf - 10, yh + 20, u); c.strokeStyle = L.rgba(L.RE, Math.min(1, u * 5, (1 - u) * 5)); c.beginPath(); for (const e of [-1, 1]) { c.moveTo(mx + e * 27 - 4, yy + 3); c.lineTo(mx + e * 27, yy - 3); c.lineTo(mx + e * 27 + 4, yy + 3); } c.stroke(); } }
    const py = M.H - M.pad - 8 + (held ? 3 : 0), can = live && !(s.rolled & (1 << i)) && gold; L.steel(c, x, py, M.w, M.pad - 6, 10, held ? L.lin(c, 0, py, 0, py + 78, [[0, "#1B5266"], [1, "#0C2A38"]]) : can || gold ? L.lin(c, 0, py, 0, py + 78, [[0, "#7A5B22"], [1, "#3A2A10"]]) : L.lin(c, 0, py, 0, py + 78, [[0, "#1D3040"], [1, "#0D1824"]])); if (held) { L.rr(c, x + 1, py + 1, M.w - 2, M.pad - 8, 9); L.light(c, L.CY, 1.6, .9); } if (can) { L.rr(c, x + 1, py + 1, M.w - 2, M.pad - 8, 9); L.light(c, L.GO, 1.8, .6 + .4 * Math.sin(t * .6)); }
    c.fillStyle = gold ? "#F9CC74" : warm ? "#7FE9F8" : "#6F8896"; for (const q of [-8, 0, 8]) { L.rr(c, mx + q - 2.4, py + 22, 4.8, 32, 2); c.fill(); }
  }
  if (live) { const u = 1 - (s.t - s.rollAt) / S.ROLL; c.fillStyle = L.rgba(L.GO, .9); L.rr(c, M.W / 2 - 80 * u, M.top - 9, 160 * u, 4, 2); c.fill(); }
};
g.fx = (e, s, snd) => {
  const [k, i, h, z, chain, got, brink] = e, mx = i != null ? M.cols[i] + M.w / 2 : 0;
  if (k === "slam") { const y = M.tf; L.F.shake(z === 2 ? 3 + chain * 1.6 : 1.5); if (z === 2) { F.ring(mx, y, 8, 46 + chain * 10, L.GO); F.spark(mx, Y(h), 8 + chain * 5, L.GO, 3 + chain); F.say(chain > 1 ? "×" + S.MULT[chain] : brink ? "Brink!" : "+" + got, mx, Y(.72), chain > 1 ? 24 + chain * 5 : 20, brink ? "#FFF" : "#FFDf98"); for (const j of [i - 1, i + 1]) if (j >= 0 && j < 5) F.bolt(mx, y - 10, M.cols[j] + M.w / 2, Y(s.h[j]) + 20, L.GO); if (chain === 5) { F.flash(L.GO, .7); F.say("Full roll", M.W / 2, M.core.y, 40, "#FFF3CF", 70); snd(880, .5, .12, "triangle", 1.6); } } else F.spark(mx, y - 6, 5, z ? L.CY : [110, 136, 150], 2.4); snd(z === 2 ? 170 * Math.pow(1.19, chain - 1) : z ? 120 : 80, z === 2 ? .22 : .12, z === 2 ? .2 : .1, "triangle", .45); if (z === 2) snd(520 * Math.pow(1.19, chain - 1), .16, .06, "square", 1.02); }
  else if (k === "blow") { F.flash(L.RE, .8); F.shake(14); F.spark(mx, M.tt + 20, 40, L.RE, 7); F.spark(mx, M.tt + 20, 16, L.WH, 5); snd(90, .6, .3, "sawtooth", .3); } else if (k === "surge") { F.ring(mx, M.tf - 20, 6, 40, L.RE); snd(260, .2, .08, "sawtooth", 2); } else if (k === "brink") snd(1200, .1, .07, "square", 1); else if (k === "grab") snd(340, .04, .04, "square", 1.1);
};
/* Two thumbs: each finger keeps the column it landed on. */
const fing = new Map(); g.reset = () => fing.clear(); g.down = (id, x) => { const i = K.clamp(Math.floor((x - 9) / (M.w + 6)), 0, 4); fing.set(id, i); }; g.move = () => {}; g.up = (id) => fing.delete(id); g.input = () => { const pads = Array(5).fill(false); for (const i of fing.values()) pads[i] = true; return { pads }; }; g.key = (k, on) => { const i = "12345".indexOf(k) >= 0 ? "12345".indexOf(k) : "asdfg".indexOf(k); if (i >= 0) { if (on) fing.set("k" + i, i); else fing.delete("k" + i); } };
g.thumbs = (i) => i.pads.map((p, j) => p ? at(j) : null).filter(Boolean); g.keys = "On a computer: hold A, S, D, F, G.";
}
