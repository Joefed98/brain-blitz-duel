/* Iron Wall, look A: today's 2D battlefield upgraded: a painted evening sky over a rendered valley, tanks, wall and gun as sprites in layers. */
import { W, H, SS, frame, canvas, mount, imgs, header, rng, glow, sprite, bloom, done } from "./kit.js";
import { sky, sight } from "./bastion-sky.js";
if (frame[0] === "b") { const m = await import("./bastion3.js"); if (frame !== "b") await import("./bastion-end.js"); await (m.FR[frame])(); await done(); } else {
  const A = "./assets/bastion/dusk-", I = await imgs({ land: A + "land-cast.webp", wall: A + "wall.webp", gun: A + "gun.webp", smoke0: "./assets/fx/smoke0.webp", smoke1: "./assets/fx/smoke1.webp", burn0: "./assets/fx/burn0.webp", fire1: "./assets/fx/fire1.webp" }), g = canvas(); mount(g);
  await header({ id: "bastion", name: "Iron Wall", score: 84, left: 0.52 });
  sky(g, { mode: "dusk", sun: { x: 306, y: 92 } }); g.drawImage(I.land, 0, 0, W, H);
  // The far medium, knocked out on the hill: fire at the hatch, smoke leaning off down the wind.
  const r = rng(4), F = { x: 306, y: 238 }; for (let i = 8; i >= 0; i--) sprite(g, i % 2 ? I.smoke1 : I.smoke0, F.x - i * 5 - i * i * 0.7, F.y - 12 - i * 17, 24 + i * 9, { rot: r() * 6, a: 0.78 - i * 0.07, filter: `brightness(${0.62 + i * 0.05}) saturate(0.7)` }); sprite(g, I.burn0, F.x + 1, F.y - 7, 30, { op: "screen" }); glow(g, F.x, F.y - 4, 44, "#ff7a28", 0.55);
  g.drawImage(I.wall, 0, 0, W, H); g.drawImage(I.gun, 0, 0, W, H);
  const M = globalThis.MUZ ?? { x: 258, y: 471 }; glow(g, M.x, M.y, 72, "#ff4a14", 0.75); glow(g, M.x, M.y, 30, "#ffa040", 1); glow(g, M.x, M.y, 12, "#fff2cc", 1);
  sight(g, 225, 415); const c = canvas(); c.drawImage(g.canvas, 0, 0, W, H); bloom(g, c.canvas, { blur: 8, a: 0.12, bright: 0.9 }); await done();
}
