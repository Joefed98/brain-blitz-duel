/**
 * Browser-side helper for scripts/watching-board-check.ts (served by the safe-area harness's Vite server; never imported by the app).
 * One page is the player: a puzzle's real board played by its recorded intro demo's own touches, with the real look stream reading it.
 * The other is the watcher: the real LookSeat and MirrorBoard, fed what the first one sent.
 */
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";

import { MirrorBoard } from "@/components/live/look/MirrorBoard";
import type { StagedDemoLog } from "@/lib/demo/staged";
import { shiftClock } from "@/lib/demo/staged";
import { clearStageState, fillStageState, readStageValues } from "@/lib/duel/stageState";
import { loadGameDef } from "@/lib/duel/gameLoader";
import { preloadGameData } from "@/lib/duel/gamePreload";
import type { PuzzleData } from "@/lib/duel/types";
import type { ChannelLike } from "@/lib/live/liveChannel";
import { startLookStream } from "@/lib/live/look/stream";
import { LookSeat } from "@/lib/live/look/seat";
import { hushForDemo } from "@/lib/sound";
import "@/styles.css";

const PLAYER = "watch-player";
const SEAT = 2;
let root: Root | null = null;
let stop: (() => void) | null = null;
let sent: unknown[] = [];

function host(w: number, h: number): Root {
  root?.unmount();
  document.getElementById("watch-host")?.remove();
  const el = document.createElement("div");
  el.id = "watch-host";
  el.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:99999;background:var(--jz-bg)`;
  document.body.append(el);
  hushForDemo(true);
  return (root = createRoot(el));
}

const CLOCK = { now: () => Date.now(), setTimeout: (fn: () => void, ms: number) => window.setTimeout(fn, ms), clearTimeout: (h: unknown) => window.clearTimeout(h as number) };

/* ---- the player ---- */

let play: { puzzle: PuzzleData; log: StagedDemoLog; clip: number; startMs: number; words: number; moves: number } | null = null;

/** Puts clip `i` on the board as the demo would, and starts its stream with somebody looking. Returns the round's start. */
export async function openClip(puzzle: PuzzleData, log: StagedDemoLog, i: number): Promise<number> {
  await Promise.all([preloadGameData(puzzle.type), loadGameDef(puzzle.type)]);
  const clip = log.clips[i]!;
  stop?.();
  sent = [];
  clearStageState(PLAYER);
  const startMs = Date.now() - (clip.at ?? 0);
  if (clip.state) fillStageState(PLAYER, clip.state, (v) => shiftClock(v, startMs - (log.epoch ?? 0)));
  play = { puzzle, log, clip: i, startMs, words: 0, moves: 0 };
  const verdict = (word: string) => {
    const all = [...(clip.verdicts ?? []), ...log.clips.flatMap((c) => c.verdicts ?? [])];
    return all.find((v) => v.word?.toLowerCase() === word.toLowerCase()) ?? clip.verdicts?.[play!.words++];
  };
  host(log.w, log.h).render(
    <MirrorBoard
      puzzle={puzzle}
      boardKey={PLAYER}
      startMs={startMs}
      rev={0}
      name=""
      play={{
        checkWord: (word) => Promise.resolve({ valid: false, ...verdict(word), points: verdict(word)?.points ?? 0, word }) as never,
        checkMoves: () => Promise.resolve(JSON.parse(log.clips.slice(play!.clip).flatMap((c) => c.moves ?? [])[play!.moves++] ?? "null")) as never,
      }}
    />,
  );
  let hear: ((m: { payload: unknown }) => void) | null = null;
  const channel: ChannelLike = {
    on: (_t: unknown, _f: unknown, cb: (m: { payload: unknown }) => void) => ((hear = cb), channel),
    subscribe: (cb?: (s: string) => void) => (cb?.("SUBSCRIBED"), channel),
    send: async (m: { payload: unknown }) => (sent.push(JSON.parse(JSON.stringify(m.payload))), "ok"),
  } as never;
  stop = startLookStream(
    { roomId: "d0000000-0000-4000-8000-000000000001", round: 1, seat: SEAT, arcade: false },
    { opener: { open: () => channel, close: () => undefined } as never, clock: CLOCK, serverNow: () => Date.now(), readLog: () => null, readBoard: () => readStageValues(PLAYER), readScore: () => null, readFar: () => null },
  );
  const ask = () => hear?.({ payload: { look: 1, n: 1, fresh: true, ms: 14_000 } });
  await new Promise((r) => setTimeout(r, 400));
  ask();
  return startMs;
}

/** Whether the board has drawn its game. */
export const drawn = (): boolean => (document.querySelector("#watch-host [data-game-stage]")?.childElementCount ?? 0) > 0;

/** Plays the clip's touches, `part` of them; each press and release committed at its recorded pace (never slower than 350 ms apart). */
export async function touch(from: number, to: number): Promise<void> {
  const { log, clip } = play!;
  const list = log.clips[clip]!.touches;
  const region = document.querySelector("#watch-host [data-game-region]")!;
  const box = region.getBoundingClientRect();
  let captured: Element | null = null;
  let pressed: Element | null = null;
  let last: number | null = null;
  const proto = Element.prototype;
  const saved = [proto.setPointerCapture, proto.releasePointerCapture, proto.hasPointerCapture] as const;
  proto.setPointerCapture = function () {
    captured = this;
  };
  proto.releasePointerCapture = function () {
    captured = null;
  };
  proto.hasPointerCapture = function () {
    return captured === this;
  };
  try {
    for (const [kind, t, fx, fy] of list.slice(from, to)) {
      if (last !== null) await new Promise((r) => setTimeout(r, Math.min(kind === 0 ? 350 : 120, t - last!)));
      last = t;
      const [x, y] = [box.left + fx * box.width, box.top + fy * box.height];
      const under = document.elementsFromPoint(x, y).find((el) => region.contains(el)) ?? null;
      const target = kind === 0 ? under : (captured ?? under);
      if (kind === 0) {
        captured = null;
        pressed = under;
      }
      if (!target) continue;
      const init = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, pointerId: 7331, pointerType: "touch", isPrimary: true, button: 0, buttons: kind === 2 ? 0 : 1, detail: 1 };
      flushSync(() => target.dispatchEvent(new PointerEvent(kind === 0 ? "pointerdown" : kind === 1 ? "pointermove" : "pointerup", init)));
      if (kind !== 2) continue;
      let shared: Element | null = captured ?? under;
      while (shared && pressed && !shared.contains(pressed)) shared = shared.parentElement;
      if (shared && pressed && region.contains(shared)) flushSync(() => shared!.dispatchEvent(new MouseEvent("click", init)));
      captured = null;
    }
  } finally {
    [proto.setPointerCapture, proto.releasePointerCapture, proto.hasPointerCapture] = saved;
  }
}

/** The packets since the last call. */
export function takeSent(): unknown[] {
  const out = sent;
  sent = [];
  return out;
}

/* ---- the watcher ---- */

let seat: LookSeat | null = null;
let watched: { puzzle: PuzzleData; startMs: number } | null = null;

export async function openWatcher(puzzle: PuzzleData, log: StagedDemoLog, startMs: number): Promise<void> {
  await Promise.all([preloadGameData(puzzle.type), loadGameDef(puzzle.type)]);
  if (seat) clearStageState(seat.boardKey);
  seat = new LookSeat(SEAT, puzzle, false, `look-check-${startMs}`);
  watched = { puzzle, startMs };
  host(log.w, log.h);
}

export function hear(packets: unknown[]): boolean {
  for (const p of packets) seat!.hear(p, Date.now());
  if (seat!.heard) root!.render(<MirrorBoard puzzle={watched!.puzzle} boardKey={seat!.boardKey} startMs={watched!.startMs} rev={seat!.rev} name="Sam" />);
  return seat!.heard;
}

/** What the two boards hold that differs, by the names of their inputs (for the report). */
export const values = (who: "player" | "watcher"): Record<string, string> => readStageValues(who === "player" ? PLAYER : seat!.boardKey);
export const words = (): string => (document.querySelector("#watch-host [data-game-region]") as HTMLElement | null)?.innerText.replace(/\s+/g, " ") ?? "";
