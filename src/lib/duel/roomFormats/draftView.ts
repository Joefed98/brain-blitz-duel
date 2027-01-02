/**
 * What the draft's screens say (2 Jan 2027; docs/stage9-rooms-tournaments/draft.md), shared by the phones and the TV so the two never
 * word the same moment differently. Pure; `name` gives a seat's name ("You" on its own phone, always the name on the TV).
 */
import { puzzleName } from "@/lib/duel/catalogue";

import type { PuzzleType } from "../types";
import { draftHistory, draftMark, type DraftRoomState } from "./draft";
import { scoutAt, scoutEdges, scoutWatch, type ScoutEdge } from "./draftScout";
import { groupOpen, type GroupDraftState } from "./groupDraft";

export type NameOf = (slot: number) => string;

const YOU = "You";
const whose = (name: string) => (name === YOU ? "your" : `${name}’s`);

/** One of the five places along the top of a room of two's draft: ban, ban, game 1, game 2, decider. */
export interface DuelPlace {
  /** Whose it is; null: the draw's. */
  slot: number | null;
  label: "Banned" | "Game 1" | "Game 2" | "Decider";
  game: PuzzleType | null;
  ban: boolean;
  now: boolean;
}

/** The five places. `decided`: the decider's light has landed (or there is no reveal to wait for). */
export function duelPlaces(state: DraftRoomState, step: number, decided: boolean): DuelPlace[] {
  const turns = draftHistory(state).map((h, i): DuelPlace => ({
    slot: h.slot,
    label: h.action === "ban" ? "Banned" : i === 2 ? "Game 1" : "Game 2",
    game: h.game,
    ban: h.action === "ban",
    now: i === step,
  }));
  return [...turns, { slot: null, label: "Decider", game: decided ? (state.decider ?? null) : null, ban: false, now: step >= 4 && !decided }];
}

/** A game's line once something has happened to it: "Banned · Kez", "Game 1 · your pick", "Game 3 · decider", "Not drawn". */
export function duelTag(state: DraftRoomState, game: PuzzleType, name: NameOf, decided: boolean): { text: string; tone: "ban" | "pick" | "decider" | "left"; slot: number | null } | null {
  const mark = draftMark(state, game);
  if (mark) {
    const late = mark.filled ? "time ran out" : null;
    if (mark.action === "ban") return { text: `Banned · ${late ?? (name(mark.slot) === YOU ? "you" : name(mark.slot))}`, tone: "ban", slot: mark.slot };
    return { text: `Game ${state.picked.indexOf(game) + 1} · ${late ?? `${whose(name(mark.slot))} pick`}`, tone: "pick", slot: mark.slot };
  }
  if (!decided) return null;
  return state.decider === game ? { text: "Game 3 · decider", tone: "decider", slot: null } : { text: "Not drawn", tone: "left", slot: null };
}

/** The signed line over the draft of two; a long list of picks is left to the lobby, so this stays one line. */
export const duelCaption = (picks: string): string => `The draft · Best of 3${picks.length <= 24 ? ` · ${picks}` : ""}`;

export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
const edgeList = (edges: readonly ScoutEdge[]) => edges.map((e) => `${puzzleName(e.game)} ${signed(e.by)}`).join(", ");

/** The signed scouting line between two seats: what `a` is ahead in, then behind in. Null when there is nothing to compare. */
export function duelScoutLine(state: DraftRoomState, a: number, b: number): { ahead: string | null; behind: string | null } | null {
  const edges = scoutEdges(state.pool, state.scout, a, b);
  if (!edges.ahead.length && !edges.behind.length) return null;
  return { ahead: edges.ahead.length ? edgeList(edges.ahead) : null, behind: edges.behind.length ? edgeList(edges.behind) : null };
}

/** A seat's best game of these, by its average; null without a figure. */
export function bestGame(games: readonly PuzzleType[], open: readonly PuzzleType[], scout: DraftRoomState["scout"], slot: number): { game: PuzzleType; average: number } | null {
  let best: { game: PuzzleType; average: number } | null = null;
  for (const game of open) {
    const average = scoutAt(games, scout, slot, game);
    if (average !== null && (!best || average > best.average)) best = { game, average };
  }
  return best;
}

/** "Kez at Meteor 171, Sam at Gemstone 160": the strongest others over the games still in. Null without figures. */
export function watchLine(state: GroupDraftState, slots: readonly number[], name: NameOf, most = 2): string | null {
  const rows = scoutWatch(state.shown, groupOpen(state), state.scout, slots, most);
  return rows.length ? rows.map((r) => `${name(r.slot)} at ${puzzleName(r.game)} ${r.average}`).join(", ") : null;
}

const listOf = (items: readonly string[]) => (items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

/** The bans' reveal in one line: what went, or that nothing did. */
export function groupOutLine(state: GroupDraftState): string {
  const out = state.out ?? [];
  return out.length ? `${listOf(out.map((g) => puzzleName(g)))} ${out.length === 1 ? "is" : "are"} out` : "Nobody banned a game, so they all stay";
}

/** Under it, in a tie: which games were level and that the room's draw settled it. */
export function groupTieLine(state: GroupDraftState): string | null {
  const tie = state.tie;
  if (!tie?.goes.length) return null;
  const each = state.counts?.[state.shown.indexOf(tie.games[0]!)] ?? 0;
  return `${tie.games.length} games tied on ${each} ${each === 1 ? "ban" : "bans"}, so the room’s draw chose`;
}

/** Who a drafted round came from: one or two names, else a count; the draw when nobody picked it. */
export function pickedBy(by: readonly number[], name: NameOf): string {
  if (!by.length) return "The room’s draw";
  // My own pick first.
  const names = [...by].map(name).sort((a, b) => Number(b === YOU) - Number(a === YOU));
  if (names.length <= 2) return listOf(names);
  return names[0] === YOU ? `You and ${names.length - 1} others` : `${names.length} picks`;
}

/** "9 of 16 in". */
export const inLine = (state: GroupDraftState, active: readonly number[]) => `${active.filter((s) => state.in.includes(s)).length} of ${active.length} in`;
