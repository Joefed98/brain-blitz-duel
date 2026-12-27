/**
 * The Squad page's rows (27 Dec 2026; docs/cast/README.md): Captain Joulz, then the cast, with what this player owns, who
 * they play as and where a locked character comes from. Pure: ownership is the server's answer (the inventory), never this page's.
 */
import { CAST, CAST_GAMES, CHARACTER_IDS, characterOf, type CharacterId } from "@/lib/arcade/cast/cast";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { MyIdentity } from "@/lib/identity/identityApi";
import { PLACEMENT_MATCHES } from "@/lib/rated/glicko.config";
import { formatCoins } from "@/lib/shop/packs";

export interface SquadMember {
  id: CharacterId | "captain";
  /** The catalogue item the slot holds; null for the Captain (an empty slot). */
  item: string | null;
  name: string;
  finish: string;
  light: readonly [number, number, number];
  /** Light moves inside the armour. */
  flows: "drift" | "gleam" | null;
  /** The way to this one isn't open to this player yet (the Shop and the pass open to everyone later): shown, and said to be on the way. */
  soon: boolean;
  owned: boolean;
  playing: boolean;
  /** Where a locked one comes from, or null (owned, or not open yet). `done` of `of`: matches or levels, where it is counted. */
  earn: { from: "ranked" | "shop" | "pass"; line: string; unit?: string; done?: number; of?: number } | null;
}

/** Where each comes from (Joe, 27 Dec 2026): the catalogue's own source, price and pass level, which cast-check holds these to. */
export type CharacterRoute = { from: "ranked" } | { from: "shop"; coins: number } | { from: "pass"; level: number };
export const CHARACTER_ROUTES: Readonly<Record<CharacterId, CharacterRoute>> = {
  switch: { from: "ranked" },
  relay: { from: "pass", level: 30 },
  luna: { from: "shop", coins: 1600 },
  surge: { from: "shop", coins: 1600 },
  bank: { from: "shop", coins: 2800 },
  veil: { from: "pass", level: 60 },
};

/** What is open to this player and how far along they are. */
export interface SquadProgress {
  /** The placement matches played (the Placed badge's own count). */
  placed: number;
  shopOpen: boolean;
  passOpen: boolean;
  /** Their pass level; null until it is known. */
  passLevel: number | null;
}
const upTo = (n: number, of: number): number => Math.max(0, Math.min(of, n));
function wayTo(id: CharacterId, p: SquadProgress): SquadMember["earn"] {
  const r = CHARACTER_ROUTES[id];
  if (r.from === "ranked") return { from: r.from, line: `Finish your ${PLACEMENT_MATCHES} placement matches`, unit: "placement matches", done: upTo(p.placed, PLACEMENT_MATCHES), of: PLACEMENT_MATCHES };
  if (r.from === "shop") return p.shopOpen ? { from: r.from, line: `In the Shop for ${formatCoins(r.coins)} coins` } : null;
  if (!p.passOpen) return null;
  const line = `Free at level ${r.level} of the season pass`;
  return p.passLevel === null ? { from: r.from, line } : { from: r.from, line, unit: "pass levels", done: upTo(p.passLevel, r.level), of: r.level };
}

const CAPTAIN = { name: "Captain Joulz", finish: "Black and gold", light: [255, 189, 38] } as const;

/** Everyone in order. */
export function squadMembers(me: Pick<MyIdentity, "owned" | "loadout">, progress: SquadProgress): SquadMember[] {
  const equipped = characterOf(me.loadout?.gameLooks?.["character"]);
  return [
    { id: "captain", item: null, ...CAPTAIN, flows: null, soon: false, owned: true, playing: equipped === null, earn: null },
    ...CHARACTER_IDS.map((id): SquadMember => {
      const { item, name, finish, light, flows = null } = CAST[id];
      const owned = me.owned.has(item);
      const earn = owned ? null : wayTo(id, progress);
      return {
        id,
        item,
        name,
        finish,
        light,
        flows,
        soon: !owned && !earn,
        owned,
        playing: equipped === id,
        earn,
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
