/**
 * Checkout on `checkoutRev` 5 (docs/gameplay/games/checkout.md, checkoutWedges.ts): every target in order on one board
 * whose wedges close. The stage keeps the round's log (darts, undos, resets) and draws what replaying it gives, the same
 * replay the server grades. Drawn with Checkout's own board, chips and buttons.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

import { NoInstructions, PlayActions } from "@/components/frame/Placement";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { PolishStyle, soundCue, useSolveFx } from "@/components/puzzles/numberPolish";
import { RevealBoards, RevealFacts, RevealView, useRevealBoard, type BoardMark, type RevealSide } from "@/components/puzzles/number/RevealParts";
import { BrassKey, LampsDip, LOOK_RIM, LookBoard, lookBand, LookDart, TargetStrip, winDartAt, WinOverBoard, type FinishDart, type StripTarget } from "@/components/puzzles/number/checkoutLook";
import { inIntroDemo, span, useFinishClock, useSceneSize } from "@/components/puzzles/number/looks";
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
import { playCorrect } from "@/lib/sound";
import { CHECKOUT_CSS, checkoutHitAt, dartSpot, DartChips, ROOT_STYLE } from "./checkout";
import { CheckoutDemoView } from "./checkoutDemoView";
import { CHECKOUT_FLIGHT_MS, checkoutFlightKeyframes } from "./checkoutFx";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";

/** How long a target that checked out shows its darts before the next one, and a bust before its darts drop out. */
const OUT_MS = 600;
const BUST_MS = 750;

const signed = (v: number) => (v < 0 ? `−${-v}` : String(v));
const wedgeName = (stage: CheckoutStageData, wedge: number) => (wedge === CHECKOUT_BULL ? "the bull" : signed(stage.wedges[wedge] ?? 0));
const dartList = (stage: CheckoutStageData, darts: readonly CheckoutDart[]) => darts.map((d) => checkoutDartLabel(stage, d)).join(" and ");

const FLIGHT = { frames: checkoutFlightKeyframes, ms: CHECKOUT_FLIGHT_MS };
const NONE: { x: number; y: number }[] = [];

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
  useSolveFx(all && !solvedAtMount.current, "checkout.solve", 1150);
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

  const { ref: arena, size } = useSceneSize<HTMLDivElement>();
  // The board's own finish only holds play and sounds; the finish is drawn from the round end's clock (`clock`).
  useBoardFinish({
    win: ({ reduced }) => {
      setFinish("win");
      setAim(null);
      soundCue("checkout.gameShot");
      return reduced ? 300 : 1200;
    },
    loss: ({ reduced }) => {
      setFinish("loss");
      setAim(null);
      soundCue("checkout.timeUp");
      return reduced ? 300 : 1000;
    },
  });
  const clock = useFinishClock("checkout");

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
  /**
   * The fingers on the board, the newest last. Each throws its own dart as it lifts, so two quick thumbs lose none, and one
   * that lands while a target is held on the board aims as soon as the next is up.
   */
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  /** The finger the board's `point` speaks for (read on the way down to it). */
  const touching = useRef(0);
  const readFinger = (event: ReactPointerEvent) => {
    touching.current = event.pointerId;
  };
  const closedToDarts = busy || full;
  const aimNewest = () => {
    const at = [...fingers.current.values()].pop();
    const dart = at ? checkoutHitAt(at.x, at.y, false) : null;
    setAim(at && !closedToDarts ? { dart, ...at, text: aimText(dart) } : null);
  };
  useEffect(aimNewest, [closedToDarts]); // eslint-disable-line react-hooks/exhaustive-deps
  const point = (kind: "down" | "move" | "up" | "cancel", x: number, y: number) => {
    const id = touching.current;
    const held = fingers.current.has(id);
    if (kind === "down") {
      fingers.current.delete(id);
      fingers.current.set(id, { x, y });
    } else if (kind === "move") {
      if (held) fingers.current.set(id, { x, y });
    } else fingers.current.delete(id);
    aimNewest();
    if (closedToDarts) return;
    const dart = checkoutHitAt(x, y, false);
    if (kind === "up") {
      if (dart && held) throwDart(dart);
    } else if (dart && (kind === "down" || (held && aim?.text !== aimText(dart)))) soundCue("checkout.aim");
  };

  const bust = shown?.end === "bust" && landed;
  const stuck = full && !shown && !all;
  const over = clock !== null || finish !== null;
  const at = all ? total : index;
  // The board sits half way between the strip and the keys, as wide as the screen.
  const { width: W, height: H } = size;
  const narrow = W < 390;
  const strip = narrow ? 68 : 70;
  const keysTop = H - (narrow ? 62 : 65);
  const rim = Math.max(180, Math.min(W, keysTop - 9 - strip - 28));
  const cy = (9 + strip + keysTop) / 2;
  const unit = rim / (2 * LOOK_RIM);
  const room = keysTop - cy - rim / 2;
  const place = { left: W / 2 - unit * 100, top: cy - unit * 100 };
  // Every dart that checked a target out, in order, for the finish.
  const thrown = useMemo<FinishDart[]>(
    () => run.outs.flatMap((list, t) => list.map((d, i) => ({ ...dartSpot(d, false, i), wedge: d.wedge, ring: d.ring, target: t, last: i === list.length - 1 }))),
    [run.outs],
  );
  const loose = run.darts.map((d, i) => dartSpot(d, false, i));
  const won = clock?.outcome.result === "win";
  const lost = clock !== null && !won;
  // The winning finish closes each wedge again as its dart lands.
  const again = won ? thrown.filter((d, i) => d.last && clock.p >= winDartAt(i, thrown.length)).length : 0;
  const targets: StripTarget[] = data.stages.map((s, i) => {
    const base = { target: s.target, darts: s.maxDarts, exact: s.exactDarts === true };
    if (won) {
      const last = thrown.findIndex((d) => d.target === i && d.last);
      const t = clock.p - winDartAt(last, thrown.length);
      if (t >= 0) return { ...base, value: s.target, used: run.outs[i]!.length, state: "gold", turn: span(t, 0, 0.05), names: run.outs[i]!.map((d) => checkoutDartLabel(s, d)).join(" ") };
    }
    if (i < at) return { ...base, value: s.target, used: run.outs[i]?.length ?? 0, state: "done" };
    if (i === at) return { ...base, value: Math.max(0, left), used: darts.length, state: "now" };
    return { ...base, value: s.target, used: 0, state: "next" };
  });
  const land = () => {
    setLanded(true);
    soundCue(shown?.end === "bust" ? "checkout.bust" : "checkout.thud");
  };
  if (inIntroDemo(stateKey))
    return <CheckoutDemoView {...{ data, index, darts, left, closed, done: run.done, all, fresh, finale: false, bust, out: shown?.end === "out" || all, stuck, busy, finish, aim, onLand: land, onPoint: point, undo, reset }} />;

  return (
    <div data-play-area data-stage-column="1" data-checkout-root data-number-look="" data-checkout-look="" data-finish={finish ?? undefined} className="flex min-h-0 w-full flex-1 flex-col" style={ROOT_STYLE}>
      <div ref={arena} data-game-arena="board" style={{ "--arena-max": "none", "--strip": `${strip}px` } as CSSProperties} onPointerDownCapture={readFinger} onPointerMoveCapture={readFinger} onPointerUpCapture={readFinger} onPointerCancelCapture={readFinger}>
        <NoInstructions />
        <div className="ncl-oak ncl-wall" />
        <TargetStrip targets={targets} bust={bust} dim={lost ? span(clock.p, 0.04, 0.34) : 0} />
        {aim && !over ? <p className="ncl-aim" style={{ top: 9 + strip + (narrow ? 8 : 24) }}>{aim.text}</p> : null}
        <LookBoard
          wedges={stage.wedges}
          closed={(won && again < total ? run.before[again] : null) ?? closed}
          darts={clock ? NONE : darts.map((d, i) => dartSpot(d, false, i))}
          size={rim}
          style={place}
          glow={!stage.anyRing}
          warm={won ? clock.p : 0}
          busted={bust}
          flying={fresh && !clock ? darts.length - 1 : -1}
          flight={FLIGHT}
          onLand={land}
          onPoint={point}
          aim={aim && !over ? { x: aim.x, y: aim.y, band: aim.dart ? lookBand(aim.dart) : null } : null}
        >
          {won ? <WinOverBoard darts={thrown} p={clock.p} id="ncwin" /> : null}
        </LookBoard>
        <div className="ncl-keys" style={{ top: keysTop }}><PlayActions>
          <BrassKey sign="undo" label="Undo dart" disabled={busy || !darts.length} nudge={stuck && !over} onClick={undo} />
          <BrassKey sign="reset" label="Reset round" disabled={busy || (!run.done && !darts.length)} nudge={stuck && !over} onClick={reset} />
        </PlayActions></div>
        {lost ? (
          <>
            <LampsDip near={run.done === total - 1} width={W} height={H} top={9 + strip + 1} cx={W / 2} cy={cy} r={rim / 2} p={clock.p} glow={[...thrown, ...loose].filter((d) => d.y < 120).map((d) => ({ x: W / 2 + (d.x - 100) * unit * 0.72, y: cy + (d.y - 100) * unit * 0.72 }))} />
            <svg className="ncl-board" viewBox="0 0 200 200" width={unit * 200} height={unit * 200} style={{ ...place, zIndex: 4, pointerEvents: "none" }} aria-hidden="true">
              {[...thrown, ...loose].map((d, i) => <LookDart key={i} x={d.x} y={d.y} id="nclost" finish />)}
            </svg>
          </>
        ) : null}
        {won ? (
          <div className="ncl-tally" data-tight={room < 80 ? "" : undefined} style={{ top: cy + rim / 2 + (room < 80 ? room / 2 - 23 : 42), opacity: span(clock.p, 0.76, 0.86) }}>
            <b>{total} of {total} targets</b>
            <span>{run.thrown} {run.thrown === 1 ? "dart" : "darts"}</span>
          </div>
        ) : null}
        <p className="sr-only" role="status" data-checkout-darts="" data-checkout-bust={bust ? "" : undefined}>
          {bust ? "Bust" : stuck ? "Out of darts: undo one or reset" : <><span data-checkout-left="">{left}</span> left</>}
        </p>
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

export function CheckoutWedgesReveal({ puzzle, myAnswer, myCorrect }: PuzzleRevealProps) {
  const data = puzzle as CheckoutPuzzleData;
  const run = useMemo(() => replayCheckoutLog(data, myAnswer ?? ""), [data, myAnswer]);
  const trap = useMemo(() => (myCorrect ? null : checkoutTrapText(data, myAnswer ?? "")), [data, myAnswer, myCorrect]);
  const marks: BoardMark[] = data.stages.map((_, i) => (i < run.done ? "right" : i === run.done && run.darts.length ? "wrong" : "open"));
  const [index, setIndex] = useRevealBoard(marks);
  const [picked, setPicked] = useState<RevealSide | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(260);
  /** The oak round the board: more of it where the reveal has the height. */
  const [oak, setOak] = useState(14);
  useBeforePaint(() => {
    const el = box.current;
    if (!el) return;
    const stageEl = el.closest<HTMLElement>("[data-reveal-stage]");
    const measure = () => {
      const tall = stageEl && stageEl.clientHeight > 0 ? stageEl.clientHeight - 280 : 320;
      // From 216 px the numbers round the board are 10 px; a short phone's reveal scrolls instead of a smaller board.
      setWidth(Math.min(320, Math.floor(el.clientWidth), Math.max(216, Math.floor(tall))));
      setOak(tall > 350 ? 46 : 14);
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
        ]}
      />
      {trap ? <p className="w-full text-center text-sm" data-checkout-trap>{trap}</p> : null}
      <RevealBoards noun="Target" marks={marks} index={index} onIndex={setIndex}>
        <div className="co-rv-head">
          <span className="co-rv-target" data-checkout-reveal-target>{stage.target}</span>
          {hasBest ? <RevealView value={view} onChange={setPicked} /> : null}
        </div>
        <div ref={box} className="co-rv-board" data-checkout-reveal-side={view}>
          <div className="ncl-oak ncl-reveal" style={{ height: width + oak }}>
            <LookBoard wedges={stage.wedges} closed={boards.closed} darts={darts.map((d, i) => dartSpot(d, false, i))} size={width - 4} glow={!stage.anyRing} />
          </div>
        </div>
        {hasBest && !checkedOut ? (
          <p className="text-center text-sm font-bold">One route · {dartList(stage, routes[index]!)}</p>
        ) : null}
        <DartChips stage={stage} darts={darts} finished={checkedOut} />
        <p className="co-rv-verdict" data-mark={view === "solution" ? "right" : marks[index]}>
          {view === "solution" && !mine.length ? "No darts thrown · " : null}
          {view === "solution" || checkedOut ? boards.closes.join(", ") || "Nothing closed" : mine.length ? "Not checked out" : "Not reached"}
        </p>
      </RevealBoards>
    </div>
  );
}
