/** A live match again, over everything until it is closed: play, half speed, from moment to moment, and from the rival's end. The same for every live game; each draws its own table. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/design/components";
import { FitName } from "@/design/identity/NameFit";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { TICK_MS, TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { LivePerson } from "../../match/people";
import { Disc } from "./Header";
import { sized } from "./Stage";
import "./live.css";

export const clockWords = (ticks: number): string => {
  const s = Math.floor(ticks / TICKS_PER_SECOND);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export interface ReplayMoment {
  /** In ticks, with its fraction. */
  at: number;
  /** From the rival's end. */
  turned: boolean;
  /** Nothing is moving: the last moment stays up. */
  hold: boolean;
  /** No movement but the game's own. */
  still: boolean;
  /** The frame's own time, ms. */
  time: number;
}
export interface LiveReplayShellProps {
  /** The game's name, and the line under it from this player's end. */
  name: string;
  sub: string;
  /** The game, for its own colours. */
  type?: string;
  me: LivePerson;
  rival: LivePerson;
  end: number;
  /** Where the step buttons go: each moment's tick, oldest first. */
  starts: readonly number[];
  /** What the step buttons step by, for a screen reader: "point", "shot". */
  step: string;
  moment(tick: number): string;
  story(tick: number): ReactNode;
  /** What lies under the canvas: a 3D view's own. */
  under?: ReactNode;
  draw(ctx: CanvasRenderingContext2D, size: { width: number; height: number }, moment: ReplayMoment): void;
  /** The place was moved: forget what came before (trails, flashes, sounds). */
  onJump(): void;
  /** False for a game both players see from the same place. */
  turns?: boolean;
  /** A game that turns its camera and not its ends: the last button's words, and no name over the table. */
  lookWord?: string;
  /** What lies under the shell's own canvas, for a game whose table is a view of its own. */
  under?: ReactNode;
  /** In place of "Turn round", where the other view isn't the rival's end: the key's words. The line under the name stays, and nobody's name stands over the picture. */
  turnKey?: string;
  /** In place of "Turn round": another way to look at it. */
  other?: { label: string; on: boolean; onPress(): void };
  /** Over the table: names, or a place to press. */
  over?: ReactNode;
  /** The game's own mark, for its checks: "playing" or "paused". */
  mark?: `data-${string}`;
  onClose(): void;
}

/** A jump to a moment lands this long before it, so it is seen happen. */
export const LEAD_TICKS = 150;

export function LiveReplayShell(props: LiveReplayShellProps) {
  const { name, sub, type, me, rival, end, starts, step, moment, story, onJump, turns = true, mark, onClose } = props;
  const { name, sub, me, rival, end, starts, step, moment, story, onJump, turns = true, lookWord, under, mark, onClose } = props;
  const { name, sub, type, me, rival, end, starts, step, moment, story, onJump, turns = true, turnKey, under, mark, onClose } = props;
  const { name, sub, me, rival, end, starts, step, moment, story, onJump, turns = true, other, over, mark, onClose } = props;
  const [playing, setPlaying] = useState(true);
  const [half, setHalf] = useState(false);
  const [turned, setTurned] = useState(false);
  const [tick, setTick] = useState(0);
  const at = useRef(0);
  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const now = useRef({ playing, half, turned, draw: props.draw });
  now.current = { playing, half, turned, draw: props.draw };
  const go = (to: number) => {
    at.current = Math.max(0, Math.min(end, to));
    onJump();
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
    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      frame = arenaFrame(loop);
      const { playing: on, half: slow, turned: other, draw } = now.current;
      if (on) {
        at.current = Math.min(end, at.current + (Math.min(100, Math.max(0, time - last)) / TICK_MS) * (slow ? 0.5 : 1));
        setTick(Math.floor(at.current));
        if (at.current >= end) setPlaying(false);
      }
      last = time;
      const size = sized(canvas.current, wrap.current);
      const ctx = canvas.current?.getContext("2d");
      if (size && ctx) draw(ctx, size, { at: at.current, turned: other, hold: !on || at.current >= end, still: reducedMotion() || arcadeReducedEffects(), time });
    };
    frame = arenaFrame(loop);
    return () => cancelArenaFrame(loop, frame);
  }, [end]);
  if (typeof document === "undefined") return null;
  const move = (way: 1 | -1) => go(way > 0 ? (starts.find((t) => t > at.current + 1) ?? end) : ([...starts].reverse().find((t) => t < at.current - LEAD_TICKS / 2) ?? 0));
  const far = turned ? me : rival;
  const ink = turned ? "var(--jz-live-you)" : "var(--jz-live-them)";
  return createPortal(
    <div className="rll-replay" data-live-game={type} role="dialog" aria-modal="true" aria-label={`${name} replay`} data-live-replay={playing ? "playing" : "paused"} {...(mark ? { [mark]: playing ? "playing" : "paused" } : {})} data-tick={tick}>
      <div className="rll-replay-head">
        <button type="button" className="rll-back press" aria-label="Close replay" onClick={onClose}>
          <Icon name="back" size={24} />
        </button>
        <h1>
          {name}
          <small>{turned && !lookWord ? `From ${rival.name}’s end` : sub}</small>
          <small>{turned && !turnKey ? `From ${rival.name}’s end` : sub}</small>
        </h1>
      </div>
      <div className="rll-replay-court" ref={wrap}>
        {under}
        <canvas ref={canvas} role="img" aria-label="The match" />
        {turns && !lookWord ? (
        {turns && !turnKey ? (
          <span className="rll-plate" style={{ ["--ink" as string]: ink }}>
            <Disc who={far} size={28} ink={ink} />
            <FitName text={turned ? "You" : rival.name} />
          </span>
        ) : null}
        {over}
      </div>
      <div className="rll-dock">
        <p className="rll-moment">
          {moment(tick)}
          <span>
            {clockWords(tick)} / {clockWords(end)}
          </span>
        </p>
        <div className="rll-scrub">
          {story(tick)}
          <input type="range" min={0} max={end} value={tick} aria-label="Place in the match" onChange={(e) => go(Number(e.currentTarget.value))} />
        </div>
        <div className="rll-keyrow">
          <button type="button" className="press" aria-pressed={half} onClick={() => setHalf(!half)}>
            ½ speed
          </button>
          <button type="button" className="press" aria-label={`The ${step} before`} onClick={() => move(-1)}>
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
          <button type="button" className="press" aria-label={`The next ${step}`} onClick={() => move(1)}>
            <Icon name="chevron-right" size={24} />
          </button>
          {turns ? (
            <button
              type="button"
              className="press"
              aria-pressed={turned}
              onClick={() => {
                onJump();
                setTurned(!turned);
              }}
            >
              {lookWord ?? "Turn round"}
              {turnKey ?? "Turn round"}
            </button>
          ) : null}
          {other ? (
            <button type="button" className="press" aria-pressed={other.on} onClick={other.onPress}>
              {other.label}
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
