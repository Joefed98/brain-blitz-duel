/**
 * One picture of the game, 390 x 844: the 3D stadium, then the drawn line, the finger, the bursts and the header over it.
 * `window.film(json)` loads a recorded film, `window.shot(i, ratio, q)` gives frame i as a JPEG.
 */
import { Picture, W, H, ballScale, cam, ppm, px } from "./scene";
import { poseOf } from "./camera";
import type { CameraMatrices } from "@/lib/three/projection";
import type { Film, Play } from "./films";

const HEAD = 52, INK = "rgba(4,10,24,0.72)", LIFT = 54;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
let film: Film, pic: Picture, gl: HTMLCanvasElement, out: HTMLCanvasElement, motif: HTMLImageElement, thumb: Path2D;

type P = { x: number; y: number };
/** The line: its shadow on the grass, then the ball's own way with bright beads running at the ball's pace, then how far it runs on. */
function line(g: CanvasRenderingContext2D, c: CameraMatrices, p: Play, s: Play["strokes"][0], t: number): void {
  const drawing = t < s.t1, held = !drawing && t < s.struck, gone = t >= s.struck;
  if (t < s.t0 || t > s.struck + 14) return;
  const alpha = gone ? 1 - (t - s.struck) / 14 : held ? 0.9 : 1, u = drawing ? (t - s.t0 + 1) / (s.t1 - s.t0) : 1;
  const lob = s.type === "lob", dip = lob ? 0.2 : 0, run = clamp((u - dip) / (1 - dip));
  const n = Math.max(1, Math.round(s.end * run)), col = s.tone === 2 ? "#FFD34A" : s.tone < 0 ? "#FF5A4F" : "#FFFFFF";
  const last = drawing ? n : s.path.length - 1;
  const at = s.path.slice(0, last + 1).map((q) => ({ ...px(c, q[0], q[1], q[2]), m: ppm(c, q[0], q[1], q[2]) }));
  const low = s.path.slice(0, last + 1).map((q) => px(c, q[0], 0.01, q[2]));
  const wide = (i: number) => clamp(0.085 * at[i]!.m, 3.2, 9);
  g.lineCap = "round"; g.lineJoin = "round";
  const seg = (a: P, b: P) => { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); };
  if (run > 0) {
    if (s.type !== "pass") { g.strokeStyle = "#03130B"; g.globalAlpha = 0.3 * alpha; for (let i = 1; i <= last; i++) { g.lineWidth = wide(i) * 0.9; seg(low[i - 1]!, low[i]!); } }
    for (const ink of [true, false]) for (let i = 1; i <= last; i++) {
      const past = i > s.end, bead = (((i - t) % 9) + 9) % 9 < 4;
      if (past && (ink || Math.floor(i / 5) % 2)) continue;
      g.strokeStyle = ink ? INK : col;
      g.globalAlpha = alpha * (past ? 0.5 * (1 - (i - s.end) / Math.max(1, last - s.end)) : ink ? 1 : bead ? 1 : 0.45);
      g.lineWidth = past ? wide(i) * 0.55 : wide(i) + (ink ? 3 : 0);
      seg(at[i - 1]!, at[i]!);
    }
    // The sight at the end of it: where you asked for it, and round it how hard.
    const e = at[Math.min(n, at.length - 1)]!, r = s.type === "shot" ? 13 : 11;
    g.globalAlpha = alpha;
    for (const [w, k] of [[6, INK], [2.6, col]] as const) { g.lineWidth = w; g.strokeStyle = k; g.beginPath(); g.arc(e.x, e.y, r, 0, 7); g.stroke(); }
    g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.arc(e.x, e.y, r + 10, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    g.lineWidth = 4; g.strokeStyle = "#5CD6FF"; g.beginPath(); g.arc(e.x, e.y, r + 10, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * clamp(s.power, 0.05, 1))); g.stroke();
  }
  // The finger, a thumb's width under the end of the line; it dips under the ball first to lift it.
  const f = tipOf(c, s, t);
  if (f) {
    if (film.phone) hand(g, f, 1);
    else { g.globalAlpha = f.a * 0.9; g.fillStyle = "rgba(255,255,255,0.32)"; g.strokeStyle = "#fff"; g.lineWidth = 2.5; g.beginPath(); g.arc(f.x, f.y, 17, 0, 7); g.fill(); g.stroke(); }
  }
  g.globalAlpha = 1; g.lineCap = "butt";
}
function tipOf(c: CameraMatrices, s: Play["strokes"][0], t: number): (P & { a: number }) | null {
  if (t < s.t0 - 6 || t > s.t1 + 8) return null;
  const lob = s.type === "lob", dip = lob ? 0.2 : 0, u = clamp((t - s.t0 + 1) / (s.t1 - s.t0)), run = clamp((u - dip) / (1 - dip));
  const o = px(c, ...s.path[0]!), q = s.path[Math.round(s.end * run)]!, e = px(c, ...q), k = Math.min(1, run * 4), drop = lob ? 30 * Math.sin(Math.PI * clamp(u / (dip * 2))) : 0;
  return { x: run ? e.x : o.x, y: (run ? e.y : o.y) + LIFT * k + drop * (1 - k), a: t < s.t0 ? (t - s.t0 + 6) / 6 : t > s.t1 ? 1 - (t - s.t1) / 8 : 1 };
}
/** A thumb, for the clip that shows the hand. */
function hand(g: CanvasRenderingContext2D, f: P & { a: number }, _: number): void {
  g.save(); g.translate(f.x, f.y); g.rotate(-0.42); g.globalAlpha = 0.93 * Math.min(1, f.a * 1.4);
  const k = g.createLinearGradient(-30, 0, 34, 0); k.addColorStop(0, "#b9805f"); k.addColorStop(0.45, "#dba27f"); k.addColorStop(1, "#a96f50");
  g.shadowColor = "rgba(0,0,0,0.45)"; g.shadowBlur = 16; g.shadowOffsetY = 8; g.fillStyle = k; g.fill(thumb); g.shadowColor = "transparent";
  g.fillStyle = "rgba(255,226,208,0.85)"; g.beginPath(); g.ellipse(0, -8, 14, 17, 0, 0, 7); g.fill();
  g.strokeStyle = "rgba(120,70,48,0.35)"; g.lineWidth = 1.6; g.stroke(); g.beginPath(); g.arc(0, 46, 24, 3.6, 5.8); g.stroke(); g.restore();
}
function burst(g: CanvasRenderingContext2D, c: CameraMatrices, h: Play["hits"][0], t: number): void {
  const since = t - h.t;
  if (since < 0 || since >= 26) return;
  const q = px(c, h.x, h.y, Math.max(0, h.z)), m = Math.max(30, ppm(c, h.x, h.y, Math.max(0, h.z))), u = since / 26;
  g.lineCap = "round"; g.fillStyle = g.strokeStyle = h.col;
  g.globalAlpha = 0.6 * (1 - u) ** 2; g.beginPath(); g.arc(q.x, q.y, m * h.big * 0.42 * (1 - 0.5 * u), 0, 7); g.fill();
  g.globalAlpha = (1 - u) ** 1.5; g.lineWidth = 1 + 5 * (1 - u); g.beginPath(); g.arc(q.x, q.y, m * h.big * (0.2 + 0.85 * Math.sqrt(u)), 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = m * h.big * (0.35 + 0.9 * Math.sqrt(u)); g.lineWidth = 2.6 * (1 - u) + 0.6; g.beginPath(); g.moveTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); g.lineTo(q.x + Math.cos(a) * r * 1.22, q.y + Math.sin(a) * r * 1.22); g.stroke(); }
  g.globalAlpha = 1; g.lineCap = "butt";
}
/** A runner the picture cannot hold: his shirt number at the edge he is beyond. */
function edges(g: CanvasRenderingContext2D, c: CameraMatrices, s: Play["snaps"][0], on: boolean): void {
  if (!on) return;
  const used: number[] = [];
  for (const m of s.men) {
    if (m.team !== 0 || !m.ring || m.z > s.ball.z + 2) continue;
    const q = px(c, m.x, 0.9, m.z);
    if (q.x > -8 && q.x < W + 8) continue;
    const l = q.x < 0, x = l ? 21 : W - 21, u = l ? 1 : -1;
    let y = Math.max(70, Math.min(H - 60, q.y));
    while (used.some((v) => Math.sign(v) === u && Math.abs(Math.abs(v) - y) < 32)) y -= 33;
    used.push(u * y);
    g.fillStyle = "#14255f"; g.strokeStyle = "#d8efff"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#d8efff"; g.beginPath(); const d = l ? -1 : 1; g.moveTo(x + d * 19, y); g.lineTo(x + d * 14, y - 6); g.lineTo(x + d * 14, y + 6); g.fill();
    g.fillStyle = "#E6C07A"; g.font = "800 13px Archivo"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(m.num, x, y + 1);
  }
}
function header(g: CanvasRenderingContext2D, left: number, score: number, bump: number): void {
  g.fillStyle = "#05060c"; g.fillRect(0, 0, W, HEAD);
  const col = left > 0.5 ? "#7BD66A" : left > 0.2 ? "#EFC24A" : "#FF6A4F";
  g.lineWidth = 3; g.strokeStyle = "rgba(255,255,255,0.14)"; g.beginPath(); g.arc(30, 26, 20, 0, 7); g.stroke();
  g.strokeStyle = col; g.lineCap = "round"; g.beginPath(); g.arc(30, 26, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); g.stroke(); g.lineCap = "butt";
  g.drawImage(motif, 17, 13, 26, 26);
  g.fillStyle = "#fff"; g.font = "700 19px Archivo"; g.textBaseline = "middle"; g.textAlign = "left"; (g as unknown as { fontStretch: string }).fontStretch = "normal"; g.fillText("Top Bins", 65, 27);
  g.fillStyle = "#E6C07A"; g.font = `800 ${26 + 5 * bump}px ArchivoWide`; g.textAlign = "right"; g.fillText(String(score), 330, 28);
  g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(343, 13, 1, 26);
  g.fillStyle = "#aab4cc"; for (const y of [20, 26, 32]) { g.beginPath(); g.arc(365, y, 1.7, 0, 7); g.fill(); }
}
/** The roof's lamps, one a play: white a goal, gold one in the top corner, dark a play that broke down. */
function lamps(g: CanvasRenderingContext2D, l: number[], now: number, sec: number): void {
  const y = 0, h = 38, k = g.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, "#16296a"); k.addColorStop(1, "#0b1640");
  g.fillStyle = k; g.globalAlpha = 0.94; g.fillRect(0, y, W, h); g.globalAlpha = 1; g.fillStyle = "#4fe3ff"; g.fillRect(0, y, W, 2); g.fillRect(0, y + h - 2, W, 2);
  for (let i = 0; i < 6; i++) {
    const x = W / 2 + (i - 2.5) * 40, v = l[i] ?? 0;
    g.beginPath(); g.arc(x, y + h / 2, 10.5, 0, 7);
    if (v > 0) { g.shadowColor = v === 2 ? "#FFC83D" : "#fff"; g.shadowBlur = 12; g.fillStyle = v === 2 ? "#FFD34A" : "#fff"; g.fill(); g.shadowBlur = 0; }
    else if (v < 0) { g.fillStyle = "#060c26"; g.fill(); g.strokeStyle = "#22356f"; g.lineWidth = 1.5; g.stroke(); }
    else { g.strokeStyle = i === now ? "#fff" : "#3f5bb0"; g.lineWidth = i === now ? 2.6 : 1.8; g.globalAlpha = i === now ? 0.75 + 0.25 * Math.sin(sec * 5) : 1; g.stroke(); g.globalAlpha = 1; }
  }
}
/** What the finger is doing, for the clip that teaches: the words stand under the phone, never on the pitch. */
function words(p: Play, t: number): [string, string] {
  const s = [...p.strokes].reverse().find((q) => t >= q.t0 - 8), bow = (q: Play["strokes"][0]) => { const a = q.path[0]!, b = q.path[q.end]!, m = q.path[Math.round(q.end / 2)]!, l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return Math.abs((m[0] - a[0]) * (b[2] - a[2]) - (m[2] - a[2]) * (b[0] - a[0])) / l; };
  if (!s) return ["Draw from the ball", "It is hit when the finger lifts"];
  if (s.type === "lob") return ["Lift: dip under the ball, then draw", "Slow floats it, fast whips it in"];
  if (s.type === "shot") return ["Shot: draw to the goal", s.struck < 1e6 && p.strokes.length > 1 ? "Drawn before the ball arrives: first time" : "Height, bend and pace, as today"];
  return bow(s) > 0.6 ? ["Bend the line and the ball bends", "Round the man in the way"] : ["Pass: draw to where he will be", "The faster you draw, the harder it goes"];
}
const PH = { x: 34, y: 30, w: W + 68, h: HEAD + H + 176 };
function draw(i: number, ratio: number): void {
  const f = film.frames[i]!, p = film.plays[f.p]!, s = p.snaps[f.t]!, c = cam(poseOf(p.seats[f.t]!, p.push[f.t]!));
  const ph = film.phone, ox = ph ? PH.x : 0, oy = ph ? PH.y : 0;
  out.width = (ph ? PH.w : W) * ratio; out.height = (ph ? PH.h : HEAD + H) * ratio;
  pic.draw(s, c, ratio, i / 60);
  const g = out.getContext("2d", { alpha: false })!;
  g.imageSmoothingQuality = "high";
  if (ph) {
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.fillStyle = "#0b1020"; g.fillRect(0, 0, PH.w, PH.h);
    g.fillStyle = "#1b2130"; g.beginPath(); g.roundRect(ox - 14, oy - 14, W + 28, HEAD + H + 28, 52); g.fill(); g.strokeStyle = "#4a5468"; g.lineWidth = 2; g.stroke();
    const [a, b] = words(p, f.t); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.font = "700 22px Archivo"; g.fillText(a, PH.w / 2, oy + HEAD + H + 58); g.fillStyle = "#b9c4dc"; g.font = "500 17px Archivo"; g.fillText(b, PH.w / 2, oy + HEAD + H + 88);
    g.beginPath(); g.roundRect(ox, oy, W, HEAD + H, 38); g.clip();
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(gl, ox * ratio, (oy + HEAD) * ratio, W * ratio, H * ratio);
  g.setTransform(ratio, 0, 0, ratio, ox * ratio, (oy + HEAD) * ratio);
  // The ball asks to be drawn from.
  if (f.ask) { const b = px(c, s.ball.x, s.ball.y, s.ball.z), r = ballScale(ppm(c, s.ball.x, s.ball.y, s.ball.z)) * ppm(c, s.ball.x, s.ball.y, s.ball.z) + 7 + 2 * Math.sin(i / 9); g.lineWidth = 5; g.strokeStyle = INK; g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.stroke(); g.lineWidth = 2.5; g.strokeStyle = "rgba(255,255,255,.92)"; g.stroke(); }
  for (const q of p.strokes) line(g, c, p, q, f.t);
  edges(g, c, s, p.strokes.every((q) => !(q.type === "shot" && f.t >= q.t0)) && !p.hits.some((h) => f.t >= h.t));
  for (const h of p.hits) burst(g, c, h, f.t);
  if (f.fade) { g.fillStyle = `rgba(3,6,16,${f.fade})`; g.fillRect(0, 0, W, H); }
  if (film.lamps) lamps(g, f.lamps, f.p, i / 60);
  g.setTransform(ratio, 0, 0, ratio, ox * ratio, oy * ratio);
  header(g, f.left, f.score, f.bump);
}
const win = window as unknown as Record<string, unknown>;
win["ready"] = (async () => {
  win["__DUELZ_3D_FULL__"] = true;
  thumb = new Path2D("M-26 6 C-28 -22 -16 -36 0 -36 C16 -36 28 -22 27 6 C26 40 30 84 40 150 C58 260 96 420 130 1000 L-190 1000 C-120 440 -66 270 -46 160 C-34 96 -25 48 -26 6 Z");
  for (const [n, st] of [["Archivo", "100%"], ["ArchivoWide", "122%"]] as const) { const a = new FontFace(n, "url(/fonts/archivo-var-latin.woff2)", { weight: "100 900", stretch: "62% 125%", ...(n === "Archivo" ? {} : { variationSettings: '"wdth" 122' }) } as FontFaceDescriptors); void st; await a.load(); document.fonts.add(a); }
  motif = new Image(); motif.src = "/motif.svg"; await motif.decode();
  gl = document.createElement("canvas"); gl.width = W; gl.height = H; gl.style.cssText = `width:${W}px;height:${H}px`; document.body.append(gl);
  out = document.createElement("canvas");
  pic = await Picture.make(gl);
})();
win["film"] = (f: Film) => { film = f; return f.frames.length; };
win["shot"] = (i: number, ratio: number, q = 0.93) => { draw(i, ratio); return out.toDataURL("image/jpeg", q).slice(23); };
