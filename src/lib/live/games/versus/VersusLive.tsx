/**
 * The match screen of a live game for two (docs/live/versus/README.md): the header, the game's own board, and every word said
 * over it. It draws what the phone knows and sends what the player does; the live server alone says what happened.
 */
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { CountdownCharge } from "@/components/moments/CountdownCharge";
import { useLiveCount } from "@/components/moments/useLiveCount";
import { LostPanel } from "@/components/duel/ConnectionLost";
import { useRichMoments } from "@/components/fx/useMomentEnter";
import { Button, Icon } from "@/design/components";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { FieldPhone } from "../../field/phone";
import { FIELD_WAIT_MS } from "../../field/protocol";
import type { LiveScreenProps } from "../../match/screens";
import { Disc, Ring } from "../rally/Header";
import { VersusCamera } from "./camera";
import { LookFeed } from "./feed";
import { VersusHeader } from "./Header";
import { VersusHud, type VersusHudState } from "./hud";
import type { VersusSpec } from "./spec";
import "../rally/rally-live.css";
import "./versus.css";

export function versusLive<S extends { tick: number }>(spec: VersusSpec<S>): ComponentType<LiveScreenProps> {
  return function VersusLive({ seat, state, mySlot, people, head, final, onHelp }: LiveScreenProps) {
    const phone = seat.phone as unknown as FieldPhone<S>;
    const { me, rival } = useMemo(() => {
      const mine = people.find((p) => p.slot === mySlot) ?? people[0]!;
      return { me: mine, rival: people.find((p) => p !== mine) ?? mine };
    }, [people, mySlot]);
    const line = useRef(state);
    line.current = state;
    const words = useMemo(() => new VersusHud(phone, spec, rival.name), [phone, rival.name]);
    const feed = useMemo(() => new LookFeed<S>(), []);
    const [hud, setHud] = useState<VersusHudState>(() => words.read(state, null, Date.now()));

    useEffect(() => {
      const camera = new VersusCamera(phone, spec);
      // Before the match there is only the deal's empty board, and not this round's: it isn't known yet.
      const blank = phone.seat === 1 ? spec.turn(spec.game.init(0, phone.setup)) : spec.game.init(0, phone.setup);
      let frame = 0;
      let shown = "";
      resetArcadeClock();
      const loop = () => {
        frame = arenaFrame(loop);
        const now = Date.now();
        const still = reducedMotion() || arcadeReducedEffects();
        const view = camera.view(now, still);
        const next = words.read(line.current, view, now);
        const key = JSON.stringify(next);
        if (key !== shown) {
          shown = key;
          setHud(next);
        }
        reportArcadeTick(view ? Math.max(0, Math.floor(view.time)) : 0);
        feed.give(view ? { ...view, away: next.quiet !== null } : { now: blank, known: blank, time: 0, knownTime: 0, points: [0, 0], waiting: true, over: false, away: false, still, replay: false });
      };
      frame = arenaFrame(loop);
      return () => cancelArenaFrame(loop, frame);
    }, [phone, words, feed]);

    const send = useMemo(
      () => (k: number, payload: readonly number[]) => {
        const now = Date.now();
        // Nothing counts before the start, or while play waits to go on.
        if (phone.startsIn(now) > 0) return;
        phone.input(k, phone.seat === 1 && spec.turnInput ? spec.turnInput(k, payload) : payload, now);
      },
      [phone],
    );

    const { mode } = hud;
    const waiting = mode === "wait";
    const rich = useRichMoments();
    useLiveCount(mode === "count" ? hud.count : 0, final);
    const header = (
      <VersusHeader
        type={spec.type} me={me} rival={rival} points={hud.points} say={spec.say} target={spec.target} total={spec.seconds} seconds={hud.seconds} extra={hud.extra}
        waiting={waiting} quiet={hud.quiet} flash={hud.flash} onHelp={onHelp}
      />
    );
    return (
      <div className="rll vs" data-versus-live={mode} data-line={state}>
        {head ? createPortal(header, head) : null}
        <div className="rll-court">
          <spec.Board feed={feed} me={me} rival={rival} send={send} label={`${gameDisplayName(spec.type)} against ${rival.name}`} jump={0} />
          {waiting ? (
            <div className="vs-wait">
              <div data-side="them" role="status">
                {hud.waitLeft === null ? (
                  <Disc who={rival} size={84} ink="var(--jz-live-them)" dim />
                ) : (
                  <Ring size={102} width={5} share={(hud.waitLeft * 1000) / FIELD_WAIT_MS} ink="var(--jz-live-them)">
                    <Disc who={rival} size={84} ink="var(--jz-white)" />
                  </Ring>
                )}
                <h2>{hud.missed ? `${rival.name} didn’t connect` : hud.waitLeft === null ? `${rival.name} is connecting` : `${rival.name} has ${hud.waitLeft} ${hud.waitLeft === 1 ? "second" : "seconds"}`}</h2>
                {hud.waitLeft === null ? null : <p>If they don’t make it, nobody scores this round.</p>}
              </div>
              <h2>{hud.seated ? "You’re in" : "Connecting you"}</h2>
            </div>
          ) : null}
          {mode === "count" ? (
            <div className="rll-count" role="status">
              <CountdownCharge secondsLeft={Math.min(3, hud.count)} rich={rich} final={final} />
            </div>
          ) : null}
          {mode === "resume" ? (
            <div className="rll-count" data-resume="" role="status">
              <b>{hud.count}</b>
              <h2>Carrying on</h2>
              <p>We lost the match for a moment. Both of you pick up where it was.</p>
            </div>
          ) : null}
          {hud.word ? (
            <div className="rll-word" data-tone={hud.word.tone} role="status">
              <b>
                {hud.word.icon ? <Icon name={hud.word.icon} size={20} /> : null}
                {hud.word.text}
              </b>
              {hud.word.small ? <small>{hud.word.small}</small> : null}
            </div>
          ) : null}
        </div>
        {mode === "lost" ? <LostPanel note={hud.lostLeft > 0 ? `The match is still going. You have ${hud.lostLeft} ${hud.lostLeft === 1 ? "second" : "seconds"} to get back.` : "Your ten seconds are up. We’ll show how it ended when you’re back."} onTry={seat.line.retry} /> : null}
        {mode === "elsewhere" ? (
          <LostPanel label="Another screen" icon="external" title="You’re playing on another screen" note="The match goes on there.">
            <Button variant="gold" size={58} block onClick={seat.line.again}>
              Play here instead
            </Button>
          </LostPanel>
        ) : null}
      </div>
    );
  };
}
