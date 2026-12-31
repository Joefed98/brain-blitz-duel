/** Joins the filmed frames into clips and strips: compose.ts [game] [id…] → <game>/clip-<id>.mp4, strip-<id>.jpg, poster-<id>.jpg */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { type Clip, CLIPS } from "./clips";
GlobalFonts.registerFromPath(resolve("public/fonts/archivo-var-latin.woff2"), "Archivo");
const R = "docs/design/mockups-dec-2026/races", [game, ...only] = process.argv.slice(2), TONE = { good: "#7CF29A", bad: "#FF8A73", gold: "#FFC83D", blue: "#5BD1FF", coral: "#FF7A5C" };
const UNIT: Record<string, (v: number) => string> = { hover: (v) => `${v}`, vertigo: (v) => `${(v).toFixed(1)}`, downhill: (v) => `${v} km/h`, swerve: (v) => `${v} m/s` };
function lines(g: any, s: string, w: number, font: string) { g.font = font; const out: string[] = []; let l = ""; for (const q of s.split(" ")) { if (g.measureText(l + q).width > w && l) { out.push(l.trim()); l = ""; } l += q + " "; } out.push(l.trim()); return out; }
/** Hover's view is pulled right back, so the saucer is small: a glass over the empty sky shows it close up. Part of these clips, not of the game. */
function lens(g: any, im: any, s: any, x: number, y: number, pw: number, ph: number) { const r = pw * 0.25, src = pw * 0.075, cx = x + pw * 0.7, cy = y + ph * (s.py > 0.42 ? 0.24 : 0.68), k = im.width / pw; g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); g.drawImage(im, (s.px * pw - src) * k, (s.py * ph - src) * k, src * 2 * k, src * 2 * k, cx - r, cy - r, r * 2, r * 2); g.restore(); g.strokeStyle = "#F2F5FF"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
async function clip(c: Clip) {
  const dir = (cut: string) => `.shots/race-shots/${game}/${cut}/`, says = c.panels.map((p) => JSON.parse(readFileSync(`${dir(p.cut)}say.json`, "utf8"))), n = c.panels.length, fps = says[0].fps, count = Math.max(...says.map((s) => s.says.length)), pw = n === 1 ? 540 : n === 2 ? 440 : 360, ph = Math.round((pw * 844) / 390), G = 12, TOP = 96, W = pw * n + G * (n + 1) + ((pw * n + G * (n + 1)) % 2), H = TOP + ph + G + ((TOP + ph + G) % 2), top = Math.max(1, ...says.flatMap((s) => s.says.map((q: any) => Number(q.v) || 0)));
  const cv = createCanvas(W, H), g = cv.getContext("2d"), hold = Math.round(fps * 0.5), out = `${R}/${game}/clip-${c.id}.mp4`;
  const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", `${fps}`, "-i", "-", "-c:v", "libx264", "-preset", "slow", "-pix_fmt", "yuv420p", "-crf", "30", "-movflags", "+faststart", out]); ff.stderr.on("data", (d) => console.log(String(d))); const end = new Promise((r) => ff.on("close", r));
  for (let i = 0; i < count + hold; i++) {
    g.fillStyle = "#0B1020"; g.fillRect(0, 0, W, H);
    for (const [k, p] of c.panels.entries()) {
      const f = Math.min(i, says[k].says.length - 1), x = G + k * (pw + G), s = says[k].says[f], im = await loadImage(`${dir(p.cut)}f${String(f).padStart(4, "0")}.jpg`), size = n === 3 ? 21 : 27; g.save(); g.beginPath(); g.roundRect(x, TOP, pw, ph, 22); g.clip(); g.drawImage(im, x, TOP, pw, ph); g.restore();
      if (game === "hover" && c.group !== "The course" && s.py) lens(g, im, s, x, TOP, pw, ph);
      g.fillStyle = TONE[p.tone]; g.textAlign = "left"; g.font = `800 ${size}px Archivo`; g.fillText(p.name, x + 4, 40); g.textAlign = "right"; g.fillStyle = "#F2F5FF"; g.font = `800 ${n === 3 ? 18 : 23}px Archivo`; if (s.hold > 0) { g.fillStyle = "#FF8A73"; g.fillText(`held ${Number(s.hold).toFixed(1)} s`, x + pw - 4, 40); } else g.fillText(UNIT[game!]!(Number(s.v)), x + pw - 4, 40);
      g.fillStyle = "#24304f"; g.beginPath(); g.roundRect(x + 2, 60, pw - 4, 12, 6); g.fill(); g.fillStyle = TONE[p.tone]; g.beginPath(); g.roundRect(x + 2, 60, Math.max(12, ((pw - 4) * Number(s.v)) / top), 12, 6); g.fill();
    }
    if (!ff.stdin.write(Buffer.from(g.getImageData(0, 0, W, H).data.buffer))) await new Promise((r) => ff.stdin.once("drain", r));
    if (i === Math.floor(count * 0.45)) writeFileSync(`${R}/${game}/poster-${c.id}.jpg`, await cv.encode("jpeg", 62));
  }
  ff.stdin.end(); await end;
  // The strip: six frames a row, each at 390 × 844's shape, a row for each way of doing it.
  const N = 6, sw = 260, sh = Math.round((sw * 844) / 390), LW = sw * N + G * (N + 1), LH = 92, st = createCanvas(LW, (sh + LH) * n + G), t = st.getContext("2d"); t.fillStyle = "#0B1020"; t.fillRect(0, 0, LW, st.height);
  for (const [k, p] of c.panels.entries()) {
    const y = k * (sh + LH), S = says[k].says; t.fillStyle = TONE[p.tone]; t.textAlign = "left"; t.font = "800 30px Archivo"; t.fillText(p.name, G + 4, y + 40); const w = t.measureText(p.name).width; t.fillStyle = "#C6CFE6"; t.font = "600 25px Archivo"; t.fillText(p.line, G + 24 + w, y + 39);
    for (let j = 0; j < N; j++) { const f = c.strip ? Math.round((c.strip[0] + (j / (N - 1)) * (c.strip[1] - c.strip[0])) * fps) : Math.round(((j + 0.4) / N) * (S.length - 1)), im = await loadImage(`${dir(p.cut)}f${String(f).padStart(4, "0")}.jpg`), x = G + j * (sw + G); t.save(); t.beginPath(); t.roundRect(x, y + LH - 14, sw, sh, 14); t.clip(); t.drawImage(im, x, y + LH - 14, sw, sh); t.restore(); if (game === "hover" && c.group !== "The course" && S[f].py) lens(t, im, S[f], x, y + LH - 14, sw, sh); t.fillStyle = "#FFC83D"; t.font = "800 19px Archivo"; t.fillText(`${(f / fps).toFixed(1)} s`, x + 4, y + 70); t.textAlign = "right"; t.fillStyle = S[f].hold > 0 ? "#FF8A73" : "#A9B4CF"; t.fillText(S[f].hold > 0 ? "held" : UNIT[game!]!(Number(S[f].v)), x + sw - 4, y + 70); t.textAlign = "left"; }
  }
  void lines; writeFileSync(`${R}/${game}/strip-${c.id}.jpg`, await st.encode("jpeg", 82)); console.log(game, c.id, count);
}
for (const c of CLIPS[game!]!.filter((q) => !only.length || only.includes(q.id))) { const lack = c.panels.filter((p) => !existsSync(`.shots/race-shots/${game}/${p.cut}/say.json`)); if (lack.length) console.log("not filmed:", c.id, lack.map((p) => p.cut).join(" ")); else await clip(c); }
