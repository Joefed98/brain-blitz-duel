/**
 * Which games have a guide today (types.ts). One recorded on older stamps than the game deals (its level pace aside) is never shown: the intro
 * falls back to its text and demo until `bun scripts/guides.ts <type>` has made it again.
 */
import { checkOverride } from "@/lib/checkOverride";
import { attentionInstructions } from "@/lib/duel/attentionInstructions";
import { dealtSignature, playStamps } from "@/lib/duel/dealSignature";
import { PUZZLE_INSTRUCTIONS } from "@/lib/duel/instructions";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { CARD_LEVEL_TEXT } from "@/lib/levels/cardLevelText.data";
import { puzzleLevel, type Level } from "@/lib/levels/levels";
import { speedLevelInstructions } from "@/lib/levels/speedLevels";
import { GUIDES } from "./index.data";
import { isGuide, type Guide } from "./types";

/** A tool's own guides, not yet written to their files (scripts/guides.ts); never in a production build. */
const given = (type: string): Guide | undefined => checkOverride<Record<string, Guide>>("__DUELZ_GUIDES__")?.[type];

export const hasGuide = (type: string): boolean => given(type) !== undefined || GUIDES[type] !== undefined && playStamps(GUIDES[type]![0]) === playStamps(dealtSignature(type));

/**
 * Not under automation (`navigator.webdriver`) unless a check's page sets `window.__DUELZ_GUIDES__`: the other checks
 * read the intro's text and demo, which every game without a guide, or with one from before a new stamp, still shows.
 */
export const guidesShown = (): boolean => typeof navigator === "undefined" || !navigator.webdriver || checkOverride("__DUELZ_GUIDES__") !== undefined;

/** A guide shows the game as it is on Normal: at a level whose goal is another one, the level's own words are shown instead. */
export function guideFits(type: PuzzleType, puzzle: PuzzleData | null): boolean {
  const level = puzzleLevel(puzzle);
  if (level === "normal") return true;
  const base = PUZZLE_INSTRUCTIONS[type];
  if (!base) return false;
  const goalAt = (at: Level) => (at === "normal" ? undefined : CARD_LEVEL_TEXT[type]?.[at]?.goal) ?? (attentionInstructions(type, at) ?? speedLevelInstructions(type, at, base)).goal;
  const plain = (goal: string) => goal.replace(/\d+/g, "#");
  return plain(goalAt(level)) === plain(goalAt("normal"));
}

const loading = new Map<string, Promise<Guide | null>>();

/** A game's guide, or null without one (or with no signal and none kept). Each is asked for once a visit. */
export function loadGuide(type: PuzzleType): Promise<Guide | null> {
  const own = given(type);
  if (own) return Promise.resolve(own);
  if (!hasGuide(type)) return Promise.resolve(null);
  let got = loading.get(type);
  if (!got) {
    got = fetch(`/guides/${type}.json?v=${GUIDES[type]![1]}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((v: unknown) => (isGuide(v) && v.puzzle.type === type ? v : null))
      .catch(() => null)
      .then((v) => {
        // (A failed load is asked for again next time.)
        if (!v) loading.delete(type);
        return v;
      });
    loading.set(type, got);
  }
  return got;
}

/** Fetches a game's guide (and a 3D game's first picture) ahead of its intro. */
export function warmGuide(type: PuzzleType | undefined): void {
  if (!type || !guidesShown() || !hasGuide(type)) return;
  void loadGuide(type).then((guide) => {
    if (guide?.poster) new Image().src = `/guides/${type}.webp`;
  });
}
