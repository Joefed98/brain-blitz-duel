import { useState, type CSSProperties, type ReactNode } from "react";

import { ShareResultButton } from "@/components/share/ShareResultButton";
import { APP_URL } from "@/config/appUrl";
import { Button, Segmented } from "@/design/components";
import { APP_NAME } from "@/lib/brand";
import { answerSeries, nextSeriesGame, offerSeries } from "@/lib/duel/api";
import type { PlayerLook } from "@/lib/duel/playerLook";
import {
  answerNeedsStart,
  offerLeftMs,
  offerNeedsStart,
  offerOpen,
  recordGame,
  SERIES_OFFER_MS,
  seriesActive,
  seriesPips,
  seriesScore,
  seriesScoreLine,
  type RoomSeries,
  type SeriesStart,
} from "@/lib/duel/series";
import type { ShareCard } from "@/lib/share/cards";
import { roomShareLink, seatColour, sharePlayer } from "@/lib/share/roomShare";

import { Dots } from "./Dots";
import { PlayerBadge } from "./PlayerBadge";

type Choice = "one" | "bo3";

export interface SeriesPanelInput {
  roomId: string;
  roomCode: string;
  /** The stored series (series.ts readSeries), or null. */
  series: RoomSeries | null;
  /** The room's game index (tournament_history's length) and this game's winner by slot (null for a dead level). */
  game: number;
  winner: number | null;
  now: number;
  mySlot: number;
  themSlot: number;
  myName: string;
  themName: string;
  myLook: PlayerLook | undefined;
  themLook: PlayerLook | undefined;
  /** Both players still in the room. */
  bothHere: boolean;
  isHost: boolean;
  busy: boolean;
  onPlayAgain: () => void;
}

/**
 * The friendly best of 3 on the two-player final (stage 8 PR 10; series.ts has the rules): what the screen shows above
 * its footer (`panel`) and the footer's main action (`action`, in place of Play again). Every change goes through the
 * server; the room's realtime update brings the other phone the offer, and an accepted offer starts the next game.
 */
export function useSeriesPanel(given: SeriesPanelInput | null | undefined): { panel: ReactNode; action: ReactNode; share?: ReactNode } {
  const [choice, setChoice] = useState<Choice>("bo3");
  const [start, setStart] = useState<SeriesStart | null>("level");
  const [sending, setSending] = useState(false);
  const [line, setLine] = useState<string | null>(null);
  if (!given) return { panel: null, action: null };
  const input = given;
  const { roomId, game, winner, now, mySlot, themSlot, themName } = input;
  const send = (job: () => Promise<string | null>) => {
    if (sending) return;
    setSending(true);
    setLine(null);
    void job()
      .then((message) => setLine(message))
      .catch(() => setLine("Can’t reach us. Try again."))
      .finally(() => setSending(false));
  };

  // The game just played, recorded as the server will record it (display only).
  const series = input.series && seriesActive(input.series) ? recordGame(input.series, game, winner) : input.series;
  const error = line ? (
    <p role="alert" data-series-line className="rs-gain text-center">
      {line}
    </p>
  ) : null;
  const busyLabel = (word: string) => (sending ? <Dots className="bg-primary-foreground" /> : word);

  // A player left: no series can go on.
  if (!input.bothHere) {
    const ended = series && (series.state === "active" || series.state === "ended");
    return { panel: ended ? <SeriesNote text={`${themName} left. The best of 3 ended.`} /> : null, action: null };
  }

  // Being played and not decided: the score so far, then Next game.
  if (series && seriesActive(series)) {
    const score = seriesScore(series);
    const mine = score[mySlot] ?? 0;
    const theirs = score[themSlot] ?? 0;
    const lead = mine === theirs ? `level at ${mine}–${theirs}` : mine > theirs ? `you lead ${mine}–${theirs}` : `${themName} leads ${theirs}–${mine}`;
    return {
      panel: (
        <div data-series-panel="playing" className="jz-series">
          <p className="jz-series-head" data-one-line>
            Best of 3 · {lead}
          </p>
          <SeriesPips pips={seriesPips(series, mySlot)} />
          {error}
        </div>
      ),
      action: (
        <Button variant="gold" size={52} disabled={sending} onClick={() => send(() => nextSeriesGame(roomId))}>
          {busyLabel("Next game")}
        </Button>
      ),
    };
  }

  // Decided with this game: the trophy screen's panel and the series card to share.
  const decidedHere = series && series.state === "done" && series.games[series.games.length - 1]?.game === game;
  const result = decidedHere ? <SeriesResult series={series} input={input} /> : null;
  const share = decidedHere && series.winner === mySlot ? <SeriesShare series={series} input={input} /> : undefined;

  // An offer waiting.
  if (offerOpen(series, now)) {
    const left = offerLeftMs(series, now);
    if (series.by === mySlot) {
      const how =
        series.counts === null ? `${themName} decides whether game 1 counts` : series.counts ? "this game counts, you lead 1–0" : "starts level";
      return {
        panel: (
          <div data-series-panel="waiting" className="jz-series">
            <div className="flex items-center justify-center gap-3">
              <ChargeRing share={left / SERIES_OFFER_MS}>
                <PlayerBadge look={input.themLook} name={themName} size={40} />
              </ChargeRing>
              <div className="min-w-0 text-left">
                <p className="jz-series-head">Waiting for {themName}</p>
                <p className="jz-series-sub">Best of 3 · {how}</p>
              </div>
            </div>
          </div>
        ),
        action: (
          <Button variant="gold" size={52} disabled>
            Offer sent
          </Button>
        ),
      };
    }
    // To me.
    const needs = answerNeedsStart(series);
    const how = series.counts === null ? null : series.counts ? `game 1 counts, ${themName} leads 1–0` : "starts level";
    return {
      panel: (
        <div data-series-panel="offer" className="jz-series">
          <p className="jz-series-head">{themName} wants a best of 3</p>
          {needs ? (
            <>
              <p className="jz-series-sub">You decide whether game 1 counts</p>
              <StartChoice value={start} onChange={setStart} />
            </>
          ) : (
            <p className="jz-series-sub">{how}</p>
          )}
          <p className="jz-series-sub tabular-nums" aria-live="off">
            {Math.ceil(left / 1000)} s to answer
          </p>
          <Button variant="secondary" size={44} disabled={sending} onClick={() => send(() => answerSeries(roomId, false))}>
            Not now
          </Button>
          {error}
        </div>
      ),
      action: (
        <Button
          variant="gold"
          size={52}
          disabled={sending || (needs && !start)}
          onClick={() => send(() => answerSeries(roomId, true, needs ? (start ?? undefined) : undefined))}
        >
          {busyLabel("Accept")}
        </Button>
      ),
    };
  }

  // No offer: One game or Best of 3 (pre-selected), then Rematch.
  const loserPicks = offerNeedsStart(mySlot, winner);
  const panel = (
    <div data-series-panel="choose" className="jz-series">
      {result}
      <Segmented<Choice>
        label="Rematch"
        options={[
          { value: "one", label: "One game" },
          { value: "bo3", label: "Best of 3" },
        ]}
        value={choice}
        onChange={setChoice}
        data={{ "data-series-choice": choice }}
      />
      {choice === "bo3" && loserPicks ? (
        <>
          <p className="jz-series-sub">You decide whether this game counts</p>
          <StartChoice value={start} onChange={setStart} />
        </>
      ) : null}
      {error}
    </div>
  );
  const action =
    choice === "bo3" ? (
      <Button
        variant="gold"
        size={52}
        disabled={sending || (loserPicks && !start)}
        onClick={() => send(() => offerSeries(roomId, loserPicks ? (start ?? undefined) : undefined))}
      >
        {busyLabel("Rematch")}
      </Button>
    ) : input.isHost ? (
      <Button variant="gold" size={52} disabled={input.busy} onClick={input.onPlayAgain}>
        {input.busy ? <Dots className="bg-primary-foreground" /> : "Rematch"}
      </Button>
    ) : (
      <p className="rs-status jz-series-wait">Waiting for the host</p>
    );
  return { panel, action, share };
}

function StartChoice({ value, onChange }: { value: SeriesStart | null; onChange: (v: SeriesStart) => void }) {
  return (
    <Segmented<SeriesStart>
      label="How the best of 3 starts"
      radio
      options={[
        { value: "counts", label: "Game 1 counts (1–0)" },
        { value: "level", label: "Start level (0–0)" },
      ]}
      value={value}
      onChange={onChange}
      data={{ "data-series-start": value ?? "" }}
    />
  );
}

function SeriesNote({ text }: { text: string }) {
  return (
    <p data-series-panel="ended" className="jz-series-sub text-center">
      {text}
    </p>
  );
}

/** A pip a counted game: gold for a game you won. */
function SeriesPips({ pips }: { pips: boolean[] }) {
  return (
    <div className="jz-series-pips" aria-label={`Games: ${pips.map((w) => (w ? "won" : "lost")).join(", ") || "none yet"}`}>
      {pips.map((won, i) => (
        <span key={i} data-won={won ? "" : undefined} className="jz-series-pip" />
      ))}
    </div>
  );
}

/** The offer's 15 s, a cyan ring draining round the other player's badge. */
function ChargeRing({ share, children }: { share: number; children: ReactNode }) {
  const p = Math.max(0, Math.min(1, share));
  return (
    <span data-series-ring className="jz-series-ring" style={{ "--series-left": `${p * 360}deg` } as CSSProperties}>
      {children}
    </span>
  );
}

/** The decided series: who won it, the score, the pips and the series card to share. */
function SeriesResult({ series, input }: { series: RoomSeries; input: SeriesPanelInput }) {
  const won = series.winner === input.mySlot;
  const level = series.winner === null;
  const score = seriesScoreLine(series, input.mySlot);
  const head = level ? "The best of 3 ended level" : won ? "You won the best of 3" : `${input.themName} won the best of 3`;
  return (
    <div data-series-result={won ? "won" : level ? "level" : "lost"} className="jz-series-result">
      <p className="jz-series-head">{head}</p>
      <p className="jz-series-score tabular-nums">{score}</p>
      <p className="jz-series-sub">against {input.themName}</p>
      <SeriesPips pips={seriesPips(series, input.mySlot)} />
    </div>
  );
}

/** On a won series, the footer's Share (one Share only, Joe 4 Dec 2026): the series card in place of the room's. */
function SeriesShare({ series, input }: { series: RoomSeries; input: SeriesPanelInput }) {
  const score = seriesScoreLine(series, input.mySlot);
  const card: ShareCard = {
    kind: "series",
    brag: "Won the best of 3",
    player: sharePlayer(input.myName, seatColour(input.myLook?.colour ?? null), false),
    them: input.themName,
    games: seriesPips(series, input.mySlot),
    foot: `${APP_NAME} · friendly best of 3`,
  };
  return (
    <ShareResultButton
      className="min-w-0 flex-1"
      card={card}
      cardName={input.roomCode}
      input={{ title: `${APP_NAME} best of 3`, lines: [`I won a best of 3 against ${input.themName}, ${score}.`], link: roomShareLink(APP_URL, input.roomCode) }}
    />
  );
}
