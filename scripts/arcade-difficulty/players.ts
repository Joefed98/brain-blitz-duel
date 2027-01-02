/** The computer player of each game: its own one in players/, else the game's skill-band player. */
import { existsSync } from "node:fs";
import type { PuzzleType } from "../../src/lib/duel/types";
import { bandPlayer } from "./bands";
import type { Player } from "./lib";

/** `second`: a second pair of hands, written apart from the first (second/<type>.ts), so a level is not tuned to one player's habits. */
export async function playerFor(type: PuzzleType, second = false): Promise<Player> {
  if (second) return (await import(new URL(`./second/${type}.ts`, import.meta.url).href)).player;
  const own = new URL(`./players/${type}.ts`, import.meta.url);
  if (existsSync(own)) return (await import(own.href)).player;
  const bot = new URL(`../arcade-skill-bands/bots/${type}.ts`, import.meta.url);
  if (!existsSync(bot)) throw new Error(`${type}: no player`);
  return bandPlayer(type, (await import(bot.href)).bot);
}
