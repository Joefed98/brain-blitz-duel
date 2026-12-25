/**
 * The shop art build (Joe, 24 Dec 2026; docs/design/shop-art-dec24/): forty weak items built again as modelled, lit
 * scenes, and four new ones. Each item listed here draws its new render (card-art5 / frame5 / nc5: a new file name, so
 * no phone keeps the old picture) through the third pass's composers. Its scene is in scripts/identity-art/shop_*.py.
 */
import type { Showpiece } from "./showpieces";

const short = (id: string) => id.slice(id.indexOf(".") + 1);

export const SHOP_CARD_ARTS: Record<string, { live: Showpiece }> = {
  // Rings of light fall down the well: the web of tubes holds, a swell passes through three rings inwards.
  "card-art.grid": { live: { key: "gd", layers: ["web", "a", "b", "c"], motion: { web: "steady", a: "wave", b: "wave", c: "wave" }, period: 3.6 } },
  // Current leaves the chip and runs out along the tracks, near to far.
  "card-art.circuit": { live: { key: "ci", layers: ["core", "a", "b", "c"], motion: { core: "breathe", a: "wave", b: "wave", c: "wave" }, period: 2.8 } },
  // A wave of light crosses the wall of lamps; every lamp keeps a low glow.
  "card-art.dots": { live: { key: "dt", layers: ["all", "a", "b", "c"], motion: { all: "steady", a: "wave", b: "wave", c: "wave" }, period: 1.8 } },
  // The core breathes; two sets of arcs trade places round it.
  "card-art.tier.charge": { live: { key: "tch", layers: ["core", "a", "b"], motion: { core: "breathe", a: "twinkle", b: "twinkle" }, period: 2 } },
  // The sun through the wave swells, and a glint rides round its face.
  "card-art.tier.surge": { live: { key: "tsu", layers: ["through", "spray"], motion: { through: "breathe", spray: "breathe" }, period: 4.5, run: { layers: ["through"], colour: "#D8FAFF", period: 5, width: 60 } } },
  "card-art.emerald": { live: { key: "em", layers: ["heart", "edge"], motion: { heart: "breathe", edge: "steady" }, period: 4.5, run: { layers: ["edge"], colour: "#E0FFF0", period: 5.5, width: 44 } } },
  // The light behind the crystal breathes; its facets catch in turn.
  "card-art.frost": { live: { key: "fr", layers: ["light", "a", "b", "c"], motion: { light: "breathe", a: "wave", b: "wave", c: "wave" }, period: 5.4 } },
  // The signal tears: the two colours trade places either side of the bolt.
  "card-art.static": { live: { key: "st", layers: ["bolt", "cyan", "magenta"], motion: { bolt: "flicker", cyan: "twinkle", magenta: "twinkle" }, period: 1.7 } },
  // The trace holds a low light; the beat runs along it.
  "card-art.neon-pulse": { live: { key: "np", layers: ["line", "a", "b", "c"], motion: { line: "steady", a: "wave", b: "wave", c: "wave" }, period: 2.4 } },
  // The crater breathes; the heat runs down the channels.
  "card-art.lava": { live: { key: "lv", layers: ["crater", "a", "b", "c"], motion: { crater: "breathe", a: "wave", b: "wave", c: "wave" }, period: 3.4 } },
  // The streets' light trails run through the city.
  "card-art.neon-city": { live: { key: "ct", layers: ["glass", "a", "b", "c"], motion: { glass: "steady", a: "wave", b: "wave", c: "wave" }, period: 2.6 } },
  // New (A): the disc's light goes round the hole, a swell every third of a turn.
  "card-art.event-horizon": { live: { key: "eh", layers: ["sky", "disc", "a", "b", "c"], motion: { sky: "steady", disc: "steady", a: "wave", b: "wave", c: "wave" }, period: 5 } },
  // New (B): the low sun swells, the lamps hum, the leaves catch the light.
  "card-art.maple-dusk": { live: { key: "md", layers: ["sun", "lamps", "leaves"], motion: { sun: "breathe", lamps: "breathe", leaves: "breathe" }, period: 5 } },
};

/** The frames built again: how their light layers move (drawn plainly over the frame, their own alpha), and the colour
    of the light that crosses the metal now and then (`sweep`, the shine pass of 25 Dec 2026). */
export const SHOP_FRAMES: Record<string, { key: string; layers: Showpiece["motion"] & object; period: number; sweep?: string }> = {
  "frame.gold": { key: "fgo", layers: {}, period: 6 },
  "frame.obsidian": { key: "fob", layers: { seam: "breathe", gems: "breathe" }, period: 4.6 },
  "frame.bronze": { key: "fbr", layers: { vents: "breathe" }, period: 4 },
  "frame.silver": { key: "fsi", layers: { gems: "breathe" }, period: 4.4 },
  // The stones' fire moves from cut to cut.
  "frame.diamond": { key: "fdi", layers: { a: "wave", b: "wave", c: "wave" }, period: 3.6, sweep: "#F0FBFF" },
  // Current runs round the rail.
  "frame.neon-circuit": { key: "fnc", layers: { core: "breathe", a: "wave", b: "wave", c: "wave" }, period: 2.6 },
  "frame.championship": { key: "fch", layers: { ruby: "breathe" }, period: 4.2, sweep: "#FFF2D0" },
  "frame.s1-surge": { key: "fsu", layers: { water: "breathe" }, period: 4, sweep: "#D8FAFF" },
  // New (D): flame runs along the feathers; the wings glow and settle.
  "frame.firebird": { key: "ffb", layers: { a: "twinkle", b: "twinkle", wings: "breathe" }, period: 2.6, sweep: "#FFE2B4" },
};

/** The name colours built again (nc5). */
export const SHOP_NAMES: readonly string[] = ["name-colour.chrome", "name-colour.sapphire", "name-colour.amethyst", "name-colour.neon-red", "name-colour.electric-orange"];

// Only changed files need a new URL on phones.
const polished = new Set([
  "frame.s1-surge", "frame.championship", "frame.firebird", "frame.diamond", "frame.bronze", "frame.silver", "frame.gold",
  "card-art.tier.charge", "card-art.emerald", "card-art.neon-pulse",
  "name-colour.chrome", "name-colour.sapphire", "name-colour.amethyst",
]);
// The shine pass (25 Dec 2026, docs/design/shop-art-dec24/shine/): colour, light and gleam.
const shone = new Set(["frame.s1-surge", "frame.championship", "frame.firebird", "frame.diamond", "card-art.tier.charge"]);
const version = (id: string) => (shone.has(id) ? 7 : polished.has(id) ? 6 : 5);
export const shopArtPiece = (id: string): string | null => (SHOP_CARD_ARTS[id] ? `card-art${version(id)}.${short(id)}` : null);
export const shopFramePiece = (id: string): string | null => (SHOP_FRAMES[id] ? `frame${version(id)}.${short(id)}` : null);
export const shopNamePiece = (id: string): string | null => (SHOP_NAMES.includes(id) ? `nc${version(id)}.${short(id)}` : null);
