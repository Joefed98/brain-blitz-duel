/**
 * Word Thief's look, finish and performance box (the December looks build, round 8 and "Vault door"; thiefRev 2): a steel
 * bank of six rows, the letters in a tray under it with the next one's clock, and the word on its lines. Older stamps keep
 * their own look (wordThief.tsx). Display only: every tap, move, check and score is wordThief.tsx's, as before.
 */
import { useRef, type CSSProperties, type ReactNode, type RefObject } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { THIEF_MAX_LEN, thiefPoints } from "@/lib/duel/wordThief";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import "@/polish-word/looks/thief.css";
import { Flare, Glint, LookButton, NoInstructions, partLabel, storedFigure, type LookFinish } from "./kit";

export const THIEF_FINISH_MS = { win: 3800, loss: 3500 } as const;
const BANK_ROWS = 6;
/** The win: when the first bar turns, and the longest gap to the next. */
const BAR_AT = 250;
const BAR_STEP = 520;
const LIGHT_AFTER = 150;
const LIGHT_STEP = 75;
/** The longest a piece of gold falls to its light (ms). */
const FALL = 450;

const css = (vars: Record<string, string | number>): CSSProperties => vars as CSSProperties;

/** One bank row: seven wells with the word's raised letters in them, and its worth at the right. */
export function ThiefRow({ word, at = 0, children, ...rest }: { word: string | null; at?: number; children?: ReactNode } & Record<`data-${string}`, string | undefined>) {
  return (
    <div className="th-row" style={css({ "--row": at })} {...rest}>
      <span className="th-wells" aria-hidden="true">{Array.from({ length: THIEF_MAX_LEN }, (_, i) => <i key={i} />)}</span>
      {word ? <span className="th-bar" style={css({ "--len": word.length })}>{children ?? [...word].map((c, i) => <span key={i} className="th-tile">{c}</span>)}</span> : null}
      {word ? <b className="th-worth">{thiefPoints(word)}</b> : null}
    </div>
  );
}

export interface ThiefLookProps {
  bankRef: RefObject<HTMLDivElement | null>;
  level: string;
  bank: readonly string[];
  pending: ReadonlySet<number>;
  growSlot: number | null;
  usedWord: ReadonlySet<number>;
  pool: readonly { index: number; letter: string }[];
  fresh: number | null;
  usedPool: ReadonlySet<number>;
  picked: readonly { src: "pool" | "word"; letter: string }[];
  value: number;
  goal: number;
  span: number;
  /** The next letter: seconds until it lands and how much of its wait has gone; null once every letter is out. */
  next: { seconds: number; share: number } | null;
  arrived: number;
  total: number;
  gain: number | null;
  /** Why a word can't go or didn't count; "Checking" while the server looks. */
  note: { text: string; warn: boolean } | null;
  /** The whole state in words, for a screen reader. */
  line: string;
  live: boolean;
  canEnter: boolean;
  reached: boolean;
  onGrow: (slot: number) => void;
  onWordLetter: (pos: number, letter: string) => void;
  onPool: (index: number, letter: string) => void;
  onUnpick: (at: number) => void;
  onClear: () => void;
  onDone: () => void;
  onEnter: () => void;
  fin: LookFinish | null;
}

export function ThiefLook(p: ThiefLookProps) {
  const { fin } = p;
  const rows = Math.max(BANK_ROWS, p.bank.length);
  // The tray only ever grows: a pool that shrinks keeps its rows, so nothing jumps as letters come and go.
  const most = useRef({ of: p.total, rows: 1 });
  if (p.arrived === 0) most.current = { of: p.total, rows: 1 };
  const cols = p.pool.length > 21 ? Math.ceil(p.pool.length / 3) : p.pool.length > 6 ? 7 : 6;
  most.current.rows = Math.max(most.current.rows, Math.min(3, Math.ceil(p.pool.length / cols)));
  const lights = p.goal + p.span;
  const won = fin?.kind === "win";
  // When each point's light comes on: its word's bar turns, then its points drop into the rail one after another.
  const step = Math.min(BAR_STEP, 2300 / Math.max(1, p.bank.length));
  const pace = Math.min(LIGHT_STEP, 2300 / Math.max(1, lights));
  // One light after another at an even pace, none before its own word has begun to turn.
  const lit = p.bank
    .flatMap((w, row) => Array.from({ length: thiefPoints(w) }, () => (won ? BAR_AT + row * step : BAR_AT)))
    .slice(0, lights)
    .map((from, i) => {
      const ms = Math.max(BAR_AT + i * pace, from > BAR_AT ? from + LIGHT_AFTER : from);
      return { ms, drop: Math.min(FALL, ms - from) };
    });
  // The settled win leaves a glint on four of the lit lights.
  const twinkles = new Set([0, 0.46, 0.63, 1].map((k) => Math.round((lit.length - 1) * k)));
  const growing = p.growSlot !== null;
  const built = p.picked.map((x) => x.letter).join("");
  return (
    <div data-polish="wordthief" data-look="thief" data-thief-stage="" data-level={p.level} data-reached={p.reached ? "" : undefined} className="th-root">
      <NoInstructions />
      <div className="th" data-close={fin?.kind === "loss" && p.value === p.goal - 1 || undefined} data-fin={fin?.kind} data-boxed={fin?.boxed ? "" : undefined} data-fin-still={fin?.still ? "" : undefined} style={{ ...fin?.style, ...css({ "--rows": rows, "--lights": lights, "--turn": `${Math.round(step)}ms` }) }}>
        <p className="th-count" data-thief-net={p.value} aria-label={`${p.value} of ${p.goal} points`}>{p.value} / {p.goal}</p>
        <div className="th-vault" data-game-arena="tall">
          <div ref={p.bankRef} className="th-bank" data-thief-bank="">
            {Array.from({ length: rows }, (_, slot) => {
              const word = p.bank[slot] ?? null;
              if (!word) return <ThiefRow key={slot} word={null} at={slot} />;
              const sel = p.growSlot === slot && !fin;
              const open = p.live && !p.pending.has(slot);
              return (
                <div
                  key={slot}
                  className="th-slot"
                  data-thief-word={word}
                  data-selected={sel ? "" : undefined}
                  data-pending={p.pending.has(slot) ? "" : undefined}
                  role={sel ? undefined : "button"}
                  tabIndex={sel || !open ? undefined : 0}
                  aria-label={`${word}, ${thiefPoints(word)} points${sel ? ", growing" : ""}`}
                  onClick={sel ? undefined : () => p.onGrow(slot)}
                  onKeyDown={sel ? undefined : (e) => {
                    if (e.key !== " ") return;
                    e.preventDefault();
                    p.onGrow(slot);
                  }}
                >
                  <ThiefRow word={word} at={slot}>
                    {[...word].map((c, pos) => sel ? (
                      <button key={pos} type="button" className="th-tile" data-thief-tile={`word-${slot}-${pos}`} data-used={p.usedWord.has(pos) ? "" : undefined} disabled={p.usedWord.has(pos)} onClick={() => p.onWordLetter(pos, c)}>{c}</button>
                    ) : (
                      <span key={pos} className="th-tile" data-thief-tile={`word-${slot}-${pos}`}>{c}</span>
                    ))}
                  </ThiefRow>
                  {fin?.kind === "loss" ? <span className="th-beam" aria-hidden="true"><i data-left="" /><i /><b><Glint /></b><b><Glint /></b></span> : null}
                  {won ? <span className="th-glint" aria-hidden="true" style={css({ "--len": word.length, "--at": `${Math.round(BAR_AT + slot * step + 260)}ms` })}><Glint /></span> : null}
                </div>
              );
            })}
          </div>
          <div className="th-rail" data-thief-feed={`${p.arrived}/${p.total}`} aria-label={`${p.arrived} of ${p.total} letters out`}>
            {fin ? (
              <span className="th-lights" aria-hidden="true">
                {Array.from({ length: lights }, (_, i) => <i key={i} data-lit={lit[i] ? "" : undefined} data-goal={won && i === p.goal - 1 ? "" : undefined} style={css({ "--at": `${Math.round(lit[i]?.ms ?? 0)}ms` })}>{won && twinkles.has(i) ? <Glint /> : null}</i>)}
              </span>
            ) : p.next ? (
              <span className="th-next" data-thief-next="">
                <svg viewBox="0 0 26 26" aria-hidden="true">
                  <circle className="th-next-track" cx="13" cy="13" r="10.8" />
                  <circle cx="13" cy="13" r="10.8" pathLength={1} strokeDasharray={`${Math.max(0.04, 1 - p.next.share).toFixed(3)} 1`} transform="rotate(-90 13 13)" />
                  <path d="M13 7.6V13L16.800 15.4" />
                </svg>
                <span>{p.next.seconds.toFixed(1)} s</span>
              </span>
            ) : null}
          </div>
          {won ? (
            <div className="th-fall" aria-hidden="true">
              {lit.map((l, i) => <i key={i} style={css({ "--to": (i + 0.5) / lights, "--at": `${Math.round(l.ms)}ms`, "--drop": Math.round(l.drop), rotate: `${((i * 5) % 7) * 4 - 8}deg` })} />)}
              <span className="th-burst" style={css({ "--to": (p.goal - 0.5) / lights, "--at": `${Math.round(lit[p.goal - 1]?.ms ?? 0)}ms` })}>
                {Array.from({ length: 40 }, (_, k) => <i key={k} data-far={k % 5 === 2 ? "" : undefined} style={css({ rotate: `${k * 9 + ((k * 7) % 5)}deg`, "--reach": `${30 + ((k * 29) % 31)}px` })} />)}
                <Flare />
              </span>
            </div>
          ) : null}
        </div>
        <div className="th-tray" data-thief-pool="" data-rows={most.current.rows} style={css({ "--cols": cols, "--tray": most.current.rows })}>
          <div className="th-pool">
            {p.pool.map((x) => (
              <button
                key={x.index}
                type="button"
                className="th-tile"
                data-thief-tile={`pool-${x.index}`}
                data-fresh={p.fresh === x.index ? "" : undefined}
                data-used={!fin && p.usedPool.has(x.index) ? "" : undefined}
                aria-pressed={p.usedPool.has(x.index)}
                disabled={p.usedPool.has(x.index) || !p.live}
                onClick={() => p.onPool(x.index, x.letter)}
              >
                {x.letter}
              </button>
            ))}
          </div>
          {fin?.kind === "loss" ? (
            <div className="th-shutters" aria-hidden="true">
              <i /><i />
              {[0, 1, 2, 3].map((k) => <b key={k} data-at={k} />)}
              <svg viewBox="0 0 36 44">
                <defs>
                  <linearGradient id="th-lock-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8d99a6" /><stop offset="0.3" stopColor="#f1f5f8" /><stop offset="0.6" stopColor="#8995a3" /><stop offset="1" stopColor="#c9d2da" /></linearGradient>
                  <linearGradient id="th-lock-gold" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor="#f3dc96" /><stop offset="1" stopColor="#dcb866" /></linearGradient>
                </defs>
                <path className="th-lock-arch" d="M9 23V13a9 9 0 0 1 18 0V23" />
                <rect x="2" y="21" width="32" height="21" rx="2.5" fill="url(#th-lock-gold)" stroke="#a98238" strokeWidth="0.8" />
                <path className="th-lock-key" d="M18 26.2a3.3 3.3 0 0 1 1.7 6.1L20.9 37H15.1L16.3 32.3A3.3 3.3 0 0 1 18 26.2Z" />
              </svg>
            </div>
          ) : null}
        </div>
        <div className="th-build" data-game-controls="word" data-thief-build="" data-thief-word-built={fin ? "" : built}>
          {!fin && p.picked.length ? (
            <span className="th-letters">
              {Array.from({ length: THIEF_MAX_LEN }, (_, i) => {
                const pick = p.picked[i];
                return pick ? <button key={i} type="button" data-thief-tile={`built-${i}`} data-new={growing && pick.src === "pool" ? "" : undefined} aria-label={`Take ${pick.letter} off`} onClick={() => p.onUnpick(i)}>{pick.letter}</button> : <i key={i} />;
              })}
            </span>
          ) : null}
          {!fin && p.note ? <span className="th-note" data-thief-note="" data-tone={p.note.warn ? "warn" : undefined} data-alone={p.picked.length ? undefined : ""}>{p.note.text}</span> : null}
          {!fin && p.gain !== null && !p.note ? <b className="th-gain" data-thief-gain="">+{p.gain}</b> : null}
          <span className="sr-only" data-thief-line="" data-tone={p.note?.warn ? "warn" : undefined} aria-live="polite">{p.line}</span>
        </div>
        <div className="th-actions">
          <LookButton tone="sky" onClick={p.onClear} disabled={!p.live || (p.picked.length === 0 && !growing)}>Clear</LookButton>
          {p.reached && p.live ? <LookButton tone="teal" data-thief-done="" onClick={p.onDone}>Done</LookButton> : null}
          <LookButton tone="gold" data-thief-enter="" onClick={p.onEnter} disabled={!p.canEnter}>Enter</LookButton>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ the performance box */

/** The signed door's words for the stored parts. */
const LABELS = { Finish: "Goal reached", Progress: "Bank progress", "Extra points": "Extra points" };

/** The signed result line, from the stored counts ("18 banked · 6 over the goal", "8 of 12 banked"). */
export function depositLine(run: StoredRun): string | null {
  const banked = storedFigure(run, "points"), goal = storedFigure(run, "goal"), over = storedFigure(run, "extraPoints");
  if (!(goal > 0) || !(banked >= 0)) return null;
  if (!run.correct) return `${banked} of ${goal} banked`;
  return over > 0 ? `${banked} banked · ${over} over the goal` : `${banked} banked`;
}

/** "Vault door": the bank's steel door swings shut and a bolt drives home for every part of the score. */
export function VaultDoor() {
  const box = usePerformanceBox();
  const share = box.score.value === null ? 0 : Math.min(1, (box.score.shown ?? 0) / 180);
  const lamps = Math.round(share * 18);
  return (
    <div className="th-door" data-fin-still={box.still ? "" : undefined}>
      <div className="th-door-leaf">
        <svg className="th-door-steel" viewBox="0 0 284 296" aria-hidden="true">
          <defs>
            <linearGradient id="th-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1c273f" /><stop offset="0.26" stopColor="#385267" /><stop offset="0.42" stopColor="#1f3448" /><stop offset="0.57" stopColor="#0b1929" /><stop offset="0.74" stopColor="#15283c" /><stop offset="1" stopColor="#264460" /></linearGradient>
            <linearGradient id="th-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#101f2f" /><stop offset="0.11" stopColor="#233a50" /><stop offset="0.25" stopColor="#a9cbe1" /><stop offset="0.42" stopColor="#40607c" /><stop offset="0.52" stopColor="#263a52" /><stop offset="0.7" stopColor="#7299bd" /><stop offset="0.86" stopColor="#3a5876" /><stop offset="1" stopColor="#15263a" /></linearGradient>
          </defs>
          <path d="M20 4H264L283 22V278L264 296H20L1 278V22Z" fill="#060e1a" transform="translate(0 5)" />
          <path d="M20 0.5H264L283.5 19V277L264 295.5H20L0.5 277V19Z" fill="url(#th-edge)" />
          <path d="M21.5 5H262.5L279 21V275L262.5 291H21.5L5 275V21Z" fill="none" stroke="#cfe2f2" strokeWidth="1.9" />
          <path d="M23.5 10H260.5L274 23V273L260.5 286H23.5L10 273V23Z" fill="url(#th-steel)" />
        </svg>
        <div className="th-door-display"><strong data-pending={box.score.pending ? "" : undefined}>{box.score.text}</strong><span aria-hidden="true">{Array.from({ length: 18 }, (_, k) => <i key={k} data-lit={Math.floor((17 - k) / 6) * 6 + (k % 6) < lamps ? "" : undefined} />)}</span></div>
        <div className="th-door-rows" data-n={box.parts.length}>
          {box.parts.map((part, k) => (
            <p key={part.name} style={css({ "--k": k })}><span>{partLabel(LABELS, part)}</span><b data-words={part.value === null && part.text ? "" : undefined}>{part.text}</b><i aria-hidden="true" /></p>
          ))}
        </div>
        <p className="th-door-line">{box.line}</p>
        <LookButton tone="gold" className="th-door-go" onClick={box.button.onPress}>{box.button.label}</LookButton>
        {[0, 1, 2, 3].map((k) => <i key={k} className="th-door-screw" data-at={k} aria-hidden="true" />)}
        <span className="th-door-back" aria-hidden="true"><i /><b /></span>
      </div>
      <i className="th-door-hinge" aria-hidden="true" />
      <i className="th-door-hinge" data-low="" aria-hidden="true" />
    </div>
  );
}
