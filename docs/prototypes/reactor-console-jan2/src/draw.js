/* What you see and hear. It reads the round and never writes to it. Uses the signed Reactor look from ../../reactor-jan1/src/look.js. */
var D = (() => {
  const F = L.F, COL = [[255, 59, 92], [255, 200, 92], [34, 221, 246]], CREAM = "#F4EAD3", INK = "#141A24", RED = "#E5243F";
  let M = null, two = false, gone = [], glow = [0, 0, 0], cv = null, im = null, led = null, led0 = 0, ins = [0, 0, 0];
  const N = 64;
  const layout = (W, H, way) => {
    two = way === "two"; const r = K.clamp(H * .2 + 10, 108, two ? 138 : 150), w = (W - 20 - 12) / 3, cy = H - r - 12;
    M = { W, H, r, cx: two ? W - r - 14 : W / 2, cy, w, x: i => 10 + i * (w + 6), tk: 50, tkh: 46, top: 102, foot: cy - r - 16, lever: { x: 8, y: cy - r + 4, w: 84, h: 2 * r - 4 } };
    M.tt = M.top + 30; M.tf = M.foot - 12; if (!cv) { cv = document.createElement("canvas"); cv.width = cv.height = N; im = cv.getContext("2d").createImageData(N, N); }
  };
  const Y = v => K.lerp(M.tf, M.tt, v / 100);
  const port = i => { const d = G.one.DIR[i]; return [M.cx + d[0] * (M.r + 1), M.cy + d[1] * (M.r + 1)]; };
  const icon = (c, i, x, y, s, col) => {
    c.fillStyle = c.strokeStyle = col; c.lineWidth = s * .2; c.lineCap = "round"; c.beginPath();
    if (i === 0) { c.moveTo(x - s * .1, y - s * 1.1); c.bezierCurveTo(x + s * .15, y - s * .5, x + s * .85, y - s * .2, x + s * .78, y + s * .4); c.bezierCurveTo(x + s * .7, y + s * .85, x + s * .4, y + s, x + s * .28, y + s); c.bezierCurveTo(x + s * .5, y + s * .55, x + s * .1, y + s * .35, x, y + s * .05); c.bezierCurveTo(x - s * .15, y + s * .4, x - s * .45, y + s * .55, x - s * .25, y + s); c.bezierCurveTo(x - s * .8, y + s * .85, x - s * .95, y + s * .3, x - s * .6, y - s * .2); c.quadraticCurveTo(x - s * .5, y + s * .1, x - s * .3, y + s * .05); c.bezierCurveTo(x - s * .4, y - s * .5, x - s * .1, y - s * .7, x - s * .1, y - s * 1.1); c.fill(); }
    else if (i === 1) { c.moveTo(x + s * .25, y - s); c.lineTo(x - s * .6, y + s * .15); c.lineTo(x - s * .05, y + s * .15); c.lineTo(x - s * .25, y + s); c.lineTo(x + s * .6, y - s * .2); c.lineTo(x + s * .05, y - s * .2); c.fill(); }
    else if (i === 2) { c.arc(x, y + s * .1, s * .75, 2.5, 6.9); c.stroke(); c.beginPath(); c.moveTo(x, y + s * .15); c.lineTo(x + s * .35, y - s * .3); c.stroke(); }
    else { c.moveTo(x, y - s); c.bezierCurveTo(x + s * .3, y - s * .3, x + s * .75, y, x + s * .7, y + s * .4); c.bezierCurveTo(x + s * .6, y + s, x - s * .6, y + s, x - s * .7, y + s * .4); c.bezierCurveTo(x - s * .75, y, x - s * .3, y - s * .3, x, y - s); c.fill(); }
  };
  const pipe = (c, pts, col) => { c.lineJoin = "round"; c.lineCap = "butt"; for (const [w, q] of [[9, "#04080E"], [7, "#2C4050"], [3, L.rgba(col, .55)]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => c[i ? "lineTo" : "moveTo"](p[0], p[1])); c.stroke(); } };
  /* Everything that never moves. */
  const back = (c) => {
    const p = [0, 1, 2].map(port), out = M.r + (two ? 9 : 14);
    pipe(c, [[p[0][0], p[0][1]], [M.cx - out, p[0][1]], [M.cx - out, M.foot + 9], [M.x(0) + M.w / 2, M.foot + 9], [M.x(0) + M.w / 2, M.foot - 2]], COL[0]);
    pipe(c, [[p[1][0], p[1][1]], [p[1][0], M.foot + 8], [M.x(1) + M.w / 2, M.foot + 8], [M.x(1) + M.w / 2, M.foot - 2]], COL[1]);
    pipe(c, [[p[2][0], p[2][1]], [Math.min(M.W - 5, M.cx + out), p[2][1]], [Math.min(M.W - 5, M.cx + out), M.foot + 9], [M.x(2) + M.w / 2, M.foot + 9], [M.x(2) + M.w / 2, M.foot - 2]], COL[2]);
    L.steel(c, 6, 5, M.W - 12, 42, 9); L.steel(c, 108, 11, 200, 30, 6, "#03070C", 1.2, 0);
    for (let i = 0; i < 3; i++) {
      const x = M.x(i), m = x + M.w / 2; c.fillStyle = "#010306"; L.rr(c, x + 4, 46, M.w - 8, 5, 2); c.fill();
      L.steel(c, x, M.top, M.w, M.foot - M.top, 9); L.steel(c, m - 21, M.tt - 5, 42, M.tf - M.tt + 10, 5, "#03060B", 1.5, 0);
      const n = Math.round((M.tf - M.tt) / 6.5), st = (M.tf - M.tt) / n; for (let q = 0; q < n; q++) { c.fillStyle = L.lin(c, m - 17, 0, m + 17, 0, [[0, "#0E1723"], [.5, "#1E2C3B"], [1, "#0E1723"]]); c.fillRect(m - 17, M.tt + q * st + .8, 34, st - 1.4); }
      c.fillStyle = L.rgba(L.RE, .5); c.fillRect(m - 17, Y(100), 34, Y(95) - Y(100)); c.strokeStyle = "rgba(128,158,176,.45)"; c.lineWidth = 1; c.beginPath(); for (let q = 0; q <= 100; q += 10) { const e = q % 50 ? 5 : 9; c.moveTo(m - 25, Y(q)); c.lineTo(m - 25 - e, Y(q)); c.moveTo(m + 25, Y(q)); c.lineTo(m + 25 + e, Y(q)); } c.stroke();
    }
    if (two) { const q = M.lever; L.steel(c, q.x, q.y, q.w, q.h, 12); L.steel(c, q.x + q.w / 2 - 9, q.y + 30, 18, q.h - 48, 8, "#02050A", 1.5, 0); L.words(c, "Rods", q.x + q.w / 2, q.y + 16, 14, "#B9CAD6"); }
  };
  const fire = (c, s, t) => {
    const d = im.data, f = s.f / 100, amp = .3 + 1 * f, R = .2 + .42 * Math.sqrt(f), R2 = 1 / (R * R), lx = s.vx * .05 + s.mood[0] * .7, ly = s.vy * .05 + s.mood[1] * .7, b = [];
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + Math.sin(t * .031 + i) * .8, q = R * (.75 + .3 * Math.sin(t * .09 + i * 2.1)); b.push(s.x * .88 + Math.cos(a) * q + lx * (.6 + .5 * Math.sin(t * .07 + i)), s.y * .88 + Math.sin(a) * q + ly * (.6 + .5 * Math.sin(t * .07 + i)) - .03, 1 / (R * R * .16), amp * .32); }
    const ramp = [[0, 5, 11, 18], [.12, 8, 30, 42], [.3, 14, 104, 132], [.46, 38, 205, 232], [.56, 120, 236, 240], [.6, 255, 186, 64], [.8, 255, 210, 110], [1, 255, 246, 214], [9, 255, 255, 255]];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + .5) / N * 2 - 1, y = (j + .5) / N * 2 - 1, dx = x - s.x * .88, dy = y - s.y * .88; let v = amp * Math.exp(-(dx * dx + dy * dy) * R2);
      for (let k = 0; k < 24; k += 4) { const u = x - b[k], w = y - b[k + 1], e = (u * u + w * w) * b[k + 2]; if (e < 5) v += b[k + 3] * Math.exp(-e); }
      v += Math.sin(i * .5 + t * .12) * Math.sin(j * .43 - t * .16) * .035 * Math.min(1, v * 3); let q = 0; while (v > ramp[q + 1][0]) q++; const A = ramp[q], B = ramp[q + 1], u = K.clamp((v - A[0]) / (B[0] - A[0]), 0, 1), p = (j * N + i) * 4; d[p] = A[1] + (B[1] - A[1]) * u; d[p + 1] = A[2] + (B[2] - A[2]) * u; d[p + 2] = A[3] + (B[3] - A[3]) * u; d[p + 3] = 255;
    }
    cv.getContext("2d").putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; const r = M.r - 9; c.drawImage(cv, M.cx - r, M.cy - r, r * 2, r * 2);
  };
  const where = (s) => [M.cx + s.x * (M.r - 9) * .88, M.cy + s.y * (M.r - 9) * .88];
  const ticket = (c, x, y, w, h, q, s, t) => {
    const u = q.left / q.life, low = u < .28, flash = low && t % 16 < 8; c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(x + 1, y + 3, w, h);
    c.fillStyle = q.urgent ? RED : CREAM; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h); const n = Math.round(w / 7); for (let i = 1; i <= n; i++) c.lineTo(x + w - i * w / n, y + h - (i % 2 ? 3 : 0)); c.closePath(); c.fill();
    const ink = q.urgent ? "#fff" : INK, small = w < 80, cx = x + w / 2;
    if (q.kind === "same") { L.words(c, q.over ? q.over + " over" : "Same as", cx, y + 11, small ? 11.5 : 14, ink, "center", 750); L.words(c, s.names[q.other], cx, y + 27, s.names[q.other].length > 6 && small ? 11.5 : small ? 14 : 21, q.urgent ? "#fff" : ["#C2183A", "#8A5A00", "#00677A"][q.other], "center", 900); }
    else if (q.kind === "moving") { L.words(c, "Moving", cx, y + 10, small ? 12 : 13, ink, "center", 750); L.words(c, Math.round(q.v) + "%", cx, y + 26, small ? 20 : 24, ink, "center", 900); }
    else L.words(c, Math.round(q.v) + "%", cx, y + 20, small ? 21 : 31, ink, "center", 900);
    c.fillStyle = q.urgent ? "rgba(70,0,12,.55)" : "rgba(20,26,36,.2)"; c.fillRect(x + 4, y + h - 9, w - 8, 4); c.fillStyle = flash ? (q.urgent ? "#FFD9DF" : RED) : q.urgent ? "#fff" : "#2C4050"; c.fillRect(x + 4, y + h - 9, (w - 8) * u, 4);
  };
  const say = (s) => {
    const n = s.last3, sec = Math.ceil((O.END - s.t) / 60);
    if (s.over) return ["", L.INK]; if (s.o.down) return [(s.t % 120 < 70 && !s.held ? "Shutdown: one slam " : "Hit all three ") + sec, "#FF9DAD"];
    if (s.red.some(v => v > 3)) return ["Too hot!", "#FF7086"];
    if (s.held && n) return [n === 3 ? "Full board: let go!" : n === 2 ? "Two in, pays ×2" : s.o.filed < 2 ? "It’s in: let go!" : "One in", n > 1 ? "#FFD584" : L.INK];
    if (led0 > 0) return led;
    if (s.o.filed < 2) return two ? s.held ? ["Push the fire", "#9BF1F8"] : ["Slide the rods up", "#9BF1F8"] : s.held ? ["Push the fire", "#9BF1F8"] : ["Hold the core", "#9BF1F8"];
    return s.t >= O.PEAK ? ["Peak Demand: double pay", "#FFD584"] : ["Orders", "#8FA6B4"];
  };
  const draw = (c, s, t) => {
    const o = s.o, g = s.g, marks = [], down = o.down;
    const peak = s.t >= O.PEAK && !s.over; if (peak) { const a = .5 + .5 * Math.sin(t * .1), q = c.createRadialGradient(M.W / 2, M.H * .5, M.H * .25, M.W / 2, M.H * .5, M.H * .72); q.addColorStop(0, "rgba(0,0,0,0)"); q.addColorStop(1, L.rgba(down ? L.RE : L.GO, .2 + .14 * a)); c.fillStyle = q; c.fillRect(-20, -20, M.W + 40, M.H + 40); }
    for (let i = 0; i < 3; i++) { if (down) marks.push({ i, v: s.last[i], half: down.half, h: O.hitAt(g[i], s.last[i], down.half), j: -1 }); else for (let j = i * o.slots; j < (i + 1) * o.slots; j++) if (o.tickets[j]) marks.push({ i, v: O.mark(s, j, g), half: o.tickets[j].half, h: O.hit(s, j, g), j, q: o.tickets[j] }); }
    const live = s.held || two && s.f > 11, now = [0, 1, 2].map(i => live ? Math.max(0, ...marks.filter(m => m.i === i).map(m => m.h)) : 0); ins = now; s.last3 = ins.filter(Boolean).length;
    for (let i = 0; i < 5; i++) L.lamp(c, 20 + i * 19, 26, 9, i < s.lamps ? (s.lamps < 3 ? L.RE : L.CY) : null, i < s.lamps ? null : "rgba(196,44,72,.8)");
    const [txt, tc] = say(s); let z = 16; c.font = `800 ${z}px Archivo, system-ui, sans-serif`; while (c.measureText(txt).width > 190 && z > 11) c.font = `800 ${--z}px Archivo, system-ui, sans-serif`; L.words(c, txt, 208, 26, z, tc);
    L.words(c, "×" + (s.last3 > 1 ? G.one.MULT[s.last3] : 1) * (s.t >= O.PEAK && !down ? 2 : 1), 346, 26, 23, s.last3 > 1 ? "#FFD584" : "#9BF1F8", "center", 900);
    // Gauges
    for (let i = 0; i < 3; i++) {
      const x = M.x(i), m = x + M.w / 2, y = Y(g[i]), hot = s.red[i] > 0, sh = hot ? Math.sin(t * 2 + i) * 2 : 0;
      if (glow[i] > .03) { L.rr(c, x + 1, M.top + 1, M.w - 2, M.foot - M.top - 2, 8); c.fillStyle = L.rgba(L.GO, .13 * glow[i]); c.fill(); L.light(c, ins[i] === 2 ? [255, 240, 200] : L.GO, 1.6, glow[i] * .8); }
      icon(c, i, x + (i === 2 ? 17 : 24), M.top + 15, 7, L.rgba(COL[i], 1)); L.words(c, G.one.names[i], x + M.w / 2 + 9, M.top + 15, 15, "#E6F2F8");
      for (const q of marks.filter(q => q.i === i)) {
        const a = Y(q.v + q.half), b = Y(q.v - q.half), on = live && q.h, red = q.q && q.q.urgent, col = on ? "#FFE7A8" : red ? "#FF8495" : "#F4EAD3"; c.fillStyle = on ? "rgba(255,200,92,.5)" : red ? "rgba(255,74,104,.28)" : "rgba(244,234,211,.17)"; c.fillRect(x + 7, a, M.w / 2 + 20, b - a); L.corners(c, x + 7, a, M.w / 2 + 20, b - a, Math.min(9, (b - a) / 2), col, on ? 3 : 2); c.strokeStyle = on ? "#fff" : L.rgba([244, 234, 211], .55); c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x + 9, Y(q.v)); c.lineTo(m + 25, Y(q.v)); c.stroke(); c.setLineDash([]);
        const ly = K.clamp((a + b) / 2, M.tt + 6, M.tf - 6); L.rr(c, x + 5, ly - 9, 27, 18, 4); c.fillStyle = on ? "#FFD584" : red ? RED : CREAM; c.fill(); L.words(c, String(Math.round(q.v)), x + 18.5, ly, 14, red && !on ? "#fff" : INK, "center", 900);
        if (q.q && q.q.kind === "moving") { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); const up = q.q.dir > 0 ? -1 : 1, yy = (up < 0 ? a : b) + up * (5 + (t % 30) / 7); c.moveTo(m - 6, yy); c.lineTo(m, yy + up * 5); c.lineTo(m + 6, yy); c.stroke(); }
      }
      const col = hot ? [255, 236, 240] : COL[i]; L.glow(c, m + sh, y, 46, hot ? L.RE : col, .5);
      c.save(); c.beginPath(); c.rect(m - 17 + sh, y, 34, M.tf - y + 1); c.clip(); c.fillStyle = L.lin(c, m - 17, 0, m + 17, 0, [[0, L.rgba(L.mix(col, [0, 0, 0], .45), 1)], [.28, L.rgba(col, 1)], [.5, L.rgba(L.mix(col, L.WH, .62), 1)], [.72, L.rgba(col, 1)], [1, L.rgba(L.mix(col, [0, 0, 0], .45), 1)]]); c.globalAlpha = .82; c.fillRect(m - 20, y, 40, M.tf - y + 2); c.globalAlpha = 1; c.fillStyle = "rgba(3,8,14,.5)"; const n = Math.round((M.tf - M.tt) / 6.5), st = (M.tf - M.tt) / n; for (let q = 0; q <= n; q++) c.fillRect(m - 20, M.tt + q * st - .5, 40, 1.2); c.restore();
      c.fillStyle = "#fff"; L.rr(c, m - 24 + sh, y - 2.5, 48, 5, 2.5); c.fill(); L.words(c, String(Math.round(g[i])), x + M.w - 17, K.clamp(y, M.tt + 6, M.tf - 6), 16, ins[i] ? "#FFE7A8" : hot ? "#FF7086" : L.rgba(L.mix(COL[i], L.WH, .35), 1), "center", 900);
    }
    for (const q of marks) if (q.q && q.q.kind === "same") { const a = q.q.other, x0 = M.x(a) + M.w / 2, x1 = M.x(q.i) + M.w / 2, y0 = Y(g[a]), y1 = Y(q.v); c.strokeStyle = L.rgba(COL[a], .8); c.lineWidth = 2; c.setLineDash([2, 5]); c.lineDashOffset = -t * .4 * Math.sign(x1 - x0); c.beginPath(); c.moveTo(x0 + 26 * Math.sign(x1 - x0), y0); c.lineTo(x1 - 26 * Math.sign(x1 - x0), y1); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; }
    // Tickets
    for (let i = 0; i < 3; i++) for (let k = 0; k < o.slots; k++) { const q = down ? k ? null : { v: s.last[i], kind: "set", left: O.END - s.t, life: O.END - O.DOWN, born: O.DOWN, urgent: true } : o.tickets[i * o.slots + k]; if (!q) continue; const wide = down || s.t < O.SECOND || !o.tickets[i * o.slots + 1 - k], w = wide ? M.w - 10 : (M.w - 14) / 2, x = M.x(i) + 5 + (wide || !k ? 0 : w + 4), u = K.clamp((s.t - q.born) / 12, 0, 1); c.save(); c.beginPath(); c.rect(x - 2, 49, w + 6, 60); c.clip(); ticket(c, x, 50 - (1 - u) * 50, w, M.tkh, q, s, t); c.restore(); }
    for (const q of gone) { const u = 1 - q.t / 26; c.save(); c.globalAlpha = 1 - u * u; c.translate(q.x + q.vx * u * 40, 72 + (q.ok ? -1 : 1) * u * 46); c.rotate(q.vx * u * .7); c.fillStyle = q.ok ? "#FFD584" : "#3A2A24"; c.fillRect(-26, -20, 52, 40); L.words(c, q.ok ? "Done" : "Lost", 0, 0, 16, q.ok ? INK : "#FF9DAD", "center", 900); c.restore(); }
    // Core
    const n = s.last3, cc = s.red.some(v => v) ? L.RE : n ? L.GO : L.CY; L.collar(c, M.cx, M.cy, M.r, cc, n / 3, 0); c.save(); c.beginPath(); c.arc(M.cx, M.cy, M.r - 10, 0, L.TAU); c.clip(); fire(c, s, t); c.fillStyle = "rgba(4,14,22,.16)"; for (let i = -7; i <= 7; i++) { c.fillRect(M.cx + i * 24 - .7, M.cy - M.r, 1.4, M.r * 2); c.fillRect(M.cx - M.r, M.cy + i * 24 - .7, M.r * 2, 1.4); }
    const [fx, fy] = where(s); for (let i = 0; i < 3; i++) { const [a, b] = port(i), q = K.clamp(.5 + .5 * (s.x * G.one.DIR[i][0] + s.y * G.one.DIR[i][1]), 0, 1); c.beginPath(); c.moveTo(fx, fy); const wob = Math.sin(t * .13 + i * 2) * 9; c.quadraticCurveTo((fx + a) / 2 + wob, (fy + b) / 2 - wob, a, b); c.lineCap = "round"; c.strokeStyle = L.rgba(COL[i], .1 + .5 * q * q * Math.min(1, s.f / 30)); c.lineWidth = 2 + 15 * q * q * Math.min(1, s.f / 60); c.stroke(); }
    // The core's mood: embers streaming the way it pulls.
    const mm = Math.hypot(s.mood[0], s.mood[1]); if (mm > .04) { const ux = s.mood[0] / mm, uy = s.mood[1] / mm; c.lineCap = "round"; c.lineWidth = 2.6; for (let i = 0; i < 9; i++) { const u = ((t * (.006 + mm * .03) + i * .37) % 1) * 2 - 1, v = ((i * .618) % 1) * 1.7 - .85, x = M.cx + (ux * u - uy * v) * M.r, y = M.cy + (uy * u + ux * v) * M.r, e = 9 + mm * 50; c.strokeStyle = `rgba(190,232,240,${(1 - Math.abs(u)) * Math.min(.6, mm * 2)})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + ux * e, y + uy * e); c.stroke(); } }
    c.restore();
    for (let i = 0; i < 3; i++) { const [a, b] = port(i); c.fillStyle = "#050B12"; c.beginPath(); c.arc(a, b, 15, 0, L.TAU); c.fill(); c.strokeStyle = L.rgba(COL[i], 1); c.lineWidth = 2.5; c.stroke(); L.glow(c, a, b, 26, COL[i], .35); icon(c, i, a, b, 7.5, L.rgba(COL[i], 1)); }
    if (!s.held && !s.over && !s.lock && !two && (s.o.filed < 2 || down)) { const u = (t % 50) / 50; c.strokeStyle = `rgba(255,255,255,${.8 * (1 - u)})`; c.lineWidth = 3; c.beginPath(); c.arc(M.cx, M.cy, 20 + 34 * u, 0, L.TAU); c.stroke(); L.words(c, "Hold", M.cx, M.cy, 24, "#fff", "center", 900); }
    if (two) { const q = M.lever, u = held.rods != null ? held.rods : s.demo != null ? s.demo : 0, y = leverY(u), on = s.held; for (const e of [-22, 0, 22]) { c.fillStyle = L.lin(c, 0, y, 0, q.y + q.h - 14, [[0, on ? "#FFE7A8" : "#9DB4C0"], [1, on ? "#8A5A12" : "#2C4050"]]); L.rr(c, q.x + q.w / 2 + e - 5, y, 10, q.y + q.h - 14 - y, 4); c.fill(); } L.steel(c, q.x + 5, y - 20, q.w - 10, 40, 9, on ? L.lin(c, 0, y - 20, 0, y + 20, [[0, "#7A5B22"], [1, "#3A2A10"]]) : L.lin(c, 0, y - 20, 0, y + 20, [[0, "#23485A"], [1, "#10222E"]])); c.strokeStyle = on ? "#FFD584" : "#9BF1F8"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); for (const e of [-6, 0, 6]) { c.moveTo(q.x + 24, y + e); c.lineTo(q.x + q.w - 24, y + e); } c.stroke(); if (!on && !s.over && !s.lock && (s.o.filed < 2 || down)) { const a = (t % 50) / 50; c.strokeStyle = `rgba(255,255,255,${.9 * (1 - a)})`; c.beginPath(); c.moveTo(q.x + q.w / 2 - 12, y - 32 - a * 30); c.lineTo(q.x + q.w / 2, y - 43 - a * 30); c.lineTo(q.x + q.w / 2 + 12, y - 32 - a * 30); c.stroke(); } }
    else for (const e of [0, 1]) { const x = e ? M.W - 36 : 36, y = M.H - 38, on = s.cooling; c.beginPath(); c.arc(x, y, 30, 0, L.TAU); c.fillStyle = on ? "#1B6FA8" : "#0E1B27"; c.fill(); c.strokeStyle = on ? "#BFE6FF" : "#47708A"; c.lineWidth = 2; c.stroke(); icon(c, 3, x, y - 7, 8, on ? "#fff" : "#7CC6F2"); L.words(c, "Cool", x, y + 13, 13, on ? "#fff" : "#B9CAD6"); }
  };
  /* Once a game step, so a fast screen shows the same thing as a slow one. */
  const tick = () => { if (led0 > 0) led0--; gone = gone.filter(q => --q.t > 0); glow = glow.map((v, i) => v + ((ins[i] ? 1 : 0) - v) * .35); };
  const mid = i => [M.x(i) + M.w / 2, 72];
  const tell = (txt, col, n = 110) => { led = [txt, col || L.INK]; led0 = n; };
  const fx = (e, s, snd) => {
    const [k, a, n, got, f] = e, cy = (M.foot + M.cy) / 2;
    if (k === "print") { for (let i = 0; i < 4; i++) setTimeout(() => snd(1500 + i * 130, .025, .03, "square", .9), i * 38); }
    else if (k === "missed") { const i = O.gaugeOf(s, a), [x] = mid(i); gone.push({ x, vx: i - 1 || .4, t: 26, ok: false }); snd(200, .2, .09, "sawtooth", .5); if (n) { F.flash(L.RE, .7); F.shake(9); F.say("Lamp lost", M.W / 2, M.top + 60, 26, "#FF9DAD", 60); snd(110, .5, .25, "sawtooth", .5); } }
    else if (k === "slam") {
      const [x, y] = where({ ...s }); F.shake(3 + n * 5); F.ring(M.cx, M.cy, M.r * .3, M.r * (.8 + n * .15), n ? L.GO : [110, 136, 150]); a.forEach((h, i) => { if (!h) return; const gx = M.x(i) + M.w / 2; gone.push({ x: gx, vx: i - 1, t: 26, ok: true }); F.spark(gx, Y(s.g[i]), 8 + n * 5, h === 2 ? L.WH : L.GO, 3 + n); F.bolt(...port(i), gx, M.foot - 6, L.GO); if (h === 2) F.say("Dead centre", gx, Y(s.g[i]) - 20, 14, "#fff", 46); });
      if (n === 3) { F.flash(L.GO, .8); F.say("Full board", M.W / 2, M.top + 46, 42, "#FFF3CF", 64); F.spark(M.cx, M.cy, 60, L.GO, 9); } else if (n === 2) F.say("Two together", M.W / 2, M.top + 46, 27, "#FFDF98", 48); else if (!n) tell("Nothing set", "#8FA6B4", 50);
      snd(90 - n * 8, .35, .3, "triangle", .35); [523, 659, 784].slice(0, n).forEach((q, i) => setTimeout(() => snd(q * (n === 3 ? 1.5 : 1), .3 + n * .12, .11, "triangle", 1), 30 + i * 55));
    } else if (k === "red") snd(1100, .12, .09, "square", 1.3); else if (k === "blow") { F.flash(L.RE, .9); F.shake(18); F.spark(M.cx, M.cy, 70, L.RE, 9); F.say("Lamp lost", M.W / 2, cy, 30, "#FF9DAD", 60); snd(70, .8, .35, "sawtooth", .3); tell("Too hot: fire out", "#FF7086", 80); }
    else if (k === "second") { tell("More orders: choose", "#FFD584", 150); snd(660, .3, .1, "square", 1.5); } else if (k === "peak") { tell("Peak Demand: double pay", "#FFD584", 150); F.flash(L.GO, .8); F.say("Peak Demand", M.W / 2, M.top + 50, 38, "#FFF3CF", 80); snd(330, .7, .14, "sawtooth", 2); }
    else if (k === "down") { F.flash(L.RE, .9); F.say("Shutdown", M.W / 2, M.top + 44, 44, "#FFE1E6", 80); F.say("One slam. All three.", M.W / 2, M.top + 84, 20, "#fff", 80); for (let i = 0; i < 3; i++) setTimeout(() => snd(440, .22, .16, "square", .7), i * 260); }
    else if (k === "shutdown") { const m = a.filter(Boolean).length; F.flash(m === 3 ? L.GO : L.CY, 1); F.shake(20); F.spark(M.cx, M.cy, 110, m === 3 ? L.GO : L.CY, 10); F.say(m === 3 ? "All three!" : m + " of 3", M.W / 2, M.top + 50, 46, "#FFF3CF", 80); [392, 523, 659, 784].slice(0, m + 1).forEach((q, i) => setTimeout(() => snd(q, .8, .12, "triangle", 1), i * 90)); }
  };
  /* Touch. One Thumb: the first finger on the core works the fire, any finger on a Cool pad cools it. Two Hands: one finger on the lever, one on the core. */
  const held = { rods: null }, leverY = u => K.lerp(M.lever.y + M.lever.h - 34, M.lever.y + 50, u), leverU = y => K.clamp((M.lever.y + M.lever.h - 34 - y) / (M.lever.h - 84), 0, 1), fing = new Map(); let pt = { x: 0, y: 0 };
  const aim = (x, y) => { pt = { x: (x - M.cx) / (M.r - 22), y: (y - M.cy) / (M.r - 22) }; };
  const down = (id, x, y) => {
    const has = k => [...fing.values()].includes(k); let k = null;
    if (two && x < M.lever.x + M.lever.w + 6 && y > M.lever.y - 26) k = has("rods") ? null : "rods"; else if (!two && y > M.H - 74 && (x < 72 || x > M.W - 72) && Math.hypot(x - M.cx, y - M.cy) > M.r - 4) k = "cool"; else if (y > M.foot - 6) k = has("fire") ? null : "fire";
    if (k) fing.set(id, k); if (k === "rods") held.rods = leverU(y); if (k === "fire") aim(x, y);
  };
  const move = (id, x, y) => { const k = fing.get(id); if (k === "rods") held.rods = leverU(y); else if (k === "fire") aim(x, y); };
  const up = (id) => { const k = fing.get(id); fing.delete(id); if (k === "rods") held.rods = null; };
  const input = () => { const v = [...fing.values()]; return { down: v.includes("fire"), x: pt.x, y: pt.y, cool: v.includes("cool"), rods: held.rods }; };
  const thumbs = (i) => { const out = []; const d = Math.max(1, Math.hypot(i.x, i.y)); if (i.down) out.push([M.cx + i.x / d * (M.r - 22), M.cy + i.y / d * (M.r - 22)]); if (i.cool && !two) out.push([36, M.H - 38]); if (i.rods != null) out.push([M.lever.x + M.lever.w / 2, leverY(i.rods)]); return out; };
  return { layout, back, draw, tick, fx, down, move, up, input, thumbs, reset: () => { fing.clear(); held.rods = null; gone = []; led0 = 0; glow = [0, 0, 0]; ins = [0, 0, 0]; }, get M() { return M; }, tell };
})();
