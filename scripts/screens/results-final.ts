/**
 * The results and leaderboards build (24 Dec 2026; docs/design/room-finish/final on PR 846): the signed mockups' own
 * rooms, for theme-check, no-wrap-check and scripts/shots/results-final-shots.ts. The players, places, gains and totals
 * are the mockups' (Maya, Kit, Jo, Sol, Bea and Finn after round 3 of 6, round 5 and the finish), as stored round
 * scores, so every figure on the page comes from the app's own standings. Found by scripts/area-screens.ts.
 */
import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

type Room = ReturnType<ReturnType<typeof room>>;
type Phase = "standings" | "winner_reveal" | "finished";

export const SIX = ["Maya", "Kit", "Jo", "Sol", "Bea", "Finn"];
export const LONG_SIX = ["Alexandria Elizabeth Fox", "Kieran Montgomery Rhodes", "Josephine Watkins Taylor", "Solange Fernandes Brooks", "Beatrice Mitchell Wilson", "Finnegan Richards Cooper"];
export const SIXTEEN = [...SIX, "Rae", "Gus", "Ari", "Lex", "Dev", "Nia", "Mo", "Luca", "Kim", "Lou"];

/** Rounds 1 to 3 (Maya climbs from 4th to 1st on the best round). */
const AFTER_3 = [
  [165, 160, 195],
  [174, 170, 172],
  [185, 180, 142],
  [156, 150, 186],
  [177, 174, 135],
  [164, 160, 140],
];
/** Rounds 1 to 6: 863 to 781 after round 5, 1048 to 932 at the finish. */
const TO_6 = [
  [165, 160, 195, 168, 175, 185],
  [174, 170, 172, 155, 189, 185],
  [185, 180, 142, 154, 156, 168],
  [156, 150, 186, 151, 162, 168],
  [177, 174, 135, 123, 183, 177],
  [164, 160, 140, 159, 158, 151],
];
const REST = [
  [155, 155, 137], [150, 150, 134], [145, 145, 131], [140, 140, 128], [135, 135, 125],
  [130, 130, 122], [125, 125, 119], [120, 120, 116], [115, 115, 113], [110, 110, 110],
];

const card = (colour: number, cardArt: string, frame: string) => ({ avatarId: "captain-joulz", colour, gem: null, cardArt: `card-art.${cardArt}`, frame: `frame.${frame}`, nameColour: null, badges: [], title: "rookie" });
const CARDS = [
  card(7, "galaxy", "silver"),
  card(18, "lava", "plain"),
  card(0, "neon-city", "gold"),
  card(5, "aurora", "plain"),
  card(8, "neon-pulse", "plain"),
  card(14, "sunset", "plain"),
];
const COLOURS = [7, 18, 0, 5, 8, 14, 1, 2, 3, 4, 6, 9, 10, 11, 12, 13];

interface Opts {
  names?: string[];
  scores: number[][];
  /** The slot this phone plays (1-based). */
  me: number;
  /** The room's round count. */
  of: number;
  next?: string;
  scoring?: "total" | "placings";
  /** Seats that dropped out (inactive), 1-based. */
  gone?: number[];
  /** Extra ms used by a seat in the last round (tie-breaks). */
  slower?: Record<number, number>;
  /** Everyone used the same time, so equal scores share a place. */
  level?: boolean;
}

/** The harness's seat 1 is this phone's player, so the wanted player is dealt into it and the rest keep their order. */
function build(phase: Phase, o: Opts): Pick<ThemeScreen, "room" | "globals"> {
  const n = o.scores.length;
  const names = o.names ?? SIX;
  const order = [o.me - 1, ...Array.from({ length: n }, (_, i) => i).filter((i) => i !== o.me - 1)];
  const rounds = o.scores[0]!.length;
  const make = room(phase === "finished" ? "finished" : "in_progress", phase === "finished" ? "result" : phase, {
    players: n,
    rounds,
    ...(phase === "winner_reveal" ? { finalRound: true } : {}),
    scoring: o.scoring ?? "total",
    colours: (slot) => COLOURS[order[slot - 1]!]!,
    scores: (slot, round) => o.scores[order[slot - 1]!]![round - 1]!,
  });
  const drawn = (): Room => {
    const r = make() as Room;
    const d = r.duel as Record<string, unknown>;
    d["round_count"] = o.of;
    const types = [...(d["round_order"] as string[])];
    while (types.length < o.of) types.push(types.length === rounds ? (o.next ?? "matchup") : "matchup");
    if (o.next && rounds < o.of) types[rounds] = o.next;
    d["round_order"] = types;
    r.players = r.players.map((p, i) => ({ ...p, last_seen_at: new Date(Date.now() + 120_000).toISOString(), display_name: names[order[i]!]!, ...(o.gone?.includes(order[i]! + 1) ? { status: "inactive" } : {}) })) as never;
    r.results = r.results.map((x) => {
      const i = order[x.player_slot - 1]!;
      return { ...x, ms_remaining: 20_000 - (o.level ? 0 : i * 900) - (x.round_number === rounds ? (o.slower?.[i + 1] ?? 0) : 0) };
    }) as never;
    return r;
  };
  const cards = Object.fromEntries(order.flatMap((i, at) => (i < 6 ? [[`p${at + 1}`, { card: CARDS[i], playerNumber: 40 + i, tier: null }]] : [])));
  return { room: drawn, globals: { __harnessRoomCards: { cards, hiddenOutside: [] } } };
}

const LUCA = [...AFTER_3, ...REST];
const long16 = (extra: number[]) => LUCA.map((r) => [...r, ...extra.map((x, i) => Math.max(0, x - Math.floor(r[i]! / 40)))]);

const base = { mode: "room" as const, waitMs: 2800 };
export const RESULTS_FINAL: ThemeScreen[] = [
  { name: "results: standings, six, Sol", ...base, ...build("standings", { scores: AFTER_3, me: 4, of: 6, next: "rings" }) },
  { name: "results: standings, six, Maya leads", ...base, ...build("standings", { scores: TO_6.map((r) => r.slice(0, 5)), me: 1, of: 6, next: "matchup" }) },
  { name: "results: standings, sixteen, Luca", ...base, ...build("standings", { names: SIXTEEN, scores: LUCA, me: 14, of: 6, next: "rings" }) },
  { name: "results: standings, long names", ...base, ...build("standings", { names: LONG_SIX, scores: AFTER_3, me: 4, of: 6, next: "rings" }) },
  { name: "results: standings, Finn has left", ...base, ...build("standings", { scores: AFTER_3.map((r, i) => (i === 5 ? [164, 160, 0] : r)), me: 4, of: 6, next: "rings", gone: [6] }) },
  { name: "results: standings, level on points", ...base, ...build("standings", { scores: AFTER_3.map((r, i) => (i === 1 ? [174, 170, 176] : r)), me: 2, of: 6, next: "rings" }) },
  { name: "results: standings, placings room", ...base, ...build("standings", { scores: AFTER_3, me: 4, of: 6, next: "rings", scoring: "placings" }) },
  { name: "results: duel standings, all square", ...base, ...build("standings", { scores: [[165, 160, 195], [174, 170, 176]], me: 2, of: 6, next: "rings", level: true }) },
  { name: "results: duel standings, level on points", ...base, ...build("standings", { scores: [[165, 160, 195], [174, 170, 176]], me: 2, of: 6, next: "rings" }) },
  { name: "results: duel standings, behind", ...base, ...build("standings", { scores: [[165, 160, 195], [174, 170, 172]], me: 2, of: 6, next: "rings" }) },
  { name: "results: winner reveal, six", ...base, ...build("winner_reveal", { scores: TO_6, me: 1, of: 6 }) },
  { name: "results: you win, six", ...base, ...build("finished", { scores: TO_6, me: 1, of: 6 }) },
  { name: "results: you finish second, six", ...base, ...build("finished", { scores: TO_6, me: 2, of: 6 }) },
  { name: "results: you finish last, six", ...base, ...build("finished", { scores: TO_6, me: 6, of: 6 }) },
  { name: "results: joint first, six", ...base, ...build("finished", { scores: TO_6.map((r, i) => (i === 1 ? [...r.slice(0, 5), 188] : r)), me: 2, of: 6, level: true }) },
  { name: "results: finish, sixteen", ...base, ...build("finished", { names: SIXTEEN, scores: long16([150, 148, 146]), me: 14, of: 6 }) },
  { name: "results: finish, placings room", ...base, ...build("finished", { scores: TO_6, me: 2, of: 6, scoring: "placings" }) },
  { name: "results: duel finish, second", ...base, ...build("finished", { scores: TO_6.slice(0, 2), me: 2, of: 6 }) },
  { name: "results: duel finish, won", ...base, ...build("finished", { scores: TO_6.slice(0, 2), me: 1, of: 6 }) },
];

/**
 * Every page above at every size (theme-check draws each in light too, scripts/area-screens.ts). The winner reveal is a
 * full-screen show, not a skinned page theme-check can read ([data-skin]); it is for the shot tools only.
 */
export default (): ThemeScreen[] => RESULTS_FINAL.filter((s) => !s.name.includes("winner reveal")).map((s) => ({ ...s, sizes: ALL_SIZES }));
