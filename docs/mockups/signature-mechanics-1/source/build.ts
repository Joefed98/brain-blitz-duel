/**
 * Builds the gallery: per game, today's four frames (live renderer), the new four (mockup), the sheet, the frames and
 * the 8 s clip's frames (assemble.py makes the WebP).
 *
 *   bun docs/mockups/signature-mechanics-1/source/build.ts [games…]
 */
import "./fonts";
import { join } from "node:path";
import { save, sheet, writeFrames, type Canvas } from "./kit";

const OUT = new URL("../", import.meta.url).pathname;
const SCRATCH = process.env.SIG_SCRATCH ?? "/tmp/sig-clips";
const COLS = ["Mid-play", "The signature moment", "Win", "Loss"];
const MODS: Record<string, { file: string; title: string; sub: string }> = {
  highrise: { file: "./highrise", title: "High Rise · counterbalanced floors", sub: "Balance + reinforcement: every floor moves the centre of mass; steel floors carry overhang; wind forecast. Mid-play shows a rival." },
  hover: { file: "./hover", title: "Hover · momentum gates", sub: "Momentum gates + visible currents: pass each gate climbing, falling or level; flight arcs replace stars. Mid-play shows a rival." },
  roofbound: { file: "./roofbound", title: "Roofbound · surface abilities", sub: "Stone, crystal, rough rock: read the surfaces ahead and plan the route; no charged wall, no flip bonus. Mid-play shows a rival." },
  spacewalk: { file: "./spacewalk", title: "Spacewalk · moving convoy routes", sub: "Convoys + deliveries: the ship you board names the bay; routes lit ahead; no no-stop streak. Mid-play shows a rival." },
  breaker: { file: "./breaker", title: "Breaker · pierce shot", sub: "Today's hit-point angle; dead centre pierces gold armour; one predictable multiball; no capsules. Mid-play shows a rival." },
  moonclimb: { file: "./moonclimb", title: "Moon Climb · wall launches", sub: "Launches + lantern kicks: tap for a flat leap, crouch for a high one; marked ledges; no scrolls or flow. Mid-play shows a rival." },
};
const list = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MODS);
for (const g of list) {
  const m = MODS[g]!;
  const mod = (await import(m.file)) as { today(): Promise<Canvas[]>; newFrames(): Canvas[] | Promise<Canvas[]>; clip(): Canvas[] | Promise<Canvas[]> };
  const today = await mod.today();
  const next = await mod.newFrames();
  ["mid", "signature", "win", "loss"].forEach((k, i) => {
    save(join(OUT, "frames", g, `today-${k}.webp`), today[i]!);
    save(join(OUT, "frames", g, `new-${k}.webp`), next[i]!);
  });
  sheet(m.title, m.sub, COLS, today, next, join(OUT, "sheets", `${g}-390x844.webp`));
  const clip = await mod.clip();
  writeFrames(join(SCRATCH, g), clip);
  console.log(`${g}: sheet, 8 frames, ${clip.length} clip frames`);
}
