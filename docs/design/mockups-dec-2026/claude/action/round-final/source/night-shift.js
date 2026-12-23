// Night Shift, flat: the bank from straight above, as today, in clean shapes. The dark is flat blue shapes and hard shadows; the one warm colour is where he is caught. The level and every place on it are the 3D-look screen's "mid".
import { TAU, clamp, mix, ease, rng, rgba, hash, glow, lin, rad, path, at, soft, sheet, hero } from "/source/kit.js";
import { SHOTS as LEVEL } from "/nightshift/source/scene.js";
import { shape, rr, disc, clip, tint } from "/round-final/source/flat.js";
export const SPRITES = ["top-loot1-n", "top-guard-e"];
export const SHOTS = { mid: LEVEL.mid };
const Q = 58, OX = -37, DIR = { e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1] }, SX = 11, SY = 9; // the moon's shadows fall this way
const GOLD = "#FFCB4A", LINE = "#060A18";

export function draw(g, S, s, w, H) {
  const m = s.map, r0 = s.view[0], X = (c) => c * Q + OX, Y = (r) => (r - r0) * Q, P = (c, r) => [X(c) + Q / 2, Y(r) + Q / 2], get = (c, r) => m[r]?.[c] ?? "#", shut = s.shut ?? {};
  const wall = (c, r) => { const k = get(c, r); return "#VE".includes(k) || ("dsG".includes(k) && (shut[`${c},${r}`] ?? 0) > 0.5); }, solid = (c, r) => wall(c, r) || "CTB".includes(get(c, r));
  const clear = (a, b, c, d) => { const n = Math.max(Math.abs(c - a), Math.abs(d - b)) * 6; for (let i = 1; i < n; i++) { const x = Math.floor(a + 0.5 + ((c - a) * i) / n), y = Math.floor(b + 0.5 + ((d - b) * i) / n); if ((x !== a || y !== b) && (x !== c || y !== d) && solid(x, y)) return false; } return true; };
  const reach = ([c, r, f, n]) => { const [dx, dy] = DIR[f], out = []; for (let d = 0; d <= n; d++) for (let o = d < 2 ? 0 : -1; o <= (d < 2 ? 0 : 1); o++) { const x = c + dx * d - dy * o, y = r + dy * d + dx * o; if (!solid(x, y) && clear(c, r, x, y)) out.push([x, y]); } return out; };
  const each = (fn) => m.forEach((row, r) => [...row].forEach((k, c) => { if (Y(r) < H && Y(r + 1) > 0) fn(k, c, r, X(c), Y(r)); }));
  const lit = s.beams.map(reach), next = s.next.map(reach), him = P(s.him[1], s.him[2]);
  const area = (t, f) => { g.beginPath(); for (const [c, r] of t) g.rect(X(c), Y(r), Q, Q); g.fillStyle = f; g.fill(); }, inside = (t, fn) => { g.save(); g.beginPath(); for (const [c, r] of t) g.rect(X(c), Y(r), Q, Q); g.clip(); fn(); g.restore(); };
  const outline = (t, p) => { const has = (c, r) => t.some((q) => q[0] === c && q[1] === r); g.beginPath(); for (const [c, r] of t) { const x = X(c), y = Y(r); if (!has(c, r - 1)) { g.moveTo(x, y + p); g.lineTo(x + Q, y + p); } if (!has(c, r + 1)) { g.moveTo(x, y + Q - p); g.lineTo(x + Q, y + Q - p); } if (!has(c - 1, r)) { g.moveTo(x + p, y); g.lineTo(x + p, y + Q); } if (!has(c + 1, r)) { g.moveTo(x + Q - p, y); g.lineTo(x + Q - p, y + Q); } } };

  // ------------------------------------------------------------------ the floor
  g.fillStyle = "#2B3C76"; g.fillRect(0, 0, 390, H);
  each((k, c, r, x, y) => { if (wall(c, r)) return; g.fillStyle = (c + r) & 1 ? "#141E3E" : "#101935"; g.fillRect(x, y, Q, Q); g.fillStyle = "rgba(150,176,240,0.09)"; g.fillRect(x, y, Q, 1.4); g.fillRect(x, y, 1.4, Q); if (hash(c, r) > 0.62) { g.strokeStyle = "rgba(150,176,240,0.10)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 8, y + 40 * hash(r, c) + 8); g.lineTo(x + 26, y + 20); g.lineTo(x + 50, y + 34 * hash(c + 3, r) + 4); g.stroke(); } });
  for (const [a, b, c1] of s.beats) { const x = X(a) + 5, y = Y(b) + 9, W = (c1 - a + 1) * Q - 10; rr(g, x, y, W, Q - 18, 3, "#1C2C66"); rr(g, x + 3.5, y + 3.5, W - 7, Q - 25, 2, null, "#8B7440", 1.6); for (let i = 0; i < 12; i++) shape(g, [[x + 16 + i * 29.2, y + 20 - 6], [x + 22 + i * 29.2, y + 20], [x + 16 + i * 29.2, y + 26], [x + 10 + i * 29.2, y + 20]], "rgba(98,124,206,0.38)"); }

  glow(g, ...him, 128, "#7CC6FF", 0.62); glow(g, ...P(3, 3), 118, "#FFB93A", 0.62); // his own pool of light, and the gold's
  // hard shadows, all one way
  each((k, c, r, x, y) => { if (!(solid(c, r))) return; const i = k === "C" ? 3 : k === "T" ? 2 : 0; g.save(); g.beginPath(); m.forEach((row, b) => [...row].forEach((_, a) => { if (!wall(a, b)) g.rect(X(a), Y(b), Q, Q); })); g.clip(); shape(g, [[x + i, y + Q - i], [x + i + SX, y + Q - i + SY], [x + Q - i + SX, y + Q - i + SY], [x + Q - i + SX, y + i + SY], [x + Q - i, y + i], [x + i, y + i]], "rgba(3,6,20,0.62)"); g.restore(); });

  // the moon through the windows: hard-edged panes, cut by whatever stands in them
  const x0 = X(1), L = sheet(390, H, 2), im = L.createImageData(780, Math.round(H * 2)), D = im.data;
  for (let j = 0; j < H * 2; j++) for (let i = Math.round(x0 * 2); i < 780; i++) { const x = i / 2, y = j / 2, yy = y - (x - x0) * 0.42; let on = false; for (const r of s.moon) { const v = (yy - Y(r)) / Q; if (v > 0 && v < 1.12 && Math.abs(v - 0.56) > 0.035) on = true; } if (!on) continue; const c0 = Math.floor((x - OX) / Q), r1 = Math.floor(y / Q + r0); if (wall(c0, r1)) continue; let ok = true; for (let t = 2; t < x - x0; t += 2) { const c = Math.floor((x - t - OX) / Q), r = Math.floor((y - t * 0.42) / Q + r0); if (c > 0 && solid(c, r)) { ok = false; break; } } if (!ok) continue; const p = (j * 780 + i) * 4; D[p] = 98; D[p + 1] = 142; D[p + 2] = 255; D[p + 3] = 150 * Math.pow(1 - clamp((x - x0) / 430), 0.9); }
  L.putImageData(im, 0, 0); g.save(); g.filter = "blur(0.9px)"; g.drawImage(L.canvas, 0, 0, 390, H); g.restore();


  const GA = S.anchors["top-guard-e"], torch = [P(4, 6)[0] - 9 + (GA.torch[0] - GA.chest[0]) * 0.375, P(4, 6)[1] + (GA.torch[1] - GA.chest[1]) * 0.375];
  // ------------------------------------------------------------------ the light he must not stand in
  lit.forEach((t, i) => {
    const [c, r, f] = s.beams[i], [dx, dy] = DIR[f], [cx, cy] = P(c, r), src = i ? [cx + 12, cy - 13] : torch, q = (d, o) => [src[0] + dx * d - dy * o, src[1] + dy * d + dx * o];
    area(t, "#6E5B3A"); inside(t, () => {
      for (const [a, b] of t) { if ((a + b) & 1) { g.fillStyle = "rgba(255,226,160,0.07)"; g.fillRect(X(a), Y(b), Q, Q); } g.fillStyle = "rgba(255,232,180,0.16)"; g.fillRect(X(a), Y(b), Q, 1.4); g.fillRect(X(a), Y(b), 1.4, Q); }
      const e = q(230, 0), cone = (k, a) => shape(g, [q(-4, -3), q(230, -230 * k), q(230, 230 * k), q(-4, 3)], lin(g, ...src, ...e, [[0, `rgba(255,228,150,${a})`], [0.7, `rgba(255,208,110,${a * 0.72})`], [1, `rgba(255,200,96,${a * 0.5})`]])); cone(0.62, 0.62); cone(0.34, 0.62);
    });
    outline(t, 1); g.strokeStyle = "#FFE3A0"; g.lineWidth = 2; g.lineCap = "square"; g.stroke();
  });
  next.forEach((t) => { inside(t, () => { g.fillStyle = "rgba(255,210,122,0.10)"; g.fillRect(0, 0, 390, H); g.strokeStyle = "rgba(255,214,130,0.26)"; g.lineWidth = 2; g.beginPath(); for (let k = -H; k < 390; k += 12) { g.moveTo(k, 0); g.lineTo(k + H, H); } g.stroke(); }); outline(t, 1); g.setLineDash([7, 5]); g.lineCap = "butt"; g.strokeStyle = "rgba(255,222,150,0.85)"; g.lineWidth = 1.8; g.stroke(); g.setLineDash([]); });

  // ------------------------------------------------------------------ the walls, and what stands on the floor
  each((k, c, r, x, y) => { if (!"#VE".includes(k)) return; g.fillStyle = "#2B3C76"; g.fillRect(x, y, Q, Q); });
  each((k, c, r, x, y) => { if (!"#VE".includes(k)) return; const open = (a, b) => !"#VE".includes(get(a, b)); g.fillStyle = "#7E9AE8"; if (open(c, r - 1) && r) g.fillRect(x, y, Q, 2.6); if (open(c - 1, r) && c) g.fillRect(x, y, 2.6, Q); g.fillStyle = "#17224A"; if (open(c, r + 1) && r < m.length - 1) { g.fillRect(x, y + Q - 9, Q, 9); g.fillStyle = "#4A62AE"; g.fillRect(x, y + Q - 10.6, Q, 1.8); } g.fillStyle = "#4A62AE"; if (open(c + 1, r) && c < 7) g.fillRect(x + Q - 2, y, 2, Q); });
  each((k, c, r, x, y) => { if (k === "#" && r === 5) rr(g, x + (c === 1 ? 10 : 4), y + 13, Q - 14, 20, 3, null, "rgba(126,154,232,0.32)", 1.4); });
  for (let i = 0; i < 8; i++) { g.fillStyle = "rgba(10,18,48,0.42)"; g.fillRect(X(i) - 1.5, 0, 3, Y(2) - 11); g.fillStyle = "rgba(126,154,232,0.22)"; g.fillRect(X(i) + 1.5, 0, 1.4, Y(2) - 11); } // steel plates round the vault
  { const [x, y, R] = [X(4), Y(0) + 54, 56]; disc(g, x + 6, y + 6, R + 1, "rgba(3,6,20,0.55)"); disc(g, x, y, R, "#5F78BE", LINE, 2); disc(g, x, y, R * 0.92, "#3B5096"); disc(g, x, y, R * 0.70, "#5069B2", "#22326A", 2.4); disc(g, x, y, R * 0.60, "#45599E"); for (let i = 0; i < 16; i++) { const a = ((i + 0.5) * TAU) / 16; disc(g, x + Math.cos(a) * R * 0.81, y + Math.sin(a) * R * 0.81, 3.4, "#C89434"); disc(g, x + Math.cos(a) * R * 0.81 - 0.8, y + Math.sin(a) * R * 0.81 - 0.8, 1.7, "#FFE08A"); }
    g.lineCap = "round"; for (const [W, col] of [[8, LINE], [5, "#D89C32"], [1.6, "#FFE08A"]]) { g.strokeStyle = col; g.lineWidth = W; for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 - TAU / 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); g.stroke(); } g.beginPath(); g.arc(x, y, 26, 0, TAU); g.stroke(); } disc(g, x, y, 8.5, "#E9AE3E", LINE, 2); disc(g, x - 2, y - 2.4, 3.4, "#FFF0B4"); g.beginPath(); g.arc(x, y, R - 3, Math.PI * 1.05, Math.PI * 1.45); g.strokeStyle = "rgba(206,222,255,0.85)"; g.lineWidth = 2.4; g.stroke(); }
  for (const r of s.moon) { const y = Y(r); rr(g, 6, y + 2, 15, Q - 2, 2, "#0B1430"); for (const d of [5, Q / 2 + 3]) rr(g, 9.5, y + d, 8, Q / 2 - 8, 1.5, "#D6E6FF"); glow(g, 20, y + Q / 2, 46, "#7FA8FF", 0.62); }
  const FLAT = {
    C: (x, y) => { rr(g, x + 3, y + 3, 52, 52, 3, "#4A2D17", LINE, 2); rr(g, x + 4, y + 4, 50, 44, 2.5, "#9C6A38"); for (let i = 1; i < 5; i++) { g.fillStyle = "rgba(70,40,16,0.55)"; g.fillRect(x + 10, y + 4 + i * 8.8, 38, 1.4); } g.save(); g.beginPath(); g.rect(x + 10, y + 10, 38, 32); g.clip(); g.strokeStyle = "#5E3A1B"; g.lineWidth = 9.5; g.beginPath(); g.moveTo(x + 6, y + 6); g.lineTo(x + 52, y + 46); g.stroke(); g.strokeStyle = "#B9854B"; g.lineWidth = 6.5; g.stroke(); g.restore(); g.strokeStyle = "#5E3A1B"; g.lineWidth = 1.4; g.strokeRect(x + 10, y + 10, 38, 32); g.fillStyle = "rgba(255,220,160,0.55)"; g.fillRect(x + 6, y + 4, 46, 1.6); for (const a of [7, 51]) for (const b of [7, 45]) disc(g, x + a, y + b, 1.4, "#E8C48C"); },
    T: (x, y) => { rr(g, x + 2, y + 4, 54, 50, 4, "#3A1F14", LINE, 2); rr(g, x + 3, y + 5, 52, 42, 3, "#7A4528"); rr(g, x + 9, y + 10, 40, 31, 2, "#17523F"); g.fillStyle = "rgba(255,214,170,0.45)"; g.fillRect(x + 6, y + 5, 46, 1.5); g.save(); g.translate(x + 21, y + 26); g.rotate(-0.12); rr(g, -8, -10, 16, 20, 1, "#D8E2F8"); g.fillStyle = "#6C7CA8"; for (let i = 0; i < 4; i++) g.fillRect(-5.5, -7 + i * 4, 10 - (i % 2) * 3, 1.3); g.restore(); disc(g, x + 41, y + 22, 9, "#1E8A62", LINE, 1.4, 0.72); disc(g, x + 40, y + 20.6, 6, "#6BD8A2", null, 1, 0.6); },
    B: (x, y) => { rr(g, x + 1, y + 2, Q - 2, Q - 4, 3, "#233264", LINE, 2); rr(g, x + 2, y + 3, Q - 4, 22, 2.5, "#6078BE"); g.fillStyle = "rgba(214,226,255,0.65)"; g.fillRect(x + 4, y + 3, Q - 8, 1.6); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { rr(g, x + 3 + i * 13.2, y + 27 + j * 9.2, 12, 8, 1.4, "#40549A"); disc(g, x + 11.4 + i * 13.2, y + 31 + j * 9.2, 1.3, GOLD); } },
    ">": (x, y) => { g.fillStyle = "#0A1126"; g.fillRect(x, y + 8, Q, 42); g.fillStyle = "#24345F"; for (let i = 0; i < 4; i++) g.fillRect(x + i * 14.5 + 1, y + 8, 5.4, 42); for (const d of [2, 49]) { g.fillStyle = "#53689F"; g.fillRect(x, y + d, Q, 7); g.fillStyle = "#93A9E4"; g.fillRect(x, y + d, Q, 1.6); } },
    P: (x, y) => { const cx = x + Q / 2, cy = y + Q / 2; disc(g, cx + 4, cy + 4, 27, "rgba(3,6,20,0.55)"); disc(g, cx, cy, 27, "#C48A2C", LINE, 2); disc(g, cx, cy, 23.6, "#FFDB7C"); disc(g, cx, cy, 21, "#4A3A2C"); glow(g, cx, cy, 58, "#FFC23C", 0.70); rr(g, cx - 19, cy - 11, 38, 22, 3, "#C27C12", "#3A2004", 2); rr(g, cx - 18, cy - 10, 36, 17, 2.4, "#FFD250"); rr(g, cx - 12, cy - 6.4, 24, 9.4, 1.6, "#F2AE26"); g.fillStyle = "#FFF9D8"; g.fillRect(cx - 15, cy - 9, 30, 2); },
    d: (x, y) => { g.fillStyle = "#1B2A58"; g.fillRect(x, y, Q, Q); g.fillStyle = "rgba(150,176,240,0.16)"; for (let i = 0; i < 3; i++) g.fillRect(x + 12, y + 14 + i * 14, Q - 24, 1.4); for (const a of [0, Q - 9]) { rr(g, x + a, y + 1, 9, Q - 2, 2, "#66C4F0", LINE, 1.4); g.fillStyle = "#D2F6FF"; g.fillRect(x + a + 2.2, y + 5, 1.8, Q - 12); } glow(g, x + Q / 2, y + 4, 26, "#6FF0FF", 0.75); rr(g, x + Q / 2 - 8, y + 2, 16, 4, 2, "#A6F8FF"); },
    s: (x, y) => { g.fillStyle = "#0A1126"; g.fillRect(x, y, Q, Q); for (let i = 0; i < 6; i++) { rr(g, x + 1, y + 7 + i * 8.4, Q - 2, 7.4, 1.4, "#3E528E"); g.fillStyle = "#7E97DC"; g.fillRect(x + 2, y + 7 + i * 8.4, Q - 4, 1.6); } rr(g, x - 1, y - 1, Q + 2, 9, 2, "#4C62A6", LINE, 1.4); glow(g, x + Q / 2, y + 3.4, 24, "#FF4B3A", 0.9); rr(g, x + Q / 2 - 8, y + 1.4, 16, 4, 2, "#FF7A66"); },
  };
  each((k, c, r, x, y) => FLAT[k]?.(x, y));

  // his way: small dots, as the game draws it
  { const p = s.path.map(([c, r]) => P(c, r)); g.fillStyle = "rgba(230,242,255,0.95)"; let left = 38; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < d; left += 9.67) { const y = mix(a[1], b[1], left / d); if (i < p.length - 2 || left < d - 30) disc(g, mix(a[0], b[0], left / d), y, 1.9, "rgba(230,242,255,0.95)"); } left -= d; } }
  const cap = (x, y) => { disc(g, x + 8, y, 9, "#101B40", LINE, 1.8, 0.92); disc(g, x, y, 11, "#1B2C66", LINE, 2, 0.98); g.beginPath(); g.arc(x, y, 8.6, -0.62, 0.62); g.strokeStyle = "#F2C04A"; g.lineWidth = 2.6; g.stroke(); disc(g, x - 2, y - 2.6, 5, "#3A55AC"); }; // a guard's cap: the peak shows which way he looks
  const camera = (x, y, a, on, big) => { g.save(); g.translate(x, y); disc(g, 4, 4, big ? 14 : 11, "rgba(3,6,20,0.5)"); disc(g, 0, 0, big ? 13.5 : 10, "#40538C", LINE, 2); g.rotate(a); rr(g, -10, -7.5, big ? 25 : 28, 15, 3.5, on ? "#C8D6F8" : "#8296CC", LINE, 2); g.fillStyle = "rgba(255,255,255,0.75)"; g.fillRect(-7, -5.4, 18, 2); rr(g, big ? 12 : 15, -8.5, 6, 17, 2, on ? "#FFF3C4" : "#22305C", LINE, 1.8); g.restore(); if (on) glow(g, x + Math.cos(a) * 21, y + Math.sin(a) * 21, 40, "#FFE6A4", 1); };
  { const [x, y] = P(6, 2); camera(x + 12, y - 19, Math.PI / 2, true); const [a, b] = P(1, 2); camera(a - 17, b - 13, 0, false, true); }

  // the guard and the Captain from straight above
  const person = (name, x, y, tall, rim, warm) => { const A = S.anchors[name], im = S.img[name], k = tall / 400, on = A.chest; const c = sheet(390, H, 2); c.drawImage(im, x - on[0] * k, y - on[1] * k, im.width * k, im.height * k); c.globalCompositeOperation = "source-in"; c.fillStyle = "#030614"; c.fillRect(0, 0, 390, H); g.save(); g.globalAlpha = 0.55; g.drawImage(c.canvas, 7, 6, 390, H); g.restore(); return hero(g, S, name, x, y, { tall, on: "chest", rim, warm }); };
  { const [x, y] = P(4, 6), t = person("top-guard-e", x - 9, y, 150, { dir: [-0.8, -0.6], col: "#BFD4FF", a: 0.85, d: 1.4 }, { dir: [1, 0], col: "#FFDF9A", a: 0.5 }), a = t("torch"); cap(...t("head")); glow(g, a[0] + 3, a[1], 34, "#FFF0C0", 1); }
  person("top-loot1-n", him[0], him[1] - 7, 158, { dir: [-0.8, -0.6], col: "#CFE0FF", a: 1, d: 1.5 });
  g.fillStyle = rad(g, 195, H * 0.52, H * 0.36, H * 0.80, [[0, "rgba(2,4,16,0)"], [1, "rgba(2,4,16,0.46)"]]); g.fillRect(0, 0, 390, H);
}
