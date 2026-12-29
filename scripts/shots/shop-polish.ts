/** Review only. bun scripts/shots/shop-polish.ts <folder containing upgrades.png and ideas.png> */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { conceptCut } from "./shop-art-sheet";
import { HELD_DIR, STILLS_DIR } from "../shop-art-stills";

const before = "5b6c352d59e1";
const out = "docs/design/shop-art-dec24/polish";
const items = {
  "frame.s1-surge": "Season 1 Surge",
  "frame.championship": "Championship",
  "frame.firebird": "Firebird",
  "frame.diamond": "Diamond",
  "card-art.tier.charge": "Charge",
  "game-skin.apex.racing-stripes": "Racing Stripes",
  "frame.bronze": "Bronze",
  "frame.silver": "Silver",
  "frame.gold": "Gold",
  "name-colour.sapphire": "Sapphire",
  "name-colour.amethyst": "Amethyst",
  "name-colour.chrome": "Chrome",
  "avatar-accessory.neon-bolt": "Neon Bolt",
  "card-art.emerald": "Emerald",
  "card-art.neon-pulse": "Neon Pulse",
  "game-skin.top-bins.comet": "Comet",
};
mkdirSync(out, { recursive: true });
for (const [id, title] of Object.entries(items)) {
  const dir = ["frame.s1-surge", "frame.championship"].includes(id) ? HELD_DIR : STILLS_DIR;
  const old = Bun.spawnSync(["git", "show", `${before}:${dir}/${id}.webp`]);
  if (!old.success) throw Error(id);
  const shots = await Promise.all([
    loadImage(await conceptCut(process.argv[2]!, id)),
    loadImage(Buffer.from(old.stdout)),
    loadImage(readFileSync(`${STILLS_DIR}/${id}.webp`)),
  ]);
  const h = Math.round(480 * shots[2]!.height / shots[2]!.width);
  const canvas = createCanvas(1536, 160 + h);
  const g = canvas.getContext("2d");
  g.fillStyle = "#070b1a";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.font = "bold 36px sans-serif";
  g.fillStyle = "#ffffff";
  g.fillText(title, 28, 54);
  g.font = "bold 19px sans-serif";
  shots.forEach((img, i) => {
    const x = 28 + 500 * i;
    g.fillStyle = i === 2 ? "#ffcc62" : "#97def6";
    g.fillText(["Concept  /  AI reference", "Before  /  December build", "After  /  Polish"][i]!, x, 106);
    const k = Math.min(480 / img.width, h / img.height);
    g.drawImage(img, x + (480 - img.width*k)/2, 128 + (h - img.height*k)/2, img.width*k, img.height*k);
  });
  writeFileSync(`${out}/${id}.webp`, await canvas.encode("webp", 92));
}
