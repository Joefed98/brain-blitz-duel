/** Two players on the same stars, side by side, with a strip below that marks when each star was taken. */
import { clamp, type Ctx } from "@/lib/arcade/retroGlow.renderer";
import { paint, W, H, type Film } from "./scene";
export function compare(ctx: Ctx, a: Film, b: Film, t: number, c: { from: number; secs: number }) {
  ctx.fillStyle = "#04050B"; ctx.fillRect(0, 0, 780, 940);
  [a, b].forEach((f, i) => { ctx.save(); ctx.translate(i * 390, 0); paint(ctx, f, t); ctx.restore(); });
  ctx.fillStyle = "#1E2640"; ctx.fillRect(389, 0, 2, H);
  ["Beginner", "Master"].forEach((name, i) => {
    const f = i ? b : a, x0 = i * 390 + 20, wide = W - 40;
    const got = f.run.stars.filter((s) => s.taken && s.to <= t && s.to >= c.from);
    ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.fillStyle = "#EEF2FF"; ctx.font = "800 26px Archivo"; ctx.fillText(name, x0, 872);
    ctx.textAlign = "right"; ctx.fillText(`${got.length} star${got.length === 1 ? "" : "s"}`, x0 + wide, 872);
    ctx.fillStyle = "#1E2640"; ctx.fillRect(x0, 905, wide, 6);
    ctx.fillStyle = "#8F9BBF"; ctx.fillRect(x0, 905, wide * clamp((t - c.from) / (c.secs * 60)), 6);
    for (const s of got) { ctx.fillStyle = s.gold ? "#FFC93D" : "#8FD8FF"; ctx.beginPath(); ctx.arc(x0 + (wide * (s.to - c.from)) / (c.secs * 60), 908, s.gold ? 10 : 8, 0, 7); ctx.fill(); }
    for (const k of f.run.crashes) if (k.t <= t && k.t >= c.from) { ctx.fillStyle = "#FF3B5C"; const x = x0 + (wide * (k.t - c.from)) / (c.secs * 60); ctx.fillRect(x - 3, 896, 6, 24); }
  });
}
