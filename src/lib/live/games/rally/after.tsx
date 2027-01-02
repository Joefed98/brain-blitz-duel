/** Rally live after the match (signed Dec 2026: docs/design/mockups-dec-2026/live-match, 7A and 8): its result, and the whole of it again. */
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GameMenu } from "@/components/duel/GameMenu";
import { Button, Icon } from "@/design/components";
import { FitName } from "@/design/identity/NameFit";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { TICK_MS } from "@/lib/arcade/engine";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { rallyLiveSounds } from "@/lib/fx/gameSounds";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { LiveFieldExtra } from "../../field/round";
import { rankedNoGame, rankedNoShow } from "../../match/rankedWords";
import type { LivePerson } from "../../match/people";
import type { LiveReplayProps, LiveResultProps } from "../../match/screens";
import { RallyLiveAction, type CourtMoment } from "./action";
import { drawRallyLiveCourt } from "./court.renderer";
import { rallyLiveTurn } from "./game";
import { Disc } from "./Header";
import { clockWords, momentWords, rallyMatchOf, rallyWhy, type RallyMatch } from "./match";
import { sized } from "./RallyLive";
import { Story } from "./Story";
import { RALLY_LIVE_TUNING } from "./tuning";
import "./rally-live.css";

function useMatch(puzzle: LiveResultProps["puzzle"], mine: LiveResultProps["mine"]): RallyMatch | null {
  const answer = mine?.answer;
  const seed = (puzzle as { seed?: number }).seed;
  return useMemo(() => {
    const live = (mine?.extra as { live?: LiveFieldExtra } | null)?.live;
    return live && answer && seed !== undefined ? rallyMatchOf(seed, live, answer) : null;
  }, [answer, seed]); // eslint-disable-line react-hooks/exhaustive-deps
}
function usePair(people: readonly LivePerson[], mySlot: number): [LivePerson, LivePerson] {
  const me = people.find((p) => p.slot === mySlot) ?? people[0]!;
  return [me, people.find((p) => p !== me) ?? me];
}

export function Result({ puzzle, mine, ending, people, mySlot, label, secondsLeft, next, onReplay, ranked }: LiveResultProps) {
  const match = useMatch(puzzle, mine);
  const [me, rival] = usePair(people, mySlot);
  const top = (
    <div className="rll-top">
      <span>{label}</span>
      <span className="game-frame-right">
        <GameMenu type="rally" />
      </span>
    </div>
  );
  const on = (
    <p className="rll-next" role="timer">
      {secondsLeft > 0 ? `${next} in ${secondsLeft} s` : next}
    </p>
  );
  // A ranked game somebody never came to is stored as the other's, with nothing played in it.
  const noShow = ranked && match && match.end === 0 && match.won !== null ? rankedNoShow(match.won, rival.name, ranked) : null;
  if (!match || noShow) {
    const own = noShow ?? (ranked ? rankedNoGame(ending) : null);
    const [title, body, who] =
      own ? [own.title, own.body, own.faces === "none" ? [] : own.faces === "me" ? [me] : own.faces === "them" ? [rival] : [me, rival]]
      : ending === "held" ? ["We’re checking this one", "Nobody scores this round for now. Your totals stay as they were.", [me, rival]]
      : ending === "never" ? [`${rival.name} didn’t connect`, "Nobody scores this round. Your totals stay as they were.", [rival]]
      : ending === "void" ? ["You both dropped out", "Nobody scores this round. Your totals stay as they were.", [me, rival]]
      : ["No result this time", "Nobody scores this round. Your totals stay as they were.", [me, rival]];
    return (
      <div className="rll-page" data-rally-result={noShow ? "no-show" : (ending ?? "none")}>
        {top}
        <div className="rll-none">
          <div>
            {(who as LivePerson[]).map((p) => (
              <Disc key={p.slot} who={p} size={(who as LivePerson[]).length > 1 ? 84 : 104} ink={own?.lit ? (p === me ? "var(--jz-live-you)" : "var(--jz-live-them)") : "var(--jz-live-gone)"} dim={!own?.lit} />
            ))}
            {own?.faces === "none" ? (
              <span className="rll-nobody">
                <Icon name="offline" size={24} />
              </span>
            ) : null}
          </div>
          {noShow && ranked ? (
            <p className="rll-big" aria-label={`${ranked.games[0]} to ${ranked.games[1]}`}>
              {ranked.games[0]}
              <i>–</i>
              {ranked.games[1]}
            </p>
          ) : null}
          <h1 className="rll-title">{title as string}</h1>
          <p className="rll-why">{body as string}</p>
        </div>
        {on}
      </div>
    );
  }
  const { won, final, scores } = match;
  return (
    <div className="rll-page" data-rally-result="played" data-won={won === null ? "draw" : won ? "yes" : "no"}>
      {top}
      <FitName text={won === null ? "A draw" : won ? "You win" : `${rival.name} wins`} className="rll-title" />
      <p className="rll-why">{rallyWhy(match, rival.name, !!ranked)}</p>
      <div className="rll-final">
        <div data-lost={won === false ? "" : undefined}>
          <Disc who={me} size={68} ink={won ? "var(--jz-gold)" : "var(--jz-live-you)"} />
          <FitName text="You" className="rll-name" />
        </div>
        <p className="rll-big" aria-label={`${final[0]} to ${final[1]}`}>
          <span data-lost={won === false ? "" : undefined}>{final[0]}</span>
          <i>–</i>
          <span data-lost={won ? "" : undefined}>{final[1]}</span>
        </p>
        <div data-lost={won ? "" : undefined}>
          <Disc who={rival} size={68} ink="var(--jz-live-them)" />
          <FitName text={rival.name} className="rll-name" />
        </div>
      </div>
      <div className="rll-panel">
        <h3>
          Every point<span>{clockWords(match.end)}</span>
        </h3>
        <Story match={match} width={318} height={150} pad={6} />
        <p className="rll-keys">
          <span>You above the line</span>
          <span>{rival.name} below</span>
        </p>
      </div>
      <div className="rll-panel">
        <h3>{ranked ? "Points this game" : "Points this round"}</h3>
        <div className="rll-points">
          <b data-round-points="me">{scores[0]}</b>
          <span>{final[0] * 40 === scores[0] ? "40 for each point" : "The winner takes the higher score"}</span>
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

/** Where a replay is drawn, `at` in ticks: straight between two states, and no news to wait for. */
function momentAt({ states }: RallyMatch, at: number, turned: boolean): CourtMoment {
  const i = Math.min(states.length - 1, Math.max(0, Math.floor(at)));
  const look = (n: number) => (turned ? rallyLiveTurn(states[n]!) : states[n]!);
  const [a, b] = [look(i), look(Math.min(states.length - 1, i + 1))];
  const share = a.serveAt !== b.serveAt ? 0 : Math.min(1, at - i);
  const mix = (p: number, q: number) => p + (q - p) * share;
  return {
    mine: mix(a.paddle[0], b.paddle[0]), theirs: mix(a.paddle[1], b.paddle[1]), x: mix(a.x, b.x) / 256, y: mix(a.y, b.y) / 256,
    resting: a.serveAt > 0, rest: a.serveAt > 0 ? Math.min(1, Math.max(0, (a.serveAt - at) / RALLY_LIVE_TUNING.serveTicks)) : 0, gone: i >= states.length - 1,
    leaving: a.vy < 0, way: Math.sign(a.vx), returns: a.returns, ball: a.points[0] + a.points[1], points: a.points, away: false,
  };
}
/** A jump to a point lands this long before it, so it is seen won. */
const LEAD_TICKS = 150;

export function Replay({ puzzle, mine, people, mySlot, onClose }: LiveReplayProps) {
  const match = useMatch(puzzle, mine);
  const [me, rival] = usePair(people, mySlot);
  const [playing, setPlaying] = useState(true);
  const [half, setHalf] = useState(false);
  const [turned, setTurned] = useState(false);
  const [tick, setTick] = useState(0);
  const at = useRef(0);
  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const action = useRef<RallyLiveAction | null>(null);
  action.current ??= new RallyLiveAction(rallyLiveSounds());
  const now = useRef({ playing, half, turned });
  now.current = { playing, half, turned };
  const go = (to: number) => {
    at.current = Math.max(0, Math.min(match?.end ?? 0, to));
    action.current!.jump();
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
      const court = action.current!.frame(momentAt(match, at.current, other), time, { still: reducedMotion() || arcadeReducedEffects(), hold: !on || at.current >= match.end });
      const size = sized(canvas.current, wrap.current);
      const ctx = canvas.current?.getContext("2d");
      const [near, far] = court.points;
      if (size && ctx) drawRallyLiveCourt(ctx, { ...court, floor: [near, far] }, size);
    };
    frame = arenaFrame(loop);
    return () => cancelArenaFrame(loop, frame);
  }, [match]);
  if (!match || typeof document === "undefined") return null;
  const { final, won, points, end } = match;
  const step = (way: 1 | -1) => {
    const starts = points.map((p) => Math.max(0, p.tick - LEAD_TICKS));
    go(way > 0 ? (starts.find((t) => t > at.current + 1) ?? end) : ([...starts].reverse().find((t) => t < at.current - LEAD_TICKS / 2) ?? 0));
  };
  const far = turned ? me : rival;
  return createPortal(
    <div className="rll-replay" role="dialog" aria-modal="true" aria-label={`${gameDisplayName("rally")} replay`} data-rally-replay={playing ? "playing" : "paused"} data-tick={tick}>
      <div className="rll-replay-head">
        <button type="button" className="rll-back press" aria-label="Close replay" onClick={onClose}>
          <Icon name="back" size={24} />
        </button>
        <h1>
          {gameDisplayName("rally")}
          <small>{turned ? `From ${rival.name}’s end` : `You ${final[0]}–${final[1]} ${rival.name}${won === null ? ", a draw" : ""}`}</small>
        </h1>
      </div>
      <div className="rll-replay-court" ref={wrap}>
        <canvas ref={canvas} role="img" aria-label="The match" />
        <span className="rll-plate" style={{ ["--ink" as string]: turned ? "var(--jz-live-you)" : "var(--jz-live-them)" }}>
          <Disc who={far} size={28} ink={turned ? "var(--jz-live-you)" : "var(--jz-live-them)"} />
          <FitName text={turned ? "You" : rival.name} />
        </span>
      </div>
      <div className="rll-dock">
        <p className="rll-moment">
          {momentWords(match, tick, rival.name)}
          <span>
            {clockWords(tick)} / {clockWords(end)}
          </span>
        </p>
        <div className="rll-scrub">
          <Story match={match} width={354} height={66} pad={14} now={tick} />
          <input type="range" min={0} max={end} value={tick} aria-label="Place in the match" onChange={(e) => go(Number(e.currentTarget.value))} />
        </div>
        <div className="rll-keyrow">
          <button type="button" className="press" aria-pressed={half} onClick={() => setHalf(!half)}>
            ½ speed
          </button>
          <button type="button" className="press" aria-label="The point before" onClick={() => step(-1)}>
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
          <button type="button" className="press" aria-label="The next point" onClick={() => step(1)}>
            <Icon name="chevron-right" size={24} />
          </button>
          <button
            type="button"
            className="press"
            aria-pressed={turned}
            onClick={() => {
              action.current!.jump();
              setTurned(!turned);
            }}
          >
            Turn round
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
