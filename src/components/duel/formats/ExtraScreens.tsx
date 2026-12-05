/**
 * The underdog's pick and the Mystery round's reveal (stage 9 PR 3; gallery screens 5 and 6). Between rounds only, so
 * no game board is ever made smaller. Drawn from the room's shared clock (`now`, `phaseStart`), so every phone shows the
 * same moment and a reload lands where the others are.
 *
 * - The pick: last place chooses the final round from three games in 10 s (gold only on Choose, the one action);
 *   everyone else sees three face-down backs by category until the wheel stops. Nobody else's phone holds the options.
 * - The reveals: the wheel (FormatWheel, upright tile icons, no text) lands on the game the server already decided,
 *   then one line names it. No room code on any of them (Joe's review of #612).
 */
import { useEffect, useState } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { Button } from "@/design/components";
import { checkOverride } from "@/lib/checkOverride";
import { puzzleDef, puzzleName } from "@/lib/duel/catalogue";
import {
  UNDERDOG_MS,
  WHEEL_SPIN_MS,
  type MysteryState,
  type UnderdogState,
} from "@/lib/duel/roomFormats/extras";
import type { PuzzleCategory, PuzzleType } from "@/lib/duel/types";
import { useReducedMotion } from "@/lib/motion";

import { CATEGORY_NAMES } from "../GameFrame";
import { RoomFooter } from "../RoomFooter";
import { FormatWheel } from "./FormatWheel";

function Head({ title, sub }: { title: string; sub: string }) {
  return (
    <header className="rs-head shrink-0">
      <h1 className="rs-title">{title}</h1>
      <p className="xf-sub">{sub}</p>
    </header>
  );
}

function Bar({ left, label }: { left: number; label: string }) {
  return (
    <div
      className="vt-bar"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={UNDERDOG_MS / 1000}
      aria-valuenow={Math.ceil(left / 1000)}
    >
      <i style={{ transform: `scaleX(${left / UNDERDOG_MS})` }} />
    </div>
  );
}

const categoryOf = (type: PuzzleType) => CATEGORY_NAMES[puzzleDef(type).category];

/** Check-only: a reveal held at a moment (theme-check's wheel screens); a production build never reads it. */
function useWheelElapsed(phaseStart: number, now: number): number {
  const reduced = useReducedMotion();
  const held = checkOverride<number>("__DUELZ_VETO_AT__");
  return reduced ? Number.POSITIVE_INFINITY : typeof held === "number" ? held : now - phaseStart;
}

/** The underdog's pick: the chooser's three options, or everyone else's wait. */
export function UnderdogPick({
  state,
  chooserName,
  isChooser,
  round,
  rounds,
  phaseStart,
  now,
  loadOptions,
  onPick,
}: {
  state: UnderdogState;
  chooserName: string;
  isChooser: boolean;
  round: number;
  rounds: number;
  phaseStart: number;
  now: number;
  /** The chooser's options (only the chooser's phone gets them). */
  loadOptions: () => Promise<PuzzleType[] | null>;
  /** Sends the pick: the server's refusal, or null when it counted. */
  onPick: (game: PuzzleType) => Promise<string | null>;
}) {
  const [options, setOptions] = useState<PuzzleType[] | null>(null);
  const [picked, setPicked] = useState<PuzzleType | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!isChooser) return;
    let live = true;
    void loadOptions()
      .then((o) => live && setOptions(o))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [isChooser]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = Math.min(UNDERDOG_MS, Math.max(0, UNDERDOG_MS - (now - phaseStart)));
  const open = left > 0 && !sent;
  const choose = async () => {
    if (!picked || !open || busy) return;
    setBusy(true);
    const refused = await onPick(picked).catch(() => "Couldn’t send that. Try again.");
    if (refused === null) setSent(true);
    setNote(refused);
    setBusy(false);
  };
  const sub = `Final round · Round ${round} of ${rounds}`;

  if (!isChooser)
    return (
      <div
        data-underdog-wait
        className="flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left animate-phase-in"
      >
        <Head title={`${chooserName} is choosing`} sub={sub} />
        <Bar left={left} label="Time left to choose" />
        <div className="xf-lead jz-card">
          <p className="xf-lead-body">
            Last place picks the final round from three games. You’ll see it when the wheel stops.
          </p>
          <div className="xf-backs" role="list" aria-label="The three games, face down">
            {state.backs.map((cat, i) => (
              <div role="listitem" key={i} className="xf-back" data-cat={cat}>
                <span className="xf-back-mark" aria-hidden="true">
                  ?
                </span>
                <span className="xf-back-cat">
                  {CATEGORY_NAMES[cat as PuzzleCategory] ?? "Game"}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="min-h-0 flex-1" />
        <RoomFooter />
      </div>
    );

  return (
    <div
      data-underdog-pick
      className="flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left animate-phase-in"
    >
      <Head title="Your pick" sub={sub} />
      <Bar left={left} label="Time left to choose" />
      <div className="xf-lead jz-card">
        <p className="xf-lead-kicker">You’re in last place</p>
        <p className="xf-lead-title">Choose the final round</p>
        <p className="xf-lead-body">
          Pick the game that suits you. Nobody sees your choice until the wheel stops.
        </p>
      </div>
      <div className="xf-options" role="radiogroup" aria-label="The final round">
        {(options ?? []).map((type) => (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={picked === type}
            className="vt-tile press"
            data-underdog-game={type}
            data-state={picked === type ? "picked" : undefined}
            disabled={!open}
            onClick={() => open && setPicked(type)}
          >
            <GameIcon type={type} size={36} />
            <span className="vt-text">
              <span className="vt-name">{puzzleName(type)}</span>
              <span className="xf-cat">{categoryOf(type)}</span>
            </span>
          </button>
        ))}
        {options === null ? <p className="vt-lede">Dealing your three…</p> : null}
      </div>
      {note ? <p className="vt-note">{note}</p> : null}
      <div className="min-h-0 flex-1" />
      <RoomFooter>
        <Button
          data-underdog-choose
          variant={sent ? "secondary" : "gold"}
          size={52}
          block
          disabled={!picked || !open || busy}
          onClick={choose}
        >
          {sent ? "Chosen" : picked ? `Choose ${puzzleName(picked)}` : "Choose a game"}
        </Button>
      </RoomFooter>
    </div>
  );
}

/** A wheel reveal: the wheel spins and stops, then the line names the game. */
function WheelReveal({
  data,
  title,
  sub,
  games,
  lands,
  phaseStart,
  now,
  kicker,
  credit,
}: {
  data: string;
  title: string;
  sub: string;
  games: PuzzleType[];
  lands: PuzzleType;
  phaseStart: number;
  now: number;
  kicker: string;
  credit: string;
}) {
  const elapsed = useWheelElapsed(phaseStart, now);
  const stopped = elapsed >= WHEEL_SPIN_MS;
  return (
    <div
      data-format-reveal={data}
      className="flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left animate-phase-in"
    >
      <Head title={title} sub={sub} />
      <div className="vt-wheel jz-card xf-wheel">
        <FormatWheel
          games={games}
          lands={lands}
          elapsedMs={Math.max(0, elapsed)}
          spinMs={WHEEL_SPIN_MS}
          size={168}
          label={stopped ? `The wheel stopped on ${puzzleName(lands)}` : "The wheel is spinning"}
        />
      </div>
      <div className="vt-outcome jz-card xf-result" data-wheel-result aria-live="polite">
        {stopped ? (
          <>
            <p className="xf-kicker">{kicker}</p>
            <p className="xf-game">{puzzleName(lands)}</p>
            <p className="xf-credit">{credit}</p>
          </>
        ) : (
          <p className="xf-kicker">{games.map(puzzleName).join(" · ")}</p>
        )}
      </div>
      <div className="min-h-0 flex-1" />
      <RoomFooter />
    </div>
  );
}

/** The underdog's reveal: the wheel over the three lands on the choice. */
export function UnderdogReveal({
  state,
  chooserName,
  round,
  rounds,
  phaseStart,
  now,
}: {
  state: UnderdogState;
  chooserName: string;
  round: number;
  rounds: number;
  phaseStart: number;
  now: number;
}) {
  const chosen = state.chosen as PuzzleType;
  const games = (state.wheel ?? [chosen]) as PuzzleType[];
  return (
    <WheelReveal
      data="underdog"
      title="The final round"
      sub={`Round ${round} of ${rounds}`}
      games={games}
      lands={chosen}
      phaseStart={phaseStart}
      now={now}
      kicker="The final round is"
      credit={`${categoryOf(chosen)}, ${state.by === "wheel" ? "chosen by the wheel" : `chosen by ${chooserName}`}`}
    />
  );
}

/** The Mystery round's reveal: the wheel lands on the game dealt with the room. */
export function MysteryReveal({
  state,
  round,
  rounds,
  phaseStart,
  now,
}: {
  state: MysteryState;
  round: number;
  rounds: number;
  phaseStart: number;
  now: number;
}) {
  const game = state.game as PuzzleType;
  return (
    <WheelReveal
      data="mystery"
      title="Mystery round"
      sub={`Round ${round} of ${rounds}`}
      games={(state.wheel ?? [game]) as PuzzleType[]}
      lands={game}
      phaseStart={phaseStart}
      now={now}
      kicker="This round is"
      credit={categoryOf(game)}
    />
  );
}
