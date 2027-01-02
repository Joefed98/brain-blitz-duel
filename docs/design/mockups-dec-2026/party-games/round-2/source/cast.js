// The TV show session's own sixteen players, so the two sets of mockups show the same room. c is the app's player colour.
import { css } from "../../source/kit.js";
const P = (id, name, c, art, frame, mark) => [id, { id, name, c, art, frame, mark }];
export const CAST = Object.fromEntries([
  P("sam", "Sam", 26, "aurora", "diamond"), P("priya", "Priya", 3, "sunset", "obsidian"), P("jo", "Jo", 24, "neon-skyline", "obsidian"), P("nkechi", "Nkechi", 1, "grid-runner", "bronze"),
  P("ali", "Ali", 4, "neon-pulse", "neon-circuit"), P("kit", "Kit", 16, "galaxy", "silver"), P("bart", "Bart", 8, "circuit", "plain", "Ba"), P("freya", "Freya", 14, "frost", "silver"),
  P("rowan", "Rowan", 25, "emerald", "plain"), P("hana", "Hana", 6, "neon-wave", "bronze"), P("bilal", "Bilal", 13, "hexes", "obsidian", "Bi"), P("oskar", "Oskar", 27, "lava", "plain"),
  P("dev", "Dev", 5, "static", "silver"), P("tamsin", "Tamsin", 18, "crimson", "bronze"), P("lu", "Lu", 20), P("marcus", "Marcus", 15),
]);
export const FOUR = ["sam", "priya", "jo", "nkechi"], ALL = Object.keys(CAST);
export const col = (id) => css(`--jz-player-${CAST[id].c}`);
export const nm = (id) => CAST[id].name;
const lum = (h) => { const n = parseInt(h.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };
export const inkOf = (id) => (lum(col(id)) > 0.4 ? "#070709" : "#ffffff");
