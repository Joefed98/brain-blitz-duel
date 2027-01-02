/**
 * Outpost's screen for outpostRev 3 (src/lib/arcade/outpostValleys.ts): tap a spot then a tower, or a tower then a spot; tap a
 * tower to upgrade or sell it; the big button sends the wave, then works the bridge (a tap on the bridge does too). Every
 * action goes through `pending` and is recorded on the tick the sim takes it.
 */
import { useMemo, useRef, useState } from "react";

import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  FIGHT, PLAN, VY_BRIDGE, VY_BUILD, VY_GO, VY_INPUT, VY_SELL, VY_UPGRADE, vyCanRaise, vyCheckpoint, vyDealOf, vyGameFor, vyGoPays, vyPrice, vyUpPrice, type VyLevel, type VyState,
} from "@/lib/arcade/outpostValleys";
import { drawVy, drawVyRoundEnd, vyMeadow, vyMemory, vyTouch, type VyLive } from "@/lib/arcade/outpostValleys.renderer";
import { drawBoxDim } from "@/lib/arcade/strategyBoxDim";
import { drawingLive, finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { roundEndNow, roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import { encodeValleysRun, VY_CHECKPOINT_INTERVAL } from "@/lib/duel/outpostValleys";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { valleysSounds } from "@/lib/fx/gameSounds";

import { VyStrip, VyTray, vyGaugeOf, type VyInfo } from "./outpostValleysHud";
import type { PuzzleStageProps } from "./types";

export const VY_WORLD_W = 359;
export const VY_WORLD_H = 471;
const KEYS = ["1", "2", "3", "4", "5", " ", "Enter", "Escape", "Backspace"];

function infoOf(s: VyState): VyInfo {
  const deal = vyDealOf(s), left: number[] = [];
  const wave = deal.waves[Math.min(s.wave, deal.waves.length - 1)]!;
  for (const [k] of wave.mix) left[k] = s.foes.filter((f) => f.k === k).length + wave.units.slice(s.due).filter((u) => u.k === k).length;
  return { deal, coins: s.coins, wave: s.wave, phase: s.phase, up: s.up, spent: s.phase === FIGHT && !s.up && !vyCanRaise(s), ended: s.ended, built: s.built, guns: s.guns, out: s.out, left };
}
const keyOf = (q: VyInfo): string =>
  `${q.coins}|${q.wave}|${q.phase}|${q.up}|${q.spent}|${q.ended}|${q.built}|${q.out.length}|${q.left.join()}|${q.guns.map((g) => (g ? `${g.k}.${g.path}.${g.tier}.${g.fresh}` : "-")).join()}`;

export function ValleysStage({ seed, level, locked, onSubmit, onDraftAnswer }: { seed: number; level: VyLevel } & Pick<PuzzleStageProps, "locked" | "onSubmit" | "onDraftAnswer">) {
  const live = useMemo<VyLive>(() => ({ mem: vyMemory(), sel: -1, arm: -1, preview: null, only: -1 }), []);
  const size = useRef({ width: 1, height: 1 });
  const state = useRef<VyState | null>(null);
  const [info, setInfo] = useState<VyInfo>(() => infoOf(vyGameFor(level).init(seed)));
  const [pick, setPick] = useState({ sel: -1, arm: -1, only: -1, pressed: -1 });
  const [say, setSay] = useState<string | null>(null);
  const [tall, setTall] = useState(600);
  const sayEnd = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fill = useRef<HTMLSpanElement>(null), sub = useRef<HTMLSpanElement>(null);
  const shown = useRef({ key: "", sub: "", tall: 0 });
  /** What the drawing and the page are told together. */
  const choose = (q: Partial<{ sel: number; arm: number; only: number; pressed: number }>) => {
    Object.assign(live, { sel: q.sel ?? live.sel, arm: q.arm ?? live.arm, only: q.only ?? live.only });
    setPick((was) => ({ ...was, ...q }));
    setSay(null);
  };
  const tell = (text: string) => {
    setSay(text);
    clearTimeout(sayEnd.current);
    sayEnd.current = setTimeout(() => setSay(null), 1500);
  };

  const game = useMemo(() => ({
    ...vyGameFor(level),
    draw: (ctx: CanvasRenderingContext2D, s: VyState, at: { width: number; height: number }) => {
      size.current = { width: at.width, height: at.height };
      const end = s.ended ? roundEndNow("outpost") : null;
      if (end) {
        const p = end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1;
        drawVyRoundEnd(ctx, s, at, end.outcome.result === "win", p, live);
        return drawBoxDim(ctx, "outpost", performance.now(), true);
      }
      drawingLive(() => drawVy(ctx, s, at, live));
    },
  }), [live, level]);

  const sounds = useMemo(() => () => {
    const inner = valleysSounds();
    return {
      frame: (s: VyState, running: boolean) => {
        state.current = s;
        const q = vyGaugeOf(vyDealOf(s), s, vyGoPays(s));
        if (fill.current) fill.current.style.transform = `scaleX(${Math.max(0, Math.min(1, q.fill)).toFixed(3)})`;
        if (sub.current && sub.current.textContent !== q.sub) sub.current.textContent = q.sub;
        if (size.current.height !== shown.current.tall) {
          shown.current.tall = size.current.height;
          setTall(size.current.height);
        }
        const next = infoOf(s), key = keyOf(next);
        if (key !== shown.current.key) {
          shown.current.key = key;
          setInfo(next);
        }
        inner.frame(s, running);
      },
      stop: () => inner.stop(),
    };
  }, []);

  /** Recorded actions waiting for the next tick. */
  const pending = useRef<PointerPayload[]>([]);
  const send = (a: number, b = 0, c = 0) => void pending.current.push({ k: VY_INPUT, a, b, c });
  const on = () => (state.current && !state.current.ended && !locked ? state.current : null);
  const build = (spot: number, k: number) => {
    const s = on();
    if (!s || s.guns[spot]) return;
    if (vyPrice(vyDealOf(s), s, k) > s.coins) return tell("Not enough coins");
    send(VY_BUILD, spot, k);
    choose({ sel: spot, arm: -1, only: -1 });
  };
  const card = (k: number) => {
    if (live.sel >= 0) return build(live.sel, k);
    choose({ arm: live.arm === k ? -1 : k, only: -1 });
  };
  const upgrade = (p: number) => {
    const s = on(), g = s && live.sel >= 0 ? s.guns[live.sel] : null;
    if (!s || !g || g.tier > 1 || (g.path >= 0 && g.path !== p)) return;
    if (vyUpPrice(vyDealOf(s), g, p) > s.coins) return tell("Not enough coins");
    send(VY_UPGRADE, live.sel, p);
  };
  const sell = () => {
    const s = on();
    if (!s || live.sel < 0 || !s.guns[live.sel]) return;
    send(VY_SELL, live.sel);
    choose({ sel: -1 });
  };
  // Go and the bridge share the button: a double tap on Go never raises the bridge.
  const went = useRef(0);
  const big = () => {
    const s = on();
    if (!s || performance.now() - went.current < 600) return;
    if (s.phase === PLAN) {
      went.current = performance.now();
      send(VY_GO);
      choose({ sel: -1, arm: -1, only: -1 });
    } else if (s.up) send(VY_BRIDGE, 0, 0);
    else if (vyCanRaise(s)) send(VY_BRIDGE, 0, 1);
  };
  const press = (q: { k: number; path: number; tier: number } | null) => {
    live.preview = q && live.sel >= 0 ? q : null;
    setPick((was) => ({ ...was, pressed: q ? q.k : -1 }));
  };
  const down = useRef<{ spot: number; bridge: boolean } | null>(null);
  const roundEnd = useRoundEnd("outpost");
  const over = info.ended !== 0;

  return (
    <ArcadeCanvasStage
      fingers="next"
      diagKey="outpost"
      label={`${gameDisplayName("outpost")}: tap a spot and pick a tower; tap a tower to upgrade it; the big button sends the wave, then works the bridge`}
      background="#559430" // design-lint-ignore: game art (the valley's grass)
      fitWorld
      fillSlot
      renderAtCanvasSize
      wholeSlot
      {...(roundEnd ? { ambient: { region: "all" as const, draw: (ctx: CanvasRenderingContext2D) => drawBoxDim(ctx, "outpost", performance.now()) } } : {})}
      scene={vyMeadow}
      sceneKey={(s) => s.seed}
      seed={seed}
      enabled
      locked={locked}
      worldW={VY_WORLD_W}
      worldH={VY_WORLD_H}
      endHoldMs={() => finishPlaqueHoldMs("outpost")}
      game={game}
      sounds={sounds}
      checkpoint={vyCheckpoint}
      interval={VY_CHECKPOINT_INTERVAL}
      encodeRun={encodeValleysRun}
      discrete
      inputKind={VY_INPUT}
      pointer={(kind, x, y) => {
        const s = state.current;
        if (!s || s.ended) return null;
        const at = vyTouch(s, size.current, (x * size.current.width) / VY_WORLD_W, (y * size.current.height) / VY_WORLD_H);
        if (kind === "down") {
          down.current = at;
          return null;
        }
        if (kind === "move") return null;
        const from = down.current;
        down.current = null;
        if (!from || from.spot !== at.spot || from.bridge !== at.bridge) return null;
        if (at.spot >= 0) {
          if (live.arm >= 0 && !s.guns[at.spot]) build(at.spot, live.arm);
          else choose({ sel: live.sel === at.spot ? -1 : at.spot, arm: -1, only: -1 });
        } else if (at.bridge && s.phase === FIGHT) big();
        else choose({ sel: -1, arm: -1, only: -1 });
        return null;
      }}
      discreteTick={(s) => {
        state.current = s;
        return pending.current.shift() ?? null;
      }}
      keys={(kind, k) => {
        // A computer: 1 to 5 pick a tower (or 1 and 2 the upgrades), Space works the big button, Backspace sells, Escape lets go.
        if (kind !== "down") return KEYS.includes(k);
        if (k === " " || k === "Enter") big();
        else if (k === "Escape") choose({ sel: -1, arm: -1, only: -1 });
        else if (k === "Backspace") sell();
        else {
          const n = ["1", "2", "3", "4", "5"].indexOf(k), s = state.current;
          if (n < 0 || !s) return false;
          if (live.sel >= 0 && s.guns[live.sel]) { if (n < 2) upgrade(n); }
          else if (vyDealOf(s).shop[n] !== undefined) card(vyDealOf(s).shop[n]!);
        }
        return true;
      }}
      overlay={(
        <>
          {over ? null : <VyStrip info={info} only={pick.only} onKind={(k) => choose({ only: live.only === k ? -1 : k, sel: -1, arm: -1 })} />}
          <VyTray info={info} height={tall} sel={pick.sel} arm={pick.arm} only={pick.only} pressed={pick.pressed} say={say} gauge={{ fill, sub }} act={{ press, card, path: upgrade, sell, big }} />
        </>
      )}
      onSubmit={(answer) => onSubmit(answer)}
      {...(onDraftAnswer ? { onDraftAnswer } : {})}
    />
  );
}
