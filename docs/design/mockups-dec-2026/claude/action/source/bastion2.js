/* Iron Wall, look A: today's drawn 2D look, upgraded. A painted sky, the inked plate from art/plate.py, then the live parts over it. */
import { W, H, TAU, canvas, mount, imgs, rng, lerp, clamp, smooth, glow, sprite, noise2, field } from "./kit.js";
import { PT, at, reload, cross, charge } from "./bastion.js";
const A = "./assets/bastion/", F = "./assets/fx/", mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
function sky(g) {
  const n = noise2(23), top = [58, 84, 124], mid = [120, 146, 176], low = [250, 208, 150], sx = 430, sy = 150;
  // Clouds as a painter lays them: three masses, each with a lit edge, a body and a shaded base.
  const mass = [[34, 46, 1.0, 5], [96, 34, 0.8, 41], [146, 22, 0.55, 77]];
  field(g, (x, y) => { if (y > 240) return [...low, 255];
    const t = clamp(y / 215); let c = t < 0.55 ? mix(top, mid, t / 0.55) : mix(mid, low, (t - 0.55) / 0.45); const d = Math.hypot((x - sx) / 330, (y - sy) / 190); c = mix(c, [255, 221, 162], Math.pow(clamp(1 - d), 1.7) * 0.85);
    for (const [cy, h, k, o] of mass) { const f = (X, Y) => n.fbm(X * 0.0105 * (1.35 - k * 0.4) + o, Y * 0.026 * (1.35 - k * 0.4) + o * 0.7, 4) - 0.50 - Math.pow(Math.abs(Y - cy) / (h * 1.5), 2) * 0.16, v = f(x, y); if (v <= -0.012) continue; const lit = clamp(0.5 + (v - f(x + 9, y - 5)) * 7.5), a = smooth(-0.012, 0.022, v) * k; const L = lit * 4, s = (Math.floor(L) + clamp((L % 1 - 0.5) * 3 + 0.5)) / 4; c = mix(c, mix([92, 104, 134], [255, 233, 200], s), a * 0.92); }
    return [...c, 255];
  }, 1.5);
}
export async function paintA() {
  const I = await imgs({ plate: A + "plate.webp", s0: F + "smoke0.webp", s1: F + "smoke1.webp", dust: F + "dust0.webp", fire: F + "fire0.webp" }), g = mount(canvas()), r = rng(6);
  sky(g); g.drawImage(I.plate, 0, 0, W, H);
  // The burnt wreck up the road: a leaning column behind the trees' tops, clear of every target.
  const w = at(...PT.wreck);
  for (let i = 0; i < 17; i++) { const t = i / 16; sprite(g, i % 2 ? I.s0 : I.s1, w.x + 6 + t * t * 34 + (r() - 0.5) * (5 + t * 16), w.y - 6 - t * 205, 26 + t * 70, { rot: r() * TAU, a: 0.80 - t * 0.52, filter: `brightness(${(0.75 + t * 0.75).toFixed(2)}) contrast(1.15)` }); }
  sprite(g, I.fire, w.x + 2, w.y - 6, 27, { rot: 0.5, op: "lighter" }); sprite(g, I.fire, w.x + 9, w.y - 11, 19, { rot: 2.1, op: "lighter" }); glow(g, w.x + 4, w.y - 5, 34, "#ff7a24", 0.5);
  // Dust: pale road dust low behind the wheels and round the thrown track. It trails a tank, it never covers one.
  const puff = (x, y, n, s, dx, dy, a) => { for (let i = 0; i < n; i++) { const t = i / n; sprite(g, I.dust, x + dx * t + (r() - 0.5) * s * 0.5, y + dy * t + (r() - 0.5) * s * 0.25, s * (0.65 + t * 0.9), { rot: r() * TAU, a: a * (1 - t * 0.6), h: s * (0.45 + t * 0.6), filter: "brightness(2.5) saturate(0.55)" }); } };
  const k = at(...PT.track); puff(k.x - 4, k.y + 15, 9, 24, -34, 3, 0.62); puff(364, 337, 8, 15, 30, -2, 0.6); puff(173, 318, 6, 12, -24, -4, 0.5);
  charge(g, at(...PT.muzzle), 1); const t = at(...PT.turret); cross(g, t.x, t.y - 4); reload(g, 0.47);
}
