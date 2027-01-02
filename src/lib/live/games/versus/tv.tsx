/** A live match for two on the room's TV (docs/live/server-plan.md section 21): the same table, seen from the first seat, and its result told without a "you". */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { LiveFieldExtra } from "../../field/round";
import type { TvGameRead, TvGameView, TvResult } from "../../match/tvGames";
import { Course } from "./Course";
import { versusMatchOf, versusWhy } from "./match";
import { sayScore, type VersusSpec } from "./spec";

/** The table is drawn as on a phone this wide, so its lines and words are big enough across a room. */
const ACROSS = 720;
const WON_MS = 900;

export function versusTv<S extends { tick: number }>(spec: VersusSpec<S>): { tvView(names: readonly [string, string]): TvGameView; tvResult(seed: number, live: LiveFieldExtra, record: string, names: readonly [string, string]): TvResult } {
  return {
    tvView(names) {
      const table = spec.table(names[1], false);
      let was: readonly number[] | null = null;
      let won: { seat: 0 | 1; at: number } | null = null;
      return {
        read(w, now): TvGameRead {
          const s = w.a as unknown as S;
          const [a = 0, b = 0] = spec.game.standing(s).points;
          for (const seat of [0, 1] as const) if (was && [a, b][seat]! > was[seat]!) won = { seat, at: now };
          was = [a, b];
          const past = s.tick / TICKS_PER_SECOND - spec.seconds;
          const left = Math.max(0, Math.ceil(-past));
          const extra = !w.over && past > 0;
          const lead = a >= b ? 0 : 1;
          const say = (n: number) => sayScore(spec, n);
          const near = spec.nearly([a, b]);
          const line =
            w.over ? (a === b ? `Level at ${say(a)}` : `${names[lead]} wins ${say(Math.max(a, b))}–${say(Math.min(a, b))}`)
            : extra ? spec.extra
            : near ? `One more wins it for ${names[near === "me" ? 0 : 1]}`
            : a === b ? `Level at ${say(a)}` : `${names[lead]} leads ${say(Math.max(a, b))}–${say(Math.min(a, b))}`;
          return { points: [spec.shown(a), spec.shown(b)], clock: extra ? `+${Math.ceil(past)}` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, last: extra || left <= 10, line, won: won && now - won.at < WON_MS ? won.seat : null };
        },
        draw(ctx, w, now, { width, height }) {
          const s = w.b as unknown as S;
          const [a = 0, b = 0] = spec.game.standing(s).points;
          table.see({ now: s, known: s, sure: s, time: w.tick, knownTime: w.tick, points: [a, b], waiting: false, over: w.over, away: w.quiet[1] !== null && w.quiet[1] !== undefined, still: false, as: "tv" }, now);
          const k = width / ACROSS;
          ctx.setTransform(k, 0, 0, k, 0, 0);
          const [across, down] = [width / k, height / k];
          ctx.clearRect(0, 0, across, down);
          if (spec.tvSideways) {
            // The first seat's end, at the bottom of a phone, to the left.
            ctx.translate(across, 0);
            ctx.rotate(Math.PI / 2);
            table.draw(ctx, { width: down, height: across });
          } else table.draw(ctx, { width: across, height: down });
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        },
      };
    },
    tvResult(seed, live, record, [won, lost]) {
      const match = versusMatchOf(spec, seed, { ...live, seat: live.winner ?? 0 }, record, lost);
      return {
        points: `${sayScore(spec, match.final[0])}–${sayScore(spec, match.final[1])}`,
        key: `Both scores over the match: ${won} in blue, ${lost} in orange`,
        story: <Course match={match} seconds={spec.seconds} width={425} height={115} pad={6} />,
        why: match.left === "both" ? "Both players had gone" : versusWhy(spec, match, lost, won).replace(/\.$/, ""),
      };
    },
  };
}
