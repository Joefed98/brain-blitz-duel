/**
 * The games this player has met (2 Jan 2027, Joe: "say the goal before the clock"; docs/first-play-goal-jan2/README.md).
 * The first time a game is played, its intro (name, goal, how it is played, what scores; RoundIntro.tsx) comes before the
 * 3-2-1. Rooms, Ranked, the Daily and challenges show that intro before every round anyway, so this only decides whether
 * Practice's Play opens on it or goes straight to the count. Display only: never read by a deal, a clock or a grade.
 *
 * A game is met from the moment a round of it starts here after its intro, in any mode; Back from the intro leaves it unmet.
 * One finished in Practice before this was kept, or with a best on the account, counts as met. It is one of the player's own
 * records (devicePerson.ts): put away at sign-out and brought back with them.
 *
 * Never under automation (`navigator.webdriver`), unless a check's page sets `window.__DUELZ_FIRST_PLAY__ = true`.
 */
import { onPlayerChange } from "@/lib/account/devicePerson";
import { checkOverride } from "@/lib/checkOverride";
import { practiceFinishedHere } from "@/lib/duel/practiceRecent";
import { practiceProgressNow } from "@/lib/practice/useProgress";

export const GAMES_MET_KEY = "duelz-games-met:v1";

let memory: Set<string> | null = null;
onPlayerChange(() => (memory = null));

function met(): Set<string> {
  if (memory) return memory;
  try {
    const raw = JSON.parse(window.localStorage.getItem(GAMES_MET_KEY) ?? "[]") as unknown;
    memory = new Set(Array.isArray(raw) ? raw.filter((t): t is string => typeof t === "string") : []);
  } catch {
    memory = new Set();
  }
  return memory;
}

/** Whether this player has played it before (true under automation: see above). */
export function gameMet(type: string): boolean {
  if (typeof navigator !== "undefined" && navigator.webdriver && checkOverride("__DUELZ_FIRST_PLAY__") !== true) return true;
  return met().has(type) || practiceFinishedHere(type) === true || practiceProgressNow()?.games[type] !== undefined;
}

/** A round of it is starting, its intro seen. */
export function noteGameMet(type: string): void {
  const all = met();
  if (all.has(type)) return;
  all.add(type);
  try {
    window.localStorage.setItem(GAMES_MET_KEY, JSON.stringify([...all]));
  } catch {
    /* storage blocked: for this visit only */
  }
}
