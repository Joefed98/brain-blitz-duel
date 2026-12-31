/**
 * Don't Break the Chain's signed play screen (chainDepthRev 5, December 2026): the cycle with the clock ring round the charm
 * it needs, the arrow that says which way it runs, the chain as it grows, and the gem charms. Display only.
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { PairField } from "./PairField";

import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import type { ChainNode, ChainRuleItem } from "@/lib/duel/types";
import { roundEndNow, roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";

import { chainField, chainHeadHeight } from "./chainField";
import { drawChainLoss, drawChainWin, readyChainFinish, type ChainFinishScene } from "./chainFinish.renderer";
import { charmBox, charmUrl, LINK_GOLD, linkMarkup } from "./charmArt";

const HEAD_W = 390, HEAD_H = 144;
export const LINK_DEFS = { __html: `${LINK_GOLD}${[["cgf", true, true], ["cge", false, true], ["csf", true, false], ["cse", false, false]].map(([id, face, gold]) => `<g id="${id as string}">${linkMarkup(face as boolean, gold as boolean)}</g>`).join("")}` };

/** Where link `i` of `total` hangs, on the head's 390 x 144. */
function linkAt(i: number, total: number) {
  const pitch = 347 / total, t = (i + 0.5) / total;
  return { x: 21.5 + (i + 0.5) * pitch, y: 120 + 42 * t * (1 - t), turn: (Math.atan((42 * (1 - 2 * t)) / 347) * 180) / Math.PI, k: pitch / 100 };
}

/** The chain: `made` links gold, the rest dark; `falling` ones have just broken off its end. */
export const ChainLinks = memo(function ChainLinks({ made, falling, total }: { made: number; falling: number; total: number }) {
  return (
    <g data-chain-links="" data-chain-made={made}>
      {Array.from({ length: total }, (_, i) => {
        const at = linkAt(i, total), kind = i % 2 ? "e" : "f";
        return <use key={i} href={`#c${i < made ? "g" : "s"}${kind}`} transform={`translate(${at.x} ${at.y}) rotate(${at.turn}) scale(${at.k})`} className={i === made - 1 && !falling ? "chain-link-new" : undefined} />;
      })}
      {Array.from({ length: falling }, (_, k) => {
        const i = made + k, at = linkAt(i, total);
        return <g key={`f${i}`} className="chain-link-fall" style={{ "--k": k, "--turn": `${(k % 2 ? 1 : -1) * (30 + k * 17)}deg`, transformOrigin: `${at.x}px ${at.y}px` } as CSSProperties}><use href={`#cg${i % 2 ? "e" : "f"}`} transform={`translate(${at.x} ${at.y}) rotate(${at.turn}) scale(${at.k})`} /></g>;
      })}
    </g>
  );
});

/** The cycle, its arrow and the chain under it. `active` is the charm needed (null: none), `done` the ones linked. */
export function ChainHead({ cycle, active, reversed, left, warn, soon, made, falling = 0, total, height, over = false, ringless = over, pairs = false, quiet = false, hint = false }: {
  cycle: readonly ChainRuleItem[];
  active: number | null;
  reversed: boolean;
  left: number;
  warn: boolean;
  soon: boolean;
  made: number;
  falling?: number;
  total: number;
  height: number | string;
  /** The round was won: every charm is ticked. */
  over?: boolean;
  /** No clock ring (the round is over). */
  ringless?: boolean;
  pairs?: boolean;
  quiet?: boolean;
  hint?: boolean;
}) {
  const n = cycle.length, cell = 347 / n, size = Math.min(49, cell * 0.775), r = size * 0.655, ring = 2 * Math.PI * r;
  const ticked = (i: number) => over || (active !== null && (reversed ? i > active : i < active));
  return (
    <svg data-chain-preview={n > 3 ? "five" : "three"} data-long-cycle={n >= 6 ? "" : undefined} data-chain-reversed={reversed ? "" : undefined} className="chain-head" style={typeof height === "number" ? { height, maxWidth: height * 3.4 } : { height }} viewBox={`0 0 ${HEAD_W} ${HEAD_H}`} preserveAspectRatio="none" role="img" aria-label={reversed ? "Link preview, reversed" : "Link preview"}>
      <defs dangerouslySetInnerHTML={LINK_DEFS} />
      {cycle.map((item, i) => {
        const x = 21.5 + cell * (i + 0.5), box = charmBox(size);
        return (
          <g key={`${item.shape}-${item.colour}-${i}`}>
            <image href={charmUrl(item.shape, item.colour, false)} x={x - box.cx} y={45 - box.cy} width={box.w} height={box.h} />
            {ticked(i) ? <rect data-chain-tick="" x={x - size * 0.26} y={78} width={size * 0.52} height={4} rx={2} fill="#ffcf4a" /> : null}
          </g>
        );
      })}
      {active !== null && !ringless ? (
        <g data-chain-countdown="" className={quiet ? "chain-quiet" : hint ? "chain-hint" : undefined} transform={`translate(${21.5 + cell * (active + 0.5)} 45) rotate(-90)`} fill="none" strokeWidth={size * 0.102}>
          <circle r={r} stroke="#7d90ac" strokeOpacity="0.5" />
          {left > 0 ? <circle r={r} stroke={warn ? "var(--warn)" : "#4deaff"} strokeLinecap={left > 0.995 ? "butt" : "round"} strokeDasharray={`${Math.min(1, left) * ring} ${ring}`} /> : null}
        </g>
      ) : null}
      <g key={reversed ? "back" : "on"} data-chain-arrow={reversed ? "left" : "right"} className={`chain-arrow${soon && !pairs ? " is-soon" : ""}`} transform={pairs && soon ? "translate(6 0) scale(.68 1)" : undefined}>
        <path d="M18.500 89H370M361 81.500l9.500 7.500-9.500 7.500" transform={reversed ? "matrix(-1 0 0 1 388.500 0)" : undefined} fill="none" stroke="#4deaff" strokeWidth="2.300" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {pairs && soon ? (
        <g data-chain-turn="" fill="#ffda72">
          <text x="274" y="96" fontSize="19" fontWeight="800">Next</text>
          <path d="M368 89H330L339 81M330 89L339 97" transform={reversed ? "translate(698 0) scale(-1 1)" : undefined} stroke="#ffda72" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      ) : null}
      <ChainLinks made={made} falling={falling} total={total} />
    </svg>
  );
}

/** How a charm hangs (degrees), fixed by its place. */
export const chainTilt = (node: { x: number; y: number }) => ((Math.round(node.x * 7 + node.y * 3) % 7) - 3) * 1.1;

export function ChainCharms({ head, nodes, path, bad, locked, pulse, shaking, made, total, onTap, pairs = false }: {
  head: (height: number, ended: boolean) => React.ReactNode;
  nodes: readonly ChainNode[];
  /** The charms linked on this board, in order. */
  path: readonly number[];
  /** The wrong charm just tapped. */
  bad: number | null;
  locked: boolean;
  pulse: number | null;
  shaking: boolean;
  made: number;
  total: number;
  onTap: (index: number) => void;
  pairs?: boolean;
}) {
  const stage = useRef<HTMLDivElement | null>(null), canvas = useRef<HTMLCanvasElement | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  // Keep the field still as the clock drains. Its handler uses the newest log.
  const tap = useRef(onTap);
  tap.current = onTap;
  const pick = useCallback((index: number) => tap.current(index), []);
  useBeforePaint(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setBox((prev) => (prev.w === el.clientWidth && prev.h === el.clientHeight ? prev : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const top = chainHeadHeight(box.h);
  const field = useMemo(() => (box.w > 0 && box.h > 0 ? chainField(nodes, box.w, box.h - top) : null), [nodes, box.w, box.h, top]);
  const end = useRoundEnd("chain"), result = end?.outcome.result ?? null;
  const [closed, setClosed] = useState(false);
  useEffect(() => readyChainFinish(nodes), [nodes]);
  const drawn = useRef(path);
  drawn.current = path;
  useEffect(() => {
    if (!result) return void setClosed(false);
    const el = canvas.current, c = el?.getContext("2d");
    if (!el || !c || !field) return;
    const ratio = arcadeCanvasRatio();
    el.width = Math.round(box.w * ratio);
    el.height = Math.round(box.h * ratio);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    const scene: ChainFinishScene = {
      nodes, tilts: nodes.map(chainTilt), size: field.size, path: drawn.current, w: box.w, h: box.h, head: top, made: made / total,
      places: field.places.map((at) => ({ x: at.x, y: at.y + top })),
    };
    let frame = 0;
    const loop = () => {
      const moment = roundEndNow("chain"), p = moment?.phase === "finish" && !moment.still ? roundEndProgress(moment, performance.now()) : 1;
      c.clearRect(0, 0, box.w, box.h);
      (result === "win" ? drawChainWin : drawChainLoss)(c, scene, p);
      setClosed(result === "win" && p > 0.5);
      if (p < 1) frame = arenaFrame(loop);
    };
    loop();
    return () => cancelArenaFrame(loop, frame);
  }, [result, end?.phase, field, box, top, nodes, made, total]);

  const hit = field ? Math.max(44, Math.round(field.size)) : 44, art = charmBox(field?.size ?? 44);
  return (
    <div ref={stage} data-chain-charms="" data-end={result ?? undefined} data-closed={closed ? "" : undefined} className={`chain-stage${shaking ? " animate-shake" : ""}`}>
      {box.h > 0 ? head(top, result !== null) : null}
      {pairs ? (
        <PairField
          nodes={nodes}
          field={field}
          height={box.h - top}
          width={box.w}
          mask={path.reduce((bits, id) => bits | (1 << id), 0)}
          made={made}
          locked={locked}
          pulse={pulse}
          bad={bad}
          pick={pick}
          tilt={chainTilt}
        />
      ) : (
      <div data-play-area="" data-game-arena="tall" className="chain-field">
        {field ? nodes.map((node, index) => (
          <button
            key={index}
            type="button"
            disabled={locked || path.includes(index)}
            aria-label={`${node.colour.toLowerCase()} ${node.shape}`}
            data-pointer-index={index}
            data-linked={path.includes(index) ? "" : undefined}
            data-wrong={bad === index ? "" : undefined}
            onPointerDown={(event) => {
              event.preventDefault();
              onTap(index);
            }}
            className={`chain-spot${pulse === index ? " is-hit" : ""}`}
            style={{ width: hit, height: hit, left: field.places[index]!.x - hit / 2, top: field.places[index]!.y - hit / 2 }}
          >
            <img src={charmUrl(node.shape, node.colour)} alt="" aria-hidden="true" draggable={false} style={{ left: hit / 2 - art.cx, top: hit / 2 - art.cy, width: art.w, height: art.h, transformOrigin: `${art.cx}px ${art.cy}px`, transform: `rotate(${chainTilt(node)}deg)` }} />
          </button>
        )) : null}
      </div>
      )}
      <canvas ref={canvas} hidden={!result} aria-hidden="true" />
    </div>
  );
}
