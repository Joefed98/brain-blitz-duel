/**
 * The cosmetics audit's test account (24 Dec 2026, docs/audit-dec24/cosmetics.md): six players wearing between them
 * every kind of item, as the database's own rows (economy_public_cards, badge_public_cards, cosmetics_public). What a
 * room, a board or the TV is sent about them is read through the app's own server code (nameplatesFor,
 * publicCosmeticsFor) over those rows, so a picture shows what other players really see, not what a fixture assumes.
 */
import { nameplatesFor } from "../../src/lib/identity/nameplates.server";
import { publicCosmeticsFor } from "../../src/lib/cosmetics/cosmetics.server";

export interface Worn {
  avatar: string;
  colour: number;
  gem: string | null;
  cardArt: string;
  frame: string;
  nameColour: string | null;
  finish?: string;
  accessory?: string;
  special?: string;
  celebration?: string;
  entrance?: string;
  reactions?: string[];
  badges: string[];
  tier: string | null;
}

/** Seat order: seat 1 is this phone's player. */
export const WORN: Worn[] = [
  { avatar: "captain-joulz", colour: 7, gem: null, cardArt: "card-art.neon-skyline", frame: "frame.gold", nameColour: "name-colour.gold-leaf", finish: "avatar-finish.holographic", accessory: "avatar-accessory.neon-bolt", celebration: "celebration.fireworks", entrance: "celebration.circuit-overload", reactions: ["reaction.neon-signs", "reaction.zap"], badges: ["friendly", "founding-player", "first-star"], tier: "volt" },
  { avatar: "captain-joulz", colour: 12, gem: null, cardArt: "card-art.neon-city", frame: "frame.neon-circuit", nameColour: "name-colour.neon-cyan", special: "avatar-special-edition.neon-captain-joulz", entrance: "celebration.circuit-overload", badges: ["first-win"], tier: "lightning" },
  { avatar: "captain-joulz", colour: 20, gem: null, cardArt: "card-art.gold-circuit", frame: "frame.diamond", nameColour: "name-colour.prism", finish: "avatar-finish.lightning-core", badges: [], tier: "top500" },
  { avatar: "captain-joulz", colour: 3, gem: null, cardArt: "card-art.lava", frame: "frame.obsidian", nameColour: "name-colour.neon-red", finish: "avatar-finish.carbon", badges: ["placed"], tier: "storm" },
  { avatar: "captain-joulz", colour: 25, gem: null, cardArt: "card-art.frost", frame: "frame.founding", nameColour: "name-colour.sapphire", finish: "avatar-finish.wireframe", badges: ["founding-player"], tier: "surge" },
  { avatar: "captain-joulz", colour: 15, gem: null, cardArt: "card-art.aurora", frame: "frame.s1-lightning", nameColour: "name-colour.amethyst", finish: "avatar-finish.chrome", badges: [], tier: "charge" },
];
export const NAMES = ["Valkyrie", "Maximilian_2026", "Kit", "Jo_Volt", "Priya", "Bartholomew_Smit"];
export const uid = (seat: number) => `00000000-0000-4000-8000-0000000000${String(seat).padStart(2, "0")}`;

const rows: Record<string, (w: Worn, i: number) => Record<string, unknown>> = {
  economy_public_cards: (w, i) => ({ user_id: uid(i + 1), username: NAMES[i], player_number: 40 + i, founding: false, avatar_id: w.avatar, accent: null, feature: null, accessory: null, background: null, colour: w.colour, gem: w.gem, card_art: w.cardArt, frame: w.frame, name_colour: w.nameColour }),
  badge_public_cards: (w, i) => ({ user_id: uid(i + 1), badges: w.badges, title: "rookie", founding_number: null }),
  cosmetics_public: (w, i) => ({ user_id: uid(i + 1), avatar_id: w.avatar, colour: w.colour, gem: w.gem, finish: w.finish ?? null, accessory: w.accessory ?? null, special: w.special ?? null, celebration: w.celebration ?? null, entrance: w.entrance ?? null, reactions: w.reactions ?? [], plus_mark: false }),
};
const client = {
  rpc: async (name: string, args: { p_user_ids: string[] }) => ({
    data: rows[name] ? WORN.map((w, i) => rows[name]!(w, i)).filter((r) => args.p_user_ids.includes(r["user_id"] as string)) : null,
    error: null,
  }),
} as never;

const seats = WORN.map((_, i) => uid(i + 1));
/** The seats' cards, exactly as the server answers them. */
const plates = await nameplatesFor(client, seats);
const cosmetics = await publicCosmeticsFor(client, seats);
const seatCard = (i: number) => ({ card: plates.get(uid(i + 1)), playerNumber: 40 + i, tier: WORN[i]!.tier });
export const ROOM_CARDS = { cards: Object.fromEntries(WORN.map((_, i) => [`p${i + 1}`, seatCard(i)])), hiddenOutside: [] };
export const TV_CARDS = Object.fromEntries(WORN.map((_, i) => [String(i + 1), seatCard(i)]));
/** The players' public cosmetics as getPublicCosmeticsFn answers them, by the harness's player keys (u1 to u6). */
export const COSMETICS = cosmetics.map((c) => ({ ...c, userId: `u${seats.indexOf(c.userId) + 1}` }));

/** The equipped slots of a seat (the player's own loadout). */
export const slotsOf = (w: Worn): Record<string, string> => ({
  "card-art": w.cardArt,
  frame: w.frame,
  ...(w.nameColour ? { "name-colour": w.nameColour } : {}),
  ...(w.finish ? { "avatar-finish": w.finish } : {}),
  ...(w.accessory ? { "avatar-accessory": w.accessory } : {}),
  ...(w.special ? { "avatar-special-edition": w.special } : {}),
  "tile-style": "tile-style.neon-grid",
});
