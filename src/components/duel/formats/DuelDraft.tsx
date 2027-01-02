/**
 * A room of two's draft as Joe signed it (13 Dec 2026, Wave 2 gallery r2-draft; docs/stage9-rooms-tournaments/draft.md): who is playing, the
 * scouting line, the five places filling (ban, ban, game 1, game 2, decider), then the seven games with both players'
 * averages and the edge. Your turn: tap a game, then Ban or Pick (gold, the one action); theirs: who is choosing and how
 * long is left. As it ends the light runs over the three games left and lands on the decider, in the same place.
 *
 * One screen for the phases `draft` and `draft_reveal`, drawn from the room's shared clock, so both phones show the same
 * turn and a reload lands where the other player is. Nothing here decides anything: the server has already.
 */
import { useState, type CSSProperties } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { Button } from "@/design/components";
import { checkOverride } from "@/lib/checkOverride";
import { puzzleName } from "@/lib/duel/catalogue";
import type { PlayerLook } from "@/lib/duel/playerLook";
import { DUEL_TURN_MS, deciderLight, draftRevealMs, draftTurn, type DraftRoomState } from "@/lib/duel/roomFormats/draft";
import { scoutAt } from "@/lib/duel/roomFormats/draftScout";
import { duelCaption, duelPlaces, duelScoutLine, duelTag, signed, type NameOf } from "@/lib/duel/roomFormats/draftView";
import type { PuzzleType } from "@/lib/duel/types";
import { useReducedMotion } from "@/lib/motion";

import { RoomFooter } from "../RoomFooter";
import { RoomMiniCard } from "../RoomPlayer";
import { FitText } from "./FitText";

const playerColour = (look: PlayerLook | undefined) => `var(--jz-player-${look?.colour ?? 0})`;

export function DuelDraft({
  state,
  done,
  mySlot,
  nameOf,
  fullName,
  looks,
  picks,
  phaseStart,
  now,
  onChoose,
}: {
  state: DraftRoomState;
  /** The draft is over: the decider's draw, then the line-up held (phase `draft_reveal`). */
  done: boolean;
  /** This phone's seat (null for a phone not in the room's two). */
  mySlot: number | null;
  nameOf: NameOf;
  /** A seat's own name, for the line-up at the top ("You" is for everything else). */
  fullName: NameOf;
  looks: ReadonlyMap<number, PlayerLook>;
  /** The room's picks as its lobby shows them. */
  picks: string;
  phaseStart: number;
  now: number;
  /** Sends a ban or pick. The server's refusal, or null when it counted. */
  onChoose: (game: PuzzleType) => Promise<string | null>;
}) {
  const reduced = useReducedMotion();
  const turn = done ? null : draftTurn(state);
  const step = turn?.step ?? 4;
  const [picked, setPicked] = useState<{ step: number; game: PuzzleType } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ step: number; text: string } | null>(null);
  // Check-only: the reveal held at a moment; a production build never reads it.
  const held = checkOverride<number>("__DUELZ_VETO_AT__");
  const elapsed = typeof held === "number" && done ? held : now - phaseStart;
  const light = done ? deciderLight(state, reduced ? Number.POSITIVE_INFINITY : elapsed) : { on: null, landed: false };
  const left = Math.min(DUEL_TURN_MS, Math.max(0, DUEL_TURN_MS - elapsed));
  const seconds = Math.ceil(left / 1000);
  const me = mySlot !== null && state.seats.includes(mySlot) ? mySlot : state.seats[0]!;
  const them = state.seats.find((s) => s !== me)!;
  const mine = !!turn && turn.slot === mySlot;
  const open = mine && left > 0;
  const choice = open && picked?.step === step ? picked.game : null;
  const verb = turn?.action === "pick" ? "Pick" : "Ban";
  const choose = async () => {
    if (!choice || busy) return;
    setBusy(true);
    const refused = await onChoose(choice).catch(() => "Couldn’t send that. Try again.");
    setNote(refused ? { step, text: refused } : null);
    setBusy(false);
  };
  const scout = duelScoutLine(state, me, them);
  // Their name where a narrow column takes it whole; a long one stands at the top and beside what they chose.
  const shortOf = (slot: number) => (slot === them && nameOf(them).length > 9 ? "Them" : nameOf(slot));
  const colours = { "--a": playerColour(looks.get(me)), "--b": playerColour(looks.get(them)) } as CSSProperties;
  const side = (slot: number | null) => (slot === null ? "draw" : slot === me ? "a" : "b");
  const starts = Math.max(1, Math.ceil((draftRevealMs(state) - elapsed) / 1000));
  return (
    <div data-draft-screen="duel" data-draft-done={done ? "" : undefined} data-fit-names className="dd animate-phase-in" style={colours}>
      <h1 className="sr-only">The draft</h1>
      <div className="dd-faces">
        <span className="dd-face" data-side="a">
          <RoomMiniCard slot={me} name={fullName(me)} look={looks.get(me)} size={34} />
        </span>
        <div className="dd-versus">
          <FitText className="dd-versus-sub" text={duelCaption(picks)} />
          <FitText className="dd-versus-names" text={`${fullName(me)} v ${fullName(them)}`} />
        </div>
        <span className="dd-face" data-side="b">
          <RoomMiniCard slot={them} name={fullName(them)} look={looks.get(them)} size={34} />
        </span>
      </div>
      <p className="dd-scout" data-draft-scout={scout ? "" : "none"}>
        {scout ? (
          <>
            {scout.ahead ? (
              <>
                <b data-tone="you">{nameOf(me) === "You" ? "Your edge:" : `${nameOf(me)}’s edge:`}</b> {scout.ahead}.{" "}
              </>
            ) : null}
            {scout.behind ? (
              <>
                <b data-tone="them">Theirs:</b> {scout.behind}.
              </>
            ) : null}
          </>
        ) : (
          "No edge to call yet. Averages show here after three rounds of a game in rooms."
        )}
      </p>
      <ol className="dd-places" aria-label="The draft’s steps">
        {duelPlaces(state, step, light.landed).map((p, i) => (
          <li key={i} className="dd-place" data-side={side(p.slot)} aria-current={p.now ? "step" : undefined}>
            <FitText className="dd-place-who" text={p.slot === null ? "Draw" : shortOf(p.slot)} />
            {p.game ? (
              <span className="dd-place-game" data-ban={p.ban ? "" : undefined}>
                <GameIcon type={p.game} size={44} />
              </span>
            ) : (
              <span className="dd-place-empty" data-now={p.now ? "" : undefined}>
                {p.now && !done ? seconds : ""}
              </span>
            )}
            <span className="dd-place-label">{p.now ? "Now" : p.label}</span>
          </li>
        ))}
      </ol>
      <div className="dd-cols" aria-hidden="true">
        <span>Game</span>
        <FitText className="dd-col" text={shortOf(me)} />
        <FitText className="dd-col" text={shortOf(them)} />
        <span className="dd-col">Edge</span>
      </div>
      <div className="dd-rows" role="group" aria-label="The games">
        {state.pool.map((type) => {
          const [x, y] = [scoutAt(state.pool, state.scout, me, type), scoutAt(state.pool, state.scout, them, type)];
          const tag = duelTag(state, type, nameOf, light.landed);
          const selected = choice === type;
          const edge = x === null || y === null ? null : x - y;
          const body = (
            <>
              <span className="dd-row-art">
                <GameIcon type={type} size={36} />
              </span>
              <span className="dd-row-text">
                <FitText className="dd-row-name" text={puzzleName(type)} />
                {tag ? <FitText className="dd-row-tag" text={tag.text} /> : null}
              </span>
              <span className="dd-col" data-side="a" aria-label={`${nameOf(me)} ${x ?? "no average"}`}>
                {x ?? "–"}
              </span>
              <span className="dd-col" data-side="b" aria-label={`${nameOf(them)} ${y ?? "no average"}`}>
                {y ?? "–"}
              </span>
              <span className="dd-col dd-edge" data-edge={edge === null || edge === 0 ? undefined : edge > 0 ? "up" : "down"}>
                {edge === null ? "–" : signed(edge)}
              </span>
            </>
          );
          const look = { "data-tone": tag?.tone, "data-side": tag ? side(tag.slot) : undefined, "data-light": light.on === type ? "" : undefined };
          return open && !tag ? (
            <button
              key={type}
              type="button"
              className="dd-row press"
              data-draft-game={type}
              data-selected={selected ? "" : undefined}
              aria-pressed={selected}
              onClick={() => setPicked({ step, game: type })}
            >
              {body}
            </button>
          ) : (
            <div key={type} className="dd-row" data-draft-game={type} {...look}>
              {body}
            </div>
          );
        })}
      </div>
      <div className="min-h-0 flex-1" />
      <RoomFooter>
        {mine ? (
          <Button data-draft-choose variant="gold" size={52} block disabled={!choice || busy} onClick={choose}>
            {choice ? `${verb} ${puzzleName(choice)}` : `${verb} a game`}
          </Button>
        ) : (
          <p className="dd-wait" data-gold={light.landed ? "" : undefined} data-draft-wait aria-live="polite">
            {turn ? (
              <>
                <span className="vt-dot" aria-hidden="true" />
                <FitText className="dd-wait-text" text={`${nameOf(turn.slot)} is ${turn.action === "ban" ? "banning" : `picking game ${step - 1}`}`} />
                <b>{seconds} s</b>
              </>
            ) : light.landed ? (
              <>
                <FitText className="dd-wait-text" text="Match starts in" />
                <b>{starts}</b>
              </>
            ) : (
              <FitText className="dd-wait-text" text="Drawing the decider" />
            )}
          </p>
        )}
      </RoomFooter>
      {note?.step === step && !done ? (
        <p className="dd-note" role="status">
          {note.text}
        </p>
      ) : null}
    </div>
  );
}
