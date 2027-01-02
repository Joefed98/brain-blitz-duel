// Plain shapes only. Gold is where to act, white is the athlete, cyan is the moving thing, red is a miss.
{
  const F = Five, C = { bg: "#0B1020", line: "#2B3760", dim: "#8F9BBF", ink: "#EEF2FF", gold: "#E2C07A", cyan: "#22E4FF", red: "#FF5470", green: "#2FBF71" }, TAU = Math.PI * 2;
  let c, H;
  const dot = (x, y, r, col, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1; };
  const ring = (x, y, r, col, w = 3, a0 = 0, a1 = TAU, a = 1) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke(); c.globalAlpha = 1; };
  const seg = (P, col, w = 3, a = 1, dash) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.setLineDash(dash || []); c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; };
  const box = (x, y, w, h, col, r = 6, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); c.globalAlpha = 1; };
  const word = (s, x, y, size, col = C.ink, al = "center", w = 800) => { c.fillStyle = col; c.font = `${w} ${size}px Archivo, system-ui, sans-serif`; c.textAlign = al; c.textBaseline = "alphabetic"; c.fillText(s, x, y); };
  const man = (x, y, lean = 0, s = 1, col = C.ink) => { c.save(); c.translate(x, y); c.rotate(lean); c.scale(s, s); box(-8, -44, 16, 44, col, 8); dot(0, -56, 9, col); c.restore(); };
  const tell = (big, small) => { word(big, 195, 118, 40, C.ink, "center", 900); if (small) word(small, 195, 142, 16, C.dim, "center", 700); };
  const cue = (s, on) => { const y = H - 44; c.font = "800 18px Archivo, system-ui, sans-serif"; const w = c.measureText(s).width + 40; box(195 - w / 2, y - 24, w, 40, on ? C.gold : "#1A2340", 20); word(s, 195, y + 3, 18, on ? "#06080F" : C.ink); };
  const D = {
    Sprint(g) {
      const y0 = H * .64, sp = 4.2; seg([[110, 160], [110, H - 90]], C.line, 3); seg([[280, 160], [280, H - 90]], C.line, 3); box(20, 160, 350, 6, C.line, 3); box(20, 160, 350 * Math.min(1, g.dist / 100), 6, C.cyan, 3);
      tell(g.time.toFixed(2), Math.floor(Math.min(100, g.dist)) + " m, " + (g.streak ? g.streak + " in step" : "find the beat"));
      if (g.ph === "set") { box(120, y0 - 10, 150, 20, g.t < g.gun ? C.gold : C.green, 6); man(195, y0 - 14, .35); word(!g.live ? "Hold to get set" : g.t < g.gun ? "Wait for the gun" : "Go", 195, y0 - 110, 30, g.live && g.t >= g.gun ? C.green : C.ink); cue(!g.live ? "Hold" : g.t < g.gun ? "Keep holding" : "Let go", g.live && g.t >= g.gun); return; }
      c.save(); c.beginPath(); c.rect(0, 175, 390, H - 260); c.clip();
      if (g.ph === "run") for (let k = Math.max(0, g.i - 1); k < g.i + 12 && k < g.beats.length; k++) { const y = y0 - (g.beats[k] - g.t) * sp, x = k % 2 ? 230 : 160, q = g.q[k], quick = k >= g.kick && k < g.kick + 7; if (q != null && k < g.i) { dot(x, y, 20, q >= .75 ? C.green : C.red, .5); continue; } box(x - 26, y - 13, 52, 26, q != null ? (q >= .75 ? C.green : C.red) : k === g.i ? C.gold : quick ? C.cyan : C.ink, 7, q != null || k === g.i ? 1 : .75); }
      const lineY = y0 - (100 - g.dist) * 34; if (g.dist > 85) { if (g.ph === "dip") box(150, lineY, 90, Math.max(0, y0 - lineY + (g.dist - 91) * 34), C.gold, 10, g.dipHeld ? .9 : .5); box(110, lineY - 6, 170, 12, C.ink, 0); }
      c.restore(); ring(g.ph === "dip" ? 195 : g.i % 2 ? 230 : 160, y0, 36, C.ink, 4); man(195, y0 + 78, .12 + .1 * Math.sin(g.t / 4)); cue(g.ph === "dip" ? (g.dipHeld ? "Let go on the line" : "Hold") : "Tap", g.ph === "dip");
    },
    Jump(g) {
      const sc = 34, gy = H * .42; let me = -g.toLine(), up = 0; if (g.ph === "rise") me = -g.gap; if (g.ph === "fly") { const u = g.k / g.T, d = (g.ang / 46) * 3 + 1; me = -g.gap + u * 8; up = 4 * d * u * (1 - u) * .8; } if (g.ph === "show") me = g.dist ? g.dist : .3; const land = g.ph === "fly" ? 1 : 0, cam = Math.max(me, -30) * sc - 110, X = (m) => m * sc - cam;
      const w = g.wind; tell(g.ph === "rise" || g.ph === "fly" ? Math.round(g.ang) + "°" : g.best ? g.best.toFixed(2) + " m" : "Jump " + g.no, "Jump " + g.no + " of 2, " + (Math.abs(w) < .3 ? "no wind" : (w > 0 ? "tailwind " : "headwind ") + Math.abs(w).toFixed(1)));
      c.save(); c.beginPath(); c.rect(0, 160, 390, H * .30); c.clip(); box(X(-60), gy, 60 * sc, 12, "#1c4fd0", 0); for (let m = -50; m < 0; m += 2) box(X(m), gy, 3, 12, C.bg, 0); box(X(-.8), gy - 1, .8 * sc, 14, C.gold, 0); box(X(0), gy - 8, 5, 26, C.red, 0); box(X(1.5), gy, 11 * sc, 12, "#A98A4E", 0); for (let m = 2; m <= 10; m++) { box(X(m), gy, 2, 12, C.bg, 0); word(m, X(m), gy + 30, 13, C.dim); } if (g.best) box(X(g.best) - 1, gy - 14, 3, 26, C.gold, 0);
      if (g.ph === "rise") { const a = -g.ang / 57.3; for (let k = 1; k < 12; k++) { const u = k / 12, d = (g.ang / 46) * 3 + 1; dot(X(-g.gap + u * 8), gy - 4 * d * u * (1 - u) * .8 * sc - 20, 3.5, C.gold); } }
      man(X(me), gy - up * sc, g.ph === "fly" ? (g.pressed ? -.9 : .3) : g.ph === "show" ? 0 : .16, .9); c.restore();
      if (g.ph === "run") { const z = g.zone(), x = (v) => 30 + v * 330, y = H * .66; box(30, y - 24, 330, 48, "#1A2340", 12); box(x(z.c - z.w), y - 24, z.w * 660, 48, C.gold, 10, g.inside ? 1 : .55); box(x(g.n) - 4, y - 36, 8, 72, g.inside ? C.ink : C.red, 4); word("Slow", 36, y + 58, 14, C.dim, "left"); word("Too fast", 354, y + 58, 14, C.dim, "right"); cue("Hold and ease", 1); }
      else if (g.ph === "glide") { const m = g.toLine(); word(m > .8 ? "Thumb off" : "Now", 195, H * .60, 26); box(45, H * .66, 300, 20, "#1A2340", 10); box(45, H * .66, 300 * F.clamp(1 - m / 4, 0, 1), 20, m < .8 ? C.gold : C.cyan, 10); box(345 - 300 * .8 / 4, H * .66 - 8, 3, 36, C.gold, 0); box(345, H * .66 - 8, 5, 36, C.red, 0); cue("Press at the board", m < .8); }
      else if (g.ph === "rise") { word("Hold for height", 195, H * .60, 24); cue("Let go to fly", 1); }
      else if (g.ph === "fly") { const at = g.T - 9, u = F.clamp((at - g.k) / 26, 0, 1); ring(195, H * .68, 34, C.ink, 4); if (!g.pressed) ring(195, H * .68, 34 + u * 60, C.gold, 5); cue("Press for the sand", u < .2); }
      else cue(g.no < 2 ? "Get ready" : "Done");
    },
    High(g) {
      tell(g.bar.toFixed(2) + " m", "Jump " + g.no + " of 3" + (g.best ? ", best " + g.best.toFixed(2) : "")); const P = g.P, run = P.slice(0, g.plant + 1), arch = P.slice(g.plant), px = P[g.plant][0];
      box(40, g.by + 40, 310, 34, "#1c4fd0", 8, .8); seg([[45, g.by + 70], [45, g.by - 14]], C.dim, 6); seg([[345, g.by + 70], [345, g.by - 14]], C.dim, 6);
      seg(run, C.line, 34); seg(run, C.dim, 3, .8); seg(arch, C.line, 26); seg(arch, C.dim, 3, .8, [2, 9]); const fell = g.ph === "show" && !g.clear; seg([[45, g.by + (fell ? 46 : 0)], [345, g.by + (fell ? 20 : 0)]], fell ? C.red : C.cyan, 6); ring(...P[g.plant], 20, C.gold, 5);
      if (g.ph === "run") { const [x, y] = g.pulse || P[0]; dot(x, y, 19, C.gold, .95); const m = g.cur; seg([[x, y], m], g.err < 26 ? C.green : C.red, 3); dot(m[0], m[1], 13, C.ink); dot(m[0], m[1], 6, g.err < 26 ? C.green : C.red); } else if (g.ph === "ready") { ring(...P[0], 24, C.gold, 6); dot(...P[0], 13, C.ink); }
      if (g.ph === "show") word(g.clear ? "Over" : "Bar down", 195, H * .70, 30, g.clear ? C.green : C.red); cue(g.ph === "run" ? (g.k > 150 ? "Up and over" : "Slide with the light") : g.ph === "ready" ? "Hold anywhere, then slide" : g.no < 3 ? "Thumb down again" : "Done", g.ph === "run");
    },
    Hammer(g) {
      const [x, y] = g.c, R = Math.min(142, H * .22), go = g.gold(), P = (a, r) => [x + r * Math.cos(a), y + r * Math.sin(a)]; tell(g.fly ? (g.fly.m ? (44 + (g.fly.m - 44) * Math.min(1, g.fly.k / 40)).toFixed(1) + " m" : "In the net") : g.best ? g.best.toFixed(1) + " m" : "Throw " + g.no, (Math.abs(g.wind) < .08 ? "no wind" : "gold moved by the wind") + ", " + Math.floor(g.turn) + " turns");
      ring(x, y, R, C.line, 26); if (g.ph === "spin") { ring(x, y, R, C.gold, 26, go.a - go.hw, go.a + go.hw, g.turn > 1.6 ? 1 : .35); const a0 = g.th + g.dir * 42 / 57.3, a1 = g.th + g.dir * 96 / 57.3; c.save(); c.globalAlpha = g.ok ? .55 : .28; c.fillStyle = g.ok ? C.green : C.cyan; c.beginPath(); c.moveTo(x, y); c.arc(x, y, R - 16, Math.min(a0, a1), Math.max(a0, a1)); c.fill(); c.restore(); }
      const b = P(g.th, R); seg([[x, y], b], C.dim, 4); if (g.ph === "spin") { dot(...b, 19, C.ink); ring(...b, 25, C.cyan, 4, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - g.k / 384)); if (g.lead != null) seg([[x, y], P(g.phi, R - 16)], g.ok ? C.green : C.red, 5); }
      man(x, y + 18, 0, .7); const pw = F.clamp((g.w - 2.6) / 9, 0, 1); box(45, H - 104, 300, 12, "#1A2340", 6); box(45, H - 104, 300 * pw, 12, C.cyan, 6); if (g.fly?.m) { const u = Math.min(1, g.fly.k / 40), s = P(go.a, R); dot(s[0] + (195 - s[0]) * u, s[1] + (165 - s[1]) * u, 14 - 9 * u, C.ink); }
      const spin = g.dir > 0 ? "Circle clockwise" : "Circle anticlockwise"; cue(g.ph !== "spin" ? "Circle again" : g.turn > 2.6 ? "Let go in the gold" : spin, g.turn > 2.6);
    },
    Vault(g) {
      const x = 195, top = 170, bot = H * .50, yb = (m) => bot - (m - 3.6) / 2.6 * (bot - top), by = yb(g.bar), fell = g.ph === "show" && !g.clear; tell(g.bar.toFixed(2) + " m", "Vault " + g.no + (g.best ? ", best " + g.best.toFixed(2) : ""));
      seg([[62, bot + 20], [62, top - 6]], C.dim, 6); seg([[328, bot + 20], [328, top - 6]], C.dim, 6); seg([[62, by + (fell ? 60 : 0)], [328, by + (fell ? 30 : 0)]], fell ? C.red : C.cyan, 7); if (g.best) word(g.best.toFixed(2), 352, yb(g.best) + 5, 14, C.gold);
      const hy = H * .71; if (g.ph === "carry" || g.ph === "ready") { const hx = x + g.u * 74, tx = x + g.a * 105, ty = hy - 168; box(x - 34, ty - 8, 68, 16, C.gold, 8, Math.abs(g.a) < .33 ? .95 : .4); seg([[hx, hy], [tx, ty]], Math.abs(g.a) > .6 ? C.red : C.ink, 8); dot(tx, ty, 13, Math.abs(g.a) > .6 ? C.red : C.cyan); man(x, hy + 34, .1 * Math.sin(g.k / 4), .8); ring(hx, hy, 15, C.ink, 4); word("Keep the tip over the gold", 195, H - 92, 15, C.dim); cue(g.ph === "ready" ? "Hold" : g.bar >= 6 ? "Pull down now" : "Balance, then pull down", g.ph === "carry"); }
      else if (g.ph === "bend") { const u = g.k / g.stiff, b = Math.sin(Math.min(1.15, u) * Math.PI) * 78 * (.4 + .6 * g.depth), P = []; for (let k = 0; k <= 14; k++) { const v = k / 14; P.push([x + Math.sin(v * Math.PI) * b, hy + 20 - v * (190 - Math.abs(b) * .5)]); } seg(P, u > .86 ? C.gold : C.cyan, 9); const e = P[14]; man(e[0], e[1] + 40, -2.4 * Math.min(1, u), .8); const q = F.clamp((g.stiff - g.k) / g.stiff, 0, 1); ring(195, H * .60, 34, C.ink, 4); ring(195, H * .60, 34 + q * 84, C.gold, 5); box(362, H * .56, 10, 120, "#1A2340", 5); box(362, H * .56, 10, 120 * g.depth, C.gold, 5); cue(g.depth < .95 && u < .7 ? "Keep pulling" : "Let go", u > .8); }
      else { const u = g.ph === "fly" ? g.k / 24 : 1; if (g.clear || g.ph === "fly") man(x + 20 - u * 60, F.lerp(hy - 170, by - 8, Math.min(1, u * 1.2)), -2.6 - u, .8); if (g.ph === "show") word(g.clear ? "Over" : "Bar down", 195, H * .64, 30, g.clear ? C.green : C.red); cue(g.t < 640 ? "Thumb down again" : "Done"); }
    },
  };
  Five.draw = (ctx, g, h, thumb) => {
    c = ctx; H = h; c.fillStyle = C.bg; c.fillRect(0, 0, 390, H); D[g.constructor.name](g); box(0, 58, 390, 4, C.line, 0); box(0, 58, 390 * Math.min(1, g.t / 900), 4, C.cyan, 0);
    const f = g.fx[g.fx.length - 1]; if (f && g.t - f.t < 42 && !(g instanceof F.High && f.text === "Up")) { c.globalAlpha = 1 - Math.max(0, g.t - f.t - 24) / 18; word(f.text, 195, g instanceof F.Sprint ? H * .30 : 172 + (g instanceof F.Jump ? H * .32 : g instanceof F.Hammer ? 6 : 0), 22, f.good >= .75 ? C.green : f.good > 0 ? C.gold : C.red); c.globalAlpha = 1; }
    if (thumb) { dot(thumb.x, thumb.y, 24, C.ink, thumb.d ? .45 : .12); ring(thumb.x, thumb.y, 24, C.ink, 3, 0, TAU, thumb.d ? 1 : .4); }
  };
}
