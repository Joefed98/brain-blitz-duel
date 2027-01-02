/**
 * The moments of live Curl Champ that make a sound: a stone let go, a knock, the boards, the broom, an end counted, the last three
 * seconds of this player's shot clock. The same for a match being played and for its replay. It only looks.
 */
import { CURL_SLIDE, CURL_TRAVEL, TEAM_MINE } from "@/lib/arcade/curling";
import type { CurlLook } from "./look";

export interface CurlCues {
  slide(on: boolean): void;
  sweep(on: boolean): void;
  release(mine: boolean): void;
  hit(mine: boolean): void;
  board(mine: boolean): void;
  /** An end (or a pair) has been counted: this player's, the other's, or nobody's. */
  count(mine: boolean | null): void;
  /** The push has come onto its mark. */
  notch(): void;
  tick(): void;
  turn(): void;
  stop(): void;
}

export class CurlChampAction {
  private was: CurlLook | null = null;
  private second = 0;

  constructor(private readonly cues: CurlCues | null) {}

  /** Forgets what came before: the replay was moved, or the match goes on from somewhere else. */
  jump(): void {
    this.was = null;
    this.cues?.slide(false);
    this.cues?.sweep(false);
  }

  /** `count`: whose count it is, once one is up. `clock`: this player's own seconds. */
  frame(look: CurlLook, { count = null, clock = null, hold = false }: { count?: boolean | null; clock?: number | null; hold?: boolean } = {}): void {
    const { was, cues } = this;
    this.was = look;
    if (!cues) return;
    const { s, rival } = look;
    const live = look.kind === "first" || look.kind === "throw";
    const travel = live && s.phase === CURL_TRAVEL && !hold;
    cues.slide(travel || (live && s.phase === CURL_SLIDE && !hold));
    cues.sweep(travel && s.sweep > 0);
    const low = clock !== null && clock <= 3 ? clock : 0;
    if (low && low !== this.second) cues.tick();
    this.second = low;
    if (!was) return;
    if (look.key !== was.key) {
      if (look.kind === "count") cues.count(count);
      else if (look.kind === "picked") cues.count(look.counting.length ? s.team[s.x.findIndex((x, i) => x / 256 === look.counting[0]!.x && s.y[i]! / 256 === look.counting[0]!.y)] === TEAM_MINE : null);
      else if (look.kind === "throw" && !rival) cues.turn();
      return;
    }
    if (was.s.phase !== CURL_TRAVEL && s.phase === CURL_TRAVEL) cues.release(!rival);
    if (s.hits > was.s.hits) cues.hit(!rival);
    if (s.live.some((on, i) => !on && was.s.live[i])) cues.board(!rival);
  }
}
