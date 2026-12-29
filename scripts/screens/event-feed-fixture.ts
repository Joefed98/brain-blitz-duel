/**
 * The event feed as the server answers it (src/lib/feed/feed.ts), for the screens and shots: the signed mockup's own cast
 * and events (docs/design/mockups-dec-2026/competitive/, direction A), a player with no friends, the longest names (16
 * characters), and one of every kind of row.
 */
import type { NameplateCard } from "../../src/design/identity/nameplate";
import type { Feed, FeedRow, FeedWho } from "../../src/lib/feed/feed";

type Cast = readonly [name: string, long: string, colour: number, avatar: string, art: string, frame: string];
const CAST = {
  me: ["You", "You", 4, "captain-joulz", "neon-skyline", "gold"],
  mar: ["Marlowe", "AlexandriaRiver1", 16, "flightpath", "galaxy", "diamond"],
  kez: ["Kez", "Sam_Speedrunner1", 0, "meteor", "static", "gold"],
  maya: ["Maya", "MegaVoltage_2026", 7, "orbit", "neon-circuit", "diamond"],
  kit: ["Kit", "Quintessential_1", 18, "iron-wall", "sunset", "obsidian"],
  sol: ["Sol", "Lightning_Bolt_7", 5, "hover", "frost", "silver"],
  bea: ["Bea", "Electromagnetic9", 8, "gemstone", "emerald", "bronze"],
  finn: ["Finn", "Supercalifragil_", 14, "pinball", "neon-wave", "neon-circuit"],
} satisfies Record<string, Cast>;

const MIN = 60_000;
/** The feeds as at `now` (the screens' fixed clock). */
export function feedFixtures(now: number): Record<"full" | "solo" | "long" | "every" | "guest", Feed> {
  const ago = (min: number) => new Date(now - min * MIN).toISOString();
  const rows = (long: boolean) => {
    const who = (id: keyof typeof CAST, friend = true): FeedWho => {
      const [name, l, colour, avatarId, art, frame] = CAST[id];
      const card: NameplateCard = { avatarId, colour, gem: null, cardArt: `card-art.${art}`, frame: `frame.${frame}`, nameColour: null, badges: [], title: null };
      return { name: long ? l : name, colour, card, ...(id === "me" ? { me: true as const } : friend ? { friend: `pub-${id}` } : {}) };
    };
    const event: FeedRow = { id: "event:1", kind: "event", at: ago(35), timed: false, event: "daily_arena:1", title: "Evening Arena", live: false, entered: false, allDay: false, startsAt: now + 5 * 3_600_000, endsAt: now + 6 * 3_600_000, entry: "Free", pick: "Mixed" };
    const king: FeedRow = { id: "king:snake", kind: "king", at: ago(60), timed: false, who: who("mar", false), game: "snake", score: 194, mine: null };
    const badge: FeedRow = { id: "badge:1", kind: "badge", at: ago(60 * 26), timed: true, who: who("me"), badge: "hot-streak", name: "Hot Streak", rule: "Win 5 ranked matches in a row." };
    const near: FeedRow = { id: "near:1", kind: "near", at: ago(70), timed: false, who: who("sol", false), ahead: 30, next: true, country: "GB", tier: "surge" };
    const daily: FeedRow = { id: "daily:1", kind: "daily", at: ago(100), timed: false, who: who("finn", false), daily: "puzzle", total: 1142, shared: 1 };
    const full: FeedRow[] = [
      { id: "challenge:1", kind: "challenge", at: ago(2), timed: true, who: who("kez"), code: "ABCDEF", one: true, game: "matchup", score: 171, rounds: 1 },
      { id: "live:1", kind: "live", at: ago(3), timed: true, who: who("maya") },
      { id: "match:1", kind: "tier", at: ago(12), timed: true, who: who("bea"), label: "Surge III", tier: "surge", rating: 1503, placed: false },
      { id: "best:1", kind: "best", at: ago(26), timed: true, who: who("kit"), game: "racing", score: 188, mine: 171, again: true },
      event,
      { id: "match:2", kind: "result", at: ago(41), timed: true, who: who("finn"), foe: long ? "NightOwl_Gaming_" : "Priya_P", foeMe: false, score: "2–1", players: 2 },
      king,
      badge,
    ];
    const solo: FeedRow[] = [event, king, near, daily, badge];
    return { full, solo, who };
  };
  const [short, long] = [rows(false), rows(true)];
  const every: FeedRow[] = [
    { id: "challenge:2", kind: "challenge", at: ago(1), timed: true, who: long.who("kez"), code: "BCDEFG", one: false, game: null, score: null, rounds: 5 },
    { id: "match:3", kind: "passed", at: ago(8), timed: true, who: long.who("sol"), ahead: 1021, rating: 2503, tier: "storm" },
    ...long.full,
    { id: "match:4", kind: "result", at: ago(45), timed: true, who: long.who("maya"), foe: null, foeMe: true, score: null, players: 2 },
    { id: "match:5", kind: "result", at: ago(50), timed: true, who: long.who("bea"), foe: null, foeMe: false, score: null, players: 4 },
    ...long.solo.filter((r) => r.kind === "near" || r.kind === "daily"),
    { id: "mine:1", kind: "mine", at: ago(60 * 24 * 3), timed: true, who: long.who("me"), game: "racing", score: 171, level: "Normal" },
  ];
  return {
    full: { rows: short.full, noFriends: false, ranked: true },
    solo: { rows: short.solo, noFriends: true, ranked: true },
    long: { rows: long.full, noFriends: false, ranked: true },
    every: { rows: every, noFriends: false, ranked: true },
    guest: { rows: short.solo.filter((r) => r.kind === "king" || r.kind === "daily"), noFriends: false, ranked: false },
  };
}
