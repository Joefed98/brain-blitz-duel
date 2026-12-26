/**
 * The Squad page's rows (27 Dec 2026; docs/cast/README.md): Captain Joulz, then the cast, with what this player owns, who
 * they play as and how a locked character is earned. Pure: ownership is the server's answer (the inventory), never this page's.
 */
import { CAST, CAST_GAMES, CHARACTER_IDS, characterOf, type CharacterId } from "@/lib/arcade/cast/cast";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { MyIdentity } from "@/lib/identity/identityApi";
import { PLACEMENT_MATCHES } from "@/lib/rated/glicko.config";

export interface SquadMember {
  id: CharacterId | "captain";
  /** The catalogue item the slot holds; null for the Captain (an empty slot). */
  item: string | null;
  name: string;
  finish: string;
  light: readonly [number, number, number];
  owned: boolean;
  playing: boolean;
  /** What earns a locked one, or null. */
  earn: { line: string; done: number; of: number } | null;
}

const CAPTAIN = { name: "Captain Joulz", finish: "Black and gold", light: [255, 189, 38] } as const;

/** Everyone in order. `placed`: the placement matches played (the Placed badge's own count). */
export function squadMembers(me: Pick<MyIdentity, "owned" | "loadout">, placed: number): SquadMember[] {
  const equipped = characterOf(me.loadout?.gameLooks?.["character"]);
  return [
    { id: "captain", item: null, ...CAPTAIN, owned: true, playing: equipped === null, earn: null },
    ...CHARACTER_IDS.map((id): SquadMember => {
      const { item, name, finish, light } = CAST[id];
      const owned = me.owned.has(item);
      return {
        id,
        item,
        name,
        finish,
        light,
        owned,
        playing: equipped === id,
        earn: owned ? null : { line: `Finish your ${PLACEMENT_MATCHES} placement matches`, done: Math.max(0, Math.min(PLACEMENT_MATCHES, placed)), of: PLACEMENT_MATCHES },
      };
    }),
  ];
}

/** "Grappler, Moon Climb and Downhill": the games that draw the character today. */
export function squadGames(): string {
  const names = Object.keys(CAST_GAMES).map((g) => gameDisplayName(g as never));
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export const squadArt = (id: SquadMember["id"], view: "full" | "head"): string => `/captain/cast/${id}/${view}.webp`;
