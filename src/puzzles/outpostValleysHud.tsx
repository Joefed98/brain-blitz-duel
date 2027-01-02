/**
 * Outpost's strip and tray for outpostRev 3 (outpostValleysStage.tsx owns every action): what is coming at the head of the
 * valley, one card for each kind in its route's colour; the shop or the chosen tower's two upgrades at its foot, with the
 * coins and the one big button under them.
 */
import { useEffect, useRef, type PointerEvent, type ReactNode, type RefObject } from "react";

import { onOutpostPaint } from "@/lib/arcade/outpostPaint";
import {
  FIGHT, HELI, PLAN, VY_FOES, VY_TOWERS, VY_WAVES, vyHigh, vyHold, vyPrice, vyUpPrice, vyWorth, type VyDeal, type VyGun, type VyState,
} from "@/lib/arcade/outpostValleys";
import { drawVyKind, drawVyTower, vyBands, VY_KIND_COLOUR, VY_TOWER_COLOUR } from "@/lib/arcade/outpostValleys.renderer";
import { canvasRatio } from "@/lib/battery";

import "./outpostValleys.css";

/** What the page needs of the round, refreshed when it changes. */
export interface VyInfo {
  deal: VyDeal;
  coins: number;
  wave: number;
  phase: number;
  up: number;
  spent: boolean;
  ended: number;
  built: number;
  guns: readonly (VyGun | null)[];
  out: VyState["out"];
  /** How many of each kind of this wave are still to stop. */
  left: readonly number[];
}
/** The parts drawn every frame without React: the big button's fill and its figure. */
export interface VyGauge {
  fill: RefObject<HTMLSpanElement | null>;
  sub: RefObject<HTMLSpanElement | null>;
}

/** What each tower is for, in a word or two. */
const TAG = ["Rapid", "Pierces", "Blasts", "Jumps", "Burns", "Chills", "Slows", "Speeds up"] as const;

function Coin({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      <circle cx="8" cy="8" r="7.4" fill="#A9650F" />
      <circle cx="8" cy="7.7" r="6.6" fill="#FFC93C" />
      <circle cx="8" cy="7.8" r="4.4" fill="#F0A21E" />
    </svg>
  );
}
/** A small picture painted by the game's own painter, again when a painted piece arrives. */
function Pic({ w, h, id, draw }: { w: number; h: number; id: string; draw: (c: CanvasRenderingContext2D, w: number, h: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paint = useRef(draw);
  paint.current = draw;
  useEffect(() => {
    const el = ref.current, c = el?.getContext("2d");
    if (!el || !c) return;
    const k = Math.min(3, canvasRatio());
    el.width = Math.round(w * k);
    el.height = Math.round(h * k);
    c.setTransform(k, 0, 0, k, 0, 0);
    const go = () => paint.current(c, w, h);
    go();
    return onOutpostPaint(go);
  }, [w, h, id]);
  return <canvas ref={ref} className="vy-pic" style={{ width: w, height: h }} aria-hidden="true" />;
}

/** Which way a kind comes, in words. */
export function vyWayWords(deal: VyDeal, k: number): string {
  if (k === HELI) return "by air";
  const w = deal.map.ways[deal.way[k]!]!;
  if (w.gate < 0) return "by the ford";
  return VY_FOES[k]!.light && w.up ? "by the bridge, or round by the ford when it is up" : "by the bridge, and wait when it is up";
}

/** The head of the valley: the wave's name and six places, then a card for each kind in it. */
export function VyStrip({ info, only, onKind }: { info: VyInfo; only: number; onKind: (k: number) => void }) {
  const wave = info.deal.waves[Math.min(info.wave, VY_WAVES - 1)]!;
  return (
    <div className="vy-strip" data-kinds={wave.mix.length}>
      <div className="vy-when">
        <b>{info.phase === PLAN ? "Next" : "Now"}</b>
        <span>{`Wave ${Math.min(VY_WAVES, info.wave + 1)} of ${VY_WAVES}`}</span>
        <i aria-hidden="true">
          {Array.from({ length: VY_WAVES }, (_, i) => <u key={i} data-is={info.out[i] ? (info.out[i]![1] ? "hurt" : "held") : i === info.wave ? "now" : undefined} />)}
        </i>
      </div>
      {wave.mix.map(([k, n]) => {
        const F = VY_FOES[k]!, left = info.phase === PLAN ? n : info.left[k] ?? 0;
        return (
          <button
            key={k}
            type="button"
            className="vy-foe"
            style={{ ["--c" as string]: VY_KIND_COLOUR[k] }}
            data-on={only === k || undefined}
            data-done={left === 0 || undefined}
            aria-pressed={only === k}
            aria-label={`${left} ${F.name}, ${vyWayWords(info.deal, k)}. ${F.hint}`}
            onClick={() => onKind(k)}
          >
            <Pic w={40} h={36} id={`k${k}`} draw={(c, w, h) => drawVyKind(c, k, w, h)} />
            <span>
              <b>{`×${left}`} <em>{F.name}</em></b>
              <small>{F.hint}</small>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Press to see what it would reach, let go to buy, slide off to think again. A keyboard's or a reader's press buys at once. */
function usePress(down: () => void, up: () => void, away: () => void) {
  const on = useRef(false);
  // The cards can change under a finger (a demo's build lands before its lift): the look it was giving goes with them.
  const gone = useRef(away);
  useEffect(() => { gone.current = away; });
  useEffect(() => () => { if (on.current) gone.current(); }, []);
  const inside = (e: PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return e.clientX > r.left - 8 && e.clientX < r.right + 8 && e.clientY > r.top - 8 && e.clientY < r.bottom + 8;
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      on.current = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that has already gone */ }
      down();
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      if (!on.current) return;
      on.current = false;
      away();
      if (inside(e)) up();
    },
    onPointerCancel: () => { on.current = false; away(); },
    onClick: (e: { detail: number }) => { if (e.detail === 0) up(); },
  };
}
function Card({ className, style, label, hint, state, picked, down, up, away, children }: {
  className: string; style: Record<string, string>; label: string; hint: string; state?: string | undefined; picked?: boolean; down: () => void; up: () => void; away: () => void; children: ReactNode;
}) {
  const press = usePress(down, up, away);
  return (
    <button type="button" className={className} style={style} aria-label={label} data-own-key={hint} data-is={state} data-on={picked || undefined} disabled={state === "off" || state === "full"} {...press}>
      {children}
    </button>
  );
}

export interface VyTrayActions {
  press: (p: { k: number; path: number; tier: number } | null) => void;
  card: (k: number) => void;
  path: (p: number) => void;
  sell: () => void;
  big: () => void;
}
/** The foot: a line of words, the shop or the two upgrades, then the coins and the big button. */
export function VyTray({ info, height, sel, arm, only, pressed, say, gauge, act }: {
  info: VyInfo; height: number; sel: number; arm: number; only: number; pressed: number; say: string | null; gauge: VyGauge; act: VyTrayActions;
}) {
  const { deal } = info, gun = sel >= 0 ? info.guns[sel] ?? null : null, high = sel >= 0 && deal.spots[sel]!.high, cards = vyBands(height).cards;
  const fight = info.phase === FIGHT, k = pressed >= 0 ? pressed : arm;
  let words: ReactNode;
  if (info.ended) words = <><b>{info.ended === 2 ? "The base has fallen." : "The base stands."}</b> {`${info.out.filter((w) => !w[1]).length} of ${VY_WAVES} waves held without a scratch.`}</>;
  else if (say) words = <strong>{say}</strong>;
  else if (gun && pressed < 0) words = <><b>{VY_TOWERS[gun.k]!.name}</b> {VY_TOWERS[gun.k]!.what.toLowerCase()}. <em>{VY_TOWERS[gun.k]!.pair}</em></>;
  else if (k >= 0 && !gun) words = <><b>{VY_TOWERS[k]!.name}</b> {VY_TOWERS[k]!.what.toLowerCase()}. <em>{VY_TOWERS[k]!.pair}</em></>;
  else if (only >= 0) words = <><b>{VY_FOES[only]!.name}</b> come {vyWayWords(deal, only)}. <em>{VY_FOES[only]!.hint}</em></>;
  else if (sel >= 0) words = <>{high ? <em>{`High ground: reaches ${vyHigh(deal) - 100}% further. `}</em> : null}Hold a tower to see its reach, let go to build</>;
  else if (fight) words = info.up ? <><em>Bridge up: </em>troops and bikes go round by the ford, heavy ones wait</> : <>Raise the bridge with them on it to tip them in, or before, to turn them</>;
  else words = <><em>{`${deal.twist.name}: `}</em>{deal.twist.say}</>;
  const bridged = deal.waves[Math.min(info.wave, VY_WAVES - 1)]!.mix.some(([q]) => q !== HELI && deal.map.ways[deal.way[q]!]!.gate >= 0);
  const big = info.ended ? { text: info.ended === 2 ? "Base lost" : "Outpost held", is: "spent" } : !fight ? { text: info.wave ? "Go early" : "Go", is: "plan" } : info.up ? { text: "Drop the bridge", is: "up" } : info.spent ? { text: "Bridge is down", is: "spent" } : bridged ? { text: "Raise the bridge", is: "raise" } : { text: "Nobody by the bridge", is: "spent" };
  return (
    <div className="vy-tray" data-game-controls="build" data-over={info.ended ? "" : undefined} style={{ ["--cards" as string]: `${cards}px` }}>
      <div className="vy-words" aria-live="polite">
        <span>{words}</span>
        {gun ? (
          <button type="button" className="vy-sell" onClick={act.sell}>{`${gun.fresh > 0 && gun.fresh === gun.paid ? "Undo" : "Sell"} +${vyWorth(deal, gun)}`}</button>
        ) : null}
      </div>
      <div className="vy-cards">
        {gun
          ? [0, 1].map((p) => {
              const P = VY_TOWERS[gun.k]!.paths[p]!, mine = gun.path === p, other = gun.path >= 0 && !mine, full = mine && gun.tier > 1;
              const cost = other || full ? 0 : vyUpPrice(deal, gun, p), poor = cost > info.coins, tier = mine ? 1 : 0;
              return (
                <Card
                  key={`p${p}`}
                  className="vy-path"
                  style={{ "--c": VY_TOWER_COLOUR[gun.k]! }}
                  hint={String(p + 1)}
                  state={other ? "off" : full ? "full" : poor ? "poor" : undefined}
                  label={`${P.name}: ${other ? "not taken" : full ? "nothing more to buy" : `${P.buys[tier]}, ${cost} coins`}`}
                  down={() => act.press({ k: gun.k, path: p, tier: tier + 1 })}
                  up={() => act.path(p)}
                  away={() => act.press(null)}
                >
                  <Pic w={46} h={46} id={`u${gun.k}${p}${full ? 2 : tier + 1}`} draw={(c, w, h) => drawVyTower(c, gun.k, p, full ? 2 : tier + 1, w, h)} />
                  <span>
                    <b>{P.name}{mine ? (full ? " 2" : " → 2") : ""}</b>
                    <small>{other ? "Not taken" : full ? "Nothing more to buy" : P.buys[tier]}</small>
                    {cost ? <i><Coin size={12} />{cost}</i> : null}
                  </span>
                </Card>
              );
            })
          : deal.shop.map((t, i) => {
              const cost = vyPrice(deal, { built: info.built }, t), poor = cost > info.coins;
              return (
                <Card
                  key={`t${t}`}
                  className="vy-card"
                  style={{ "--c": VY_TOWER_COLOUR[t]! }}
                  hint={String(i + 1)}
                  state={poor ? "poor" : sel >= 0 ? "ready" : undefined}
                  picked={arm === t}
                  label={`${VY_TOWERS[t]!.name}: ${TAG[t]}, ${cost} coins`}
                  down={() => act.press({ k: t, path: -1, tier: 0 })}
                  up={() => act.card(t)}
                  away={() => act.press(null)}
                >
                  <i>{cost}</i>
                  <Pic w={cards > 80 ? 58 : 46} h={cards > 80 ? 55 : 44} id={`t${t}`} draw={(c, w, h) => drawVyTower(c, t, -1, 0, w, h)} />
                  <b>{VY_TOWERS[t]!.name}</b>
                  <small>{TAG[t]}</small>
                </Card>
              );
            })}
      </div>
      <div className="vy-foot">
        <span className="vy-coins" aria-label={`${info.coins} coins`}><Coin size={19} />{info.coins}</span>
        <button type="button" className="vy-big" data-is={big.is} data-own-key="Space" onClick={act.big}>
          <span className="vy-big__fill" ref={gauge.fill} aria-hidden="true" />
          <b>{big.text}</b>
          <span className="vy-big__sub" ref={gauge.sub} />
        </button>
      </div>
    </div>
  );
}
/** How full the big button is (0 to 1), and the figure on it. */
export function vyGaugeOf(deal: VyDeal, s: VyState, goPays: number): { fill: number; sub: string } {
  if (s.phase === PLAN) return { fill: s.left / (s.wave ? deal.rules.pause : deal.rules.first), sub: `+${goPays} coins` };
  const spent = s.ended > 0 || !s.up && s.winch <= 68;
  return { fill: spent ? 0 : s.winch / vyHold(deal), sub: spent ? "" : `${(s.winch / 60).toFixed(1)}s` };
}
