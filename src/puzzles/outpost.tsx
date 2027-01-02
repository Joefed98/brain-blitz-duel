import { useEffect, useMemo, useRef, useState } from "react";

import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  OP_BUILD, OP_CHECKPOINT_INTERVAL, OP_COSTS, OP_HEARTS, OP_INPUT, OP_PATH_NAMES, OP_PATH_WHAT, OP_SEND, OP_SEND_COINS, OP_SPECIAL, OP_SPECIAL_NAMES,
  OP_TOWER_NAMES, OP_UPGRADE, OUTPOST_REV_CROSSING, opCanSend, opCanUpgrade, opCheckpoint, opDealOf, opMapKeyAt, type OpState,
} from "@/lib/arcade/outpost";
import { OP_BG, opNewView, opPadAt, opSetLiveView, outpostArtGame } from "@/lib/arcade/outpost.renderer";
import { drawValleyRoundEnd, valleyMeadow, valleyTapCentres, VALLEY_FINISH_MS } from "@/lib/arcade/outpostValley.renderer";
import { drawBoxDim } from "@/lib/arcade/strategyBoxDim";
import { roundEndNow, roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { encodeOutpostRun, replayOutpostRun } from "@/lib/duel/outpost";
import { replayValleysRun, vyLevelOf } from "@/lib/duel/outpostValleys";
import { OUTPOST_REV_VALLEYS, VY_BASE, type VyState } from "@/lib/arcade/outpostValleys";
import { drawVy, VY_STILL, vyStill } from "@/lib/arcade/outpostValleys.renderer";
import { OUTPOST_TIME_MS, type OutpostPuzzleData } from "@/lib/duel/types";
import { puzzleLevel } from "@/lib/levels/levels";
import { levelNote } from "@/lib/levels/levelNotes";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { CardStill } from "@/components/puzzles/CardStill";
import { outpostSounds } from "@/lib/fx/gameSounds";
import { drawingLive, finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";

import { OutpostBox, OUTPOST_BOX_PARTS } from "./outpostBox";
import { OutpostTray } from "./outpostTray";
import { ValleysStage } from "./outpostValleysStage";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** The world the pointer maps into (the stage fills its slot; the renderer draws at the canvas's own size). */
export const OP_WORLD_W = 359;
export const OP_WORLD_H = 471;
/** A press on a tower held this long opens its two paths in the tray (the mockup's 0.3 s). */
export const OP_HOLD_MS = 300;

/** The intro still: a proved run in its fourth wave (outpostRev 3). */
function IntroExample() {
  const state = useMemo(() => vyStill(VY_STILL.seed, "normal", VY_STILL.ticks, VY_STILL.run), []);
  return (
    <CardStill
      width={OP_WORLD_W}
      height={OP_WORLD_H}
      draw={(ctx, size) => drawVy(ctx, state, size, null)}
      caption="Each line is the way one kind will come. Tap a spot and pick a tower; raise the bridge to turn them or tip them in."
    />
  );
}

/** What the tray needs to know, refreshed a few times a second from the sim (display only). */
interface TrayInfo {
  coins: number;
  wv: number;
  canSend: boolean;
  over: boolean;
  tw: readonly number[];
  br: readonly number[];
  canUp: readonly boolean[];
}

const TOWER_ACCENT = ["#FFC83A", "#5EE6FF", "#FF7A3D"] as const; // design-lint-ignore: game art (the towers' own colours)

/** A tower's crystal as a small drawing for its tray card (display only). */
function TowerIcon({ kind }: { kind: number }) {
  const c = TOWER_ACCENT[kind]!;
  return (
    <svg width="34" height="44" viewBox="0 0 34 44" aria-hidden="true" className="shrink-0">
      <ellipse cx="17" cy="38" rx="15" ry="4.5" fill="none" stroke="#8E80FF" strokeWidth="1.6" />
      {kind === 0 ? <path d="M17 2 L24 19 L17 34 L10 19 Z" fill={c} stroke="#FFF6D0" strokeWidth="0.8" /> : null}
      {kind === 1 ? (
        <g fill={c} stroke="#E8FCFF" strokeWidth="0.8">
          <path d="M17 4 L21 20 L17 34 L13 20 Z" />
          <path d="M8 14 L12 26 L10 34 L6 26 Z" />
          <path d="M26 12 L28 25 L24 34 L22 25 Z" />
        </g>
      ) : null}
      {kind === 2 ? (
        <g>
          <path d="M5 34 A12 11 0 0 1 29 34 Z" fill="#3A2E6E" stroke="#8E80FF" strokeWidth="0.8" />
          <circle cx="17" cy="19" r="6" fill={c} />
        </g>
      ) : null}
    </svg>
  );
}

function Coin() {
  return <span aria-hidden="true" className="inline-block h-3 w-3 shrink-0 rounded-full border-2" style={{ background: "var(--jz-gold)", borderColor: "#A8761E" }} />;
}

/** outpostRev 1 keeps the screen edge's own black round its field. */
const noMeadow = () => {};
/** outpostRev 1's band under the field: the tray (three towers, or a tower's two paths) and Send early. */
function Band({ info, sel, onBuild, onPath, onSend }: {
  info: TrayInfo;
  sel: { pad: number; paths: boolean };
  onBuild: (kind: number) => void;
  onPath: (path: number) => void;
  onSend: () => void;
}) {
  const tall = typeof window !== "undefined" && window.innerHeight >= 760;
  const cardH = tall ? 82 : 66;
  const pathsFor = sel.paths && sel.pad >= 0 ? info.tw[sel.pad] ?? -1 : -1;
  const cards =
    pathsFor >= 0
      ? [0, 1].map((p) => ({
          key: `p${p}`,
          kind: pathsFor,
          title: `${OP_TOWER_NAMES[pathsFor]} II: ${OP_PATH_NAMES[pathsFor]![p]}`,
          cost: OP_COSTS.path[pathsFor]!,
          what: OP_PATH_WHAT[pathsFor]![p]!,
          whatColour: "var(--jz-ink, #F3F1EC)",
          enabled: info.coins >= OP_COSTS.path[pathsFor]! && Boolean(info.canUp[sel.pad]),
          go: () => onPath(p),
        }))
      : [0, 1, 2].map((k) => ({
          key: `t${k}`,
          kind: k,
          title: OP_TOWER_NAMES[k]!,
          cost: OP_COSTS.tower[k]!,
          what: OP_SPECIAL_NAMES[k]!,
          whatColour: TOWER_ACCENT[k]!,
          enabled: sel.pad >= 0 && (info.tw[sel.pad] ?? 0) < 0 && info.coins >= OP_COSTS.tower[k]!,
          go: () => onBuild(k),
        }));
  const sendLabel = info.canSend ? `+${OP_SEND_COINS} coins, wave ${info.wv + 1} now` : "no wave yet";
  return (
    <div className="flex shrink-0 flex-col gap-2 px-2 pb-2.5 pt-2" data-game-controls="build">
      <div className="flex gap-2" style={{ height: cardH }}>
        {cards.map((c) => (
          <button
            key={c.key}
            type="button"
            data-outpost-card={c.key}
            disabled={!c.enabled}
            onClick={c.go}
            className="flex min-w-0 flex-1 items-center gap-1.5 rounded-[14px] border-[1.5px] px-2 text-left"
            style={{
              background: "linear-gradient(180deg, rgb(32 28 72 / 0.95), rgb(18 15 44 / 0.95))",
              borderColor: c.enabled ? (pathsFor >= 0 ? "rgb(94 230 255 / 0.9)" : "rgb(142 128 255 / 0.55)") : "rgb(142 128 255 / 0.22)",
              opacity: c.enabled || sel.pad < 0 ? 1 : 0.55,
              touchAction: "manipulation",
            }}
          >
            <TowerIcon kind={c.kind} />
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="whitespace-normal text-[15px] font-extrabold text-foreground">{c.title}</span>
              <span className="flex items-center gap-1 text-[14px] font-bold" style={{ color: "var(--jz-gold)" }}>
                <Coin />
                {c.cost}
              </span>
              <span className="whitespace-normal text-[14px] font-bold" style={{ color: c.whatColour }}>{c.what}</span>
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        data-outpost-send=""
        disabled={!info.canSend}
        onClick={onSend}
        className="flex h-11 shrink-0 items-center justify-center gap-3 rounded-[10px] text-[17px] font-extrabold"
        style={{
          background: info.canSend ? "linear-gradient(180deg, #F2D9A0, #D9B46A)" : "linear-gradient(180deg, #A8957A, #8C7C66)",
          color: "#1A1430",
          clipPath: "polygon(0 0, 100% 0, 100% 70%, calc(100% - 14px) 100%, 0 100%, 0 30%)",
          touchAction: "manipulation",
        }}
      >
        <span>Send early</span>
        <span className="text-[14px] font-semibold" style={{ opacity: 0.8 }}>{sendLabel}</span>
      </button>
    </div>
  );
}

/** outpostRev 3 has a screen of its own (outpostValleysStage.tsx); the older stamps keep theirs. */
function Stage(props: PuzzleStageProps) {
  const { puzzle } = props;
  if (puzzle.type === "outpost" && puzzle.outpostRev === OUTPOST_REV_VALLEYS)
    return <ValleysStage key={puzzle.seed} seed={puzzle.seed} level={vyLevelOf(puzzle.level)} locked={props.locked} onSubmit={props.onSubmit} {...(props.onDraftAnswer ? { onDraftAnswer: props.onDraftAnswer } : {})} />;
  return <CrossingStage {...props} />;
}

function CrossingStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: OutpostPuzzleData | null = puzzle.type === "outpost" ? puzzle : null;
  /** outpostRev 2: the December 2026 look (outpostValley.renderer.ts), the valley filling the slot with the tray on it. */
  const valley = data?.outpostRev === OUTPOST_REV_CROSSING;
  const view = useMemo(() => opNewView(), []);
  const game = useMemo(() => {
    const art = outpostArtGame(view, data?.level, data?.outpostRev);
    return { ...art, draw: (ctx: CanvasRenderingContext2D, s: OpState, size: { width: number; height: number }) => {
      // outpostRev 2: the round's own finish plays on the same field once the round is over.
      const end = valley && s.ended ? roundEndNow("outpost") : null;
      if (end) {
        view.size = { width: size.width, height: size.height };
        const p = end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1;
        drawValleyRoundEnd(ctx, s, size, end.outcome.result === "win", p, { mem: view.valley, sel: -1, hold: null });
        return drawBoxDim(ctx, "outpost", performance.now(), true);
      }
      drawingLive(() => art.draw(ctx, s, size));
    } };
  }, [view, valley, data?.level, data?.outpostRev]);
  const stateRef = useRef<OpState | null>(null);
  const [sel, setSelState] = useState<{ pad: number; paths: boolean }>({ pad: -1, paths: false });
  const select = (pad: number, paths: boolean) => {
    view.sel = pad;
    view.paths = paths;
    setSelState({ pad, paths });
  };
  const [info, setInfo] = useState<TrayInfo>({ coins: 0, wv: 0, canSend: false, over: false, tw: [], br: [], canUp: [] });
  const infoKey = useRef("");
  const sounds = useMemo(
    () => () => {
      const inner = outpostSounds();
      return {
        frame: (s: OpState, running: boolean) => {
          stateRef.current = s;
          const canSend = opCanSend(opDealOf(s), s);
          const canUp = s.tw.map((_, p) => opCanUpgrade(s, p));
          const key = `${s.coins}|${s.wv}|${canSend}|${s.ended}|${s.tw.join(",")}|${s.br.join(",")}|${canUp.join(",")}`;
          if (key !== infoKey.current) {
            infoKey.current = key;
            setInfo({ coins: s.coins, wv: s.wv, canSend, over: Boolean(s.ended), tw: s.tw, br: s.br, canUp });
          }
          inner.frame(s, running);
        },
        stop: () => inner.stop(),
      };
    },
    [],
  );

  useEffect(() => {
    opSetLiveView(view);
    return () => opSetLiveView(null);
  }, [view]);

  /** Recorded actions waiting for the next tick (the tray's taps, the hold's path, the specials, Send early). */
  const pending = useRef<PointerPayload[]>([]);
  const act = (a: number, b: number, c: number) => {
    pending.current.push({ k: OP_INPUT, a, b, c });
  };
  const toPx = (x: number, y: number): [number, number] => [(x * view.size.width) / OP_WORLD_W, (y * view.size.height) / OP_WORLD_H];
  /** The chosen tower or socket, acted on from the tray or the bubble. */
  const build = (k: number) => {
    if (sel.pad < 0) return;
    act(OP_BUILD, sel.pad, k);
    select(-1, false);
  };
  const upgrade = (p: number) => {
    if (sel.pad < 0) return;
    act(OP_UPGRADE, sel.pad, p);
    select(-1, false);
  };
  const send = () => act(OP_SEND, 0, 0);
  const held = valley && sel.paths && sel.pad >= 0 && stateRef.current ? valleyTapCentres(stateRef.current, view.size)[sel.pad] : undefined;
  const down = useRef<{ pad: number; at: number } | null>(null);
  const roundEnd = useRoundEnd("outpost");

  return (
    <ArcadeCanvasStage
      fingers="next"
      cancelPointer={() => {
        down.current = null;
        view.hold = null;
      }}
      diagKey="outpost"
      label={`${gameDisplayName("outpost")}: tap a socket and pick a tower in the tray; tap a glowing tower to fire its special; hold a tower to pick its upgrade`}
      background={valley ? "#559430" : OP_BG} // design-lint-ignore: game art (the valley's grass)
      fitWorld
      fillSlot
      renderAtCanvasSize
      wholeSlot={valley}
      // The grass under the tray, past the canvas, takes the box's dusk with the field.
      {...(valley && roundEnd ? { ambient: { region: "all" as const, draw: (ctx: CanvasRenderingContext2D) => drawBoxDim(ctx, "outpost", performance.now()) } } : {})}
      scene={valley ? valleyMeadow : noMeadow}
      sceneKey={opMapKeyAt}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={OP_WORLD_W}
      worldH={OP_WORLD_H}
      endHoldMs={() => finishPlaqueHoldMs("outpost")}
      game={game}
      view3d={valley ? undefined : "outpost"}
      sounds={sounds}
      checkpoint={opCheckpoint}
      interval={OP_CHECKPOINT_INTERVAL}
      encodeRun={encodeOutpostRun}
      discrete
      inputKind={OP_INPUT}
      pointer={(kind, x, y) => {
        const s = stateRef.current;
        if (!s || s.ended) return null;
        const [px, py] = toPx(x, y);
        if (kind === "down") {
          const pad = opPadAt(s, view.size, px, py);
          down.current = { pad, at: performance.now() };
          if (pad >= 0 && s.tw[pad]! >= 0) view.hold = { pad, at: down.current.at };
          return null;
        }
        if (kind === "move") {
          const d = down.current;
          if (d && d.pad >= 0 && opPadAt(s, view.size, px, py) !== d.pad) view.hold = null;
          return null;
        }
        // up: a tap (a hold that opened the paths has already been handled)
        const d = down.current;
        down.current = null;
        const held = view.hold;
        view.hold = null;
        if (!d) return null;
        if (held === null && d.pad >= 0 && s.tw[d.pad]! >= 0 && sel.paths && sel.pad === d.pad) return null;
        const pad = opPadAt(s, view.size, px, py);
        if (pad < 0 || pad !== d.pad) {
          select(-1, false);
          return null;
        }
        if (s.tw[pad]! < 0) {
          select(pad, false);
          return null;
        }
        // A built tower: a full ring fires its special; otherwise the tray closes.
        if (s.cd[pad] === 0) {
          select(-1, false);
          return { k: OP_INPUT, a: OP_SPECIAL, b: pad, c: 0 };
        }
        select(-1, false);
        return null;
      }}
      discreteTick={(s) => {
        stateRef.current = s;
        // The hold: 0.3 s on a tower opens its two paths in the tray (from wave 2, once).
        const h = view.hold;
        if (h && performance.now() - h.at >= OP_HOLD_MS) {
          view.hold = null;
          if (opCanUpgrade(s, h.pad)) select(h.pad, true);
        }
        return pending.current.shift() ?? null;
      }}
      keys={(kind, k) => {
        // Desktop: 1 / 2 / 3 build on the chosen socket (or pick path 1 / 2), Space or Enter sends the next wave early.
        if (kind !== "down") return ["1", "2", "3", " ", "Enter", "Escape"].includes(k);
        if (k === " " || k === "Enter") {
          act(OP_SEND, 0, 0);
          return true;
        }
        if (k === "Escape") {
          select(-1, false);
          return true;
        }
        const n = ["1", "2", "3"].indexOf(k);
        if (n < 0 || sel.pad < 0) return n >= 0;
        if (sel.paths) {
          if (n < 2) act(OP_UPGRADE, sel.pad, n);
        } else act(OP_BUILD, sel.pad, n);
        select(-1, false);
        return true;
      }}
      // At the end the band gives way (the field grows to the mockup's finish field, the plaque at its top).
      footer={valley ? undefined : () => info.over ? null : (
        <Band info={info} sel={sel} onBuild={build} onPath={upgrade} onSend={send} />
      )}
      overlay={valley ? (
        <OutpostTray
          info={info}
          pad={sel.pad}
          bubble={held && !info.over ? { x: held[0], y: held[1], w: view.size.width } : null}
          onBuild={build}
          onPath={upgrade}
          onSend={send}
        />
      ) : null}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

export function outpostLine(r: { finished: boolean; held: number; waves: number; hearts: number }): string {
  return `${r.finished ? "Outpost held" : "Outpost fell"} · ${r.held} of ${r.waves} waves · ${r.hearts} of 4 hearts`;
}

/** outpostRev 3: the waves held without a scratch, and the base's health. */
export function valleysLine(r: { clean: number; health: number }): string {
  return `${r.health > 0 ? "Outpost held" : "Outpost fell"} · ${r.clean} of 6 waves clean · ${r.health} of ${VY_BASE} health`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "outpost") return null;
  if (puzzle.outpostRev === OUTPOST_REV_VALLEYS) {
    const r = replayValleysRun(puzzle.seed, myAnswer ?? "", puzzle.level);
    return (
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
        <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{valleysLine(r)}</p>
        {r.parts.map((part) => (
          <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground">{`${part.label}: ${part.detail}`}</p>
        ))}
        <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">{`${r.built} towers, ${r.upgrades} upgrades, bridge raised ${r.raises} times`}</p>
      </div>
    );
  }
  const result = replayOutpostRun(puzzle.seed, myAnswer ?? "", puzzle.outpostRev, puzzle.level);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{outpostLine(result)}</p>
      {result.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground">{`${part.label}: ${part.detail}`}</p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">{`${result.specials} specials (${result.chainHits} Chain hits, ${result.freezeHeld} frozen), ${result.upgrades} upgrades`}</p>
    </div>
  );
}

/** The box's signed line: what is left if the core stands, or how far it got if it fell. Every figure is stored. */
function coreLine({ extra }: StoredRun): string | null {
  const health = extra["health"], held = extra["held"];
  if (typeof health === "number" && typeof held === "number")
    return health >= VY_BASE ? "Not a scratch on the base." : health > 0 ? `Base held with ${health} health left.` : `Base lost. ${held || "No"} wave${held === 1 ? "" : "s"} held.`;
  const hearts = extra["hearts"], early = extra["earlyHeld"];
  if (typeof hearts !== "number" || typeof early !== "number") return null;
  if (hearts > 0) return hearts >= OP_HEARTS ? `All ${hearts} hearts intact.` : `${hearts} heart${hearts === 1 ? "" : "s"} intact.`;
  return `Core lost. ${early || "No"} early wave${early === 1 ? "" : "s"} held.`;
}

/** One deal for everyone in a room; every run is replayed on the server for scoring. */
export const outpostPuzzle: PuzzleDefinition = {
  key: "outpost",
  name: gameDisplayName("outpost"),
  category: "arcade",
  timeLimitMs: OUTPOST_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "outpost", seed: VY_STILL.seed, outpostRev: OUTPOST_REV_VALLEYS }) satisfies OutpostPuzzleData,
  check: () => false,
  revealHeading: "Your defence",
  roundEnd: arcadeRoundEnd<OpState | VyState>({
    // The page's own reading: held while the base still stands, when the last raider is dealt with or time ends. An older deal keeps its own end.
    outcome: (state) => (state.rev === OUTPOST_REV_VALLEYS ? ((state as VyState).hp > 0 ? { result: "win" } : { result: "loss", cause: "core" }) : state.rev !== OUTPOST_REV_CROSSING ? null : (state as OpState).hearts > 0 && state.ended !== 2 ? { result: "win" } : { result: "loss", cause: "core" }),
    finishMs: VALLEY_FINISH_MS,
    line: coreLine,
    Box: OutpostBox,
    boxParts: OUTPOST_BOX_PARTS,
  }),
  IntroExample,
  Stage,
  Reveal,
  introLine: (puzzle) => levelNote("outpost", puzzleLevel(puzzle)),
};
