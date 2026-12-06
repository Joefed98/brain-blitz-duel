/**
 * The 1v1 draft's screens (stage 9 PR 5; gallery screen 9). Before Prepare to Duel only, so no game board is ever made
 * smaller. Drawn from the room's shared clock (`now`, `phaseStart`), so both phones show the same turn and a reload
 * lands where the other player is.
 *
 * - The draft (DraftScreen): the steps along the top (done, now in cyan, to come), the pool of six below. Banned games
 *   dim with a cross and say whose ban; picked ones say whose pick. On your turn, tap a game, then Ban or Pick (gold, the
 *   one action); otherwise "Sam is banning". A missed turn is the room's, and says so.
 * - The lineup (DraftReveal): Game 1 and Game 2, each with whose pick it was, then the decider face down over the two
 *   games left; its wheel spins before game 3 only if the match is still open (the room's Mystery reveal).
 */
import { useRef, useState, type CSSProperties } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { GoldRule } from "@/components/moments/show";
import { Button } from "@/design/components";
import { checkOverride } from "@/lib/checkOverride";
import { puzzleName } from "@/lib/duel/catalogue";
import {
  DRAFT_CARD_STEP_MS,
  DRAFT_TURN_MS,
  draftHistory,
  draftLeft,
  draftMark,
  draftMatch,
  draftStepLabel,
  draftTurn,
  type DraftRoomState,
} from "@/lib/duel/roomFormats/draft";
import type { PuzzleType } from "@/lib/duel/types";
import { useFitNames } from "@/lib/fitNames";
import { useReducedMotion } from "@/lib/motion";

import { RoomFooter } from "../RoomFooter";
import { FitText } from "./FitText";

/** A seat's short name on these screens: "You" for this phone, else the player's name. */
type NameOf = (slot: number) => string;


/** The draft: ban, ban, pick, pick, each in turn. */
export function DraftScreen({
  state,
  mySlot,
  nameOf,
  phaseStart,
  now,
  onChoose,
}: {
  state: DraftRoomState;
  /** This phone's seat (null for a phone not in the room's two). */
  mySlot: number | null;
  nameOf: NameOf;
  phaseStart: number;
  now: number;
  /** Sends a ban or pick. The server's refusal, or null when it counted. */
  onChoose: (game: PuzzleType) => Promise<string | null>;
}) {
  const turn = draftTurn(state);
  const step = turn?.step ?? 4;
  const [picked, setPicked] = useState<{ step: number; game: PuzzleType } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ step: number; text: string } | null>(null);
  const left = Math.min(DRAFT_TURN_MS, Math.max(0, DRAFT_TURN_MS - (now - phaseStart)));
  const mine = !!turn && turn.slot === mySlot;
  const open = mine && left > 0;
  const choice = picked?.step === step ? picked.game : null;
  const verb = turn?.action === "pick" ? "Pick" : "Ban";
  const choose = async () => {
    if (!choice || !open || busy) return;
    setBusy(true);
    const refused = await onChoose(choice).catch(() => "Couldn’t send that. Try again.");
    setNote(refused ? { step, text: refused } : null);
    setBusy(false);
  };
  const history = draftHistory(state);
  // Names are always whole (Joe, 6 Dec 2026: no "…"): shrunk to fit, down to 10 px, else two lines.
  const root = useRef<HTMLDivElement>(null);
  useFitNames(root, "[data-fit]", `${step}|${state.seats.map(nameOf).join("|")}`);
  // The other player's turn: their name on its own line over "is picking".
  const lede = !turn ? (
    "The draft is done."
  ) : mine ? (
    turn.action === "ban" ? (
      "Ban a game you don’t want to play."
    ) : (
      "Pick a game for the match."
    )
  ) : (
    <>
      <span className="df-turn-who" data-fit>
        {nameOf(turn.slot)}
      </span>
      <span className="df-turn-what">is {turn.action === "ban" ? "banning" : "picking"}</span>
    </>
  );
  return (
    <div ref={root} data-draft-screen data-fit-names className="flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left animate-phase-in">
      <header className="rs-head shrink-0">
        <h1 className="rs-title">The draft</h1>
        <span className="rs-meta">Best of 3</span>
      </header>
      <ol className="df-steps" aria-label="The draft’s steps">
        {history.map((h, i) => (
          <li key={i} className="df-step" data-state={i < step ? "done" : i === step ? "now" : undefined} aria-current={i === step ? "step" : undefined}>
            <span className="df-step-what" data-one-line>{draftStepLabel(i).split(" ")[0]}</span>
            <span className="df-step-who" data-fit>
              {nameOf(h.slot)}
            </span>
          </li>
        ))}
        <li className="df-step" data-state={step >= 4 ? "now" : undefined}>
          <span className="df-step-what" data-one-line>Decider</span>
          <span className="df-step-who">Wheel</span>
        </li>
      </ol>
      <div
        className="vt-bar"
        role="progressbar"
        aria-label={mine ? "Time left for your turn" : "Time left for this turn"}
        aria-valuemin={0}
        aria-valuemax={DRAFT_TURN_MS / 1000}
        aria-valuenow={Math.ceil(left / 1000)}
      >
        <i style={{ transform: `scaleX(${left / DRAFT_TURN_MS})` }} />
      </div>
      <div className="vt-status jz-card" data-draft-turn aria-live="polite">
        <span className="vt-dot" aria-hidden="true" />
        <span className="vt-status-text df-turn-text" data-stacked={mine || !turn ? undefined : ""}>
          {lede}
        </span>
        <span className="vt-status-time">{Math.ceil(left / 1000)} s</span>
      </div>
      <div className="vt-grid" role="group" aria-label="The pool">
        {state.pool.map((type) => {
          const mark = draftMark(state, type);
          const selected = choice === type;
          // What happened, then whose (on its own line, fitted): "✕ Banned by" / "Picked by" over the name; a missed
          // turn is the room's: "✕ Time ran out" or "Picked for" over the name.
          const tag = mark
            ? mark.action === "ban"
              ? mark.filled
                ? "Time ran out"
                : "Banned by"
              : mark.filled
                ? "Picked for"
                : "Picked by"
            : null;
          const who = mark && !(mark.action === "ban" && mark.filled) ? nameOf(mark.slot) : null;
          const body = (
            <>
              <GameIcon type={type} size={36} />
              <span className="vt-text">
                <FitText className="vt-name" text={puzzleName(type)} />
                {tag ? (
                  <span className="df-tag" data-mark={mark!.action} data-one-line>
                    {mark!.action === "ban" ? "✕ " : ""}
                    {tag}
                  </span>
                ) : null}
                {who ? (
                  <span className="df-tag-who" data-mark={mark!.action} data-fit>
                    {who}
                  </span>
                ) : null}
                {!tag && selected ? (
                  <span className="df-tag" data-mark="choice" data-one-line>
                    {verb === "Ban" ? "Your ban" : "Your pick"}
                  </span>
                ) : null}
              </span>
            </>
          );
          const state_ = mark ? (mark.action === "ban" ? "out" : "kept") : selected ? (turn?.action === "ban" ? "picked" : "kept") : undefined;
          return open && !mark ? (
            <button
              key={type}
              type="button"
              className="vt-tile press"
              data-draft-game={type}
              data-state={state_}
              aria-pressed={selected}
              onClick={() => setPicked({ step, game: type })}
            >
              {body}
            </button>
          ) : (
            <div key={type} className="vt-tile" data-draft-game={type} data-state={state_} data-mark={mark?.action}>
              {body}
            </div>
          );
        })}
      </div>
      {note?.step === step ? <p className="vt-note">{note.text}</p> : null}
      <div className="min-h-0 flex-1" />
      <RoomFooter>
        {mine ? (
          <Button data-draft-choose variant="gold" size={52} block disabled={!choice || !open || busy} onClick={choose}>
            {choice ? `${verb} ${puzzleName(choice)}` : `${verb} a game`}
          </Button>
        ) : null}
      </RoomFooter>
    </div>
  );
}

/** The lineup once the draft is done: Game 1, Game 2, then the decider face down over the two left. */
export function DraftReveal({
  state,
  nameOf,
  phaseStart,
  now,
}: {
  state: DraftRoomState;
  nameOf: NameOf;
  phaseStart: number;
  now: number;
}) {
  const reduced = useReducedMotion();
  // Check-only: the reveal held at a moment (theme-check's lineup screen); a production build never reads it.
  const held = checkOverride<number>("__DUELZ_VETO_AT__");
  const elapsed = reduced ? Number.POSITIVE_INFINITY : typeof held === "number" ? held : now - phaseStart;
  const match = draftMatch(state) ?? [];
  const left = state.left ?? draftLeft(state);
  const shown = (i: number) => elapsed >= i * DRAFT_CARD_STEP_MS;
  const root = useRef<HTMLDivElement>(null);
  useFitNames(root, "[data-fit]", match.map((m) => nameOf(m.by)).join("|"));
  return (
    <div ref={root} data-draft-reveal data-fit-names className="xf-show flex min-h-0 flex-1 flex-col pt-1 text-center">
      <p className="xf-show-sub" data-one-line>
        The draft · Best of 3
      </p>
      <div className="xf-show-result df-head">
        <p className="xf-show-kicker jz-show-line" data-one-line>
          The match
        </p>
        <GoldRule className="xf-show-rule" play={!reduced} />
      </div>
      <ol className="df-lineup" aria-label="The match’s games">
        {match.map((m, i) => (
          <li key={m.game} className="df-card" data-landed={shown(i) ? "" : undefined} style={{ "--i": i } as CSSProperties}>
            <span className="df-card-label" data-one-line>{m.label}</span>
            <GameIcon type={m.game} size={56} />
            <span className="df-card-name">{puzzleName(m.game)}</span>
            <span className="df-card-by">Picked by</span>
            <span className="df-card-who" data-fit>
              {nameOf(m.by)}
            </span>
          </li>
        ))}
        <li className="df-card" data-decider data-landed={shown(2) ? "" : undefined} style={{ "--i": 2 } as CSSProperties}>
          <span className="df-card-label" data-one-line>Decider</span>
          <span className="df-card-back" aria-hidden="true">
            ?
          </span>
          <span className="df-card-name">{left.map(puzzleName).join(" or ")}</span>
          <span className="df-card-by">Wheel,</span>
          <span className="df-card-who">if needed</span>
        </li>
      </ol>
      <p className="df-banned">
        Banned: {state.banned.map(puzzleName).join(" and ")}
      </p>
      <div className="min-h-0 flex-1" />
      <RoomFooter />
    </div>
  );
}
