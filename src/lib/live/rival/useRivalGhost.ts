/**
 * The opponent's ghost in a ranked race (2 Jan 2027; docs/rated/ghosts.md): while the round is on, their run is drawn see-through
 * beside this phone's, in their colour and with no name, and the gap line has both runs to measure (useRaceGap.ts). A live
 * opponent's places come on the room's live channel; a recorded one's whole run from the server, before the race starts. Never in
 * the match's dark last game, nor in a game's hidden last fifth. It only looks: nothing here reaches a sim, an input log or a score.
 */
import { useEffect } from "react";

import { serverNow } from "@/lib/duel/clock";
import { ratedBackend } from "@/lib/rated/backend";
import { unpackRival } from "@/lib/rated/rivalTrack";

import { giveRivalGhost } from "../useGhostLayer";
import { onRivalTrail } from "./live";
import { ownRunNow, wantOwnRun } from "./own";
import { rivalRulesOf, type RivalSample } from "./rules";
import { liveSource, recordedSource, rivalRaceNow, setRivalRace, type RivalSource } from "./store";

export interface RivalGhostInput {
  matchId: string;
  round: number;
  /** A ranked race (rivalRaceType). */
  type: string;
  /** The round's puzzle phase began (server clock), or null while its title or intro is up. */
  phaseStartMs: number | null;
  /** The hidden last fifth starts (server clock); null before the phase begins. */
  quietFromMs: number | null;
  /** The opponent is a recorded run. */
  recorded: boolean;
  /** Their colour in the room, and who they play as. */
  colour: string;
  character?: string | null | undefined;
}

const RETRY_MS = 2_000;

export function useRivalGhost(input: RivalGhostInput | null): void {
  const matchId = input?.matchId ?? "", round = input?.round ?? 0, type = input?.type ?? "", recorded = !!input?.recorded;
  const start = input?.phaseStartMs ?? null, quiet = input?.quietFromMs ?? null, colour = input?.colour ?? "", character = input?.character ?? null;

  // A recorded run is asked for as soon as its game is up, and kept for the round.
  useEffect(() => {
    if (!recorded || !matchId || !rivalRulesOf(type)) return;
    const mine = `${matchId}:${round}`;
    let stopped = false, timer: ReturnType<typeof setTimeout> | null = null;
    const ask = async () => {
      const backend = await ratedBackend().catch(() => null);
      const got = backend?.opponentRun ? await backend.opponentRun(matchId).catch(() => null) : null;
      if (stopped) return;
      if (got && got.round === round) kept = { key: mine, run: unpackRival(got.run) };
      else timer = setTimeout(() => void ask(), RETRY_MS);
    };
    if (kept?.key !== mine) void ask();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [recorded, matchId, round, type]);

  useEffect(() => {
    const rules = rivalRulesOf(type);
    if (!rules || !matchId || start === null || quiet === null) return;
    const clock = () => serverNow() - start;
    const { own, release } = wantOwnRun(clock);
    let source: RivalSource;
    if (recorded) {
      let from: RivalSource | null = null;
      const run = () => (from ??= kept?.key === `${matchId}:${round}` ? recordedSource(rules, kept.run, () => own.offset ?? 0) : null);
      source = { view: (now) => run()?.view(now) ?? null, samples: (now) => run()?.samples(now) ?? [] };
    } else {
      const live = liveSource(rules, clock);
      onRivalTrail(live.hear);
      source = live;
    }
    setRivalRace({ source, clock, mine: () => own.samples, quietFrom: quiet - start });
    const takeAway = giveRivalGhost(() => {
      const race = rivalRaceNow(), at = race && ownRunNow() ? race.source.view(race.now) : null;
      if (!at) return null;
      const [gx, gy, gz] = at.at;
      return { key: "rival", name: "", colour, character, gx, gy, gz, vel: at.vel, held: at.held, recorded: false, rival: true };
    }, { colour, character });
    return () => {
      takeAway();
      setRivalRace(null);
      onRivalTrail(null);
      release();
    };
  }, [matchId, round, type, recorded, start, quiet, colour, character]);
}
let kept: { key: string; run: readonly RivalSample[] } | null = null;
