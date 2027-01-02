/** A live match for two after it: its result, and the whole of it again (the signed screens of live Rally, ../rally/after.tsx). */
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { GameMenu } from "@/components/duel/GameMenu";
import { Button, Icon } from "@/design/components";
import { FitName } from "@/design/identity/NameFit";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { TICK_MS } from "@/lib/arcade/engine";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { LiveFieldExtra } from "../../field/round";
import type { LivePerson } from "../../match/people";
import type { LiveReplayProps, LiveResultProps } from "../../match/screens";
import { Disc } from "../rally/Header";
import { clockWords } from "../rally/match";
import { Course } from "./Course";
import { LookFeed } from "./feed";
import { momentAt, versusMatchOf, versusWhy } from "./match";
import type { VersusMatch, VersusSpec } from "./spec";
import "../rally/rally-live.css";
import "./versus.css";

/** A jump to a moment lands this long before it, so it is seen happening. */
const LEAD_TICKS = 150;

function usePair(people: readonly LivePerson[], mySlot: number): [LivePerson, LivePerson] {
  const me = people.find((p) => p.slot === mySlot) ?? people[0]!;
  return [me, people.find((p) => p !== me) ?? me];
}
function useMatch<S extends { tick: number }>(spec: VersusSpec<S>, puzzle: LiveResultProps["puzzle"], mine: LiveResultProps["mine"], rival: string): VersusMatch<S> | null {
  const answer = mine?.answer;
  const seed = (puzzle as { seed?: number }).seed;
  return useMemo(() => {
    const live = (mine?.extra as { live?: LiveFieldExtra } | null)?.live;
    return live && answer && seed !== undefined ? versusMatchOf(spec, seed, live, answer, rival) : null;
  }, [spec, answer, seed, rival]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function versusAfter<S extends { tick: number }>(spec: VersusSpec<S>): { Result: ComponentType<LiveResultProps>; Replay: ComponentType<LiveReplayProps> } {
  function Result({ puzzle, mine, ending, people, mySlot, label, secondsLeft, next, onReplay }: LiveResultProps) {
    const [me, rival] = usePair(people, mySlot);
    const match = useMatch(spec, puzzle, mine, rival.name);
    const top = (
      <div className="rll-top">
        <span>{label}</span>
        <span className="game-frame-right">
          <GameMenu type={spec.type} />
        </span>
      </div>
    );
    const on = (
      <p className="rll-next" role="timer">
        {secondsLeft > 0 ? `${next} in ${secondsLeft} s` : next}
      </p>
    );
    if (!match) {
      const [title, body, who]: [string, string, LivePerson[]] =
        ending === "held" ? ["We’re checking this one", "Nobody scores this round for now. Your totals stay as they were.", [me, rival]]
        : ending === "never" ? [`${rival.name} didn’t connect`, "Nobody scores this round. Your totals stay as they were.", [rival]]
        : ending === "void" ? ["You both dropped out", "Nobody scores this round. Your totals stay as they were.", [me, rival]]
        : ["No result this time", "Nobody scores this round. Your totals stay as they were.", [me, rival]];
      return (
        <div className="rll-page" data-versus-result={ending ?? "none"}>
          {top}
          <div className="rll-none">
            <div>
              {who.map((p) => (
                <Disc key={p.slot} who={p} size={who.length > 1 ? 84 : 104} ink="var(--jz-live-gone)" dim />
              ))}
            </div>
            <h1 className="rll-title">{title}</h1>
            <p className="rll-why">{body}</p>
          </div>
          {on}
        </div>
      );
    }
    const { won, final, scores } = match;
    const long = final.some((n) => spec.say(n).length > 2) ? "" : undefined;
    return (
      <div className="rll-page vs-page" data-versus-result="played" data-won={won === null ? "draw" : won ? "yes" : "no"}>
        {top}
        <FitName text={won === null ? "A draw" : won ? "You win" : `${rival.name} wins`} className="rll-title" />
        <p className="rll-why">{versusWhy(spec, match, rival.name)}</p>
        <div className="rll-final">
          <div data-lost={won === false ? "" : undefined}>
            <Disc who={me} size={68} ink={won ? "var(--jz-gold)" : "var(--jz-live-you)"} />
            <FitName text="You" className="rll-name" />
          </div>
          <p className="rll-big" data-long={long} aria-label={`${spec.say(final[0])} to ${spec.say(final[1])}`}>
            <span data-lost={won === false ? "" : undefined}>{spec.say(final[0])}</span>
            <i>–</i>
            <span data-lost={won ? "" : undefined}>{spec.say(final[1])}</span>
          </p>
          <div data-lost={won ? "" : undefined}>
            <Disc who={rival} size={68} ink="var(--jz-live-them)" />
            <FitName text={rival.name} className="rll-name" />
          </div>
        </div>
        <div className="rll-panel">
          <h3>
            The match<span>{clockWords(match.end)}</span>
          </h3>
          <Course match={match} seconds={spec.seconds} width={318} height={96} pad={6} />
          <dl className="vs-stats">
            {spec.stats(match).map((s) => (
              <div key={s.label}>
                <dd>{s.mine}</dd>
                <dt>{s.label}</dt>
                <dd>{s.theirs}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rll-panel">
          <h3>Points this round</h3>
          <div className="rll-points">
            <b data-round-points="me">{scores[0]}</b>
            <span>{spec.scoreNote}</span>
            <b data-round-points="them">{scores[1]}</b>
          </div>
        </div>
        <div className="rll-acts">
          <Button block size={52} variant="secondary" onClick={onReplay}>
            <Icon name="rematch" size={22} />
            Watch the replay
          </Button>
          {on}
        </div>
      </div>
    );
  }

  function Replay({ puzzle, mine, people, mySlot, onClose }: LiveReplayProps) {
    const [me, rival] = usePair(people, mySlot);
    const match = useMatch(spec, puzzle, mine, rival.name);
    const [playing, setPlaying] = useState(true);
    const [half, setHalf] = useState(false);
    const [turned, setTurned] = useState(false);
    const [tick, setTick] = useState(0);
    const [jump, setJump] = useState(0);
    const at = useRef(0);
    const feed = useMemo(() => new LookFeed<S>(), []);
    const now = useRef({ playing, half, turned });
    now.current = { playing, half, turned };
    const go = (to: number) => {
      at.current = Math.max(0, Math.min(match?.end ?? 0, to));
      setJump((n) => n + 1);
      setTick(Math.floor(at.current));
    };
    useEffect(() => {
      const keys = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
      };
      window.addEventListener("keydown", keys);
      return () => window.removeEventListener("keydown", keys);
    }, [onClose]);
    useEffect(() => {
      if (!match) return;
      const points = new Map(match.course.map((c) => [c.tick, c.points]));
      let frame = 0;
      let last = performance.now();
      const loop = (time: number) => {
        frame = arenaFrame(loop);
        const { playing: on, half: slow, turned: other } = now.current;
        if (on) {
          at.current = Math.min(match.end, at.current + (Math.min(100, Math.max(0, time - last)) / TICK_MS) * (slow ? 0.5 : 1));
          setTick(Math.floor(at.current));
          if (at.current >= match.end) setPlaying(false);
        }
        last = time;
        const own = match.states[Math.min(match.states.length - 1, Math.ceil(at.current))]!;
        const s = other ? spec.turn(own) : own;
        let t = own.tick;
        while (t > 0 && !points.has(t)) t--;
        const [a, b] = points.get(t) ?? [0, 0];
        feed.give({ now: s, known: s, time: at.current, knownTime: at.current, points: other ? [b, a] : [a, b], waiting: false, over: at.current >= match.end, away: false, still: reducedMotion() || arcadeReducedEffects(), replay: true });
      };
      frame = arenaFrame(loop);
      return () => cancelArenaFrame(loop, frame);
    }, [match, feed]);
    if (!match || typeof document === "undefined") return null;
    const { final, won, moments, end } = match;
    const step = (way: 1 | -1) => {
      const starts = moments.filter((m) => m.stop).map((m) => Math.max(0, m.tick - LEAD_TICKS));
      go(way > 0 ? (starts.find((t) => t > at.current + 1) ?? end) : ([...starts].reverse().find((t) => t < at.current - LEAD_TICKS / 2) ?? 0));
    };
    const [near, far] = turned ? [rival, me] : [me, rival];
    const name = gameDisplayName(spec.type);
    return createPortal(
      <div className="rll-replay vs-replay" role="dialog" aria-modal="true" aria-label={`${name} replay`} data-versus-replay={playing ? "playing" : "paused"} data-tick={tick}>
        <div className="rll-replay-head">
          <button type="button" className="rll-back press" aria-label="Close replay" onClick={onClose}>
            <Icon name="back" size={24} />
          </button>
          <h1>
            {name}
            <small>{turned ? `From ${rival.name}’s end` : `You ${spec.say(final[0])}–${spec.say(final[1])} ${rival.name}${won === null ? ", a draw" : ""}`}</small>
          </h1>
        </div>
        <div className="rll-replay-court vs-replay-board">
          <spec.Board feed={feed} me={near} rival={far} label="The match" jump={jump + (turned ? 0.5 : 0)} />
        </div>
        <div className="rll-dock">
          <p className="rll-moment">
            {momentAt(match, tick)}
            <span>
              {clockWords(tick)} / {clockWords(end)}
            </span>
          </p>
          <div className="rll-scrub">
            <Course match={match} seconds={spec.seconds} width={354} height={54} pad={14} now={tick} />
            <input type="range" min={0} max={end} value={tick} aria-label="Place in the match" onChange={(e) => go(Number(e.currentTarget.value))} />
          </div>
          <div className="rll-keyrow">
            <button type="button" className="press" aria-pressed={half} onClick={() => setHalf(!half)}>
              ½ speed
            </button>
            <button type="button" className="press" aria-label="The moment before" onClick={() => step(-1)}>
              <Icon name="back" size={22} />
            </button>
            <button
              type="button"
              className="press rll-play"
              aria-label={playing ? "Pause" : "Play"}
              onClick={() => {
                if (!playing && at.current >= end) go(0);
                setPlaying(!playing);
              }}
            >
              {playing ? (
                <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="currentColor">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              ) : (
                <Icon name="play-on" size={24} />
              )}
            </button>
            <button type="button" className="press" aria-label="The next moment" onClick={() => step(1)}>
              <Icon name="chevron-right" size={24} />
            </button>
            <button type="button" className="press" aria-pressed={turned} onClick={() => setTurned(!turned)}>
              Turn round
            </button>
          </div>
        </div>
      </div>,
      document.body,
    );
  }
  return { Result, Replay };
}
