/**
 * Bans and picks for three players or more (2 Jan 2027; docs/stage9-rooms-tournaments/draft.md, groupDraft.ts): one wall of twelve games that
 * stays put through the whole draft, so a game is always where you last saw it. Everybody bans at once, the most-banned
 * games are struck out with their counts, everybody picks at once from what is left, then the line-up lands a round at a
 * time with who picked each game, the room's favourite last.
 *
 * Under each game is the player to beat there, which is the reason to ban it or to pick it. Drawn from the room's shared
 * clock, so every phone shows the same moment. Gold only on Lock in, the one action, and on your own figures.
 */
import { useState, type CSSProperties } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { Button } from "@/design/components";
import { checkOverride } from "@/lib/checkOverride";
import { puzzleName } from "@/lib/duel/catalogue";
import type { PlayerLook } from "@/lib/duel/playerLook";
import { scoutBest } from "@/lib/duel/roomFormats/draftScout";
import { bestGame, groupOutLine, groupTieLine, inLine, pickedBy, watchLine, type NameOf } from "@/lib/duel/roomFormats/draftView";
import { groupCardGapMs, groupSlashAt, groupTieLight, groupWindowMs, type GroupDraftState } from "@/lib/duel/roomFormats/groupDraft";
import type { PuzzleType } from "@/lib/duel/types";
import { useReducedMotion } from "@/lib/motion";

import { RoomFooter } from "../RoomFooter";
import { RoomMiniCard } from "../RoomPlayer";
import { FitText } from "./FitText";

export function GroupDraft({
  state,
  mySlot,
  active,
  nameOf,
  fullName,
  looks,
  phaseStart,
  now,
  onChoose,
}: {
  state: GroupDraftState;
  mySlot: number | null;
  /** The seats still in the room. */
  active: readonly number[];
  nameOf: NameOf;
  fullName: NameOf;
  looks: ReadonlyMap<number, PlayerLook>;
  phaseStart: number;
  now: number;
  /** Sends a ban or a pick (lock: final). The server's refusal, or null when it counted. */
  onChoose: (game: PuzzleType, lock: boolean) => Promise<string | null>;
}) {
  const reduced = useReducedMotion();
  const held = checkOverride<number>("__DUELZ_VETO_AT__");
  const elapsed = typeof held === "number" ? held : now - phaseStart;
  // Reduced motion: every reveal at its end at once.
  const shownAt = reduced && (state.step === "out" || state.step === "done") ? Number.POSITIVE_INFINITY : elapsed;
  if (state.step === "done") return <Lineup state={state} mySlot={mySlot} nameOf={nameOf} fullName={fullName} looks={looks} elapsed={shownAt} />;
  return <Wall key={state.step === "pick" ? "pick" : "ban"} {...{ state, mySlot, active, nameOf, fullName, looks, elapsed, shownAt, onChoose }} />;
}

/** The wall of games: banning, the bans' reveal and picking. */
function Wall({
  state,
  mySlot,
  active,
  nameOf,
  fullName,
  looks,
  elapsed,
  shownAt,
  onChoose,
}: {
  state: GroupDraftState;
  mySlot: number | null;
  active: readonly number[];
  nameOf: NameOf;
  fullName: NameOf;
  looks: ReadonlyMap<number, PlayerLook>;
  elapsed: number;
  shownAt: number;
  onChoose: (game: PuzzleType, lock: boolean) => Promise<string | null>;
}) {
  const [picked, setPicked] = useState<PuzzleType | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const outStep = state.step === "out";
  const ban = state.step !== "pick";
  const total = groupWindowMs(state.step);
  const left = Math.min(total, Math.max(0, total - elapsed));
  const locked = sent || (mySlot !== null && state.in.includes(mySlot));
  const open = !outStep && !locked && left > 0 && mySlot !== null && active.includes(mySlot);
  const send = async (game: PuzzleType, lock: boolean) => {
    const refused = await onChoose(game, lock).catch(() => "Couldn’t send that. Try again.");
    setNote(refused);
    return refused;
  };
  const tap = (game: PuzzleType) => {
    setPicked(game);
    void send(game, false);
  };
  const lockIn = async () => {
    if (!picked || !open || busy) return;
    setBusy(true);
    if ((await send(picked, true)) === null) setSent(true);
    setBusy(false);
  };
  const struck = outStep && shownAt >= groupSlashAt(state);
  const light = outStep ? groupTieLight(state, shownAt) : { on: null, taken: [] };
  const others = active.filter((s) => s !== mySlot);
  const watch = watchLine(state, others, nameOf);
  const best = mySlot === null ? null : bestGame(state.shown, state.shown.filter((g) => !state.out?.includes(g)), state.scout, mySlot);
  const tie = groupTieLine(state);
  return (
    <div data-draft-screen="group" data-draft-step={state.step} data-fit-names className="gd animate-phase-in">
      <header className="gd-head">
        <h1 className="rs-title">{outStep ? "The bans are in" : ban ? "Ban a game" : "Pick a game"}</h1>
        {outStep ? null : (
          <span className="gd-clock" aria-label={`${Math.ceil(left / 1000)} seconds left`}>
            {Math.ceil(left / 1000)}
          </span>
        )}
      </header>
      <div
        className="vt-bar"
        data-done={outStep ? "" : undefined}
        role="progressbar"
        aria-label={ban ? "Time left to ban" : "Time left to pick"}
        aria-valuemin={0}
        aria-valuemax={total / 1000}
        aria-valuenow={outStep ? 0 : Math.ceil(left / 1000)}
      >
        <i style={{ transform: `scaleX(${outStep ? 0 : left / total})` }} />
      </div>
      <div className="gd-lede" aria-live="polite">
        {outStep ? (
          <p>{struck ? `${groupOutLine(state)}.` : "Counting them up"}</p>
        ) : ban ? (
          <p>Everyone bans at once. Up to {state.bans} games go, most bans first.</p>
        ) : (
          <p>The most-picked games play. The favourite goes last.</p>
        )}
        {outStep ? (
          <p className="gd-scout">{struck && tie ? `${tie}.` : "Nobody sees whose ban is whose."}</p>
        ) : (
          <p className="gd-scout" data-draft-scout={watch || best ? "" : "none"}>
            {watch ? (
              <>
                <b>Watch:</b> {watch}.{" "}
              </>
            ) : null}
            {best ? (
              <>
                <b data-tone="you">Your best:</b> {puzzleName(best.game)} {best.average}.
              </>
            ) : null}
            {!watch && !best ? "No scouting yet. Averages show after three rounds of a game in rooms." : null}
          </p>
        )}
      </div>
      <div className="gd-wall" role="group" aria-label="The games">
        {state.shown.map((type, i) => {
          const gone = ban ? (struck || light.taken.includes(type)) && !!state.out?.includes(type) : !!state.out?.includes(type);
          const count = outStep ? (state.counts?.[i] ?? 0) : null;
          const strongest = scoutBest(state.shown, state.scout, type, active);
          const selected = picked === type;
          const body = (
            <>
              <span className="gd-art">
                <GameIcon type={type} size={44} />
              </span>
              <FitText className="gd-name" text={puzzleName(type)} />
              {gone && !outStep ? (
                <span className="gd-line" data-tone="ban">
                  Banned
                </span>
              ) : count !== null ? (
                <span className="gd-line" data-tone={count ? "ban" : undefined}>
                  {count ? `${count} ${count === 1 ? "ban" : "bans"}` : "No bans"}
                </span>
              ) : selected ? (
                <span className="gd-line" data-tone={ban ? "ban" : "pick"}>
                  {ban ? "Your ban" : "Your pick"}
                </span>
              ) : (
                <FitText className={`gd-line${strongest?.slot === mySlot ? " gd-mine" : ""}`} text={strongest ? `${nameOf(strongest.slot)} ${strongest.average}` : "–"} />
              )}
            </>
          );
          const look = {
            "data-draft-game": type,
            "data-state": gone ? "out" : selected ? (ban ? "ban" : "pick") : undefined,
            "data-light": light.on === type ? "" : undefined,
          };
          return open && !gone ? (
            <button key={type} type="button" className="gd-tile press" {...look} aria-pressed={selected} onClick={() => tap(type)}>
              {body}
            </button>
          ) : (
            <div key={type} className="gd-tile" {...look}>
              {body}
            </div>
          );
        })}
      </div>
      <div className="gd-in" data-hidden={outStep ? "" : undefined} data-draft-in>
        <span className="gd-discs" data-many={active.length > 10 ? "" : undefined} aria-hidden="true">
          {active.map((slot) => (
            <span key={slot} data-in={state.in.includes(slot) || (slot === mySlot && locked) ? "" : undefined}>
              <RoomMiniCard slot={slot} name={fullName(slot)} look={looks.get(slot)} size={active.length > 10 ? 16 : 22} />
            </span>
          ))}
        </span>
        <span className="gd-in-text">{inLine(state, active)}</span>
      </div>
      <div className="min-h-0 flex-1" />
      <RoomFooter>
        {outStep ? null : (
          <Button data-draft-lock variant={locked ? "secondary" : "gold"} size={52} block disabled={!picked || !open || busy} onClick={lockIn}>
            {locked ? "Locked in" : picked ? `${ban ? "Ban" : "Pick"} ${puzzleName(picked)}` : ban ? "Ban a game" : "Pick a game"}
          </Button>
        )}
      </RoomFooter>
      {note ? (
        <p className="dd-note" role="status">
          {note}
        </p>
      ) : null}
    </div>
  );
}

/** The line-up: a round at a time in playing order, with who picked each game. */
function Lineup({
  state,
  mySlot,
  nameOf,
  fullName,
  looks,
  elapsed,
}: {
  state: GroupDraftState;
  mySlot: number | null;
  nameOf: NameOf;
  fullName: NameOf;
  looks: ReadonlyMap<number, PlayerLook>;
  elapsed: number;
}) {
  const rounds = state.lineup ?? [];
  const gap = groupCardGapMs(rounds.length);
  const last = rounds[rounds.length - 1];
  const favourite = !!last && last.by.length > 0;
  return (
    <div data-draft-screen="group" data-draft-step="done" data-fit-names className="gd animate-phase-in">
      <header className="gd-head">
        <h1 className="rs-title">The line-up</h1>
      </header>
      <ol className="gd-rounds" data-many={rounds.length > 6 ? "" : undefined} style={{ "--n": rounds.length } as CSSProperties}>
        {rounds.map((r, i) => (
          <li key={r.game} className="gd-round" data-draft-round={r.game} data-landed={elapsed >= i * gap ? "" : undefined} data-favourite={favourite && r === last ? "" : undefined}>
            <span className="gd-round-n" aria-label={`Round ${i + 1}`}>
              {i + 1}
            </span>
            <span className="gd-round-art">
              <GameIcon type={r.game} size={44} />
            </span>
            <span className="gd-round-text">
              <FitText className="gd-round-name" text={puzzleName(r.game)} />
              <FitText
                className="gd-round-by"
                text={r.by.length ? `${pickedBy(r.by, nameOf)}${favourite && r === last && rounds.length > 1 ? " · the favourite" : ""}` : "The room’s draw"}
              />
            </span>
            <span className="gd-discs" aria-hidden="true">
              {r.by.slice(0, 5).map((slot) => (
                <span key={slot} data-in="" data-me={slot === mySlot ? "" : undefined}>
                  <RoomMiniCard slot={slot} name={fullName(slot)} look={looks.get(slot)} size={22} />
                </span>
              ))}
              {r.by.length > 5 ? <b>+{r.by.length - 5}</b> : null}
            </span>
          </li>
        ))}
      </ol>
      <div className="min-h-0 flex-1" />
      <RoomFooter />
    </div>
  );
}
