/** The crash sheets: crash.ts [game…] → <game>/crash.jpg. The frames round the hit, then how long each crash holds you. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
GlobalFonts.registerFromPath(resolve("public/fonts/archivo-var-latin.woff2"), "Archivo");
const R = "docs/design/mockups-dec-2026/races", W = 1080;
const G: Record<string, { cut: string; what: string; lost: string }> = {
  hover: { cut: "crash", what: "It breaks up and smokes, is lifted back to the middle of its way, and starts again at a third of its pace.", lost: "The first crash costs about 1.3 s in all, with the speed to win back." },
  vertigo: { cut: "sidebad", what: "It drops off the road. It is set back on the last good piece of road, standing still.", lost: "The first fall costs about 1.4 s in all, with the speed to win back." },
  downhill: { cut: "blockbad", what: "Down in a cloud of snow, up again on the same line, and he must push to get going.", lost: "The first fall costs about 2.4 s in all here, at 108 km/h: the faster the part, the more it costs." },
  swerve: { cut: "crash", what: "A burst of fire, a slow tumble, and it hangs dead until the engine lights again.", lost: "The first crash costs about 1.8 s in all, with the speed to win back." },
};
const wrap = (g: any, s: string, x: number, y: number, w: number, lead: number) => { let l = ""; for (const q of s.split(" ")) { if (g.measureText(l + q).width > w && l) { g.fillText(l.trim(), x, y); y += lead; l = ""; } l += q + " "; } g.fillText(l.trim(), x, y); return y + lead; };
for (const game of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(G)) {
  const q = G[game]!, dir = `.shots/race-shots/${game}/${q.cut}/`, says = JSON.parse(readFileSync(`${dir}say.json`, "utf8")), at = says.says.findIndex((s: any) => s.hold > 0), cv = createCanvas(W, 1010), g = cv.getContext("2d"), T = [-0.3, 0.05, 0.3, 0.55, 1.1], w = 196, h = Math.round((w * 844) / 390);
  g.fillStyle = "#0B1020"; g.fillRect(0, 0, W, 1010); g.fillStyle = "#F2F5FF"; g.font = "800 42px Archivo"; g.fillText("A crash", 28, 58); g.fillStyle = "#C6CFE6"; g.font = "500 24px Archivo"; wrap(g, q.what, 28, 98, W - 56, 32);
  for (const [i, t] of T.entries()) { const f = Math.max(0, Math.min(says.says.length - 1, at + Math.round(t * says.fps))), im = await loadImage(`${dir}f${String(f).padStart(4, "0")}.jpg`), x = 28 + i * (w + 11); g.save(); g.beginPath(); g.roundRect(x, 200, w, h, 16); g.clip(); g.drawImage(im, x, 200, w, h); g.restore(); g.fillStyle = "#FFC83D"; g.font = "800 20px Archivo"; g.fillText(t < 0 ? "just before" : `${t.toFixed(2).replace(/0$/, "")} s after`, x + 3, 186); }
  let y = 200 + h + 48; g.fillStyle = "#F2F5FF"; g.font = "800 26px Archivo"; g.fillText("How long it holds you", 28, y); y += 22;
  ["1st", "2nd", "3rd", "4th", "5th and after"].forEach((n, i) => { const s = 0.5 + i * 0.25; g.fillStyle = "#F2F5FF"; g.font = "700 22px Archivo"; g.fillText(n, 28, y + 26); g.fillStyle = "#24304f"; g.beginPath(); g.roundRect(190, y + 8, 700, 22, 11); g.fill(); g.fillStyle = "#FF8A73"; g.beginPath(); g.roundRect(190, y + 8, (700 * s) / 1.5, 22, 11); g.fill(); g.fillStyle = "#F2F5FF"; g.font = "800 23px Archivo"; g.fillText(`${s} s`, 910, y + 27); y += 40; });
  g.fillStyle = "#C6CFE6"; g.font = "500 22px Archivo"; wrap(g, q.lost, 28, y + 26, W - 56, 28); writeFileSync(`${R}/${game}/crash.jpg`, await cv.encode("jpeg", 86));
}
