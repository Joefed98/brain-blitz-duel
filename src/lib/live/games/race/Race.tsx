/**
 * A live race's screen (docs/live/races.md): the solo game's own stage, drawn and played as it always is, with the ticks and the
 * run given to it by the race (drive.ts), everybody else on the same course in their own colours, and the race told round it
 * (hud.ts). It sends what the thumbs do; the live server alone says how the race went.
 */
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LostPanel } from "@/components/duel/ConnectionLost";
import { Dots } from "@/components/duel/Dots";
import { GameStage } from "@/components/duel/GameParts";
import { CountdownCharge } from "@/components/moments/CountdownCharge";
import { useLiveCount } from "@/components/moments/useLiveCount";
import { useRichMoments } from "@/components/fx/useMomentEnter";
import { LiveDriveContext } from "@/components/puzzles/liveDrive";
import { Button } from "@/design/components";
import { FitName } from "@/design/identity/card/FitName";
import { showRivals } from "@/lib/live/useGhostLayer";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { arenaFrame, cancelArenaFrame, setArenaAwake } from "@/lib/battery";
import { arcadeReducedLevel } from "@/lib/fx/lowEnd";
import { puzzleLevel } from "@/lib/levels/levels";
import { ownPuzzle } from "../../crowd/round";
import type { CrowdPhone } from "../../crowd/phone";
import type { LiveScreenProps } from "../../match/screens";
import { Disc } from "../kit/Header";
import { RaceDrive } from "./drive";
import { raceTrack, type RaceField } from "./field";
import { raceGhosts, RACE_GHOSTS, RACE_GHOSTS_SLOW } from "./ghosts";
import { RaceHeader } from "./Header";
import { nth, raceTime, RaceTeller, type RaceHud } from "./hud";
import { RACE_LOOKS } from "./looks";
import { racersOf, type RacePerson } from "./people";
import { raceSoloOf } from "./races";
import { raceCue } from "./sounds";
import "../kit/live.css";
import "./race.css";

/** The player's own finish is theirs for this long; then the screen looks at the nearest still racing. */
const OWN_FINISH_MS = 4_200;

export default function Race({ seat, state, puzzle, mySlot, people, head, final, onHelp }: LiveScreenProps) {
  const phone = seat.phone as unknown as CrowdPhone<RaceField>;
  const me = mySlot - 1;
  const racers = useMemo(() => racersOf(people), [people]);
  const own = useMemo(() => ownPuzzle(puzzle), [puzzle]);
  const drive = useMemo(() => {
    const solo = raceSoloOf(own.type)!;
    const dealt = solo.deal(own)!;
    return new RaceDrive(phone, raceTrack(solo, { seed: dealt.seed, level: puzzleLevel(own), deal: dealt.deal }), RACE_LOOKS[own.type]!, me);
  }, [phone, own, me]);
  const teller = useMemo(() => new RaceTeller(drive, phone, racers), [drive, phone, racers]);
  const line = useRef(state);
  line.current = state;
  const [hud, setHud] = useState<RaceHud>(() => teller.read(state, Date.now()));
  /** Whose run is on the stage. */
  const [eye, setEye] = useState(me);

  useEffect(() => {
    let frame = 0;
    let shown = "";
    let said = 0;
    let homeAt: number | null = null;
    let awake = false;
    let won = false;
    const loop = (time: number) => {
      frame = arenaFrame(loop);
      drive.keepUp(time);
      const now = Date.now();
      const next = teller.read(line.current, now);
      if (next.word && next.word.key !== said) {
        said = next.word.key;
        raceCue(next.word.cue);
      }
      if (next.finish?.sure && next.finish.place === 1 && !won) {
        won = true;
        raceCue("won");
      }
      // Home, or never in it: the nearest still out there is the race now. A phone that can't keep up rests on its result.
      const looksOn = next.mode === "home" || next.mode === "watch";
      // An arena rests once its own run is over (battery.ts); a race goes on round it.
      const up = !looksOn || arcadeReducedLevel() === 0;
      if (up !== awake) setArenaAwake((awake = up));
      homeAt = next.mode === "home" ? (homeAt ?? now) : null;
      if (looksOn && (homeAt === null || now - homeAt > OWN_FINISH_MS) && arcadeReducedLevel() === 0) {
        const still = (s: number) => next.dots.some((d) => d.seat === s && !d.home && !d.gone);
        if (!still(drive.seat)) {
          const best = next.dots.filter((d) => still(d.seat)).sort((a, b) => b.at - a.at)[0];
          if (best) {
            drive.seat = best.seat;
            setEye(best.seat);
          }
        }
      } else if (next.mode === "race" && drive.seat !== me) {
        drive.seat = me;
        setEye(me);
      }
      const key = JSON.stringify(next);
      if (key !== shown) {
        shown = key;
        setHud(next);
      }
    };
    frame = arenaFrame(loop);
    const hide = showRivals(() => raceGhosts(drive, racers, arcadeReducedLevel() ? RACE_GHOSTS_SLOW : RACE_GHOSTS), Math.min(RACE_GHOSTS, racers.length - 1));
    return () => {
      cancelArenaFrame(loop, frame);
      setArenaAwake(false);
      hide();
    };
  }, [drive, teller, racers, me]);

  const { mode, finish } = hud;
  const rich = useRichMoments();
  // A game with lights of its own starts on them, and the count to the grid is only the walk to it: one GO, not two.
  const lights = drive.track.solo.go > 0;
  useLiveCount(mode === "count" && !lights ? hud.count : 0, final, own.type);
  const began = useRef(Date.now()).current;
  const watched = eye === me ? null : racers.find((r) => r.seat === eye);
  const total = Math.ceil(drive.track.solo.runTicks / TICKS_PER_SECOND);
  return (
    <div className="rcl" data-live-race={mode} data-line={state} data-eye={eye}>
      {head ? createPortal(<RaceHeader type={own.type} hud={hud} me={me} total={total} onHelp={onHelp} />, head) : null}
      <div className="rcl-stage">
        <LiveDriveContext.Provider value={drive}>
          <Suspense fallback={null}>
            <GameStage key={eye} puzzle={own} phaseStartedAt={began} now={began} locked={eye !== me} onSubmit={nothing} />
          </Suspense>
        </LiveDriveContext.Provider>
        {mode === "wait" || mode === "count" ? <Grid hud={hud} racers={racers} me={me} rich={rich} final={final} lights={lights} /> : null}
        {mode === "resume" ? (
          <div className="rcl-over" role="status">
            <b className="rcl-number">{hud.count}</b>
            <h2>Carrying on</h2>
            <p>We lost the race for a moment. Everybody goes on from where they were.</p>
          </div>
        ) : null}
        {hud.word ? (
          <div key={hud.word.key} className="rcl-word" data-tone={hud.word.tone} style={{ top: drive.look.words }} role="status">
            <b>{hud.word.text}</b>
            {hud.word.small ? <small>{hud.word.small}</small> : null}
          </div>
        ) : null}
        {finish && !watched ? (
          <div className="rcl-finish" data-place={finish.sure && finish.place <= 3 ? finish.place : undefined} role="status">
            <b>{finish.sure ? nth(finish.place) : <Dots />}</b>
            <p>{finish.sure ? (finish.place === 1 ? "You win the race!" : `of ${hud.of}`) : "At the line"}</p>
            <span>{raceTime(finish.at)} s</span>
            {finish.photo ? <small>{finish.photo}</small> : null}
          </div>
        ) : null}
        {watched && mode !== "over" ? (
          <p className="rcl-watch" role="status" style={{ ["--ink" as string]: watched.ink }}>
            <i />
            Watching {watched.name}
          </p>
        ) : null}
        {mode === "over" ? (
          <p className="rcl-watch" role="status">
            That’s the race <Dots />
          </p>
        ) : null}
      </div>
      {mode === "lost" ? <LostPanel note={hud.lostLeft > 0 ? `The race goes on, and your run with it. You have ${hud.lostLeft} ${hud.lostLeft === 1 ? "second" : "seconds"} before your hands come off.` : "Your run goes on with its hands off. Come back and it’s yours again."} onTry={seat.line.retry} /> : null}
      {mode === "elsewhere" ? (
        <LostPanel label="Another screen" icon="external" title="You’re racing on another screen" note="The race goes on there.">
          <Button variant="gold" size={58} block onClick={seat.line.again}>
            Race here instead
          </Button>
        </LostPanel>
      ) : null}
    </div>
  );
}
const nothing = () => {};

/** Before GO: everybody at the line, lit as they come; then the 3-2-1 over them. */
function Grid({ hud, racers, me, rich, final, lights }: { hud: RaceHud; racers: readonly RacePerson[]; me: number; rich: boolean; final: boolean; lights: boolean }) {
  const ready = hud.mode === "count" && lights;
  const counting = hud.mode === "count" && !lights;
  const away = racers.filter((r) => !hud.here.includes(r.seat));
  const title = ready ? "Watch the lights" : hud.missed ? "Nobody else made it" : !hud.here.includes(me) ? "Taking you to the line" : away.length === 0 ? "Everybody’s at the line" : away.length === 1 ? `Waiting for ${away[0]!.name}` : `Waiting for ${away.length} more`;
  return (
    <div className="rcl-grid" data-counting={counting ? "" : undefined} role="status">
      {counting ? (
        <div className="rcl-count">
          <CountdownCharge secondsLeft={Math.min(3, hud.count)} rich={rich} final={final} />
        </div>
      ) : (
        <div className="rcl-wait">
          <h2>{title}</h2>
          <p>{ready ? "Everybody goes when they go out." : hud.missed ? "Nobody scores this round." : hud.waitLeft !== null && away.length ? `They have ${hud.waitLeft} ${hud.waitLeft === 1 ? "second" : "seconds"}.` : "One course. Everybody at once."}</p>
        </div>
      )}
      <ul className="rcl-line-up" data-many={racers.length > 8 ? "" : undefined}>
        {racers.map((r) => (
          <li key={r.seat} data-here={hud.here.includes(r.seat) ? "" : undefined}>
            <Disc who={r.who} size={racers.length > 8 ? 36 : 48} ink={r.ink} dim={!hud.here.includes(r.seat)} />
            <FitName text={r.seat === me ? "You" : r.name} min={10} twoLineMin={10} />
          </li>
        ))}
      </ul>
    </div>
  );
}
