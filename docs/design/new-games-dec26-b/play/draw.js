// Plain shapes for the five rough games.
(function () {
  const G = JZ, D = (G.draw = {}), T = Math.PI * 2, INK = "#eef2ff", SOFT = "#8f9bbf", GOLD = "#e2c07a", CYAN = "#22e4ff", RED = "#ff3b5c", LINE = "#2f4a94";
  const text = (c, t, x, y, size, col = INK, w = 800, al = "center") => { c.fillStyle = col; c.font = `${w} ${size}px Archivo,system-ui,sans-serif`; c.textAlign = al; c.textBaseline = "middle"; c.fillText(t, x, y); };
  const disc = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); };
  const ring = (c, x, y, r, col, w = 2) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, T); c.stroke(); };
  const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const say = (fx, t, x, y, col = GOLD, size = 30) => fx.text.push({ t, x, y, col, size, life: 60 });
  const burst = (fx, x, y, col, n = 16, v = 5) => { for (let i = 0; i < n; i++) { const a = Math.random() * T, q = v * (0.3 + Math.random()); fx.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, life: 26 + Math.random() * 18, col }); } };
  D.fx = (c, fx) => {
    fx.parts = fx.parts.filter((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.14; p.life--; c.globalAlpha = Math.max(0, p.life / 40); c.fillStyle = p.col; c.fillRect(p.x - 2, p.y - 2, 4, 4); return p.life > 0; });
    fx.text = fx.text.filter((p) => { p.y -= 0.7; p.life--; c.globalAlpha = Math.min(1, p.life / 20); text(c, p.t, p.x, p.y, p.size, p.col, 900); return p.life > 0; }); c.globalAlpha = 1;
  };
  const back = (c, w, h, a = "#0a1024", b = "#04060c") => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(-20, -20, w + 40, h + 40); };

  // ---------------------------------------------------------------- One More Flip
  D.flip = {
    live: (d, s) => s.flips.reduce((a, n) => a + (n > 0 ? G.games.flip.value(n) : 0), 0),
    event(e, d, s, fx, au, cv) {
      if (e.k === "launch") { if (e.pop > 0.35) { say(fx, "Popped it!", cv.W / 2, cv.H * 0.3, CYAN, 26); au.beep(240, 0.25, "square", 0.08, 720); } else au.beep(180, 0.2, "triangle", 0.12, 320); }
      if (e.k === "land") { say(fx, e.n ? `${e.n} flip${e.n > 1 ? "s" : ""}${e.clean ? ", clean!" : ""}` : "Down safe", cv.W / 2, cv.H * 0.36, e.clean ? GOLD : INK, 34); au.boom(0.25, 0.2); if (e.clean) au.beep(660, 0.3, "sine", 0.12, 990); fx.shake = e.clean ? 5 : 9; burst(fx, cv.W * 0.32, cv.H * 0.62, e.clean ? GOLD : SOFT, 18); }
      if (e.k === "crash") { say(fx, "Crash!", cv.W / 2, cv.H * 0.36, RED, 40); au.boom(0.5, 0.6); fx.shake = 22; burst(fx, cv.W * 0.32, cv.H * 0.6, RED, 40, 8); }
    },
    paint(c, w, h, d, s, fx, inp) {
      const S = G.games.flip, j = d.jumps[s.i], by = s.y + d.base[s.i]; back(c, w, h);
      const land = d.base[s.i] + S.lipY(j) + j.drop;
      const air = s.mode === "air", want = air ? G.clamp((h * 0.5) / Math.max(14, by - land + 9), 6.5, 14) : 13;
      const cam = fx.cam || (fx.cam = { x: s.x, y: by, z: want, top: 0.6 }); cam.top += ((air ? 0.33 : 0.6) - cam.top) * 0.05; cam.z += (want - cam.z) * 0.06; cam.x = s.x; cam.y += (by - cam.y) * 0.25;
      const X = (x) => w * 0.32 + (x - cam.x) * cam.z, Y = (y) => h * cam.top - (y - cam.y) * cam.z, big = Math.max(cam.z, 11);
      for (let i = 0; i < 40; i++) { const sx = (((i * 137.5 - cam.x * (1 + (i % 3))) % w) + w) % w; disc(c, sx, (i * 71) % (h * 0.7), 1 + (i % 2), "#33456f"); }
      // ground: this crater's and its neighbours'
      for (let k = Math.max(0, s.i - 1); k <= Math.min(5, s.i + 1); k++) {
        const q = d.jumps[k], b = d.base[k]; let open = false;
        const close = (x) => { c.lineTo(X(x), h + 50); c.closePath(); c.fillStyle = "#1a2748"; c.fill(); c.stroke(); open = false; };
        c.strokeStyle = "#6f86c9"; c.lineWidth = 3; let lx = q.start;
        for (let x = q.start; x <= q.end + 0.01; x += 0.5) { const g = S.ground(q, Math.min(x, q.end - 1e-6)); if (!g) { if (open) close(lx); continue; } if (!open) { c.beginPath(); c.moveTo(X(x), h + 50); open = true; } c.lineTo(X(x), Y(g.y + b)); lx = x; }
        if (open) close(q.end);
        const a = X(q.landX), z = X(q.landX + q.landLen * 0.86), gy = S.ground(q, q.landX).y + b, gz = S.ground(q, q.landX + q.landLen * 0.86).y + b;
        c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.moveTo(a, Y(gy)); c.lineTo(z, Y(gz)); c.stroke();
      }
      if (s.mode === "air" && d.level === 0) { // Easy: where it will come down
        const T0 = S.airLeft(d, s); let x = s.x + (s.vx * T0) / 60; const g = S.ground(j, Math.max(j.landX, x)); if (g) { c.save(); c.translate(X(x), Y(g.y + d.base[s.i]) - 9); c.rotate(-g.a); c.globalAlpha = 0.5; bike(c, big, false, INK); c.restore(); c.globalAlpha = 1; }
      }
      if (s.mode !== "crash") { c.save(); c.translate(X(s.x), Y(by)); c.rotate(-s.a); c.translate(0, -cam.z * 0.7); bike(c, big, inp.hold, CYAN); c.restore(); }
      if (s.mode === "air") {
        const n = Math.max(0, Math.floor((s.a - -j.slope * (Math.PI / 180) + 0.5) / T)); text(c, n, w - 62, h * 0.12, 76, n ? GOLD : "#33456f", 900); text(c, "flips", w - 62, h * 0.12 + 46, 16, SOFT);
      } else if (s.mode === "ground" && s.x < j.lipX) {
        const u = G.clamp((s.v - 13) / 18, 0, 1); box(c, 20, 20, w - 40, 12, 6, "#1c2a52"); box(c, 20, 20, (w - 40) * u, 12, 6, CYAN); text(c, "Speed", 20, 46, 14, SOFT, 700, "left");
        if (j.lipX - s.x < 24) text(c, "Let go at the lip", w / 2, h * 0.3, 20, inp.hold ? GOLD : SOFT);
      }
      for (let i = 0; i < 6; i++) { const f = s.flips[i], x = w / 2 + (i - 2.5) * 44, y = h - 44; ring(c, x, y, 16, i === s.i ? GOLD : LINE, 2); if (f != null) text(c, f < 0 ? "×" : f, x, y + 1, 17, f < 0 ? RED : INK); }
    },
  };
  function bike(c, z, tuck, col) {
    const u = z * 1.15; c.lineCap = "round"; ring(c, -u * 0.95, 0, u * 0.55, INK, 3); ring(c, u * 0.95, 0, u * 0.55, INK, 3);
    c.strokeStyle = col; c.lineWidth = Math.max(3, u * 0.32); c.beginPath(); c.moveTo(-u * 0.9, -u * 0.1); c.lineTo(-u * 0.1, -u * 0.55); c.lineTo(u * 0.7, -u * 0.5); c.lineTo(u * 0.95, 0); c.stroke();
    const hy = tuck ? -u * 1.25 : -u * 1.95; c.strokeStyle = GOLD; c.lineWidth = Math.max(3, u * 0.34); c.beginPath(); c.moveTo(-u * 0.25, -u * 0.7); c.lineTo(tuck ? 0 : -u * 0.1, hy + u * 0.35); c.lineTo(u * 0.6, -u * 0.75); c.stroke(); disc(c, tuck ? u * 0.25 : 0, hy, u * 0.34, GOLD);
    if (tuck) { c.fillStyle = "#ff9a3d"; c.beginPath(); c.moveTo(-u * 1.2, -u * 0.5); c.lineTo(-u * 2.4, -u * 0.2); c.lineTo(-u * 1.2, 0.05 * u); c.fill(); }
  }

  // ---------------------------------------------------------------- Solar Surf
  D.surf = {
    event(e, d, s, fx, au, cv) {
      if (e.k === "carve") { au.beep(420 + Math.min(12, e.n) * 30, 0.14, "triangle", 0.1); say(fx, "Full turn", cv.W * 0.55, cv.H * 0.2, INK, 20); }
      if (e.k === "in") { au.beep(120, 0.8, "sawtooth", 0.05, 90); say(fx, "In the tube", cv.W / 2, cv.H * 0.16, CYAN, 24); }
      if (e.k === "out") { au.beep(400, 0.5, "square", 0.08, 1200); say(fx, "Out the end!", cv.W / 2, cv.H * 0.3, GOLD, 38); fx.shake = 12; burst(fx, cv.W * 0.5, cv.H * 0.5, GOLD, 50, 9); }
      if (e.k === "fall") { au.boom(0.5, 0.8); say(fx, "Swallowed", cv.W / 2, cv.H * 0.4, RED, 38); fx.shake = 20; }
    },
    paint(c, w, h, d, s, fx, inp) {
      const X = (x) => w * 0.17 + x * w * 0.76, Y = (y) => h * 0.86 - y * h * 0.66, S = G.games.surf; back(c, w, h, "#12060a", "#07030a");
      const g = c.createLinearGradient(0, Y(1), 0, Y(0)); g.addColorStop(0, "#ff7a2e"); g.addColorStop(0.5, "#8f2412"); g.addColorStop(1, "#3a0d12"); c.fillStyle = g; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 12) c.lineTo(x, Y(1) + 16 - 14 * Math.sin(x * 0.01 + s.t * 0.02) - (x / w) * -46); c.lineTo(w, h); c.fill();
      fx.run = (fx.run || 0) + (s.B || 0.6) * 5.2 + (s.s || 0.7) * 2.2; c.strokeStyle = "rgba(255,190,110,.25)"; c.lineWidth = 2; // lines on the face run past
      for (let i = 0; i < 22; i++) { const x = ((i * 97 - fx.run) % (w + 90) + w + 90) % (w + 90) - 45, y = Y(((i * 37) % 100) / 100); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 22, y - 10, x + 44, y - 26); c.stroke(); }
      const pg = c.createLinearGradient(X(0), 0, X(d.lv.pocket) + 12, 0); pg.addColorStop(0, "rgba(255,240,170,.62)"); pg.addColorStop(0.85, "rgba(255,220,120,.24)"); pg.addColorStop(1, "rgba(255,220,120,0)"); c.fillStyle = pg; c.fillRect(X(0) - 14, Y(1) + 16, X(d.lv.pocket) - X(0) + 26, h - Y(1));
      const tube = S.tubeAt(d, s.t);
      c.fillStyle = "#fff0c0"; c.beginPath(); c.moveTo(-30, h); for (let y = h; y > Y(1) - 30; y -= 14) c.lineTo(X(0) - 12 + 9 * Math.sin(y * 0.06 + s.t * 0.21) + 5 * Math.sin(y * 0.13 - s.t * 0.3), y); c.lineTo(-30, Y(1) - 30); c.fill();
      if (tube) {
        const r = X(tube.reach), b = X(tube.back), roof = tube.warn ? 0.25 : s.inTube ? 0.4 : 0.55;
        c.fillStyle = `rgba(255,120,40,${roof})`; c.beginPath(); c.moveTo(X(0) - 8, Y(0.86)); c.quadraticCurveTo(r + 6, Y(1.02), r, Y(0.48)); c.quadraticCurveTo(r + 6, Y(0), X(0) - 8, Y(0.1)); c.fill(); c.strokeStyle = tube.warn ? "#ffb26b" : CYAN; c.lineWidth = 4; c.setLineDash(tube.warn ? [8, 8] : []); c.beginPath(); c.moveTo(X(0), Y(0.86)); c.quadraticCurveTo(r + 6, Y(1.02), r, Y(0.48)); c.quadraticCurveTo(r + 6, Y(0), X(0), Y(0.1)); c.stroke(); c.setLineDash([]);
        if (tube.back > 0) { c.fillStyle = "#fff0c0"; c.fillRect(X(0) - 14, Y(0.95), b - X(0) + 14, Y(0.02) - Y(0.95)); }
        text(c, tube.warn ? "Tube coming" : tube.shut > 0 || tube.len - tube.u < 110 ? "Get out!" : "Get under", w * 0.62, h * 0.07, 22, tube.shut > 0 || tube.len - tube.u < 110 ? RED : CYAN);
      }
      if (!s.out) {
        (fx.trail = fx.trail || []).push([s.x, s.y]); if (fx.trail.length > 46) fx.trail.shift(); c.strokeStyle = "#fff"; c.lineWidth = 4; c.globalAlpha = 0.6; c.beginPath(); fx.trail.forEach((p, i) => { const x = X(p[0]) - (fx.trail.length - i) * 3.1, y = Y(p[1]); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); c.globalAlpha = 1;
        c.save(); c.translate(X(s.x), Y(s.y)); c.rotate(-s.a); c.fillStyle = CYAN; c.beginPath(); c.ellipse(0, 0, 25, 6, 0, 0, T); c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(-3, -5); c.lineTo(inp.hold ? 6 : -1, inp.hold ? -18 : -24); c.stroke(); disc(c, inp.hold ? 9 : 0, inp.hold ? -26 : -33, 7, GOLD); c.restore();
      } else fx.trail = [];
      text(c, `Turns ${s.carves}`, w - 16, h * 0.93, 16, SOFT, 700, "right"); for (let i = 0; i < 4; i++) disc(c, 24 + i * 22, h * 0.93, 7, i < 4 - s.falls ? CYAN : "#33456f");
      for (let i = 0; i < 3; i++) { ring(c, w / 2 + (i - 1) * 26, h * 0.93, 9, s.tubeOut[i] ? GOLD : "#4b5f94", 3); }
    },
  };

  // ---------------------------------------------------------------- Who Blows First
  const cells = (w, h, n) => { const cols = 2, rows = Math.ceil(n / 2), r = Math.min(w * 0.215, (h - 110) / rows / 2.45), gy = (h - 70) / rows; return [...Array(n)].map((_, i) => ({ x: w * (i % 2 ? 0.74 : 0.26), y: 56 + gy * (Math.floor(i / cols) + 0.5) - 8, r })); };
  D.bombs = {
    hit(cv, d, s, p) { const cs = cells(cv.W, cv.H, d.lv.live); let best = null, bd = 1e9; cs.forEach((q, i) => { const m = Math.hypot(p.x - q.x, p.y - q.y); if (m < q.r * 1.35 && m < bd) { bd = m; best = i; } }); return best; },
    event(e, d, s, fx, au, cv) {
      const q = e.i != null && cells(cv.W, cv.H, d.lv.live)[e.i];
      if (e.k === "beat") { fx.beat = 1; au.beep(70, 0.12, "sine", 0.35, 50); }
      if (e.k === "safe") { burst(fx, q.x, q.y, e.pay === 3 ? GOLD : CYAN, 12 + e.pay * 8, 4 + e.pay); au.beep(440 + e.pay * 180, 0.16, "triangle", 0.14); say(fx, ["Safe", "+1", "+2", "Last beat!"][e.pay], q.x, q.y - q.r * 0.5, e.pay === 3 ? GOLD : INK, e.pay === 3 ? 24 : 20); }
      if (e.k === "wrong") { say(fx, "Not next!", q.x, q.y - q.r * 0.4, RED, 26); au.beep(150, 0.4, "sawtooth", 0.14, 70); fx.shake = 14; }
      if (e.k === "blast") { burst(fx, q.x, q.y, "#ff9a3d", 50, 10); au.boom(0.6, 0.6); fx.shake = 26; }
    },
    paint(c, w, h, d, s, fx) {
      const S = G.games.bombs; back(c, w, h); fx.beat = (fx.beat || 0) * 0.9; const cs = cells(w, h, d.lv.live);
      for (let i = 0; i < 5; i++) box(c, w / 2 - 92 + i * 38, 14, 32, 10, 5, i < s.shields ? CYAN : "#33203a");
      text(c, `${d.count - s.done} to go`, w / 2, 40, 14, SOFT, 700);
      s.slots.forEach((q, i) => {
        const p = cs[i];
        if (q.empty || q.shut || q.wait > 0) { ring(c, p.x, p.y, p.r, "#1c2a52", 3); return; } if (q.out) { disc(c, p.x, p.y, p.r * 0.7, "#2a1016"); ring(c, p.x, p.y, p.r, "#5a2030", 3); return; }
        const l = S.left(q), hot = d.lv.tell && l === 1, v = S.valueAt(q.b, q.age);
        disc(c, p.x, p.y, p.r * (1 + fx.beat * 0.03), q.jam ? "#3a1422" : hot ? "#5a1c14" : "#142454"); ring(c, p.x, p.y, p.r, q.jam ? RED : hot ? "#ff9a3d" : "#5b74bd", 3 + fx.beat * 3);
        text(c, v, p.x, p.y - (d.lv.plates ? p.r * 0.14 : 0), p.r * (String(v).length > 2 ? 0.72 : 0.86), INK, 900);
        const plate = q.b.kind === "drop" ? "−" + q.b.k : q.b.kind === "climb" ? "+" + q.b.k : "÷2";
        if (d.lv.plates) { box(c, p.x - p.r * 0.42, p.y + p.r * 0.38, p.r * 0.84, p.r * 0.42, 8, "#04060c"); text(c, plate, p.x, p.y + p.r * 0.6, p.r * 0.32, q.b.kind === "climb" ? "#ff9a3d" : q.b.kind === "half" ? "#a99bff" : CYAN); }
        else if (q.b.kind !== "drop") text(c, q.b.kind === "climb" ? "up to 100" : "halves", p.x, p.y + p.r * 0.55, p.r * 0.22, q.b.kind === "climb" ? "#ff9a3d" : "#a99bff");
      });
    },
  };

  // ---------------------------------------------------------------- One Match
  const grid = (w, h, bd) => { const z = Math.min((w - 24) / bd.w, (h - 210) / bd.h); return { z, x: (w - z * bd.w) / 2, y: 60 + (h - 210 - z * bd.h) / 2 }; };
  const under = (w, h, bd, x, y) => { const g = grid(w, h, bd), i = Math.floor((x - g.x) / g.z), j = Math.floor((y - g.y) / g.z); return i >= 0 && j >= 0 && i < bd.w && j < bd.h && bd.cells[j * bd.w + i] ? j * bd.w + i : -1; };
  const LIFT = 62;
  D.match = {
    drop(cv, d, s, p, ms) {
      const bd = d.boards[s.i], still = Math.hypot(p.x - p.x0, p.y - p.y0) < 12;
      if (still && ms < 260) { const k = under(cv.W, cv.H, bd, p.x, p.y); return k >= 0 && bd.cells[k].loose ? { type: "turn" } : null; }
      const k = under(cv.W, cv.H, bd, p.x, p.y - LIFT); return k >= 0 ? { type: "light", cell: k } : null;
    },
    event(e, d, s, fx, au, cv) {
      const bd = d.boards[s.i], g = grid(cv.W, cv.H, bd), at = (i) => [g.x + g.z * ((i % bd.w) + 0.5), g.y + g.z * (Math.floor(i / bd.w) + 0.5)];
      if (e.k === "light" || e.k === "beat") { const n = e.n || 0; e.now.forEach((i) => burst(fx, ...at(i), "#ffb04d", 16, 6)); if (e.now.length) { au.boom(0.22 + 0.04 * e.now.length, 0.22); au.beep(260 * 1.09 ** n, 0.18, "triangle", 0.13); fx.shake = 5 + e.now.length * 3; } if (s.burn && n === s.burn.run.beats.length - 1) { const all = s.burn.run.count === bd.n; say(fx, all ? "The lot!" : `${bd.n - s.burn.run.count} left`, cv.W / 2, cv.H * 0.4, all ? GOLD : RED, 44); if (all) au.beep(520, 0.6, "square", 0.08, 1560); } }
      if (e.k === "turn") au.beep(500, 0.06, "square", 0.06); if (e.k === "out") { say(fx, "Match out", cv.W / 2, cv.H * 0.4, RED, 40); au.beep(200, 0.6, "sine", 0.15, 60); }
    },
    paint(c, w, h, d, s, fx, inp) {
      back(c, w, h); const M = G.games.match, bd = d.boards[s.i], g = grid(w, h, bd), mk = M.mask(d, s), b = s.burn, now = b ? b.t / M.STEP : -1;
      const at = (i) => [g.x + g.z * ((i % bd.w) + 0.5), g.y + g.z * (Math.floor(i / bd.w) + 0.5)], DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
      for (let i = 0; i < 5; i++) { const x = w / 2 + (i - 2) * 44; ring(c, x, 28, 14, i === s.i ? GOLD : LINE, 2); if (s.blown[i] != null) text(c, s.blown[i] === 1 ? "✓" : Math.round(s.blown[i] * d.boards[i].n), x, 29, 14, s.blown[i] === 1 ? GOLD : SOFT); }
      const when = {}; if (b) b.run.beats.forEach((q, t) => (q.now || []).forEach((i) => (when[i] = t)));
      if (b) b.run.beats.forEach((q, t) => { if (!q.now || now < t || now > t + 1.3) return; const u = Math.min(1, now - t); q.shots.forEach(([i, k, j]) => { const [x, y] = at(i), far = j < 0 ? [x + DX[k] * w, y + DY[k] * h] : at(j); c.strokeStyle = j < 0 ? "rgba(255,150,60,.35)" : "#ffd27a"; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (far[0] - x) * u, y + (far[1] - y) * u); c.stroke(); }); });
      const hov = inp.ptr && !b && Math.hypot(inp.ptr.x - inp.ptr.x0, inp.ptr.y - inp.ptr.y0) >= 12 ? under(w, h, bd, inp.ptr.x, inp.ptr.y - LIFT) : -1;
      bd.cells.forEach((q, i) => {
        const [x, y] = at(i), r = g.z * 0.3; c.strokeStyle = "#101a33"; c.lineWidth = 1; c.strokeRect(x - g.z / 2, y - g.z / 2, g.z, g.z); if (!q) return; const arms = mk && mk[i] != null ? mk[i] : q.arms;
        if (b && when[i] != null && now >= when[i]) { const a = now - when[i]; if (a < 1.4) { c.globalAlpha = 1 - a / 1.4; disc(c, x, y, r * (1 + a * 1.4), "#ffcf6a"); c.globalAlpha = 1; } return; }
        const col = i === hov ? "#ffb04d" : "#8fa6e6"; c.fillStyle = col; for (let k = 0; k < 4; k++) if (arms & (1 << k)) { c.save(); c.translate(x, y); c.rotate((k * Math.PI) / 2); c.beginPath(); c.moveTo(0, -g.z * 0.49); c.lineTo(g.z * 0.17, -r * 0.8); c.lineTo(-g.z * 0.17, -r * 0.8); c.fill(); c.restore(); }
        disc(c, x, y, r, i === hov ? "#7a3a12" : "#1d2f63"); c.setLineDash(q.slow ? [4, 4] : []); ring(c, x, y, r, q.slow ? "#a99bff" : col, 3); c.setLineDash([]); if (q.loose) ring(c, x, y, r * 0.62, GOLD, 3);
      });
      if (hov >= 0 && d.level === 0) { M.run({ ...bd }, hov, mk).beats[0].shots.forEach(([, , j]) => { if (j >= 0) ring(c, ...at(j), g.z * 0.42, "#ffb04d", 2); }); }
      const u = s.left / (d.lv.burn * 60), L = 120 * u + 14, px = inp.ptr && !b ? inp.ptr.x : w / 2, py = inp.ptr && !b ? inp.ptr.y : h - 62;
      if (!b) { const top = inp.ptr ? LIFT : 46; c.strokeStyle = "#c9a36a"; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(px, py + L - top + 10); c.lineTo(px, py - top + 14); c.stroke(); const f = 1 + 0.16 * Math.sin(s.t * 0.5); c.fillStyle = "#ff9a3d"; c.beginPath(); c.ellipse(px, py - top, 9 * f, 17 * f, 0, 0, T); c.fill(); disc(c, px, py - top + 4, 5, "#fff3c4"); box(c, 24, h - 14, (w - 48) * u, 5, 3, u < 0.25 ? RED : "#ff9a3d"); }
    },
  };

  // ---------------------------------------------------------------- Knock One Out
  const spots = (w, h, n) => { const z = Math.min((w - 24) / n, 82); return [...Array(n)].map((_, i) => ({ x: w / 2 + (i - (n - 1) / 2) * z, y: h * 0.42, z })); };
  D.words = {
    hit(cv, d, s, p) { const q = spots(cv.W, cv.H, s.w.length); for (let i = 0; i < q.length; i++) if (Math.abs(p.x - q[i].x) <= q[i].z / 2 && Math.abs(p.y - q[i].y) < 92) return { type: "hit", pos: i }; return null; },
    event(e, d, s, fx, au, cv) {
      const p = fx.at || {};
      if (e.k === "smash") { const q = p[e.id] || { x: cv.W / 2 }; burst(fx, q.x, cv.H * 0.42, e.run ? GOLD : CYAN, 34, 8); au.beep(1800, 0.12, "square", 0.05, 600); au.boom(0.2, 0.12); au.beep(300 * 1.12 ** e.n, 0.25, "triangle", 0.13); fx.shake = 8; }
      if (e.k === "wrong") { say(fx, `${e.w.toUpperCase()}?`, cv.W / 2, cv.H * 0.28, RED, 30); au.beep(140, 0.35, "sawtooth", 0.12, 80); fx.shake = 10; }
      if (e.k === "blackout") { say(fx, e.run ? "In one run!" : "Lights out", cv.W / 2, cv.H * 0.28, GOLD, 40); au.beep(500, 0.6, "square", 0.08, 1500); fx.shake = 16; }
    },
    paint(c, w, h, d, s, fx) {
      back(c, w, h); const S = G.games.words, q = spots(w, h, s.w.length), at = (fx.at = fx.at || {}), key = s.i; if (fx.sign !== key) { fx.sign = key; fx.at = {}; }
      for (let i = 0; i < 6; i++) { const x = w / 2 + (i - 2.5) * 46; ring(c, x, 30, 15, i === s.i ? GOLD : LINE, 2); if (s.got[i] != null) text(c, s.got[i] === d.par[i] ? "✓" : s.got[i], x, 31, 15, s.got[i] === d.par[i] ? GOLD : SOFT); }
      for (let i = 0; i < d.par[s.i]; i++) { const x = w / 2 + (i - (d.par[s.i] - 1) / 2) * 26; disc(c, x, h * 0.42 - 128, 7, i < s.hist.length ? (s.run ? GOLD : CYAN) : "#26365f"); }
      const dead = S.stuck(d, s), kids = d.lv.loose ? S.kids(s.w).map((k) => k.i) : [];
      [...s.w].forEach((ch, i) => { const id = s.ids[i], g = fx.at[id] || (fx.at[id] = { x: q[i].x }); g.x += (q[i].x - g.x) * 0.24; const z = q[i].z, lit = s.wait ? s.wait % 10 < 5 : true, wob = kids.includes(i) && s.t % 90 < 8 && (s.t >> 1) % 2; const col = !lit ? "#26365f" : dead ? RED : s.lock ? "#ff7a8c" : s.run && s.hist.length ? GOLD : CYAN;
        c.globalAlpha = wob ? 0.45 : 1; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.roundRect(g.x - z / 2 + 3, h * 0.42 - 62, z - 6, 124, 10); c.stroke(); text(c, ch.toUpperCase(), g.x, h * 0.42 + 3, Math.min(74, z * 1.02), col, 900); c.globalAlpha = 1; });
      if (dead) text(c, "Dead end. Put one back, or move on.", w / 2, h * 0.42 + 96, 17, RED); else if (s.run && s.hist.length && !s.wait) { const u = 1 - (s.t - s.lastHit) / d.lv.gap; box(c, w * 0.2, h * 0.42 + 88, w * 0.6, 8, 4, "#1c2a52"); box(c, w * 0.2, h * 0.42 + 88, w * 0.6 * Math.max(0, u), 8, 4, GOLD); }
    },
  };
})();
