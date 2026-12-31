import { deal, play } from "./sim.js"; import { WAYS, follow, memory, stage, trail } from "./draw.js";
/** window.scene({way, seed, who, bot, from, to, …}) then window.frame(i) draws tick i and gives back a picture. */
let S, R, C, M, at;
window.scene = async (o) => { S = await stage(structuredClone(WAYS[o.way ?? "sides"]), "/", o.ss ?? 2); C = o.course ?? deal(o.seed, o.length); if (!o.rec) { const p = play(C, o.who ?? "master", o.bot ?? 7, o.tune, true); R = p.rec; } else R = o.rec; M = memory(); at = -1; window.opts = o; document.body.append(S.canvas); S.canvas.style.width = "390px"; return { ticks: R.length, z: R.at(-1).z }; };
const tween = (R, M, i) => { const k = Math.min(Math.floor(i), R.length - 1), q = i - k, f = R[k], n = R[k + 1]; if (q < 0.01 || !n) return [f, M]; const mix = (p) => f[p] + (n[p] - f[p]) * q; return [{ ...f, t: mix("t"), z: mix("z"), v: mix("v"), holdAge: (f.holdAge ?? 0) + q / 60 }, { ...M, beat: M.beat + (q / 60) * (1.15 + f.v * 0.055) }]; };
window.frame = (i, type = "image/jpeg", q = 0.95) => { i = Math.min(i, R.length - 1); if (Math.floor(i) < at) { M = memory(); at = -1; } while (at < Math.floor(i)) { at++; follow(M, R[at], C, S.L); trail(M, R[at], S.him(R[at], R[at].t, M)); } S.draw(C, ...tween(R, M, i), window.opts); return new Promise((ok) => S.canvas.toBlob((b) => ok(b), type, q)); };
window.info = (i) => R[i];
window.ready = true;
