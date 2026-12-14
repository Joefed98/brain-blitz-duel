/**
 * Bomb Defusal's redesigned board (the Attention redesign, 14 Dec 2026; Joe's gallery, round 3): the icon clue cards
 * over the drawn case, every step done on the bomb itself. The case is a canvas; over it sit plain buttons, one per wire
 * band and one per key, with the same names and data attributes as the older panel's, so taps, keys, screen readers and
 * the check drivers all reach the same actions. Display only: the stage's action list, its sends and its grading are
 * unchanged.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BombCase, caseGeometry, type CaseStatus } from "./bombCase";
import { ClueCards } from "./bombClueIcons";
import type { BombClue } from "@/lib/duel/bombClues";
import {
  cutAction,
  pressAction,
  type BombAction,
  type BombButton,
  type BombSwitch,
  type WireColour,
} from "@/lib/duel/bomb";
import { attnSound } from "@/components/puzzles/attention/attentionFx";
import { BOARD_TRAY_PAD, FIGURE_GAP, FIGURE_SLOT_H } from "@/lib/frame/puzzleFrame";

const BLAST_MS = 2600;
const CARD_GAP = 6;

function reducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

export interface CaseBoardProps {
  cards: { clue: BombClue; text: string }[];
  wires: WireColour[];
  buttons: BombButton[];
  switchPosition: BombSwitch;
  actions: readonly BombAction[];
  cut: number[];
  pressed: ("A" | "B")[];
  time: string;
  status: CaseStatus;
  /** performance.now() when the case went off (null: it hasn't). */
  blastAt: number | null;
  disabled: boolean;
  onAction: (action: BombAction) => void;
}

/** How many card columns fit: four on a phone, more when wide (each card at least 76 px). */
function cardCols(width: number, count: number): number {
  return Math.max(3, Math.min(count, Math.floor((width + CARD_GAP) / (76 + CARD_GAP))));
}

export function CaseBoard(props: CaseBoardProps) {
  const { cards, wires, buttons, actions } = props;
  const space = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = space.current;
    if (!el) return;
    const region = el.closest<HTMLElement>("[data-game-stage]") ?? el;
    const read = () => {
      const r = region.getBoundingClientRect();
      const controls =
        region.querySelector<HTMLElement>("[data-game-controls]")?.getBoundingClientRect().height ??
        56;
      const w = el.getBoundingClientRect().width;
      const h = r.height - controls - 2 * BOARD_TRAY_PAD - 16;
      setBox((prev) =>
        prev && Math.abs(prev.w - w) < 1 && Math.abs(prev.h - h) < 1 ? prev : { w, h },
      );
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(region);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const width = Math.max(280, Math.floor(box?.w ?? 360));
  const cols = cardCols(width, cards.length);
  const cardW = (width - (cols - 1) * CARD_GAP) / cols;
  const cardsH =
    Math.ceil(cards.length / cols) * ((cardW * 52) / 96) +
    (Math.ceil(cards.length / cols) - 1) * CARD_GAP;
  const roomH = Math.max(300, box?.h ?? 560) - cardsH - 8;
  // The figure's slot keeps its room where the case still has its comfortable height under it.
  const withSlot = roomH - FIGURE_SLOT_H - 2 * FIGURE_GAP;
  const want = Math.min(Math.round(width * 1.08), 470);
  const caseH = Math.max(
    280,
    Math.floor(withSlot >= Math.min(want, 360) ? Math.min(want, withSlot) : Math.min(want, roomH)),
  );
  const geo = caseGeometry(width, caseH, wires.length);

  // The blast: a frame loop for its length only; still under reduced motion (the smoke drawn settled).
  const [, setTick] = useState(0);
  useEffect(() => {
    if (props.blastAt === null || reducedMotion()) return;
    let raf = 0;
    const loop = () => {
      setTick((t) => t + 1);
      if (performance.now() - (props.blastAt ?? 0) < BLAST_MS) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [props.blastAt]);
  const blastMs =
    props.blastAt === null
      ? null
      : reducedMotion()
        ? BLAST_MS
        : Math.min(BLAST_MS, performance.now() - props.blastAt);

  const band = (geo.wireBot - geo.wireTop) / wires.length;
  const keyBox = Math.max(44, geo.kz * 2 + 6);
  return (
    <div ref={space} className="bomb-case-board" data-bomb-case-board="" style={{ width: "100%" }}>
      <ClueCards cards={cards} ctx={{ wires, buttons }} actions={actions} cols={cols} />
      <div
        className="bomb-case-wrap"
        data-bomb-status={props.status}
        style={{ position: "relative", width, height: caseH, margin: "8px auto 0" }}
      >
        <BombCase
          wires={wires}
          buttons={buttons}
          switchPosition={props.switchPosition}
          cut={props.cut}
          pressed={props.pressed}
          time={props.time}
          status={props.status}
          width={width}
          height={caseH}
          blastMs={blastMs}
        />
        {wires.map((colour, index) => {
          const isCutWire = props.cut.includes(index);
          return (
            <button
              key={index}
              type="button"
              className="bomb-case-hit"
              disabled={props.disabled || isCutWire}
              onClick={() => props.onAction(cutAction(index))}
              aria-label={`Wire ${index + 1}, ${colour.toLowerCase()}${isCutWire ? ", cut" : ""}`}
              data-bomb-wire-row={index + 1}
              style={{
                left: geo.tl - 26,
                width: geo.tr - geo.tl + 52,
                top: geo.wireTop + band * index,
                height: band,
              }}
            />
          );
        })}
        {buttons.map((button) => {
          const k = geo.keys[button.label];
          const down = props.pressed.includes(button.label);
          return (
            <button
              key={button.label}
              type="button"
              className="bomb-case-hit"
              disabled={props.disabled}
              onClick={() => props.onAction(pressAction(button.label))}
              aria-label={`Button ${button.label}, ${button.colour.toLowerCase()}${down ? ", pressed" : ""}`}
              data-bomb-key={button.label}
              style={{
                left: k.x - keyBox / 2,
                top: k.y - keyBox / 2,
                width: keyBox,
                height: keyBox,
                borderRadius: 12,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

/**
 * The reveal's case: the right order played back on the bomb, each step numbered where it is done (one every 450 ms; all
 * at once under reduced motion), the display green on a defuse and dead otherwise.
 */
export function CaseReveal({
  wires,
  buttons,
  switchPosition,
  order,
  defused,
  time,
}: {
  wires: WireColour[];
  buttons: BombButton[];
  switchPosition: BombSwitch;
  order: BombAction[];
  defused: boolean;
  time: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () =>
      setWidth((w) => {
        const next = Math.max(260, Math.min(420, Math.floor(el.getBoundingClientRect().width)));
        return Math.abs(next - w) < 1 ? w : next;
      });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [shown, setShown] = useState(() => (reducedMotion() ? order.length : 0));
  useEffect(() => {
    if (shown >= order.length) return;
    const t = window.setTimeout(() => setShown((n) => n + 1), shown === 0 ? 600 : 450);
    return () => window.clearTimeout(t);
  }, [shown, order.length]);
  const height = Math.round(Math.min(360, width * 0.86));
  const done = order.slice(0, shown);
  return (
    <div
      ref={ref}
      className="bomb-case-reveal"
      data-bomb-case-reveal=""
      style={{ width: "100%", display: "flex", justifyContent: "center", margin: "4px 0 10px" }}
    >
      <BombCase
        wires={wires}
        buttons={buttons}
        switchPosition={switchPosition}
        cut={done.filter((a) => a[0] === "w").map((a) => Number.parseInt(a.slice(1), 10))}
        pressed={done.filter((a) => a[0] === "b").map((a) => a.slice(1) as "A" | "B")}
        numbers={done}
        time={time}
        status={defused ? "safe" : "dead"}
        width={width}
        height={height}
      />
    </div>
  );
}
