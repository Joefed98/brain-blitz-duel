import { deal, play } from "./sim.js";
import { WAYS, follow, memory, stage, trail } from "./draw.js";
/** Two runs side by side, each on its own phone. window.scene({pair: [{way, seed, who, bot, label, ink}, …], graph}) */
const W = 1080, PW = 520, PH = Math.round((520 * 844) / 390), TOP = 76; let P, o, cv, g;
window.scene = async (q) => {
  o = q; P = []; for (const s of q.pair) { const S = await stage(structuredClone(WAYS[s.way ?? "sides"]), "/", q.ss ?? 1.334), C = deal(s.seed, s.length ?? 2000); P.push({ ...s, S, C, R: play(C, s.who, s.bot, {}, true).rec, M: memory(), at: -1 }); }
  cv = document.createElement("canvas"); cv.width = W; cv.height = TOP + PH + (q.graph ? 330 : 20); cv.style.width = "390px"; g = cv.getContext("2d"); document.body.append(cv); await document.fonts.load("800 40px Archivo"); return { ticks: Math.min(...P.map((p) => p.R.length)), h: cv.height };
};
window.frame = (i, type = "image/jpeg", q = 0.95) => {
  g.fillStyle = "#0b0d16"; g.fillRect(0, 0, W, cv.height);
  P.forEach((p, k) => {
    while (p.at < i) { p.at++; follow(p.M, p.R[p.at], p.C, p.S.L); trail(p.M, p.R[p.at], p.S.him(p.R[p.at], p.R[p.at].t, p.M)); } p.S.draw(p.C, p.R[i], p.M, p);
    const x = k ? W - PW - 6 : 6; g.save(); g.beginPath(); g.roundRect(x, TOP, PW, PH, 34); g.clip(); g.drawImage(p.S.canvas, x, TOP, PW, PH); g.restore(); g.strokeStyle = "#2a3150"; g.lineWidth = 3; g.beginPath(); g.roundRect(x, TOP, PW, PH, 34); g.stroke();
    g.fillStyle = p.ink; g.font = "800 40px Archivo"; g.textAlign = "left"; g.fillText(p.label, x + 10, 50); if (o.graph) { g.textAlign = "right"; g.fillStyle = "#c9d2ee"; g.font = "700 34px Archivo"; g.fillText(`${Math.round(p.R[i].z)} m`, x + PW - 10, 50); }
  });
  if (o.graph) { // speed against time, under the phones
    const y0 = TOP + PH + 296, y1 = TOP + PH + 34, x0 = 20, x1 = W - 170, N = o.graph, X = (j) => x0 + ((x1 - x0) * j) / N, Y = (v) => y0 - ((y0 - y1) * v) / 36; g.strokeStyle = "#262d49"; g.lineWidth = 2; for (const v of [0, 12, 24, 36]) { g.beginPath(); g.moveTo(x0, Y(v)); g.lineTo(x1, Y(v)); g.stroke(); }
    P.forEach((p) => { g.strokeStyle = p.ink; g.lineWidth = 6; g.lineJoin = "round"; g.beginPath(); for (let j = 0; j <= i; j += 3) g.lineTo(X(j), Y(p.R[j].v)); g.lineTo(X(i), Y(p.R[i].v)); g.stroke(); g.fillStyle = p.ink; g.beginPath(); g.arc(X(i), Y(p.R[i].v), 10, 0, 7); g.fill(); });
    P.forEach((p, k) => { g.fillStyle = p.ink; g.textAlign = "right"; g.font = "800 62px Archivo"; g.fillText(Math.round(p.R[i].v), W - 66, y1 + 74 + k * 130); g.font = "700 24px Archivo"; g.fillText("m/s", W - 14, y1 + 74 + k * 130); });
  }
  return new Promise((ok) => cv.toBlob(ok, type, q));
};
window.ready = true;
