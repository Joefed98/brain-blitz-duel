/** Puck Rush's second pair of hands (puckrushBot.ts): reads only what the screen shows, a moment late. */
import { gameOf, play } from "../bands";
import { personFor, type Player } from "../lib";
import { puckrushBot } from "./puckrushBot";

export const player: Player = (p, strength) =>
  play(p, puckrushBot({ game: gameOf(p), seed: p.seed, rev: Number((p as { puckRev?: number }).puckRev ?? 1), human: personFor("puckrush2", p.seed, strength), fixes: true }));
