/**
 * Bans and picks' fixture drafts (2 Jan 2027; docs/stage9-rooms-tournaments/draft.md), the same ones for the phone screens
 * (scripts/screens/room-draft.ts) and the TV's pictures (scripts/shots/room-draft-shots.ts). The games in the draft of two are the signed
 * picture's as far as the catalogue still has them; the tie and the line-up come from the real rules.
 */
import { draftGames, groupBans, groupLineup } from "../../src/lib/duel/roomFormats/rules";
import type { DraftRoomState } from "../../src/lib/duel/roomFormats/draft";
import type { GroupDraftState } from "../../src/lib/duel/roomFormats/groupDraft";
import type { PuzzleType } from "../../src/lib/duel/types";

const SEED = 7;
export const POOL7 = ["sudoku", "snake", "bubble", "reaction", "wordhunt", "flow", "pinball"] as PuzzleType[];
const SCOUT7 = { "1": [148, 171, 133, 126, 158, 140, 119], "2": [162, 139, null, 131, 144, 97, 122] };

/** Each step of a draft of two: my ban (I go first), their ban, my pick, their pick, the close. */
export function duelState(step: "ban" | "their-ban" | "pick" | "their-pick" | "done", over: Partial<DraftRoomState> = {}): DraftRoomState {
  const taken = { ban: 0, "their-ban": 1, pick: 2, "their-pick": 3, done: 4 }[step];
  const choices = ["flow", "bubble", "snake", "sudoku"] as PuzzleType[];
  const base = { rev: 2, pool: POOL7, seats: [1, 2], scout: SCOUT7, banned: choices.slice(0, Math.min(2, taken)), picked: choices.slice(2, taken), filled: Array.from({ length: taken }, () => false) } as unknown as DraftRoomState;
  return { ...base, ...(step === "done" ? { decider: draftGames(base, SEED)![2] } : {}), ...over } as DraftRoomState;
}

export const SHOWN12 = ["matchup", "sudoku", "strikeout", "racing", "reaction", "fences", "kakuro", "blockfall", "wordsearch", "snake", "bubble", "breaker"] as PuzzleType[];

/** A draft of three or more with everyone's averages (the last player new, with none). */
export function groupState(step: GroupDraftState["step"], players: number, opts: { rounds?: number; drawn?: number; quiet?: boolean; noScout?: boolean; locked?: number } = {}): GroupDraftState {
  const slots = Array.from({ length: players }, (_, i) => i + 1);
  const scout = opts.noScout
    ? undefined
    : Object.fromEntries(slots.map((slot) => [String(slot), SHOWN12.map((_, g) => (slot === players || (slot * 5 + g * 3) % 7 === 0 ? null : 92 + ((slot * 37 + g * 53) % 97)))]));
  const rounds = opts.rounds ?? 6;
  const s: GroupDraftState = { rev: 2, group: true, shown: SHOWN12, bans: 3, rounds, step, in: slots.slice(1, 1 + (opts.locked ?? Math.ceil(players / 2))), ...(scout ? { scout } : {}) };
  if (step === "ban") return s;
  // Two games on the most bans, then a tie for the last place out.
  const bans = opts.quiet ? [] : (["fences", "fences", "fences", "kakuro", "kakuro", "racing", "strikeout", "bubble"] as PuzzleType[]).slice(0, Math.max(6, players));
  const out = groupBans(SHOWN12, bans, 3, SEED);
  Object.assign(s, { counts: out.counts, out: out.dropped, tie: out.tie ? { games: out.tie.games, goes: out.tie.games.filter((g) => out.dropped.includes(g)) } : null });
  if (step === "pick") return s;
  if (step === "out") return { ...s, in: [] };
  const open = SHOWN12.filter((g) => !out.dropped.includes(g));
  const picks = opts.quiet ? [] : slots.slice(0, -1).map((slot) => ({ slot, game: open[[0, 1, 0, 4, 2, 0, 1, 5][slot % 8]!]! }));
  const drawn = (["orbit", "hover", "rally", "tilt", "skyline", "freecell"] as PuzzleType[]).slice(0, opts.drawn ?? 0);
  return { ...s, in: [], lineup: [...drawn.map((game) => ({ game, by: [], drawn: true as const })), ...groupLineup(open, picks, rounds, SEED)] };
}
