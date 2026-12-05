/**
 * Stage 10 PR 10.7: Home's rival line as the server answers it (src/lib/home/rival.ts), for the screens and shots. The
 * rivals wear real cards (Joe's rule: the whole card everywhere); the near player's name is a username's longest (16).
 */
import type { NameplateCard } from "../../src/design/identity/nameplate";
import type { RivalAnswer } from "../../src/lib/home/rival";

const card = (avatarId: string, colour: number, cardArt: string, frame: string): NameplateCard => ({
  avatarId,
  colour,
  gem: null,
  cardArt,
  frame,
  nameColour: null,
  badges: [],
  title: null,
});

/** A friend just above you on today's Daily Puzzle. */
export const RIVAL_FRIEND: RivalAnswer = {
  line: { kind: "friend", source: "daily", daily: "puzzle", name: "Sam_Volt", colour: 12, card: card("apex", 12, "card-art.galaxy", "frame.gold"), points: 15 },
};

/** The player just above you on today's Daily Arcade top 100 (no friend above you). */
export const RIVAL_NEAR: RivalAnswer = {
  line: { kind: "near", source: "daily", daily: "arcade", name: "Valkyrie_Strike1", colour: 21, card: card("coral-pop", 21, "card-art.circuit", "frame.plain"), points: 128 },
};

/** Before you've played today: the friend placed highest on today's Daily Puzzle, with their finished total. */
export const RIVAL_NUDGE: RivalAnswer = {
  line: { kind: "nudge", source: "daily", daily: "puzzle", name: "Sam_Volt", colour: 12, card: card("apex", 12, "card-art.galaxy", "frame.gold"), score: 642 },
};

/** No line: nobody the line may name is above you (or you're first). */
export const RIVAL_NONE: RivalAnswer = { line: null };
