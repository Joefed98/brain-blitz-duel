/** Circuit Duel's pictures by real play (recipe.ts): the made-up master's taps for the win, no taps for the burnout. */
import { circuit3Run, PLAYERS } from "../../circuit3-bots";
import type { Recipes } from "./recipe";

export default {
  easy: { level: "easy", play: (ctx) => ctx.wait(1500) },
  expert: { level: "expert", play: (ctx) => ctx.wait(1500) },
  // Overdrive left alone: the stage holds that itself, so a log's own would be let go.
  win: { audit: (p) => ({ events: circuit3Run({ ...PLAYERS.master, od: false }, p.seed as number, "normal").events }) },
  "loss-burnout": { audit: () => ({ events: [] }) },
} satisfies Recipes;
