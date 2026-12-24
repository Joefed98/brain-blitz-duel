// Join the Storm: dodge the storm; the moment it hits you, you become part of it.
import * as K from "../kit.js";
const { css, rgba, col, nm, disc, at, mid, add, canvas, glow, radial, path, circle, jag, rand, SIX } = K;
const game = { name: "Join the Storm", motif: "storm", get colour() { return css("--category-arcade"); } };
const W = 1920, H = 968;

function cloud(g, y, lit) {
  g.fillStyle = K.linear(g, 0, 0, 0, y + 70, [[0, "#1A2244"], [0.7, "#1E284F"], [1, "rgba(30,40,79,0)"]]); g.fillRect(0, 0, W, y + 70);
  const r = rand(77);
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 30; i++) {
    const x = i * 68 - 30 + r() * 60, cy = y + 34 - layer * 40 + r() * 22, s = 70 + r() * 60, c = ["#232E5A", "#2B3868", "#33437A"][layer];
    const f = g.createRadialGradient(x, cy - s * 0.35, 2, x, cy, s);
    f.addColorStop(0, rgba(K.mix(c, lit ? "#8E4468" : "#5267A8", 0.45), 0.9)); f.addColorStop(0.6, rgba(c, 0.62)); f.addColorStop(1, rgba(c, 0));
    g.fillStyle = f; circle(g, x, cy, s); g.fill();
  }
}
/** Everything in the arena, in its own 1920 x 968 units. */
export function world(g, s, { clouds = true } = {}) {
  g.fillStyle = css("--pg-night"); g.fillRect(-2000, -200, 6000, 1600);
  radial(g, 420, 640, 760, [[0, rgba(css("--pg-haze"), 0.75)], [1, rgba(css("--pg-haze"), 0)]]);
  radial(g, 1500, 400, 700, [[0, rgba("#14305C", 0.8)], [1, rgba("#14305C", 0)]]);
  const r = rand(5);
  g.lineWidth = 1.6;
  for (let i = 0; i < 170; i++) { const x = r() * W, y = 120 + r() * H, l = 16 + r() * 30; g.strokeStyle = rgba("#7FB9D8", 0.05 + r() * 0.12); path(g, [[x, y], [x - l * 0.22, y + l]]); g.stroke(); }
  g.strokeStyle = rgba("#4F7BA8", 0.13); g.lineWidth = 2;
  for (const [x, y, w] of [[380, 700, 300], [1060, 500, 380], [1580, 790, 280]]) for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(x, y, w * k * 0.32, w * k * 0.15, 0.1, 0, 7); g.stroke(); }
  // Splashes under the arena's edge
  const D = css("--pg-danger"), hot = css("--pg-danger-hot");
  for (const h of s.haz ?? []) {
    if (h.k === "lane") {
      const [x1, y1, x2, y2] = h.p, len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, w = (h.w ?? 104) / 2;
      const q = [[x1 - uy * w, y1 + ux * w], [x2 - uy * w, y2 + ux * w], [x2 + uy * w, y2 - ux * w], [x1 + uy * w, y1 - ux * w]];
      if (h.live) {
        glow(g, D, 60, () => { g.fillStyle = rgba(D, 0.78); path(g, q, true); g.fill(); });
        glow(g, hot, 24, () => { g.strokeStyle = "#FFFFFF"; for (const [sd, a, lw] of [[3, 26, 7], [9, 36, 4], [15, 40, 3]]) { g.lineWidth = lw; path(g, jag(x1, y1, x2, y2, sd, a, 40)); g.stroke(); } });
        for (let i = 1; i < 6; i++) { const t = i / 6, bx = x1 + (x2 - x1) * t, by = y1 + (y2 - y1) * t, sg = i % 2 ? 1 : -1; glow(g, D, 18, () => { g.strokeStyle = hot; g.lineWidth = 2.5; path(g, jag(bx, by, bx - uy * 110 * sg + ux * 40, by + ux * 110 * sg + uy * 40, i + 40, 12, 22)); g.stroke(); }); }
      } else {
        g.fillStyle = rgba(D, 0.17); path(g, q, true); g.fill();
        g.setLineDash([26, 20]); g.lineWidth = 5; g.strokeStyle = D; path(g, [q[0], q[1]]); g.stroke(); path(g, [q[3], q[2]]); g.stroke(); g.setLineDash([]);
        g.lineWidth = 6; g.strokeStyle = rgba(D, 0.75);
        for (let d = 70; d < len - 40; d += 120) { const cx = x1 + ux * d, cy = y1 + uy * d; path(g, [[cx - ux * 14 - uy * 22, cy - uy * 14 + ux * 22], [cx + ux * 10, cy + uy * 10], [cx - ux * 14 + uy * 22, cy - uy * 14 - ux * 22]]); g.stroke(); }
      }
    }
    if (h.k === "ring") {
      const a0 = h.gap - 0.42, a1 = h.gap + 0.42;
      if (!h.live) { g.fillStyle = rgba(D, 0.09); circle(g, h.x, h.y, h.r); g.fill(); }
      glow(g, D, h.live ? 44 : 10, () => { g.strokeStyle = h.live ? D : rgba(D, 0.85); g.lineWidth = h.live ? 26 : 7; if (!h.live) g.setLineDash([28, 18]); g.beginPath(); g.arc(h.x, h.y, h.r, a1, a0 + Math.PI * 2); g.stroke(); g.setLineDash([]); });
      if (h.live) glow(g, "#fff", 12, () => { g.strokeStyle = "#fff"; g.lineWidth = 5; const n = 52, q = rand(8); g.beginPath(); for (let i = 0; i <= n; i++) { const a = a1 + ((Math.PI * 2 - 0.84) * i) / n, rr = h.r + (q() - 0.5) * 24; g[i ? "lineTo" : "moveTo"](h.x + Math.cos(a) * rr, h.y + Math.sin(a) * rr); } g.stroke(); });
      if (!h.live) { g.strokeStyle = rgba(D, 0.6); g.lineWidth = 5; for (let a = a1 + 0.35; a < a0 + 6.1; a += 0.62) { const c = Math.cos(a), sn = Math.sin(a), q = h.r - 40; path(g, [[h.x + c * (q + 14) - sn * 14, h.y + sn * (q + 14) + c * 14], [h.x + c * q, h.y + sn * q], [h.x + c * (q + 14) + sn * 14, h.y + sn * (q + 14) - c * 14]]); g.stroke(); } }
    }
    if (h.k === "bolt") {
      if (h.live) {
        radial(g, h.x, h.y, h.r * 2.6, [[0, rgba("#FFFFFF", 1)], [0.2, rgba(hot, 0.95)], [0.45, rgba(D, 0.7)], [1, rgba(D, 0)]]);
        for (let i = 0; i < 9; i++) glow(g, D, 14, () => { const a = i * 0.7 + 0.2; g.strokeStyle = hot; g.lineWidth = 4; path(g, jag(h.x, h.y, h.x + Math.cos(a) * h.r * 2.3, h.y + Math.sin(a) * h.r * 1.9, i + 3, 14, 26)); g.stroke(); });
        glow(g, D, 50, () => { g.strokeStyle = "#fff"; g.lineWidth = 9; path(g, jag(h.x + 60, 60, h.x, h.y, 21, 34, 60)); g.stroke(); });
      } else {
        g.fillStyle = rgba(D, 0.18); circle(g, h.x, h.y, h.r); g.fill(); g.strokeStyle = D; g.lineWidth = 6; g.setLineDash([22, 14]); circle(g, h.x, h.y, h.r); g.stroke(); g.setLineDash([]);
        g.lineWidth = 5; circle(g, h.x, h.y, h.r * 0.45); g.stroke();
      }
    }
    // Whose strike it is: a thread in their colour from their seat in the clouds
    if (h.by && h.from) { g.strokeStyle = rgba(col(h.by), 0.95); g.lineWidth = 5; g.setLineDash([4, 14]); const to = h.k === "lane" ? [h.p[0], h.p[1]] : [h.x, h.y - h.r]; path(g, [h.from, to]); g.stroke(); g.setLineDash([]); }
  }
  for (const [x, y] of s.cells ?? []) glow(g, css("--jz-gold"), 26, () => {
    g.strokeStyle = css("--jz-gold"); g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.52; g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * 25, y + Math.sin(a) * 25); } g.closePath(); g.stroke();
    g.fillStyle = css("--jz-glow"); circle(g, x, y, 9); g.fill();
  });
  for (const [id, x, y, dx = 0, dy = 0] of s.run ?? []) {
    const c = col(id);
    if (dx || dy) for (let i = 14; i > 0; i--) { g.fillStyle = rgba(c, 0.05 + (14 - i) * 0.035); circle(g, x - (dx * i) / 14, y - (dy * i) / 14, 26 - i * 1.4); g.fill(); }
    glow(g, c, 34, () => { g.fillStyle = c; circle(g, x, y, 25); g.fill(); });
    g.strokeStyle = "#fff"; g.lineWidth = 3; circle(g, x, y, 25); g.stroke();
    if (id === s.you) { g.strokeStyle = css("--jz-gold"); g.lineWidth = 6; circle(g, x, y, 38); g.stroke(); }
  }
  if (clouds) cloud(g, 62, (s.haz ?? []).some((h) => h.live));
}
const seatX = (n, i) => 960 + (i - (n - 1) / 2) * Math.min(230, 1500 / n);

const S = {
  s1: { run: [["sam", 480, 560], ["priya", 740, 400], ["ali", 960, 590], ["kit", 1180, 400], ["jo", 1440, 560], ["maya", 960, 330]], clock: [40, 40], sub: "Front 1 of 3", title: ["Stay out of the storm", "If it hits you, you join it."] },
  s2: { run: [["sam", 470, 660, 90, -30], ["priya", 690, 430, -70, 20], ["ali", 960, 730, 60, 40], ["kit", 1290, 430, 70, -40], ["jo", 1440, 700, 40, 70], ["maya", 1010, 330, -60, -20]], haz: [{ k: "lane", p: [860, 130, 860, 980] }], cells: [[620, 760], [1220, 620], [1640, 380]], clock: [32, 40], sub: "Front 1 of 3", cap: "The first strike is the sky’s own. Move." },
  s3: { run: [["sam", 640, 600, 80, 60], ["priya", 300, 520, -90, 10], ["ali", 1010, 650, 80, 60], ["kit", 1290, 480, 40, -60], ["maya", 1680, 580, 90, 20]], haz: [{ k: "lane", p: [130, 800, 1790, 800], live: true }], hit: ["jo", 1440, 800], storm: ["jo"], cells: [[1180, 600], [420, 660]], clock: [24, 40], sub: "Front 1 of 3", pop: "Jo joins the storm" },
  mid: { you: "sam", run: [["sam", 700, 640, 110, 50], ["priya", 420, 430, -70, 40], ["kit", 1240, 560, 90, -50], ["maya", 1590, 720, 60, 80]], storm: ["jo", "ali"], haz: [{ k: "lane", p: [560, 190, 1010, 980], by: "jo", from: [845, 96] }, { k: "ring", x: 1330, y: 580, r: 250, gap: 2.5, by: "ali", from: [1075, 96] }, { k: "bolt", x: 330, y: 760, r: 84, live: true }], cells: [[930, 420], [1700, 400]], clock: [17, 40], sub: "Front 2 of 3", cap: "Four still standing. Two in the storm." },
  s5: { run: [["priya", 330, 560, -80, 20], ["kit", 1500, 500, 110, -40], ["maya", 1640, 730, 40, 70]], storm: ["jo", "ali", "sam"], haz: [{ k: "lane", p: [600, 130, 960, 980], live: true, by: "jo", from: [730, 96] }], hit: ["sam", 828, 670], cells: [[1180, 640], [1760, 420]], clock: [15, 40], sub: "Front 2 of 3", pop: "Jo got Sam" },
  s6: { run: [["priya", 560, 660, 60, 90], ["maya", 1380, 420, 90, -40]], storm: ["jo", "ali", "sam", "kit"], haz: [{ k: "lane", p: [120, 480, 1800, 700], by: "sam", from: [1075, 96] }, { k: "ring", x: 1370, y: 500, r: 220, gap: 5.4, by: "kit", from: [1305, 96] }], cells: [[960, 800]], clock: [9, 40], sub: "Front 2 of 3", cap: "Two left, four after them." },
  moment: { run: [["priya", 1130, 540, 140, -40]], storm: ["jo", "ali", "sam", "kit", "maya"], haz: [{ k: "lane", p: [610, 150, 760, 830], live: true, by: "jo", from: [500, 96] }, { k: "ring", x: 1060, y: 540, r: 265, gap: 0.15, by: "ali", from: [730, 96] }, { k: "lane", p: [1880, 250, 1440, 820], by: "kit", from: [1190, 96] }, { k: "bolt", x: 950, y: 690, r: 84, by: "sam", from: [960, 96] }], clock: [3, 40], sub: "Front 3 of 3", shout: "Everyone against Priya" },
  s8: { run: [["priya", 960, 520]], storm: ["jo", "ali", "sam", "kit", "maya"], clock: null, sub: "Front 3 of 3", win: "priya", title: ["Priya outlasts the storm", "Five of you tried. The sky clears."] },
  twelve: { run: [["theo", 380, 700, 80, 40], ["zara", 720, 420, 60, -70], ["noor", 1180, 760, 100, 20], ["priya", 1500, 480, 80, -60], ["leo", 940, 610, -90, 40]], storm: ["jo", "ali", "sam", "kit", "maya", "finn", "ivy"], haz: [{ k: "lane", p: [470, 170, 640, 980], by: "ali", from: [558, 96] }, { k: "ring", x: 1180, y: 680, r: 230, gap: 3.6, by: "finn", from: [1385, 96] }, { k: "bolt", x: 1630, y: 720, r: 92, by: "ivy", from: [1602, 96] }, { k: "lane", p: [1100, 160, 1840, 400], live: true }], cells: [[250, 420], [830, 830]], clock: [14, 40], sub: "Front 2 of 3, 12 players", cap: "Seven in the storm. Five to go." },
};

function tv(root, id) {
  const s = S[id], g = canvas(root, W, H, 0, 112);
  world(g, s);
  add(root, K.tvHead({ game, sub: s.sub, clock: s.clock }));
  (s.storm ?? []).forEach((p, i, a) => add(root, mid(seatX(a.length, i), 178, `${disc(p, 76)}<span class="tag" style="left:50%;top:80px">${nm(p)}</span>`)));
  if (!s.storm) add(root, mid(960, 178, `<span class="pill" style="font-size:30px;padding:8px 26px">Nobody in the storm yet</span>`));
  for (const [p, x, y] of s.run) add(root, at(x, 112 + y + 40, "") + `<span class="tag" style="left:${x}px;top:${112 + y + (id === "s8" ? 46 : 36)}px">${nm(p)}</span>`);
  if (s.hit) {
    const [p, x, y] = s.hit, e = canvas(root, W, H, 0, 112); radial(e, x, y, 210, [[0, "rgba(255,255,255,1)"], [0.22, rgba(col(p), 0.95)], [1, rgba(col(p), 0)]]);
    const q = rand(4); for (let i = 0; i < 26; i++) { const a = q() * 7, d = 90 + q() * 150; e.strokeStyle = rgba(col(p), 0.9); e.lineWidth = 6; path(e, [[x + Math.cos(a) * d, y + Math.sin(a) * d], [x + Math.cos(a) * (d + 34), y + Math.sin(a) * (d + 34)]]); e.stroke(); }
    add(root, mid(x, y + 112, disc(p, 74)));
  }
  if (s.pop) add(root, K.shout(s.pop, 300, 104));
  if (s.title) add(root, K.shout(s.title[0], id === "s8" ? 380 : 812, 92, s.title[1]));
  if (s.shout) add(root, K.shout(s.shout, 962, 88));
  if (s.cap) add(root, K.caption(s.cap));
  if (id === "s8") add(root, K.tvScores([["priya", 178], ["maya", 153], ["kit", 146], ["sam", 131], ["ali", 117], ["jo", 104]]));
}

/* ---- phones ---- */
const bg = (root, w, h) => { const g = canvas(root, w, h); g.fillStyle = css("--pg-night"); g.fillRect(0, 0, w, h); radial(g, w * 0.2, h * 0.6, h * 0.7, [[0, rgba(css("--pg-haze"), 0.8)], [1, rgba(css("--pg-haze"), 0)]], [0, 0, w, h]); return g; };
/** TV Party, still standing: the whole screen is a thumb pad, and its edge glows on the side the danger comes from. */
function pad(root, w, h, { danger = "left", line, score, left = 0.42, alive = "4 of 6 left" }) {
  const g = bg(root, w, h), D = css("--pg-danger"), top = 52, cx = w / 2, cy = top + (h - top) * 0.52, R = Math.min(w * 0.36, 150);
  const e = { left: [0, top, 90, top], right: [w, top, w - 90, top], down: [0, h, 0, h - 90], up: [0, top, 0, top + 90] }[danger];
  if (e) { g.fillStyle = K.linear(g, ...e, [[0, rgba(D, 0.75)], [1, rgba(D, 0)]]); g.fillRect(0, top, w, h - top); }
  g.strokeStyle = rgba("#B5C6DD", 0.22); g.lineWidth = 2; circle(g, cx, cy, R); g.stroke(); g.strokeStyle = rgba("#B5C6DD", 0.1); circle(g, cx, cy, R * 0.55); g.stroke();
  const c = col("sam"), tx = cx + R * 0.62, ty = cy + R * 0.28;
  for (let i = 0; i < 16; i++) { g.fillStyle = rgba(c, 0.02 + i * 0.012); circle(g, cx + ((tx - cx) * i) / 16, cy + ((ty - cy) * i) / 16, 34); g.fill(); }
  glow(g, c, 26, () => { g.fillStyle = c; circle(g, tx, ty, 40); g.fill(); }); g.strokeStyle = css("--jz-gold"); g.lineWidth = 4; circle(g, tx, ty, 48); g.stroke();
  add(root, K.phHead({ game, left, line, score }));
  add(root, `<div class="abs" style="top:${top + 18}px;left:0;right:0;text-align:center"><div class="wide" style="font-size:24px;line-height:30px">Still standing</div><div class="t2" style="font-size:15px;margin-top:2px">${alive}</div></div>`);
  add(root, `<div class="abs t2" style="bottom:${h > 700 ? 74 : 62}px;left:0;right:0;text-align:center;font-size:15px">Drag anywhere to move</div>${K.eyes()}`);
}
/** A window on the arena at full height that follows you. */
function windowOn(root, s, { x, w, h, y, focus }) {
  const g = canvas(root, w, h, 0, y), k = h / H, ox = Math.max(0, Math.min(W * k - w, focus * k - w / 2));
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.translate(-ox, 0); g.scale(k, k); world(g, s, { clouds: false }); g.restore();
  return { k, ox, x: (v) => v * k - ox, y: (v) => y + v * k };
}
function online(root, w, h) {
  const s = { ...S.mid }, top = 52, v = windowOn(root, s, { w, h: h - top, y: top, focus: 760 });
  add(root, K.phHead({ game, left: 0.42, line: "Front 2 of 3", score: 95 }));
  for (const [p, x, y] of s.run) if (p !== "sam" && v.x(x) > 20 && v.x(x) < w - 20) add(root, `<span class="tag" style="font-size:13px;line-height:18px;padding:0 6px;left:${v.x(x)}px;top:${v.y(y + 38)}px">${nm(p)}</span>`);
  add(root, at(12, top + 12, `<span class="chip">4 standing</span>`) + `<div class="abs" style="right:12px;top:${top + 12}px;display:flex;gap:6px;align-items:center"><span class="chip" style="padding:0 6px 0 12px">Storm ${disc("jo", 22)}${disc("ali", 22)}</span></div>`);
  // Players off the side of the window
  add(root, `<div class="abs" style="right:8px;top:${v.y(600)}px;display:flex;align-items:center;gap:4px">${disc("kit", 26)}<svg width="10" height="16" viewBox="0 0 10 16"><path d="M1 1l8 7-8 7z" fill="${col("kit")}"/></svg></div>`);
  add(root, `<div class="abs" style="right:8px;top:${v.y(760)}px;display:flex;align-items:center;gap:4px">${disc("maya", 26)}<svg width="10" height="16" viewBox="0 0 10 16"><path d="M1 1l8 7-8 7z" fill="${col("maya")}"/></svg></div>`);
  const g = canvas(root, w, h); g.strokeStyle = rgba("#EEF2FF", 0.3); g.lineWidth = 2; circle(g, w * 0.5, h - 86, 46); g.stroke(); g.fillStyle = rgba("#EEF2FF", 0.3); circle(g, w * 0.5 + 24, h - 76, 20); g.fill();
}
/** In the storm: the arena small, three strikes, drag to lay one. */
function maker(root, w, h, { s = S.mid, who = "jo", hits = 1, line = "You’re in the storm", score = 56, charge = 0.72, left = 0.42 } = {}) {
  const g = bg(root, w, h), tall = h > 700; g.fillStyle = rgba("#1C2547", 0.75); g.fillRect(0, 0, w, h);
  const top = 52, k = w / W, mh = Math.round(H * k), my = top + (tall ? 108 : 78);
  const m = canvas(root, w, mh, 0, my); m.scale(k, k); world(m, { ...s, cells: [], you: undefined }, { clouds: false });
  const edge = canvas(root, w, h); edge.strokeStyle = css("--jz-line"); edge.lineWidth = 2; path(edge, [[0, my], [w, my]]); edge.stroke(); path(edge, [[0, my + mh], [w, my + mh]]); edge.stroke();
  for (const [p, x, y] of s.run) add(root, mid(x * k, my + y * k, disc(p, 26)));
  const lane = s.haz.find((q) => q.by === who && q.k === "lane"), kind = lane ? "Lane" : "Bolt", bolt = s.haz.find((q) => q.by === who);
  const q = lane ? [Math.min(w - 22, lane.p[2] * k), my + Math.min(mh - 10, lane.p[3] * k - 6)] : [bolt.x * k, my + bolt.y * k];
  edge.strokeStyle = "#fff"; edge.lineWidth = 3; circle(edge, ...q, 19); edge.stroke(); edge.fillStyle = "rgba(255,255,255,.35)"; circle(edge, ...q, 14); edge.fill();
  add(root, K.phHead({ game, left, line, score }));
  add(root, `<div class="abs" style="left:16px;right:16px;top:${top + (tall ? 26 : 12)}px"><div class="wide" style="font-size:24px;line-height:30px">${lane ? "Drag to lay a lane" : "Tap to drop a bolt"}</div><div class="t2" style="font-size:15px;line-height:20px;margin-top:4px">It lands 1.2 seconds after you let go.</div></div>`);
  add(root, `<div class="abs" style="left:16px;right:16px;top:${my + mh + (tall ? 26 : 14)}px"><div class="t2" style="font-size:15px;margin-bottom:10px">Still standing</div><div style="display:flex;gap:${s.run.length > 3 ? 8 : 20}px">${s.run.map(([p]) => `<span style="flex:${s.run.length > 3 ? 1 : "none"};display:flex;flex-direction:column;align-items:center;gap:6px;font-size:15px;min-width:64px">${disc(p, 44)}${nm(p)}</span>`).join("")}</div></div>`);
  const art = { Bolt: `<circle cx="22" cy="22" r="13"/><circle cx="22" cy="22" r="4"/>`, Lane: `<path d="M8 36 26 6M18 38 36 8"/>`, Ring: `<path d="M34 12a16 16 0 1 0 4 10"/>` };
  add(root, `<div class="abs" style="left:12px;right:12px;bottom:${tall ? 110 : 84}px;display:flex;gap:8px">${["Bolt", "Lane", "Ring"].map((n) => `<div class="panel" style="flex:1;height:${tall ? 132 : 96}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:2px solid ${n === kind ? css("--jz-text") : "transparent"}"><svg width="${tall ? 60 : 44}" height="${tall ? 60 : 44}" viewBox="0 0 44 44" fill="none" stroke="${css("--pg-danger")}" stroke-width="4" stroke-linecap="round">${art[n]}</svg><span style="font-size:15px">${n}</span></div>`).join("")}</div>`);
  add(root, `<div class="abs" style="left:16px;right:16px;bottom:${tall ? 40 : 24}px"><div style="display:flex;justify-content:space-between;font-size:15px;margin-bottom:8px"><span>Next strike</span><span class="t2">${hits} ${hits === 1 ? "hit" : "hits"} this front, 10 each</span></div><div style="height:14px;border-radius:7px;background:${css("--jz-surface-2")};overflow:hidden"><div style="height:100%;width:${charge * 100}%;background:${col(who)}"></div></div></div>`);
}
function plain(root, w, h, { title, sub, line, score, left = 1 }) {
  bg(root, w, h); add(root, K.phHead({ game, left, line, score })); add(root, K.phCard({ title, sub }));
}
const ph = (w, h, fn) => ({ kind: "ph", w, h, draw: fn });
const T = (id) => ({ kind: "tv", draw: (r) => tv(r, id) });
const mk = { s: S.s6, who: "sam", hits: 1, line: "Front 2 of 3", score: 107, charge: 0.55, left: 0.22 };
export const frames = {
  "tv-mid": T("mid"), "tv-moment": T("moment"), "tv-twelve": T("twelve"),
  "phone-tv-375x667": ph(375, 667, (r, w, h) => pad(r, w, h, { line: "Front 2 of 3", score: 95 })),
  "phone-tv-390x844": ph(390, 844, (r, w, h) => pad(r, w, h, { line: "Front 2 of 3", score: 95 })),
  "phone-online-375x667": ph(375, 667, online), "phone-online-390x844": ph(390, 844, online),
  "phone-storm-375x667": ph(375, 667, (r, w, h) => maker(r, w, h)), "phone-storm-390x844": ph(390, 844, (r, w, h) => maker(r, w, h)),
  "story-1-tv": T("s1"), "story-2-tv": T("s2"), "story-3-tv": T("s3"), "story-4-tv": T("mid"), "story-5-tv": T("s5"), "story-6-tv": T("s6"), "story-7-tv": T("moment"), "story-8-tv": T("s8"),
  "story-1-ph": ph(390, 844, (r, w, h) => plain(r, w, h, { title: "This is you", sub: "Drag anywhere to move.<br>Find yourself on the TV.", line: "Front 1 of 3", score: 0 })),
  "story-2-ph": ph(390, 844, (r, w, h) => pad(r, w, h, { line: "Front 1 of 3", score: 8, danger: "right", left: 0.8, alive: "6 of 6 left" })),
  "story-3-ph": ph(390, 844, (r, w, h) => pad(r, w, h, { line: "Front 1 of 3", score: 16, danger: "down", left: 0.6, alive: "5 of 6 left" })),
  "story-4-ph": ph(390, 844, (r, w, h) => pad(r, w, h, { line: "Front 2 of 3", score: 95 })),
  "story-5-ph": ph(390, 844, (r, w, h) => plain(r, w, h, { title: "Jo got you", sub: "You’re the storm now.<br>Get the other three.", line: "Front 2 of 3", score: 97, left: 0.37 })),
  "story-6-ph": ph(390, 844, (r, w, h) => maker(r, w, h, mk)),
  "story-7-ph": ph(390, 844, (r, w, h) => maker(r, w, h, { s: S.moment, who: "sam", hits: 1, line: "Front 3 of 3", score: 131, charge: 0.2, left: 0.08 })),
  "story-8-ph": ph(390, 844, (r, w, h) => plain(r, w, h, { title: "131", sub: "Two hits from the clouds.<br>4th this round.", line: "Round over", score: 131 })),
};
