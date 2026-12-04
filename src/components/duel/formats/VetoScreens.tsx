/**
 * The veto's two screens (stage 9 PR 2; gallery screens 2 and 3): everyone vetoes one of the shown games at once, then
 * the reveal turns the tiles one by one with their counts, spins the wheel for a tie at the cut (Joe, 4 Dec 2026) and
 * says what is out. Between rounds only, so no game board is ever made smaller. Counts only, never who vetoed what.
 *
 * Both are drawn from the room's shared clock (`now`, `phaseStart`), so every phone shows the same moment and a reload
 * lands where the others are. Gold only on Lock in veto, the one action.
 */
import { useState, type ReactNode } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { Button } from "@/design/components";
import { puzzleName } from "@/lib/duel/catalogue";
import {
  VETO_MS,
  VETO_TILE_STEP_MS,
  VETO_WHEEL_REST_MS,
  VETO_WHEEL_SPIN_MS,
  vetoOutLine,
  vetoWheelAt,
  vetoWheelSpins,
  type VetoState,
} from "@/lib/duel/roomFormats/veto";
import type { PuzzleType } from "@/lib/duel/types";
import { useReducedMotion } from "@/lib/motion";

import { RoomFooter } from "../RoomFooter";
import { FormatWheel } from "./FormatWheel";

function Head({ title, code }: { title: string; code: string }) {
  return (
    <header className="rs-head shrink-0">
      <h1 className="rs-title">{title}</h1>
      <span className="rs-meta" data-room-code>
        {code}
      </span>
    </header>
  );
}

function Tile({
  type,
  children,
  state,
  onClick,
  pressed,
}: {
  type: PuzzleType;
  children?: ReactNode;
  state?: "picked" | "out" | "tied" | "kept" | undefined;
  onClick?: (() => void) | undefined;
  pressed?: boolean | undefined;
}) {
  const body = (
    <>
      <GameIcon type={type} size={36} />
      <span className="vt-text">
        <span className="vt-name">{puzzleName(type)}</span>
        {children}
      </span>
    </>
  );
  return onClick ? (
    <button type="button" className="vt-tile press" data-veto-game={type} data-state={state} aria-pressed={pressed} onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className="vt-tile" data-veto-game={type} data-state={state}>
      {body}
    </div>
  );
}

/** The veto: tap the game you least want to play (changeable), then Lock in. */
export function VetoScreen({
  roomCode,
  state,
  phaseStart,
  now,
  activePlayers,
  onCast,
}: {
  roomCode: string;
  state: VetoState;
  phaseStart: number;
  now: number;
  activePlayers: number;
  /** Sends a veto (lock: final). The server's refusal, or null when it counted. */
  onCast: (game: PuzzleType, lock: boolean) => Promise<string | null>;
}) {
  const [picked, setPicked] = useState<PuzzleType | null>(null);
  const [locked, setLocked] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Clamped to the window, so a phone whose clock runs a little behind the server never shows more than 15 s.
  const left = Math.min(VETO_MS, Math.max(0, VETO_MS - (now - phaseStart)));
  const open = left > 0 && !locked;
  const send = async (game: PuzzleType, lock: boolean) => {
    const refused = await onCast(game, lock).catch(() => "Couldn’t send that. Try again.");
    if (refused === "Your veto is locked in.") setLocked(true);
    setNote(refused);
    return refused;
  };
  const tap = (game: PuzzleType) => {
    if (!open) return;
    setPicked(game);
    void send(game, false);
  };
  const lockIn = async () => {
    if (!picked || !open || busy) return;
    setBusy(true);
    const refused = await send(picked, true);
    if (refused === null) setLocked(true);
    setBusy(false);
  };
  return (
    <div data-veto-screen className="flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left animate-phase-in">
      <Head title="Veto one game" code={roomCode} />
      <div
        className="vt-bar"
        role="progressbar"
        aria-label="Time left to veto"
        aria-valuemin={0}
        aria-valuemax={VETO_MS / 1000}
        aria-valuenow={Math.ceil(left / 1000)}
      >
        <i style={{ transform: `scaleX(${left / VETO_MS})` }} />
      </div>
      <p className="vt-lede">Tap the game you least want to play. Nobody sees whose veto is whose.</p>
      <div className="vt-grid" role="group" aria-label="Games">
        {state.shown.map((type) => (
          <Tile
            key={type}
            type={type}
            state={picked === type ? "picked" : undefined}
            pressed={picked === type}
            onClick={open ? () => tap(type) : undefined}
          >
            {picked === type ? <span className="vt-tag">Your veto</span> : null}
          </Tile>
        ))}
      </div>
      <div className="vt-status jz-card" data-veto-status aria-live="polite">
        <span className="vt-dot" aria-hidden="true" />
        <span className="vt-status-text">
          {state.locked} of {activePlayers} locked in
        </span>
        <span className="vt-status-time">{Math.ceil(left / 1000)} s</span>
      </div>
      {note ? <p className="vt-note">{note}</p> : null}
      <div className="min-h-0 flex-1" />
      <RoomFooter>
        <Button data-veto-lock variant={locked ? "secondary" : "gold"} size={52} block disabled={!picked || !open || busy} onClick={lockIn}>
          {locked ? "Locked in" : "Lock in veto"}
        </Button>
      </RoomFooter>
    </div>
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The tie's line once the wheel has stopped: "Kakuro and Apex tied on 1 veto each. The wheel kept Kakuro." */
export function vetoTieLine(state: VetoState): string | null {
  const tie = state.tie;
  if (!tie || !state.counts) return null;
  const at = state.counts[state.shown.indexOf(tie.games[0]!)] ?? 0;
  const names = tie.games.map(puzzleName);
  const list = names.length === 2 ? `${names[0]} and ${names[1]}` : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  const kept = tie.stays.map(puzzleName);
  const keptList = kept.length === 1 ? kept[0]! : `${kept.slice(0, -1).join(", ")} and ${kept[kept.length - 1]}`;
  const on = at === 0 ? "with no vetoes" : `on ${plural(at, "veto", "vetoes")} each`;
  return `${list} tied ${on}. The wheel kept ${keptList}.`;
}

/** The veto reveal: tiles turn with their counts, the wheel settles a tie, then what's out. */
export function VetoReveal({
  roomCode,
  state,
  phaseStart,
  now,
}: {
  roomCode: string;
  state: VetoState;
  phaseStart: number;
  now: number;
}) {
  const reduced = useReducedMotion();
  const elapsed = reduced ? Number.POSITIVE_INFINITY : now - phaseStart;
  const counts = state.counts ?? state.shown.map(() => 0);
  const dropped = new Set(state.dropped ?? []);
  const spins = vetoWheelSpins(state);
  const wheelAt = vetoWheelAt(state);
  const spinLen = VETO_WHEEL_SPIN_MS + VETO_WHEEL_REST_MS;
  const spinIndex = Math.floor((elapsed - wheelAt) / spinLen);
  const spinning = spins.length > 0 && elapsed >= wheelAt && spinIndex < spins.length;
  const landed = new Set(
    spins
      .filter((_, i) => elapsed >= wheelAt + i * spinLen + VETO_WHEEL_SPIN_MS)
      .map((s) => s.lands),
  );
  const settled = elapsed >= wheelAt + spins.length * spinLen;
  const tied = new Set(state.tie?.games ?? []);
  const outNames = (state.dropped ?? []).map(puzzleName);
  return (
    <div data-veto-reveal className="flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left animate-phase-in">
      <Head title="The vetoes are in" code={roomCode} />
      <div className="vt-grid" role="list" aria-label="Vetoes per game">
        {state.shown.map((type, i) => {
          const turned = elapsed >= i * VETO_TILE_STEP_MS;
          const n = counts[i] ?? 0;
          const status = !turned || elapsed < wheelAt
            ? undefined
            : tied.has(type)
              ? landed.has(type)
                ? "kept"
                : settled
                  ? "out"
                  : "tied"
              : dropped.has(type)
                ? "out"
                : undefined;
          return (
            <div role="listitem" key={type} className="vt-cell" data-turned={turned ? "" : undefined}>
              <Tile type={type} state={status}>
                <span className="vt-tally" aria-label={turned ? plural(n, "veto", "vetoes") : "Not yet shown"}>
                  {turned
                    ? n === 0
                      ? <span className="vt-none">No vetoes</span>
                      : Array.from({ length: Math.min(n, 8) }, (_, k) => <s key={k} />)
                    : null}
                  {turned && n > 8 ? <span className="vt-more">+{n - 8}</span> : null}
                </span>
                {status === "out" ? <span className="vt-tag" data-out>Out</span> : null}
                {status === "tied" ? <span className="vt-tag" data-tied>Tied</span> : null}
                {status === "kept" ? <span className="vt-tag" data-tied>Kept</span> : null}
              </Tile>
            </div>
          );
        })}
      </div>
      {spinning ? (
        <div className="vt-wheel jz-card" data-veto-wheel>
          <p className="vt-wheel-title">Tied at the cut: the wheel keeps one</p>
          <FormatWheel
            games={spins[spinIndex]!.games}
            lands={spins[spinIndex]!.lands}
            elapsedMs={elapsed - wheelAt - spinIndex * spinLen}
            spinMs={VETO_WHEEL_SPIN_MS}
            size={168}
            label={`The wheel stopped on ${puzzleName(spins[spinIndex]!.lands)}`}
          />
        </div>
      ) : elapsed >= wheelAt ? (
        <div className="vt-outcome jz-card" data-veto-outcome aria-live="polite">
          <p className="vt-out">{vetoOutLine(outNames)}</p>
          {state.tie ? <p className="vt-tie">{vetoTieLine(state)}</p> : null}
        </div>
      ) : null}
      <div className="min-h-0 flex-1" />
      <RoomFooter />
    </div>
  );
}
