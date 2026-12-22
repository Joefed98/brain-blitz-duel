/**
 * Checkout on `checkoutRev` 5 (docs/gameplay/games/checkout.md, checkoutWedges.ts): every target in order on one board
 * whose wedges close. The stage keeps the round's log (darts, undos, resets) and draws what replaying it gives, the same
 * replay the server grades. Drawn with Checkout's own board, chips and buttons.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { PolishStyle, soundCue, useSolveFx } from "@/components/puzzles/numberPolish";
import { RevealBoards, RevealFacts, RevealView, useRevealBoard, type BoardMark, type RevealSide } from "@/components/puzzles/number/RevealParts";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { useGameKeys } from "@/lib/desktop";
import { CHECKOUT_BULL, checkoutDartAllowed, checkoutDartLabel, decodeCheckoutDarts, type CheckoutDart } from "@/lib/duel/checkout";
import {
  CHECKOUT_OPEN,
  checkoutBlame,
  checkoutCloses,
  checkoutDartEnds,
  checkoutScore,
  checkoutShut,
  checkoutWays,
  replayCheckoutLog,
  type CheckoutClosed,
  type CheckoutThrow,
} from "@/lib/duel/checkoutWedges";
import { useStageState } from "@/lib/duel/stageState";
import type { CheckoutPuzzleData, CheckoutStageData } from "@/lib/duel/types";
import { gameFx } from "@/lib/fx/kit";
import { playCorrect } from "@/lib/sound";
import { Board, CHECKOUT_CSS, checkoutHitAt, DartChips, ROOT_STYLE } from "./checkout";
import { CHECKOUT_FLIGHT_MS } from "./checkoutFx";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";

/** How long a target that checked out shows its darts before the next one, and a bust before its darts drop out. */
const OUT_MS = 600;
const BUST_MS = 750;

const signed = (v: number) => (v < 0 ? `−${-v}` : String(v));
const wedgeName = (stage: CheckoutStageData, wedge: number) => (wedge === CHECKOUT_BULL ? "the bull" : signed(stage.wedges[wedge] ?? 0));
const dartList = (stage: CheckoutStageData, darts: readonly CheckoutDart[]) => darts.map((d) => checkoutDartLabel(stage, d)).join(" and ");

/** Every target in order, each with its darts as dots: done, being thrown at, or to come. */
function Targets({ stages, at }: { stages: readonly CheckoutStageData[]; at: number }) {
  return (
    <ol className="flex w-full shrink-0 justify-center gap-1.5" aria-label="Targets, in order" data-checkout-targets>
      {stages.map((s, i) => (
        <li
          key={i}
          data-state={i < at ? "done" : i === at ? "now" : "next"}
          aria-current={i === at ? "step" : undefined}
          aria-label={`${s.target}, ${s.exactDarts ? "exactly " : ""}${s.maxDarts} ${s.maxDarts === 1 ? "dart" : "darts"}${i < at ? ", checked out" : ""}`}
          className={`flex min-w-0 flex-1 flex-col items-center rounded-lg border px-1 py-1 leading-none ${i === at ? "border-[var(--jz-gold)] text-[var(--jz-text)]" : "border-transparent text-[var(--jz-text-2)]"} bg-[var(--jz-surface-2)]`}
        >
          <span className={`text-base font-extrabold tabular-nums ${i < at ? "line-through" : ""}`}>{s.target}</span>
          <span className="text-xs" aria-hidden="true">{i < at ? "✓" : "●".repeat(s.maxDarts)}</span>
        </li>
      ))}
    </ol>
  );
}

interface Shown {
  index: number;
  darts: CheckoutThrow[];
  left: number;
  closed: CheckoutClosed;
  end: "bust" | "out";
}

export function CheckoutWedgesStage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey = "checkout" }: PuzzleStageProps) {
  const data = puzzle as CheckoutPuzzleData;
  const [log, setLog] = useStageState<string>(stateKey, "checkoutLog", () => "");
  const run = useMemo(() => replayCheckoutLog(data, log), [data, log]);
  const total = data.stages.length;
  const all = run.done === total;
  const solvedAtMount = useRef(all);
  const finale = useSolveFx(all && !solvedAtMount.current, "checkout.solve", 1150);
  /** The target just checked out or bust, held on the board for a moment. */
  const [shown, setShown] = useState<Shown | null>(null);
  const [fresh, setFresh] = useState(false);
  const [landed, setLanded] = useState(true);
  const [aim, setAim] = useState<{ dart: CheckoutDart | null; x: number; y: number; text: string } | null>(null);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const submitted = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    onDraftAnswer?.(log);
  }, [log, onDraftAnswer]);

  const box = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 340, height: 320 });
  useBeforePaint(() => {
    const node = box.current;
    if (!node) return;
    const measure = () => setSize({ width: node.clientWidth, height: node.clientHeight });
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    measure();
    return () => ro.disconnect();
  }, []);
  useBoardFinish({
    win: ({ reduced }) => {
      setFinish("win");
      setAim(null);
      soundCue("checkout.gameShot");
      requestAnimationFrame(() => gameFx("win", box.current?.querySelector("[data-checkout-tap]") ?? null, { silent: true }));
      return reduced ? 300 : 1200;
    },
    loss: ({ reduced }) => {
      setFinish("loss");
      setAim(null);
      soundCue("checkout.timeUp");
      requestAnimationFrame(() => gameFx("wrong", box.current?.querySelector("[data-checkout-tap]") ?? null, { silent: true }));
      return reduced ? 300 : 1000;
    },
  });

  const lastOut = all ? total - 1 : null;
  const index = shown?.index ?? lastOut ?? run.done;
  const stage = data.stages[index]!;
  const darts = shown?.darts ?? (lastOut !== null ? run.outs[lastOut]! : run.darts);
  const left = shown?.left ?? (lastOut !== null ? 0 : run.left);
  const closed = shown?.closed ?? run.closed;
  const busy = locked || submitted.current || all || shown !== null || finish !== null;
  const full = darts.length >= stage.maxDarts;
  const send = (event: string) => {
    const next = log ? `${log},${event}` : event;
    setLog(next);
    return next;
  };

  const throwDart = (dart: CheckoutDart) => {
    if (busy || full || !checkoutDartAllowed(stage, dart)) return;
    const end = checkoutDartEnds(stage, closed, left, dart, darts.length + 1);
    const value = checkoutScore(stage, closed, dart);
    const next = send(`${dart.wedge}:${dart.ring}`);
    setFresh(true);
    setLanded(false);
    if (end === "on") return;
    setShown({ index, darts: [...darts, { ...dart, value }], left: left - value, closed: end === "out" ? checkoutCloses(data.closing ?? "finish", closed, dart, true) : closed, end });
    if (end === "out" && replayCheckoutLog(data, next).done === total) {
      playCorrect();
      submitted.current = true;
      onSubmit(next);
      return;
    }
    if (end === "out") soundCue("checkout.stageClear");
    timer.current = setTimeout(() => {
      timer.current = null;
      setShown(null);
      setFresh(false);
      setLanded(true);
    }, CHECKOUT_FLIGHT_MS + (end === "bust" ? BUST_MS : OUT_MS));
  };
  const undo = () => {
    if (busy || !darts.length) return;
    soundCue("checkout.undo");
    setFresh(false);
    setLanded(true);
    send("u");
  };
  const reset = () => {
    if (busy || (!run.done && !darts.length)) return;
    soundCue("checkout.switch");
    setFresh(false);
    setLanded(true);
    setAim(null);
    send("R");
  };
  // Desktop keys: Z or Backspace takes a dart back.
  useGameKeys((kind, key, event) => {
    if (key !== "z" && key !== "Backspace") return false;
    if (kind === "down" && !event.repeat) undo();
    return true;
  });

  const aimText = (dart: CheckoutDart | null) => {
    if (!dart) return "Miss";
    const label = checkoutDartLabel(stage, dart);
    return checkoutShut(closed, dart) ? `${label} closed = 0` : `${label} = ${signed(checkoutScore(stage, closed, dart))}`;
  };
  const point = (kind: "down" | "move" | "up" | "cancel", x: number, y: number) => {
    if (busy || full || kind === "cancel") {
      setAim(null);
      return;
    }
    const dart = checkoutHitAt(x, y, false);
    if (kind === "up") {
      setAim(null);
      if (dart && aim) throwDart(dart);
      return;
    }
    const text = aimText(dart);
    if (dart && (kind === "down" || aim?.text !== text)) soundCue("checkout.aim");
    if (kind === "down" || aim) setAim({ dart, x, y, text });
  };

  const bust = shown?.end === "bust" && landed;
  const out = shown?.end === "out" || all;
  const remaining = stage.maxDarts - darts.length;
  const rule = stage.anyRing ? "Any finish" : "Double out";
  const stuck = full && !shown && !all;
  return (
    <div data-play-area data-stage-column="1" data-checkout-root data-co-redesign="" data-redesign="" data-finish={finish ?? undefined} className="flex min-h-0 w-full flex-1 flex-col items-center gap-2 pb-0.5 pt-1" style={ROOT_STYLE}>
      <PolishStyle id="checkout" css={CHECKOUT_CSS} />
      <Targets stages={data.stages} at={all ? total : index} />
      <div className="nr-score" style={{ paddingTop: 0 }} data-outcome={finish ?? undefined} role="status">
        <span>
          {finish ? (finish === "win" ? "Game shot" : "Time ran out") : stuck ? "Out of darts: undo one or reset" : <>{stage.exactDarts ? "Exactly " : ""}{remaining} {remaining === 1 ? "dart" : "darts"} | {rule}</>}
        </span>
        <strong>{finish === "win" ? `${total}/${total} out` : finish === "loss" ? `${left} left` : bust ? "Bust" : out ? "Out" : left}</strong>
        {aim && !finish && <span className="nr-aim">{aim.text}</span>}
      </div>
      <div ref={box} data-game-arena="board" className="co-arena co-arena-redesign flex min-h-0 w-full flex-1 items-center justify-center" style={{ maxHeight: "none" }}>
        <Board
          stage={stage}
          darts={darts}
          closed={closed}
          fresh={fresh ? darts.length - 1 : -1}
          lit={finale && all ? "final" : out ? "stage" : null}
          busted={bust}
          finish={2}
          flight
          onLand={() => {
            setLanded(true);
            soundCue(shown?.end === "bust" ? "checkout.bust" : "checkout.thud");
          }}
          onPoint={point}
          aim={aim}
          glow={out || finish ? null : stage.anyRing ? "any" : 2}
          size={Math.max(180, Math.min(size.width + 4, size.height - 4))}
        />
      </div>
      <div data-checkout-darts aria-live="polite" data-checkout-bust={bust ? "" : undefined} className="co-dart-row flex w-full shrink-0 justify-center gap-2">
        {Array.from({ length: stage.maxDarts }, (_, k) => {
          const d = darts[k];
          if (!d) return <span key={k} className="co-chip" data-empty="">Dart {k + 1}</span>;
          return (
            <span key={k} className="co-chip" data-fin={out && k === darts.length - 1 ? "" : undefined} data-out={bust ? "" : undefined}>
              {checkoutDartLabel(stage, d)} <small>{signed(d.value)}</small>
            </span>
          );
        })}
        <span hidden data-checkout-left>{left}</span>
      </div>
      <div data-game-controls="actions" className="flex w-full shrink-0 gap-2">
        <button type="button" data-nr-key="" className="co-undo h-12 flex-1 rounded-xl" disabled={busy || !darts.length} onClick={undo}>
          Undo dart
        </button>
        <button type="button" data-nr-key="" className="co-next h-12 flex-1 rounded-xl" disabled={busy || (!run.done && !darts.length)} onClick={reset}>
          Reset round
        </button>
      </div>
    </div>
  );
}

/** What stopped a round no legal darts could finish, in words, or null (checkoutBlame's proof). */
export function checkoutTrapText(puzzle: CheckoutPuzzleData, answer: string): string | null {
  const run = replayCheckoutLog(puzzle, answer);
  const blame = checkoutBlame(puzzle, run);
  if (!blame) return null;
  const board = puzzle.stages[0]!;
  const won = puzzle.stages[blame.target]!.target;
  const first = `You finished ${won} with ${dartList(board, blame.darts)}.`;
  const instead = `Try ${dartList(board, blame.better)} for ${won}`;
  if (blame.blocked === null) return `${first} That left no way through the later targets. ${instead} instead.`;
  const later = puzzle.stages[blame.blocked]!;
  const ways = checkoutWays(puzzle, blame.blocked, CHECKOUT_OPEN);
  const only = later.maxDarts === 1 && ways.length === 1 ? ways[0]!.darts[0]! : null;
  const closedBy = run.closures.find((c) => c.target === blame.target && c.wedge === only?.wedge);
  if (only && closedBy) return `${first} That closed ${wedgeName(board, only.wedge)}, the only way to finish ${later.target} in one dart. ${instead} to keep ${checkoutDartLabel(board, only)} available.`;
  return `${first} With what that closed, ${later.target} could no longer be checked out. ${instead} instead.`;
}

export function CheckoutWedgesReveal({ puzzle, myAnswer, myCorrect, myMsRemaining, timeLimitMs }: PuzzleRevealProps) {
  const data = puzzle as CheckoutPuzzleData;
  const run = useMemo(() => replayCheckoutLog(data, myAnswer ?? ""), [data, myAnswer]);
  const trap = useMemo(() => (myCorrect ? null : checkoutTrapText(data, myAnswer ?? "")), [data, myAnswer, myCorrect]);
  const marks: BoardMark[] = data.stages.map((_, i) => (i < run.done ? "right" : i === run.done && run.darts.length ? "wrong" : "open"));
  const [index, setIndex] = useRevealBoard(marks);
  const [picked, setPicked] = useState<RevealSide | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(260);
  useBeforePaint(() => {
    const el = box.current;
    if (!el) return;
    const stageEl = el.closest<HTMLElement>("[data-reveal-stage]");
    const measure = () => {
      const tall = stageEl && stageEl.clientHeight > 0 ? stageEl.clientHeight - 280 : 320;
      setWidth(Math.max(120, Math.min(320, Math.floor(el.clientWidth), Math.floor(tall))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (stageEl) observer.observe(stageEl);
    return () => observer.disconnect();
  }, []);

  const stage = data.stages[index]!;
  const routes = useMemo(() => (data.routes ?? []).map((r, i) => decodeCheckoutDarts(r, data.stages[i]!.maxDarts)), [data]);
  const mine = run.outs[index] ?? (index === run.done ? run.darts : []);
  const hasBest = (routes[index]?.length ?? 0) > 0;
  const view: RevealSide = hasBest ? (picked ?? (mine.length ? "yours" : "solution")) : "yours";
  // The board as it stood after this target, in the player's round or along the fewest-darts route.
  const boards = useMemo(() => {
    const lists = view === "yours" ? [...run.outs, run.darts] : routes;
    let closed = CHECKOUT_OPEN;
    const closes: string[] = [];
    for (let k = 0; k <= index; k++)
      (lists[k] ?? []).forEach((d, i, list) => {
        const done = i === list.length - 1 && (view === "solution" || k < run.done);
        const next = checkoutCloses(data.closing ?? "finish", closed, d, done);
        if (next !== closed && k === index) closes.push(`${checkoutDartLabel(stage, d)} closed ${next.all !== closed.all ? wedgeName(stage, d.wedge) : `treble ${wedgeName(stage, d.wedge)}`}`);
        closed = next;
      });
    return { closed, closes };
  }, [view, run, routes, index, data.closing, stage]);
  const darts = view === "yours" ? mine : routes[index]!;
  const fewest = data.minDarts?.reduce((a, b) => a + b, 0) ?? null;
  const elapsed = myCorrect && myMsRemaining !== undefined ? Math.max(0, timeLimitMs - myMsRemaining) / 1000 : null;
  const checkedOut = view === "solution" || index < run.done;
  return (
    <div className="co-rv flex w-full flex-col items-center gap-1.5" data-checkout-root data-checkout-reveal data-short="">
      <PolishStyle id="checkout" css={CHECKOUT_CSS} />
      <RevealFacts
        facts={[
          { label: "Checked out", value: `${run.best} / ${data.stages.length}`, tone: run.best === data.stages.length ? "good" : undefined },
          run.thrown > 0 && { label: "Darts", value: run.thrown },
          fewest !== null && { label: "Fewest", value: fewest, tone: myCorrect && run.thrown <= fewest ? "good" : undefined },
          run.busts > 0 && { label: "Busts", value: run.busts },
          elapsed !== null && { label: "Time", value: `${elapsed.toFixed(1)} s` },
        ]}
      />
      {trap ? <p className="w-full text-center text-sm" data-checkout-trap>{trap}</p> : null}
      <RevealBoards noun="Target" marks={marks} index={index} onIndex={setIndex}>
        <div className="co-rv-head">
          <span className="co-rv-target" data-checkout-reveal-target>{stage.target}</span>
          {hasBest ? <RevealView value={view} onChange={setPicked} /> : null}
        </div>
        <div ref={box} className="co-rv-board" data-checkout-reveal-side={view}>
          <Board stage={stage} darts={darts} closed={boards.closed} size={width} finish={2} lit={checkedOut ? "stage" : null} />
        </div>
        <DartChips stage={stage} darts={darts} finished={checkedOut} />
        <p className="co-rv-verdict" data-mark={view === "solution" ? "right" : marks[index]}>
          {view === "solution" || checkedOut ? boards.closes.join(", ") || "Nothing closed" : mine.length ? "Not checked out" : "Not reached"}
        </p>
      </RevealBoards>
    </div>
  );
}
