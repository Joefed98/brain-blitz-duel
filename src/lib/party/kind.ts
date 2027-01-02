/**
 * The kind of room (2 Jan 2027; signed: docs/design/mockups-dec-2026/rooms-practice on PR 958, round 4): Classic, on everyone's own
 * phone; Party, live games on the TV; Mixed, some of each. Read here and nowhere else. A room made without the three pictures has no
 * kind, and its lobby and its deal are exactly what they were.
 */
import { DEFAULT_SETTINGS, picksLine, presetOf, roundCap, withKind, type RoomSettings } from "@/lib/duel/roomSettings";

export const ROOM_KINDS = ["classic", "party", "mixed"] as const;
export type RoomKind = (typeof ROOM_KINDS)[number];
export const isRoomKind = (value: unknown): value is RoomKind => (ROOM_KINDS as readonly unknown[]).includes(value);

/** Null for a room made without the three pictures. */
export function roomKind(settings: RoomSettings): RoomKind | null {
  if (settings.party) return settings.party.mixed ? "mixed" : "party";
  return settings.classic ? "classic" : null;
}

/** The same settings as another kind. A party room's "show the last round" stays as the host left it. */
export function asKind(settings: RoomSettings, kind: RoomKind): RoomSettings {
  if (kind === "classic") return withKind(settings, { classic: true });
  const showLastRound = settings.party?.showLastRound ?? true;
  return withKind(settings, { party: kind === "mixed" ? { showLastRound, mixed: true } : { showLastRound } });
}

/** How a Mixed room's rounds fall (deal.ts): the phones take the odd one. */
export const mixedSplit = (rounds: number): { phones: number; tv: number } => ({ phones: Math.ceil(rounds / 2), tv: Math.floor(rounds / 2) });

interface KindWords {
  /** The picture's own words. */
  name: string;
  line: string;
  detail: string;
  /** The gold button under the three. */
  create: string;
  /** The lobby's top. */
  room: string;
  lobby: string;
}
export const KIND_WORDS: Readonly<Record<RoomKind, KindWords>> = {
  classic: {
    name: "Classic",
    line: "On your own phones",
    detail: "Everyone plays the same timed rounds on their own phone.",
    create: "Create a Classic room",
    room: "Classic room",
    lobby: "Same rounds, on your own phone",
  },
  party: {
    name: "Party",
    line: "Together on the TV",
    detail: "Live games on the TV. Phones are the controllers.",
    create: "Create a Party room",
    room: "Party room",
    lobby: "Your phone is the controller",
  },
  mixed: {
    name: "Mixed",
    line: "Switch screens between rounds",
    detail: "Some rounds on your phones, some live on the TV.",
    create: "Create a Mixed room",
    room: "Mixed room",
    lobby: "Screens switch between rounds",
  },
};

/** The lobby's one line of settings, for a room with a kind: "All categories, 6 rounds", "Party games, 6 rounds", "3 on phones, 3 on the TV". */
export function kindSettingsLine(settings: RoomSettings, kind: RoomKind): string {
  const rounds = `${settings.rounds} ${settings.rounds === 1 ? "round" : "rounds"}`;
  if (kind === "party") return `Party games, ${rounds}`;
  if (kind === "mixed") {
    const { phones, tv } = mixedSplit(settings.rounds);
    return `${phones} on phones, ${tv} on the TV`;
  }
  // "Mixed" is a kind of room here, so the preset of that name says what it is.
  return `${presetOf(settings.picks) === "mixed" ? "All categories" : picksLine(settings.picks)}, ${rounds}`;
}

/**
 * What a room's ordinary rounds are drawn from. Party rounds are laid over them as the room starts (docs/live/party-games.md), so there
 * must be one under each: where a Party or Mixed room's picks hold fewer games than it has rounds, every category is drawn from.
 */
export const drawnFrom = (settings: RoomSettings): RoomSettings =>
  settings.party && roundCap(settings.picks, settings.joulz) < settings.rounds ? { ...settings, picks: [...DEFAULT_SETTINGS.picks] } : settings;
