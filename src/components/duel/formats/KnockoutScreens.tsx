/**
 * Knockout rooms' screens (stage 9 PR 4; gallery screens 7 and 8). Between rounds only, so no game board is ever made
 * smaller.
 *
 * - The standings (KnockoutStandings): the players who played this round, by this round's score; a red line marks the
 *   drop, a tick and "Safe" above it, a cross and "Out" below. A tie on the line is said in one sentence under the
 *   list. Players out in earlier rounds follow, dimmed. The header says how many are left. Each row's player is the
 *   room's nameplate (RoomPlayerName), as on every room screen.
 * Names are always whole (Joe, 6 Dec 2026: no "…"): shrunk to fit, else two lines (useFitNames).
 * - The watcher (KnockoutWatcher): what a knocked-out player sees while the others play a round. Their place is
 *   fixed when they go out (the shared ranking, ranking.ts); the still-in list follows; chat stays open.
 */

import { useRef } from "react";

import { Icon } from "@/design/components";
import { useFitNames } from "@/lib/fitNames";
import { ordinal } from "@/lib/duel/ordinal";
import type { PlayerLooks } from "@/lib/duel/playerLook";
import { matchAhead } from "@/lib/duel/roundRank";
import type { PuzzleType } from "@/lib/duel/types";

import { ContinueFooter, type ContinueState } from "../ContinueFooter";
import { RoomFooter } from "../RoomFooter";
import { RoomPlayerName } from "../RoomPlayer";
import { knockoutTieLine, type KnockoutRow } from "@/lib/duel/roomFormats/knockout";

export type { KnockoutRow };
import { NextRoundCard } from "../Standings";

/** A row's name, in either nameplate (plain or card strip). */
const NAME_SELECTOR = ".nameplate-name, .pcard-name";

/** The standings after a knockout round: the drop line, then everyone out before. */
export function KnockoutStandings({
  round,
  totalRounds,
  rows,
  outThisRound,
  outEarlier,
  looks,
  mySlot,
  autoSeconds,
  continueState,
  next,
}: {
  round: number;
  totalRounds: number;
  /** Everyone who played this round. */
  rows: KnockoutRow[];
  /** The slots knocked out this round, in drop order (the server's). */
  outThisRound: number[];
  /** Players out in earlier rounds, latest first. */
  outEarlier: { slot: number; name: string; round: number }[];
  looks: PlayerLooks;
  mySlot: number;
  autoSeconds: number;
  continueState: ContinueState;
  next: PuzzleType | null;
}) {
  const out = new Set(outThisRound);
  const stayed = rows.filter((r) => !out.has(r.slot)).sort((a, b) => b.score - a.score || matchAhead(b.match, a.match) || a.timeMs - b.timeMs);
  // Below the line in the drop's own order, reversed (the drop lists the lowest first).
  const went = [...outThisRound]
    .reverse()
    .map((slot) => rows.find((r) => r.slot === slot))
    .filter((r): r is KnockoutRow => !!r);
  const tie = knockoutTieLine(stayed, went);
  const list = useRef<HTMLUListElement>(null);
  useFitNames(list, NAME_SELECTOR, rows.map((r) => r.name).join("|"));
  const left = stayed.length;
  const last = round >= totalRounds || left <= 1;
  const row = (r: KnockoutRow, state: "safe" | "out") => (
    <li key={r.slot} className="rs-row room-row ko-row" data-ko={state} data-you={r.slot === mySlot ? "" : undefined}>
      <span className="ko-mark" aria-hidden="true">
        <Icon name={state === "safe" ? "check" : "cross"} size={18} />
      </span>
      <RoomPlayerName slot={r.slot} name={r.name} look={looks.get(r.slot)} className="min-w-0 flex-1" />
      <span className="ko-score">
        <span className="ko-round">{r.score}</span>
        <span className="ko-total">{r.total} total</span>
      </span>
      <span className="ko-tag">{state === "safe" ? "Safe" : "Out"}</span>
    </li>
  );
  return (
    <div data-knockout-standings className="flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left animate-phase-in">
      <header className="rs-head shrink-0">
        <h1 className="rs-title">{last ? "The last one standing" : `${left} left`}</h1>
        <span className="rs-meta">
          Round {round} of {totalRounds}
        </span>
      </header>
      <ul ref={list} data-fit-names className="rs-list rs-scroll relative min-h-0 shrink" aria-label={`Round ${round}, by this round’s score`}>
        {stayed.map((r) => row(r, "safe"))}
        {went.length ? (
          <li className="ko-line" role="separator" aria-label={`${went.length} knocked out`}>
            <span>{went.length === 1 ? "Knocked out" : `${went.length} knocked out`}</span>
          </li>
        ) : null}
        {went.map((r) => row(r, "out"))}
        {outEarlier.map((o) => (
          <li key={o.slot} className="rs-row room-row ko-row" data-ko="earlier" data-you={o.slot === mySlot ? "" : undefined}>
            <span className="ko-mark" aria-hidden="true" />
            <RoomPlayerName slot={o.slot} name={o.name} look={looks.get(o.slot)} className="min-w-0 flex-1" />
            <span className="ko-total">Out in round {o.round}</span>
          </li>
        ))}
      </ul>
      {tie ? (
        <p className="ko-tie" data-knockout-tie>
          {tie}
        </p>
      ) : null}
      {next && !last ? (
        <div className="flex shrink-0 flex-col gap-2">
          <NextRoundCard round={round} totalRounds={totalRounds} next={next} />
        </div>
      ) : null}
      <div className="min-h-0 flex-1" />
      <ContinueFooter next="Next round" autoSeconds={autoSeconds} state={continueState} />
    </div>
  );
}

/** A knocked-out player's screen while the others play: their fixed place, then who is still in. */
export function KnockoutWatcher({
  round,
  totalRounds,
  outRound,
  place,
  players,
  total,
  stillIn,
  looks,
}: {
  round: number;
  totalRounds: number;
  outRound: number;
  /** Their final place (the shared ranking: fixed once out). */
  place: number;
  players: number;
  total: number;
  stillIn: { slot: number; name: string }[];
  looks: PlayerLooks;
}) {
  const list = useRef<HTMLUListElement>(null);
  useFitNames(list, NAME_SELECTOR, stillIn.map((p) => p.name).join("|"));
  return (
    <div data-knockout-watcher className="flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left animate-phase-in">
      <header className="rs-head shrink-0">
        <h1 className="rs-title">You’re out</h1>
        <span className="rs-meta">
          Round {round} of {totalRounds}
        </span>
      </header>
      <div className="ko-out jz-card">
        <p className="ko-out-title">Knocked out in round {outRound}</p>
        <p className="ko-out-line">
          {ordinal(place)} of {players}, with {total} {total === 1 ? "point" : "points"}
        </p>
        <p className="ko-out-body">Watch the rest: every round’s results and standings show here as they land.</p>
      </div>
      <h2 className="ko-sub">
        Still in · {stillIn.length}
      </h2>
      <ul ref={list} data-fit-names className="rs-list rs-scroll relative min-h-0 shrink">
        {stillIn.map((p) => (
          <li key={p.slot} className="rs-row room-row">
            <RoomPlayerName slot={p.slot} name={p.name} look={looks.get(p.slot)} className="min-w-0 flex-1" />
          </li>
        ))}
      </ul>
      <div className="min-h-0 flex-1" />
      <RoomFooter />
    </div>
  );
}
