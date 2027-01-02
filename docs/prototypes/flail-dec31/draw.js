/**
 * Flail prototype: the picture. The floor, sprites, ribbon, fires and labels follow the signed game's own renderer
 * (src/lib/arcade/flail.renderer.ts, copied here because the app must not be touched). New here: the line a throw would take,
 * the ball's speed ring, the way home, and the whole loop left glowing behind the ball.
 */
const Draw = (() => {
  const S = FlailSim, { W, H, BALL_R, CHAIN, DRONE, ARMOUR, CHARGER, MINE, BOSS, R } = S, TAU = Math.PI * 2;
  const CYAN = [34, 214, 255], FIRE = [255, 122, 40], RED = [255, 52, 40], ASH = [196, 200, 210], AMBER = [255, 190, 92], BLACK = [6, 1, 2];
  const LIGHT = { 1: RED, 2: [255, 122, 36], 3: [255, 170, 40], 4: RED, 5: [255, 40, 46] };
  const NAME = { 1: "drone", 2: "armour", 3: "charger", 4: "mine", 5: "boss" };
  const CELLS = {
    ship: { y: 0, size: 102, per: 15, frames: 24 }, ball: { y: 204, size: 126, per: 12, frames: 24 }, hot: { y: 456, size: 126, per: 12, frames: 24 }, drone: { y: 708, size: 102, per: 15, frames: 24 },
    charger: { y: 912, size: 102, per: 15, frames: 24 }, armour: { y: 1728, size: 144, per: 10, frames: 6 }, mine: { y: 1872, size: 108, per: 14, frames: 1 }, boss: { y: 0, size: 300, per: 2, frames: 1 },
  };
  const RIMS = { ship: "#F4FDFF", ball: "#D9D3DA", hot: "#FFE7B0", drone: "#FFDCD2", charger: "#FFEDBE", armour: "#FFC890", mine: "#FFD9CC" };
  const LIFT = { ball: 0.5, armour: 0.55, mine: 0.4 };
  const clamp = S.clamp, clamp01 = (v) => clamp(v, 0, 1), span = (v, a, b) => clamp01((v - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
  const easeOut = (k) => 1 - (1 - clamp01(k)) ** 3;
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, plain = (c) => `rgb(${c.join(",")})`;
  const mix = (a, b, p) => [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p)];
  const hash = (a, b) => { let h = (Math.round(a) * 374761393 + Math.round(b) * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const images = {};
  const calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function load(urls) {
    return Promise.all(Object.entries(urls).map(([k, url]) => new Promise((done) => { const i = new Image(); i.onload = () => { images[k] = i; done(); }; i.onerror = done; i.src = url; })));
  }
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const add = (c, on) => { c.globalCompositeOperation = on ? "lighter" : "source-over"; };
  const glows = {};
  function glow(c, x, y, r, rgb, a) {
    if (a <= 0.004 || r <= 0) return;
    const key = rgb.join();
    if (!glows[key]) {
      const g = canvas(64, 64), q = g.getContext("2d"), f = q.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [at, v] of [[0, 1], [0.25, 0.62], [0.5, 0.26], [0.75, 0.07], [1, 0]]) f.addColorStop(at, rgba(rgb, v));
      q.fillStyle = f; q.fillRect(0, 0, 64, 64); glows[key] = g;
    }
    const was = c.globalAlpha;
    c.globalAlpha = was * clamp01(a); c.drawImage(glows[key], x - r, y - r, r * 2, r * 2); c.globalAlpha = was;
  }
  function ring(c, x, y, r, width, rgb, a) {
    if (a <= 0.004 || r <= 0) return;
    const was = c.globalAlpha;
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    c.strokeStyle = plain(rgb); c.globalAlpha = was * a * 0.16; c.lineWidth = width * 5; c.stroke();
    c.globalAlpha = was * a * 0.5; c.lineWidth = width * 2.2; c.stroke();
    c.globalAlpha = was * a; c.strokeStyle = plain(rgb.map((v) => Math.round(v + (255 - v) * 0.65))); c.lineWidth = width; c.stroke();
    c.globalAlpha = was;
  }
  function sparks(c, x, y, n, reach, k, seed, colours, width = 1.4, from = 0, to = TAU) {
    if (k <= 0 || k >= 1) return;
    const was = c.globalAlpha;
    c.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const a = from + (to - from) * hash(seed, i * 4), r = reach * (0.25 + 0.75 * hash(seed, i * 4 + 1)) * (1 - (1 - k) ** 2.4), l = (5 + 22 * hash(seed, i * 4 + 2)) * (1 - k * 0.75);
      c.globalAlpha = was * clamp01((1 - k) * 2); c.strokeStyle = colours[i % colours.length]; c.lineWidth = width * (0.5 + 0.8 * hash(seed, i * 4 + 3));
      c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * (r + l), y + Math.sin(a) * (r + l)); c.stroke();
    }
    c.globalAlpha = was;
  }
  function label(c, text, x, y, size, colour, a = 1) {
    if (a <= 0.01) return;
    const was = c.globalAlpha;
    c.globalAlpha = was * clamp01(a); c.font = `800 ${size}px Archivo, system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    const half = c.measureText(text).width / 2 + 8;
    x = clamp(x, half, W - half);
    c.strokeStyle = "rgba(14,4,4,0.88)"; c.lineWidth = Math.max(3, size * 0.24); c.strokeText(text, x, y); c.fillStyle = colour; c.fillText(text, x, y);
    c.globalAlpha = was;
  }

  /* ---- The floor ---- */
  function paintFloor(c, x0, y0, x1, y1) {
    c.fillStyle = "#120507"; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    const top = -26;
    if (images.sky) for (let i = Math.floor(x0 / W); i * W < x1; i++) for (let j = Math.floor((y0 - top) / 844); j * 844 + top < y1; j++) {
      c.save(); c.translate(i * W + (i & 1 ? W : 0), top + j * 844 + (j & 1 ? 844 : 0)); c.scale(i & 1 ? -1 : 1, j & 1 ? -1 : 1); c.drawImage(images.sky, 0, 0, W + 0.5, 844.5); c.restore();
    }
    c.globalCompositeOperation = "multiply"; c.fillStyle = "rgb(200,142,140)"; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.globalCompositeOperation = "source-over";
    c.fillStyle = "rgba(20,9,13,0.2)"; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.save(); c.translate(W / 2, 372); c.scale(1, 1.9);
    const f = c.createRadialGradient(0, 0, 0, 0, 0, 222);
    for (const [at, v] of [[0, 0.6], [0.55, 0.5], [0.82, 0.2], [1, 0]]) f.addColorStop(at, `rgba(15,10,15,${v})`);
    c.fillStyle = f; c.fillRect(x0 - W / 2, (y0 - 372) / 1.9, x1 - x0, (y1 - y0) / 1.9); c.restore();
    add(c, true);
    for (let i = 0; i < 90; i++) { const s = hash(87, i * 3 + 2), d = 0.7 + s * s * 1.1; c.fillStyle = rgba([255, 120, 60], 0.16 + 0.74 * s ** 3); c.fillRect(hash(87, i * 3) * W, hash(87, i * 3 + 1) * 870 - 20, d, d); }
    add(c, false);
  }
  let floor = null, floorKey = "";

  /* ---- Sprites ---- */
  let kit = null;
  function rimmed() {
    if (kit) return kit;
    const im = images.kit, made = canvas(im.naturalWidth, im.naturalHeight), c = made.getContext("2d");
    for (let i = 0; i < 8; i++) c.drawImage(im, Math.cos((i / 8) * TAU) * 4, Math.sin((i / 8) * TAU) * 4);
    for (const [name, colour] of Object.entries(RIMS)) {
      const q = CELLS[name], tall = Math.ceil(q.frames / q.per) * q.size, w = im.naturalWidth;
      c.globalCompositeOperation = "source-atop"; c.fillStyle = colour; c.fillRect(0, q.y, w, tall);
      c.globalCompositeOperation = "source-over"; c.drawImage(im, 0, q.y, w, tall, 0, q.y, w, tall);
      if (LIFT[name]) { c.globalCompositeOperation = "lighter"; c.globalAlpha = LIFT[name]; c.drawImage(im, 0, q.y, w, tall, 0, q.y, w, tall); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
    }
    return (kit = made);
  }
  function sprite(c, name, x, y, heading, r, colour) {
    const q = CELLS[name], from = name === "boss" ? images.boss : images.kit && rimmed();
    if (!from) { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); return; }
    const covers = name === "armour" ? TAU / 6 : TAU, turn = (((heading + Math.PI / 2) % covers) + covers) % covers;
    const f = q.frames === 1 ? 0 : Math.round((turn / covers) * q.frames) % q.frames, d = q.size / 3;
    c.drawImage(from, (f % q.per) * q.size, q.y + Math.floor(f / q.per) * q.size, q.size, q.size, x - d / 2, y - d / 2, d, d);
  }
  const shadow = (c, x, y, r, a = 0.8) => glow(c, x + r * 0.34, y + r * 0.5, r * 1.95, BLACK, a);
  function streak(c, x, y, dx, dy, long, wide, rgb, a) {
    const v = Math.hypot(dx, dy);
    if (v < 0.05) return;
    const ux = dx / v, uy = dy / v, f = c.createLinearGradient(x, y, x - ux * long, y - uy * long);
    f.addColorStop(0, rgba(rgb, a)); f.addColorStop(1, rgba(rgb, 0)); c.fillStyle = f;
    c.beginPath(); c.moveTo(x - uy * wide, y + ux * wide); c.lineTo(x + uy * wide, y - ux * wide); c.lineTo(x - ux * long, y - uy * long); c.closePath(); c.fill();
  }
  function boom(c, x, y, r, k, seed) {
    if (k <= 0 || k >= 1) return;
    const grow = r * (0.55 + 0.75 * easeOut(k * 1.6)), a = clamp01((1 - k) * 2.2);
    add(c, true); glow(c, x, y, r * 2.6, FIRE, 0.7 * a); add(c, false);
    if (!images.fire) return;
    const was = c.globalAlpha;
    c.save(); c.translate(x, y); c.rotate(hash(seed, 1) * TAU + k * 0.5); c.globalAlpha = was * a; c.drawImage(images.fire, 300 * (seed % 3), 0, 300, 300, -grow, -grow, grow * 2, grow * 2); c.restore();
  }

  /* ---- The chain ---- */
  function links(c, at, n, lit) {
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? (lit ? "#FFE2B0" : "#D8CFCB") : "#120809"; c.lineWidth = pass ? 1.3 : 3;
      for (let i = 0; i < n; i++) {
        const a = at((i + 0.1) / n), b = at((i + 1.05) / n);
        c.beginPath(); c.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(1.4, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.56), i % 2 ? 0.7 : 2.1, Math.atan2(b[1] - a[1], b[0] - a[0]), 0, TAU); c.stroke();
      }
    }
  }
  function chain(c, s, lit) {
    const { sx, sy, bx, by } = s, d = Math.max(1, Math.hypot(bx - sx, by - sy)), slack = Math.max(0, CHAIN - d) * 0.42, mx = (sx + bx) / 2 - ((by - sy) / d) * slack, my = (sy + by) / 2 + ((bx - sx) / d) * slack;
    links(c, (p) => [(1 - p) ** 2 * sx + 2 * p * (1 - p) * mx + p * p * bx, (1 - p) ** 2 * sy + 2 * p * (1 - p) * my + p * p * by], 15, lit);
  }

  /* ---- The ribbon and the loop ---- */
  const FIRES = [[0, 0, 0], [92, 10, 20], [232, 52, 16], [255, 148, 34], [255, 226, 130], [255, 252, 232]];
  const heat = (v) => { const at = clamp01(v) * 5, i = Math.min(4, Math.floor(at)); return mix(FIRES[i], FIRES[i + 1], at - i); };
  /** `trail`: the ball's last places, [x, y, quick 0..1, burn 0..1]. */
  function ribbon(c, trail) {
    if (trail.length < 3) return;
    let pts = trail;
    for (let n = 0; n < 3; n++) { const was = pts; pts = was.map((q, i) => (!i || i === was.length - 1 ? q : [(was[i - 1][0] + 2 * q[0] + was[i + 1][0]) / 4, (was[i - 1][1] + 2 * q[1] + was[i + 1][1]) / 4, q[2], q[3]])); }
    const way = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b, d, e] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
      for (let n = 0; n < 2; n++) {
        const t = n / 2, on = (k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t);
        way.push([on(0), on(1), lerp(b[2], d[2], t), lerp(b[3], d[3], t)]);
      }
    }
    way.push(pts[pts.length - 1]);
    // Nested sheets, a wide ember to a white core, laid with "lighten" so the pieces' round ends don't show.
    c.globalCompositeOperation = "lighten"; c.lineCap = "round";
    for (let n = 0; n < 8; n++) {
      const p = n / 7, wide = lerp(58, 10, p ** 0.75), cold = mix([44, 34, 34], [226, 216, 212], p);
      for (let i = 1; i < way.length; i++) {
        const q = way[i], f = i / (way.length - 1), quick = q[2], burn = q[3];
        if (quick <= 0.02) continue;
        const hot = heat(p * lerp(0.3, 1, f) + 0.06 * f), dim = lerp(0.4 * quick, 1, burn) * Math.min(1, f * 1.6);
        c.strokeStyle = plain(mix(cold, hot, burn).map((v) => Math.round(v * dim))); c.lineWidth = Math.max(0.6, wide * f * lerp(0.5, 1, burn));
        c.beginPath(); c.moveTo(way[i - 1][0], way[i - 1][1]); c.lineTo(q[0], q[1]); c.stroke();
      }
    }
    add(c, false);
  }
  /** The whole throw so far, out and back, as one line of embers: this is what makes it read as a boomerang. */
  function loop(c, pts, fade, hot) {
    if (pts.length < 3 || fade <= 0) return;
    add(c, true); c.lineCap = c.lineJoin = "round";
    for (const [w, a] of [[9, 0.1], [2.2, 0.42]]) {
      c.lineWidth = w; c.strokeStyle = rgba(hot ? [255, 140, 50] : [226, 200, 190], a * fade);
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    }
    add(c, false);
  }

  /* ---- The lines that say what a throw will do ---- */
  /** Dots along a path, `gap` px apart, moving the way it will go. */
  function dots(c, path, rgb, a, size, move) {
    let left = move ? (move * 1.4) % 13 : 6, far = 0, total = 0;
    for (let i = 1; i < path.length; i++) total += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    c.fillStyle = plain(rgb);
    const was = c.globalAlpha;
    for (let i = 1; i < path.length; i++) {
      const [x0, y0] = path[i - 1], [x1, y1] = path[i], d = Math.hypot(x1 - x0, y1 - y0);
      while (left <= d) {
        const k = d ? left / d : 0, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k, at = (far + left) / Math.max(1, total);
        c.globalAlpha = was * a * (1 - at * 0.45); c.beginPath(); c.arc(x, y, size * (1 - at * 0.35), 0, TAU); c.fill();
        left += 13;
      }
      left -= d; far += d;
    }
    c.globalAlpha = was;
  }
  function marks(c, s, look, rgb, a) {
    for (const e of s.foes) if (look.hits.has(e.id)) { c.strokeStyle = rgba(rgb, a); c.lineWidth = 2.2; c.beginPath(); c.arc(e.x, e.y, R[e.kind] + 4.5, 0, TAU); c.stroke(); }
  }
  /** Before letting go: the line it would take. Grey and short, amber, then white-hot: as long as it would fly, and stopping where it would stop. */
  function throwLine(c, s, look) {
    const v = S.speedOf(s);
    if (v < S.THROW_MIN) return;
    const rgb = look.hot ? [255, 246, 220] : v >= 8 ? AMBER : ASH, a = look.hot ? 0.95 : v >= 8 ? 0.7 : 0.45;
    dots(c, look.path, rgb, a, look.hot ? 3 : v >= 8 ? 2.4 : 1.8, 0);
    const end = look.path[look.path.length - 1], back = look.path[Math.max(0, look.path.length - 6)], t = Math.atan2(end[1] - back[1], end[0] - back[0]);
    c.strokeStyle = rgba(rgb, a); c.lineWidth = 2.6; c.lineCap = "round";
    c.beginPath(); c.moveTo(end[0] - Math.sin(t) * 8, end[1] + Math.cos(t) * 8); c.lineTo(end[0] + Math.sin(t) * 8, end[1] - Math.cos(t) * 8); c.stroke();
    marks(c, s, look, rgb, a);
  }
  /** The swing's speed, round the ball: it closes at full speed, then beats white. */
  function speedRing(c, s) {
    const v = S.speedOf(s), k = clamp01(v / s.lv.full);
    if (s.mode !== "chain" || v < 3) return;
    const full = k >= 1, r = BALL_R + 7, beat = full && !calm ? 0.5 + 0.5 * Math.sin(s.tick * 0.5) : 0;
    c.lineCap = "butt"; c.lineWidth = 4.6; c.strokeStyle = "rgba(14,4,4,0.7)"; c.beginPath(); c.arc(s.bx, s.by, r, 0, TAU); c.stroke();
    c.lineWidth = full ? 3.4 + beat * 1.4 : 2.8; c.strokeStyle = full ? "#FFFFFF" : v >= 8 ? "#FFC45C" : "#C4C8D2";
    c.beginPath(); c.arc(s.bx, s.by, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke();
    if (full) { add(c, true); ring(c, s.bx, s.by, r + 3 + beat * 3, 1.6, AMBER, 0.6); add(c, false); }
  }

  /* ---- Ships ---- */
  function foe(c, s, e, t) {
    const { x, y } = e, r = R[e.kind], rgb = LIGHT[e.kind], was = c.globalAlpha;
    // Still coming in, it can't hurt yet: it fades up.
    if (e.form && e.form.t < 45) c.globalAlpha = was * (0.35 + 0.65 * (e.form.t / 45));
    shadow(c, x, y, r);
    if (e.kind === MINE) {
      const close = 1 - span(Math.hypot(x - s.sx, y - s.sy), S.BLAST_SHIP + 10, S.BLAST_SHIP + 70);
      if (close > 0) { c.fillStyle = `rgba(255,60,40,${0.1 * close})`; c.strokeStyle = `rgba(255,132,104,${0.85 * close})`; c.lineWidth = 1.6; c.setLineDash([5, 6]); c.beginPath(); c.arc(x, y, S.BLAST_SHIP, 0, TAU); c.fill(); c.stroke(); c.setLineDash([]); }
    }
    add(c, true);
    glow(c, x, y, r * 2.1, rgb, e.kind === MINE ? 0.3 + 0.25 * (0.5 + 0.5 * Math.sin(t * 5 + e.id)) : 0.5);
    const v = Math.hypot(e.mx || 0, e.my || 0);
    if ((e.kind === DRONE || e.kind === CHARGER) && v > 1.4) streak(c, x, y, e.mx, e.my, e.kind === CHARGER ? 90 : 42, r * 0.4, rgb, 0.85);
    if (e.kind === CHARGER) {
      const at = e.clock % S.CHARGE.cycle;
      if (at > S.CHARGE.aim && at < S.CHARGE.go) {
        const held = at >= S.CHARGE.lock;
        c.strokeStyle = held ? "rgba(255,226,150,0.98)" : "rgba(255,190,80,0.7)"; c.lineWidth = held ? 2.6 : 1.2;
        if (!held) { c.setLineDash([8, 7]); c.lineDashOffset = -s.tick; }
        c.beginPath(); c.moveTo(x + e.fx * r, y + e.fy * r); c.lineTo(x + e.fx * 560, y + e.fy * 560); c.stroke(); c.setLineDash([]);
      }
    }
    add(c, false);
    const heading = e.kind === ARMOUR ? t * 0.5 + e.id : e.kind === MINE || e.kind === BOSS ? 0 : e.kind === CHARGER && e.clock % S.CHARGE.cycle > S.CHARGE.aim ? Math.atan2(e.fy, e.fx) : Math.atan2(s.sy - y, s.sx - x);
    sprite(c, NAME[e.kind], x, y, heading, r, plain(rgb));
    if (e.kind === BOSS) {
      for (let i = 0; i < s.lv.bossHp; i++) {
        const at = -Math.PI / 2 + (i - (s.lv.bossHp - 1) / 2) * 0.3;
        c.fillStyle = i < e.hp ? "#FFE08A" : "rgba(70,16,20,0.9)"; c.strokeStyle = "rgba(20,4,6,0.95)"; c.lineWidth = 1.4;
        c.beginPath(); c.arc(x + Math.cos(at) * 22, y + Math.sin(at) * 22 + 22, 3.4, 0, TAU); c.fill(); c.stroke();
      }
      if (e.hit > 0) { add(c, true); glow(c, x, y, r * 1.5, [255, 255, 255], 0.7 * (e.hit / 24)); add(c, false); }
    }
    c.globalAlpha = was;
  }

  /* ---- What has just happened ---- */
  function moments(c, s) {
    s.events.forEach((e, i) => {
      const age = s.tick - e.t, { x, y } = e;
      if (e.k === "kill" && age < 34) {
        const big = e.n === BOSS ? 90 : e.n === ARMOUR ? 40 : e.n === MINE ? 46 : 28;
        if (age < 3 && !calm) { add(c, true); glow(c, x, y, big * 2.4, [255, 250, 236], 1); ring(c, x, y, big * 0.7 + age * 7, 3, [255, 236, 200], 1); add(c, false); }
        boom(c, x, y, big, (age + 1) / 35, e.t + i);
        const a = Math.atan2(e.vy, e.vx);
        add(c, true); sparks(c, x, y, 14, big * 2.6, (age + 1) / 30, e.t + i * 7, ["#FFD27A", "#FFF0D0", plain(LIGHT[e.n] || RED)], 1.6, a - 1.5, a + 1.5); add(c, false);
      } else if (e.k === "blast" && age < 24) { add(c, true); glow(c, x, y, S.BLAST * 1.1, FIRE, 0.65 * (1 - age / 24)); ring(c, x, y, S.BLAST * easeOut((age + 1) / 14), 3.4, FIRE, 1 - age / 24); add(c, false); }
      else if (e.k === "clang" && age < 16) { add(c, true); glow(c, x, y, 34, ASH, 0.8 * (1 - age / 16)); sparks(c, x, y, 12, 52, (age + 1) / 17, e.t + i, ["#E8E4E2", "#FFFFFF"], 1.5); add(c, false); }
      else if (e.k === "bossHit" && age < 26) { add(c, true); ring(c, x, y, 20 + easeOut(age / 26) * 70, 2.2, AMBER, 1 - age / 26); sparks(c, x, y, 26, 120, (age + 1) / 27, e.t, ["#FFD0A0", "#FFF2D8"], 1.8); add(c, false); }
      else if (e.k === "hurt" && age < 34) { add(c, true); ring(c, x, y, 16 + easeOut(age / 34) * 56, 2.4, CYAN, 1 - age / 34); sparks(c, x, y, 20, 90, (age + 1) / 35, e.t, ["#BFF2FF", "#22D6FF"], 1.6); add(c, false); }
      else if (e.k === "throw" && age < 20) {
        // The chain lets go: a flash where the ball was, and the way it went.
        const a = Math.atan2(e.vy, e.vx), rgb = e.n === 3 ? AMBER : ASH;
        add(c, true); ring(c, x, y, 14 + easeOut(age / 20) * (e.n === 3 ? 64 : 30), 2.4, rgb, 1 - age / 20); sparks(c, x, y, e.n * 7, 40 + e.n * 22, (age + 1) / 21, e.t, ["#FFF0D0", "#FFC26A"], 1.6, a + 2.5, a + 3.8); add(c, false);
      } else if (e.k === "call" && age < 18) { add(c, true); ring(c, x, y, 44 - age * 1.4, 2.2, CYAN, 1 - age / 18); add(c, false); }
      else if (e.k === "catch" && age < 20) { add(c, true); glow(c, s.sx, s.sy, 70, CYAN, 0.7 * (1 - age / 20)); ring(c, s.sx, s.sy, 18 + easeOut(age / 20) * 30, 2.2, CYAN, 1 - age / 20); add(c, false); }
    });
  }
  const latest = (s, k, within) => { for (let i = s.events.length - 1; i >= 0; i--) if (s.events[i].k === k) return s.tick - s.events[i].t < within ? s.events[i] : null; return null; };
  const TOOK = { 1: "Rammed", 2: "Rammed", 3: "Charger", 4: "Mine blast", 5: "The boss" };
  function words(c, s) {
    const wave = latest(s, "wave", 80), clear = latest(s, "clear", 90), hurt = latest(s, "hurt", 60), got = latest(s, "catch", 55);
    // The arena's own words keep off the ship.
    const top = s.sy < 210 ? 330 : 92;
    if (wave) { const age = s.tick - wave.t, last = wave.n === S.WAVES; label(c, last ? "The boss" : `Wave ${wave.n}`, W / 2, top, 22, last ? "#FFB08A" : "#FFE2CC", Math.min(1, age / 8, (80 - age) / 18)); }
    if (clear && clear.n) { const age = s.tick - clear.t; label(c, `Wave cleared, speed +${clear.n}`, W / 2, top + 26, 15, "#FFE9CC", Math.min(1, age / 8, (90 - age) / 18)); }
    const slow = latest(s, "slow", 45);
    if (slow && s.mode === "chain" && s.throws < 6) label(c, "Too slow to throw", s.sx, s.sy - 44, 15, "#E8E4E2", (45 - s.tick + slow.t) / 14);
    const under = s.sy < H - 110 ? 44 : -44;
    if (hurt) label(c, TOOK[hurt.n], s.sx, s.sy - under, 16, "#C8F4FF", (60 - s.tick + hurt.t) / 16);
    if (s.mode !== "chain" && s.cut > 0) {
      // The count rides with the ball and grows.
      const kill = latest(s, "kill", 10), pop = kill && !calm ? 1 - (s.tick - kill.t) / 10 : 0;
      label(c, `${s.cut}`, s.bx, s.by - 38 < 60 ? s.by + 40 : s.by - 38, Math.min(34, 17 + s.cut * 2) + pop * 9, s.cut >= S.CUT ? "#FFD27A" : "#FFFFFF");
    } else if (got && got.n >= 2) {
      const age = s.tick - got.t, a = Math.min(1, (55 - age) / 14), big = got.n >= S.CUT;
      label(c, big ? `Big cut, ${got.n}` : `Cut ${got.n}`, s.sx, s.sy + under, big ? 22 : 16, big ? "#FFD27A" : "#FFE9CC", a);
    }
  }
  function hud(c, s, w) {
    const g = c.createLinearGradient(0, 0, 0, 58);
    g.addColorStop(0, "rgba(14,4,2,0.72)"); g.addColorStop(0.5, "rgba(14,4,2,0.5)"); g.addColorStop(1, "rgba(14,4,2,0)"); c.fillStyle = g; c.fillRect(0, 0, w, 58);
    for (let i = 0; i < s.lv.shields; i++) {
      const x = 18 + i * 19, y = 20, on = i < s.shields;
      c.beginPath(); c.moveTo(x, y - 7.5); c.quadraticCurveTo(x + 4, y - 5.5, x + 6.5, y - 5.5); c.quadraticCurveTo(x + 7, y + 3.5, x, y + 8); c.quadraticCurveTo(x - 7, y + 3.5, x - 6.5, y - 5.5); c.quadraticCurveTo(x - 4, y - 5.5, x, y - 7.5);
      c.fillStyle = on ? "#22D6FF" : "rgba(90,52,52,0.4)"; c.fill(); c.strokeStyle = on ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.28)"; c.lineWidth = 1; c.stroke();
    }
    const row = (y, n, max, rgb) => { for (let i = 0; i < max; i++) { const x = w - 14 - (max - 1 - i) * 12, on = i < n; if (on) { add(c, true); glow(c, x, y, 10, rgb, 0.6); add(c, false); } c.fillStyle = on ? plain(rgb) : "rgba(214,186,170,0.34)"; c.beginPath(); c.arc(x, y, 3.4, 0, TAU); c.fill(); } };
    row(20, s.ended === 1 ? S.WAVES : Math.max(0, s.wave), S.WAVES, [255, 96, 72]);
    row(34, Math.min(S.CUTS, s.cuts), S.CUTS, [255, 200, 96]);
  }

  /** The picture. `view`: { trail, path, fade, pathHot, heading, t, demo, hint }, kept by the page. */
  function frame(c, s, w, h, ratio, view) {
    const key = `${w}x${h}x${ratio}x${images.sky ? 1 : 0}`, k = Math.min(w / W, h / H), ox = (w - W * k) / 2, oy = view.demo ? 0 : (h - H * k) / 2;
    if (key !== floorKey) { floor = canvas(w * ratio, h * ratio); const g = floor.getContext("2d"), q = w / W; g.scale(ratio * q, ratio * q); paintFloor(g, 0, 0, W, h / q); floorKey = key; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.drawImage(floor, 0, 0);
    c.setTransform(ratio * k, 0, 0, ratio * k, ox * ratio, oy * ratio);
    c.save();
    const t = view.t;
    if (!calm && !s.ended) {
      const hit = latest(s, "kill", 8), bad = latest(s, "hurt", 12) || latest(s, "blast", 12) || latest(s, "bossHit", 12);
      if (bad) { const q = (1 - (s.tick - bad.t) / 12) * 5; c.translate((hash(s.tick, 1) - 0.5) * q * 2, (hash(s.tick, 2) - 0.5) * q * 2); }
      else if (hit) { const v = Math.max(1, Math.hypot(hit.vx, hit.vy)), q = 3.4 * (1 - (s.tick - hit.t) / 8) ** 2; c.translate((hit.vx / v) * q, (hit.vy / v) * q); }
    }
    add(c, true);
    for (let i = 0; i < 26 && !calm; i++) { const life = (t * (0.05 + 0.07 * hash(61, i)) + hash(62, i)) % 1, d = 1 + 1.5 * hash(64, i); c.fillStyle = rgba(i % 3 ? [255, 96, 40] : [255, 186, 90], 0.6 * Math.sin(life * Math.PI)); c.fillRect(hash(63, i) * W + Math.sin(t * 0.7 + i * 2.1) * 9, H * (1.02 - life * 1.08), d, d); }
    add(c, false);
    if (ox > 3 || oy > 3) { c.strokeStyle = "rgba(255,214,190,0.22)"; c.lineWidth = 1.4; c.setLineDash([3, 9]); c.strokeRect(0, 0, W, H); c.setLineDash([]); }
    loop(c, view.path, view.fade, view.pathHot);
    ribbon(c, view.trail);
    const away = s.mode !== "chain", hot = away ? s.hot : S.speedOf(s) >= s.lv.full;
    let home = null;
    if (!s.ended && away && (s.mode === "home" || S.speedOf(s) < 9)) home = S.lookHome(s, s.sx, s.sy);
    // The way home: where the ball would come from here. It bends as the ship moves.
    if (home) dots(c, home.path, CYAN, s.mode === "home" ? 0.9 : 0.6, 2.3, s.tick);
    for (const e of s.foes) foe(c, s, e, t);
    if (home) marks(c, s, home, [120, 232, 255], 0.95);
    if (!s.ended && !away && s.thumb && view.aim) throwLine(c, s, view.aim);
    moments(c, s);
    // The ship.
    const gone = s.ended === 2;
    if (!gone) {
      const was = c.globalAlpha, v = Math.hypot(s.svx, s.svy), hx = Math.cos(view.heading), hy = Math.sin(view.heading);
      shadow(c, s.sx, s.sy, 13);
      if (away) links(c, (p) => [s.sx - hx * (9 + p * 20) + Math.sin(t * 9 + p * 4) * p * 3 * -hy, s.sy - hy * (9 + p * 20) + Math.sin(t * 9 + p * 4) * p * 3 * hx], 4, false);
      else chain(c, s, hot);
      add(c, true); glow(c, s.sx, s.sy, 50, [40, 160, 255], away ? 0.4 : 0.7); if (v > 0.6) streak(c, s.sx - hx * 8, s.sy - hy * 8, hx, hy, 14 + v * 3, 5, CYAN, 0.9); add(c, false);
      if (!calm && s.inv > 0 && !view.demo && Math.floor(s.inv / 5) % 2) c.globalAlpha = was * 0.35;
      sprite(c, "ship", s.sx, s.sy, view.heading, 13, "#EEF2FF");
      c.globalAlpha = was;
    }
    // The ball.
    shadow(c, s.bx, s.by, BALL_R, 0.9);
    if (hot) { add(c, true); glow(c, s.bx, s.by, BALL_R * 3, FIRE, 0.75); add(c, false); }
    sprite(c, hot ? "hot" : "ball", s.bx, s.by, away ? t * 11 * s.spin : Math.atan2(s.by - s.sy, s.bx - s.sx), BALL_R, "#57504F");
    if (!s.ended) speedRing(c, s);
    if (!view.demo) words(c, s);
    if (view.hint && !s.ended) label(c, view.hint, W / 2, H - 46, 17, "#FFE6CC", 1);
    c.restore();
    if (gone || s.ended === 1) { const k2 = clamp01(view.endAge / 60), x = gone ? s.sx : clamp(s.bx, 110, W - 110), y = gone ? s.sy : clamp(s.by, 170, H - 200); add(c, true); ring(c, x, y, (gone ? 92 : 240) * easeOut(k2), 3, gone ? CYAN : AMBER, 1 - k2 * 0.6); sparks(c, x, y, 60, gone ? 190 : 300, 0.01 + k2 * 0.7, 21, ["#FFD0A0", "#FFFFFF", "#FF9A4A"], 1.9); add(c, false); boom(c, x, y, gone ? 50 : 84, Math.min(0.95, 0.02 + k2 * 0.9), 9); }
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    const sore = latest(s, "hurt", 24);
    if (sore && !view.demo) { add(c, true); const a = 0.8 * (1 - (s.tick - sore.t) / 24); glow(c, 0, h / 2, h * 0.32, RED, a); glow(c, w, h / 2, h * 0.32, RED, a); glow(c, w / 2, 0, w * 0.6, RED, a); glow(c, w / 2, h, w * 0.6, RED, a); add(c, false); }
    if (!view.demo) hud(c, s, w);
    return { k, ox, oy };
  }
  return { load, frame, calm };
})();
