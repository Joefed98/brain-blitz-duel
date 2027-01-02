/**
 * Ballpark's signed look (December 2026; docs/build-dec-2026/puzzle-finals.md "numline"): a brushed-steel ruler standing
 * on a deep teal room, an orange handle, and numbered blue pins. Drawing only: numlineRuler.tsx keeps the markers, the
 * encoding (a share of the line, bottom to top) and every hold.
 */
import { memo, type CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { lineLength, scoreLength } from "@/components/puzzles/number/boxText";
import { span, type FinishClock } from "./looks";
import "@/polish-number/looks-ballpark.css";

export interface BallparkLayout {
  /** The steel. */
  left: number;
  width: number;
  top: number;
  height: number;
  /** The scale's two ends: 1 at `one`, 0 at `zero`. */
  one: number;
  zero: number;
  place: { left: number; top: number; width: number; height: number };
}

/** The screen's own measures (scene px): the steel under the title, its scale 45 to 48 px inside each end. */
export function ballparkLayout(width: number, height: number): BallparkLayout {
  const short = height < 700;
  const w = Math.min(280, Math.round(width * 0.616));
  const top = short ? 88 : 91;
  const h = height - top - (short ? 71 : 67);
  const inset = short ? 45.5 : 48;
  const left = Math.round((width - w) / 2);
  const pw = short ? 138 : 144;
  const right = Math.min(width - 11, left + w + 64);
  return { left, width: w, top, height: h, one: top + inset, zero: top + h - inset, place: { left: right - pw, top: height - (short ? 56 : 58), width: pw, height: short ? 43 : 45 } };
}

const INK = "#1f3c52";
const DEEP = "#13202c";

/** An item as the title draws it: a fraction stands as one. */
export function BallparkTitle({ text, width }: { text: string; width: number }) {
  const size = Math.min(37, Math.floor((width - 28) / Math.max(1, text.replace(/\d+\/\d+/g, "0").length * 0.6)));
  const parts = text.split(/(\d+\/\d+)/);
  return (
    <strong className="nbp-title" style={{ fontSize: size }} aria-label={text}>
      {parts.map((part, i) => {
        const f = /^(\d+)\/(\d+)$/.exec(part);
        return f ? <span key={i} className="nbp-frac" aria-hidden="true"><i>{f[1]}</i><i>{f[2]}</i></span> : <span key={i} aria-hidden="true">{part}</span>;
      })}
    </strong>
  );
}

export function BallparkDots({ placed, total, at }: { placed: number; total: number; at: number | null }) {
  return (
    <div className="nbp-dots" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => <i key={i} data-dot={i < placed ? "done" : i === at ? "now" : undefined} />)}
    </div>
  );
}

export interface BallparkPin {
  you: number;
  truth: number | null;
  /** How far off, as the line's own check measures it (null where the item's value can't be read). */
  error: number | null;
  close: boolean;
  /** ballparkRev 3: a mark that was named. Its value stands on its badge once it is known: at once when right. */
  named?: { right: boolean; value: string } | undefined;
}

/** The scale's lines and numbers on the steel. */
function Scale({ layout, ticks, minor, ends }: { layout: BallparkLayout; ticks: readonly { share: number; label: string }[]; minor: number; ends: (share: number) => string }) {
  const { left, width, one, zero, top, height } = layout;
  const cx = left + width / 2;
  const y = (s: number) => zero - s * (zero - one);
  const line = (key: string, s: number, half: number, minorLine: boolean) => (
    <g key={key} {...(minorLine ? { "data-numline-minor": "" } : {})}>
      <path d={`M${cx - half} ${y(s) + 2.4}H${cx + half}`} stroke="#fff" strokeOpacity={0.92} strokeWidth={2.2} strokeLinecap="round" />
      <path d={`M${cx - half} ${y(s)}H${cx + half}`} stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
    </g>
  );
  return (
    <>
      {[0, 1].map((s) => line(`e${s}`, s, width * 0.445, false))}
      {Array.from({ length: Math.max(0, minor - 1) }, (_, i) => (i + 1) / minor).map((s) => line(`m${s}`, s, width * (s === 0.5 ? 0.33 : 0.233), true))}
      {ticks.map((t) => (
        <g key={`t${t.share}`}>
          {line(`t${t.share}`, t.share, width * 0.38, false)}
          <text x={left + 15} y={y(t.share) - 6} fontSize={16} fontWeight={800} fill={INK}>{t.label}</text>
        </g>
      ))}
      <text x={cx} y={(top + one) / 2 + 6} textAnchor="middle" fontSize={25} fontWeight={800} fill={DEEP}>{ends(1)}</text>
      <text x={cx} y={(top + height + zero) / 2 + 10} textAnchor="middle" fontSize={25} fontWeight={800} fill={DEEP}>{ends(0)}</text>
    </>
  );
}

/** The pins' own inks, for the play screen's drawing and the reveal's. */
function PinInks() {
  return (
    <>
        <linearGradient id="nbp-badge" x1="0.35" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#14aac4" /><stop offset="0.45" stopColor="#077b9a" /><stop offset="0.8" stopColor="#04506e" /><stop offset="1" stopColor="#033552" /></linearGradient>
        <radialGradient id="nbp-gloss" cx="0.3" cy="0.2" r="0.42"><stop offset="0" stopColor="#d2f6fc" stopOpacity="0.62" /><stop offset="1" stopColor="#9fe6f2" stopOpacity="0" /></radialGradient>
        <radialGradient id="nbp-true" cx="0.35" cy="0.26" r="0.9"><stop offset="0" stopColor="#8af7cf" /><stop offset="0.34" stopColor="#17c48e" /><stop offset="0.7" stopColor="#079368" /><stop offset="1" stopColor="#035842" /></radialGradient>
        <linearGradient id="nbp-named" x1="0.35" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#1fbf8d" /><stop offset="0.45" stopColor="#088a62" /><stop offset="0.8" stopColor="#045c43" /><stop offset="1" stopColor="#033d2f" /></linearGradient>
        <linearGradient id="nbp-ring" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dcf6fa" /><stop offset="0.36" stopColor="#8fc2cf" /><stop offset="0.62" stopColor="#4d7590" /><stop offset="0.86" stopColor="#9ccbd8" /><stop offset="1" stopColor="#d5f3f7" /></linearGradient>
    </>
  );
}

/** Push the badges apart so two never overlap; each keeps its own line to its pin. */
type Spread = (ys: readonly number[], lo: number, hi: number, gap: number) => number[];

const DUR = 0.175;
/** When pin `i` starts to fire, as a share of the win. */
const fire = (i: number) => 0.04 + 0.1 * i;

/** A fan of fine light: every third ray long, each fading at both of its ends. */
function Rays({ x, y, r, n, opacity, inner = 16 }: { x: number; y: number; r: number; n: number; opacity: number; inner?: number }) {
  const rays = (from: number, to: number) =>
    Array.from({ length: n }, (_, k) => {
      const a = (k * 2 * Math.PI) / n + 0.16 * (((k * 5) % 7) / 3 - 1);
      const out = r * (0.5 + 0.5 * (((k * 7) % 5) / 4));
      const at = (s: number) => `${(x + Math.cos(a) * (inner + (out - inner) * s)).toFixed(1)} ${(y + Math.sin(a) * (inner + (out - inner) * s)).toFixed(1)}`;
      return `M${at(from)}L${at(to)}`;
    }).join("");
  return (
    <g strokeLinecap="round" opacity={opacity}>
      <path d={rays(0, 1)} stroke="#ffe98c" strokeWidth={1.1} strokeOpacity={0.6} />
      <path d={rays(0.3, 0.82)} stroke="#fffbe2" strokeWidth={1.25} />
    </g>
  );
}

/** A four-pointed star of light. */
function Star({ x, y, r, opacity = 1 }: { x: number; y: number; r: number; opacity?: number }) {
  const w = Math.max(0.9, r * 0.075);
  return <path d={`M${x} ${y - r}L${x + w} ${y - w}L${x + r} ${y}L${x + w} ${y + w}L${x} ${y + r}L${x - w} ${y + w}L${x - r} ${y}L${x - w} ${y - w}Z`} fill="#fffef0" opacity={opacity} />;
}

export function BallparkRuler({
  width,
  height,
  layout,
  ticks,
  minor,
  labels,
  ends,
  pins,
  opened,
  marker,
  held = false,
  clock,
  spread,
}: {
  width: number;
  height: number;
  layout: BallparkLayout;
  ticks: readonly { share: number; label: string }[];
  minor: number;
  labels: ((share: number) => string) | null;
  ends: (share: number) => string;
  pins: readonly BallparkPin[];
  /** 0 to 1: how far the true spots stand out beside the pins (after a line, and at the end). */
  opened: number;
  marker: number | null;
  /** The marker stands on a mark to name, so it has no handle to drag. */
  held?: boolean;
  clock: FinishClock | null;
  spread: Spread;
}) {
  const { left, one, zero, top } = layout;
  const cx = left + layout.width / 2;
  const right = left + layout.width;
  const y = (s: number) => zero - s * (zero - one);
  const badgeX = Math.max(26, left - 36);
  const seatX = right - layout.width * 0.08;
  const badges = spread(pins.map((p) => y(p.you)), Math.min(one, top + 24), zero, 46);
  const win = clock?.outcome.result === "win";
  const lost = clock !== null && !win;
  const p = clock?.p ?? 0;
  const gold = win ? Math.max(0, Math.min(1, (p - 0.04) / 0.58)) : 0;
  const goldY = zero - gold * (zero - one);
  const burst = win ? Math.sin(Math.PI * Math.max(0, Math.min(1, (p - 0.6) / 0.28))) : 0;
  const slip = lost ? span(p, 0, 0.3) : 0;
  const almost = lost && pins.length > 0 && pins.every((pin) => pin.close);
  const crossed = (at: number) => pins.some((pin, i) => Math.abs(y(pin.you) - at) < 13 || Math.abs(badges[i]! - at) < 13) || (marker !== null && !win && slip < 1 && Math.abs(y(marker) - at) < 13);
  const front = gold < 1 ? Math.min(1, gold * 8) : burst;
  return (
    <>
      {lost ? <div className="nbp-dusk" style={{ opacity: (almost ? 0.6 : 1) * span(p, 0.05, 0.6) }} /> : null}
      {win ? <div className="nbp-lit" style={{ opacity: span(p, 0.1, 0.6) }} /> : null}
      {gold > 0 ? <div className="nbp-aura" style={{ left, width: layout.width, top: goldY, height: zero - goldY }} /> : null}
      <div className="nbp-steel" style={{ left, width: layout.width, top, height: layout.height }}>
        {gold > 0 ? <div className="nbp-gold" style={{ top: goldY - top, bottom: layout.height - (zero - top) }} /> : null}
      </div>
      {lost ? <div className="nbp-cool" style={{ transform: `translateY(${(-68 + 98 * Math.min(1, p / 0.92)).toFixed(1)}%)`, opacity: 1 - 0.6 * span(p, 0.55, 1) }} /> : null}
      <svg className="nl-layer nbp-svg" viewBox={`0 0 ${width} ${height}`} data-ruler="" style={{ left: 0, top: 0, width, height }} aria-hidden="true">
        <RulerPaints badgeX={badgeX} cx={cx} />
        {gold > 0 ? (
          <g>
            <path d={`M${left + 5} ${goldY}V${zero}M${right - 5} ${goldY}V${zero}`} stroke="#fffbe0" strokeWidth={2} />
            {front > 0 ? (
              <g opacity={front} style={{ mixBlendMode: "screen" }}>
                <ellipse cx={cx} cy={goldY} rx={layout.width * 0.86} ry={48} fill="url(#nbp-flare)" />
                <ellipse cx={cx} cy={goldY - 4} rx={layout.width * 0.56} ry={24} fill="url(#nbp-flare)" />
                <path d={`M${left + 5} ${goldY + 1}H${right - 5}`} stroke="#fff9d6" strokeWidth={3.6} />
              </g>
            ) : null}
          </g>
        ) : null}
        <Scale layout={layout} ticks={ticks} minor={minor} ends={ends} />
        {front > 0 ? (
          <g data-nbp-front="">
            <Rays x={cx} y={goldY} r={gold < 1 ? 104 : 90 + 50 * burst} n={26} inner={18} opacity={front} />
            <Star x={left + 5} y={goldY} r={17} opacity={front} />
            <Star x={right - 5} y={goldY} r={17} opacity={front} />
            {gold >= 1 ? <><Star x={cx - 54} y={goldY - 23} r={15} opacity={burst} /><Star x={cx + 52} y={goldY - 19} r={13} opacity={burst} /></> : null}
          </g>
        ) : null}
        {pins.map((pin, i) => {
          const py = y(pin.you);
          const by = badges[i]!;
          const t = win ? Math.max(0, Math.min(1, (p - fire(i)) / DUR)) : 1;
          const shot = win ? Math.sin(Math.PI * t) : 0;
          const grow = Math.min(1, 2 * shot) + (win ? 0.42 * Math.sin(Math.PI * span(p, fire(i) + DUR, fire(i) + DUR + 0.06)) : 0);
          const open = win ? span(p, fire(i), fire(i) + DUR) : opened;
          const bx = badgeX + (cx - 36 - badgeX) * shot;
          const ty = pin.truth === null ? py : y(pin.truth);
          const tx = cx + (seatX - cx) * open;
          const atY = py + (ty - py) * open;
          const seen = pin.truth !== null && !pin.named && open > 0.02;
          const value = pin.named && (pin.named.right || open > 0.5) ? pin.named.value : null;
          return (
            <g key={i} className={clock || opened > 0 ? undefined : "nbp-in"} data-numline-placed={i}>
              {shot > 0.05 ? (
                <g opacity={grow}>
                  <ellipse cx={(badgeX - 16 + bx) / 2} cy={by} rx={(bx - badgeX) / 2 + 22} ry={22} fill="url(#nbp-flare)" style={{ mixBlendMode: "screen" }} opacity={0.8} />
                  <path d={`M${badgeX - 16} ${by}H${bx - 18}`} stroke="url(#nbp-tail)" strokeWidth={11} />
                  <path d={`M${badgeX - 16} ${by - 1.6}H${bx - 18}`} stroke="#fffbdc" strokeWidth={3} />
                  <path d={`M${badgeX - 5} ${by - 9}H${bx - 16}M${badgeX - 2} ${by + 11}H${bx - 14}`} stroke="#fff0a0" strokeWidth={2} />
                </g>
              ) : null}
              <path d={`M${bx + 18} ${by}${Math.abs(by - py) > 1 ? `L${left + 22} ${py}` : ""}H${cx}`} fill="none" stroke="#08405a" strokeWidth={win ? 4 : 3.2} />
              <path d={`M${bx + 18} ${by - (win ? 0.2 : 0.9)}${Math.abs(by - py) > 1 ? `L${left + 22} ${py - (win ? 0.2 : 0.9)}` : ""}H${cx}`} fill="none" stroke={win ? "#7df6f0" : "#4bd3e4"} strokeWidth={win ? 2 : 1.7} />
              {win ? null : <circle cx={cx} cy={py + 1.6} r={11.6} fill="#0a2236" opacity={0.32} />}
              <circle cx={cx} cy={py} r={win ? 10 : 10.8} fill="url(#nbp-pin)" stroke={win && t > 0 ? "url(#nbp-ring-gold)" : "url(#nbp-ring)"} strokeWidth={1.4} />
              {seen ? (
                <g data-ruler-gap={i}>
                  <path d={`M${win ? cx + 10 : cx} ${py}L${tx} ${atY}`} stroke={win ? "#c96a12" : "#ea8a10"} strokeWidth={win ? (t >= 1 ? 1.8 : 5) : 2.4} />
                  {win && t < 1 ? <path d={`M${cx + 10} ${py}L${tx} ${atY}`} stroke="#ffeab4" strokeWidth={1.2} /> : null}
                  {shot > 0.05 ? <circle cx={tx} cy={atY} r={56} fill="url(#nbp-flare)" style={{ mixBlendMode: "screen" }} opacity={grow} /> : null}
                  {shot > 0.15 ? <Rays x={tx + 6} y={atY} r={66} n={15} inner={20} opacity={grow} /> : null}
                  {win ? null : (
                    <g opacity={open}>
                      <circle cx={tx} cy={atY} r={29} fill="url(#nbp-halo)" />
                      <circle cx={tx} cy={atY} r={lost ? 17.2 - 2.4 * span(p, 0.55, 1) : 14.8} fill="none" stroke="#ff9a0c" strokeWidth={3} />
                    </g>
                  )}
                  <circle cx={tx} cy={atY} r={win ? 11.6 * (1 + 0.6 * grow) : 7.8} fill="url(#nbp-true)" stroke={win ? "url(#nbp-ring-gold)" : "#35735f"} strokeWidth={win ? 1.4 + shot : 0.9} />
                  {shot > 0.1 ? <Star x={tx + 11} y={atY - 11} r={13} opacity={grow} /> : null}
                </g>
              ) : null}
              <circle cx={bx} cy={by} r={21.2 * (1 + 0.15 * grow)} fill={win ? "url(#nbp-badge-win)" : pin.named?.right ? "url(#nbp-named)" : "url(#nbp-badge)"} stroke={win ? "url(#nbp-ring-gold)" : pin.named && !pin.named.right ? "#ff8f6a" : "url(#nbp-ring)"} strokeWidth={2 + grow} />
              <circle cx={bx} cy={by} r={19.6 * (1 + 0.15 * grow)} fill="url(#nbp-gloss)" />
              <text x={bx} y={by + 7.8} textAnchor="middle" fontSize={value ? Math.min(20, Math.floor(64 / value.length)) : 21.5} fontWeight={win ? 900 : 800} fill="#fff" data-numline-landmark={pin.named?.right ? "" : undefined}>{value ?? i + 1}</text>
              {seen && pin.error !== null && open > (win ? 0.9 : 0.6) ? (
                <text x={Math.min(width - 3, right + 13)} y={atY + 6} data-ruler-off={i} fontSize={width - right < 74 ? 16.5 : 18.5} fontWeight={700} fill={pin.close ? "#7cf5e0" : "#ffae7e"} opacity={span(open, win ? 0.9 : 0.6, 1)}>
                  {`${(pin.error * 100).toFixed(1)}%`}
                </text>
              ) : null}
            </g>
          );
        })}
        {/* Easy's numbers go on last; one that a pin's line passes behind is edged in steel, so it is never struck out. */}
        {labels ? Array.from({ length: Math.max(0, minor - 1) }, (_, i) => (i + 1) / minor).map((s) => (
          <text key={`l${s}`} data-numline-mark-label="" x={left + 22} y={y(s) + 7.4} textAnchor="middle" fontSize={labels(s).length > 3 ? 14 : 21} fontWeight={700} fill={DEEP} stroke={y(s) > goldY && win ? "#ffd873" : "#cbd7de"} strokeWidth={crossed(y(s)) ? 5 : 0} strokeLinejoin="round" paintOrder="stroke">{labels(s)}</text>
        )) : null}
        {marker !== null && !win ? (
          <g data-numline-marker="" data-ruler-handle="">
            {lost ? (
              <g opacity={slip}>
                <path d={`M12 ${y(marker)}H${cx - 18}`} stroke="#ff9b3c" strokeWidth={9} opacity={0.5} className="nbp-soft" />
                <path d={`M12 ${y(marker)}H${cx - 20}`} stroke="#ffab5a" strokeWidth={2} />
                <circle cx={cx} cy={y(marker)} r={27} fill="url(#nbp-halo)" opacity={0.62} />
                <circle cx={cx} cy={y(marker)} r={16.2} fill="none" stroke="#e08b3a" strokeWidth={2} />
              </g>
            ) : null}
            {slip < 1 ? (
              <g transform={`translate(${(slip * 150).toFixed(1)} ${(y(marker) + slip * slip * 90).toFixed(1)}) rotate(${(slip * 14).toFixed(1)})`} opacity={1 - slip}>
                <path d={`M-20 3.4H${right}`} stroke="#3a1404" strokeOpacity={0.3} strokeWidth={4} />
                <path d={`M-20 0.4H${right}`} stroke="#dc4c08" strokeWidth={6.2} />
                <path d={`M-20 -0.4H${right}`} stroke="#ffa044" strokeWidth={2.4} />
                <circle cx={cx} cy={2} r={19.4} fill="#0a2236" opacity={0.3} />
                <circle cx={cx} cy={0.2} r={17.9} fill="url(#nbp-ball)" stroke="url(#nbp-ring)" strokeWidth={2.4} />
                <path d={`M${cx - 12} -5q2 -7 10 -8`} fill="none" stroke="#fff3b2" strokeWidth={2} strokeLinecap="round" opacity={0.82} />
                {held ? null : <Handle x={Math.min(width - 14, right + 61) - layout.width * 0.43} w={layout.width * 0.43} />}
              </g>
            ) : null}
          </g>
        ) : null}
        {gold >= 1 && burst < 0.5 ? <Star x={left + 4} y={goldY} r={11} opacity={0.85 * (1 - 2 * burst)} /> : null}
      </svg>
    </>
  );
}

// Moving the thumb never changes the steel, enamel or pin paints.
const RulerPaints = memo(function RulerPaints({ badgeX, cx }: { badgeX: number; cx: number }) {
  return (
    <defs>
      <PinInks />
      <radialGradient id="nbp-pin" cx="0.34" cy="0.22" r="0.88"><stop offset="0" stopColor="#6be4f0" /><stop offset="0.3" stopColor="#14a5bf" /><stop offset="0.62" stopColor="#076b89" /><stop offset="1" stopColor="#032c45" /></radialGradient>
      <linearGradient id="nbp-badge-win" x1="0.35" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#2bb4e6" /><stop offset="0.42" stopColor="#067aab" /><stop offset="0.8" stopColor="#044c72" /><stop offset="1" stopColor="#033452" /></linearGradient>
      <radialGradient id="nbp-halo"><stop offset="0" stopColor="#ff9d1c" stopOpacity="0.75" /><stop offset="0.5" stopColor="#ffa52c" stopOpacity="0.55" /><stop offset="1" stopColor="#ffa52c" stopOpacity="0" /></radialGradient>
      <linearGradient id="nbp-tail" gradientUnits="userSpaceOnUse" x1={badgeX - 16} y1="0" x2={cx - 40} y2="0"><stop offset="0" stopColor="#ffe36a" /><stop offset="1" stopColor="#ffe98a" stopOpacity="0.35" /></linearGradient>
      <radialGradient id="nbp-ball" cx="0.36" cy="0.24" r="0.85"><stop offset="0" stopColor="#ffd08c" /><stop offset="0.3" stopColor="#ff9630" /><stop offset="0.62" stopColor="#fb6a0c" /><stop offset="1" stopColor="#c23a05" /></radialGradient>
      <linearGradient id="nbp-ring-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3b2" /><stop offset="0.5" stopColor="#c78e34" /><stop offset="1" stopColor="#ffe9a0" /></linearGradient>
      <linearGradient id="nbp-handle" x1="0" y1="0" x2="0.28" y2="1"><stop offset="0" stopColor="#ffd08a" /><stop offset="0.16" stopColor="#ffb04e" /><stop offset="0.4" stopColor="#ff8c1e" /><stop offset="0.425" stopColor="#ff640a" /><stop offset="0.76" stopColor="#ff7a22" /><stop offset="0.85" stopColor="#ff9c3c" /><stop offset="1" stopColor="#ffa848" /></linearGradient>
      <linearGradient id="nbp-lip" x1="0" y1="0" x2="0" y2="1"><stop offset="0.86" stopColor="#d2600f" /><stop offset="1" stopColor="#7c2a05" /></linearGradient>
      <radialGradient id="nbp-flare"><stop offset="0" stopColor="#fff3b0" stopOpacity="0.95" /><stop offset="0.4" stopColor="#ffe07a" stopOpacity="0.6" /><stop offset="1" stopColor="#ffcf4a" stopOpacity="0" /></radialGradient>
    </defs>
  );
});

function Handle({ x, w }: { x: number; w: number }) {
  return (
    <g>
      <rect x={x} y={-20} width={w} height={48} rx={9} fill="#02101c" opacity={0.38} />
      <rect x={x} y={-24} width={w} height={49.5} rx={9} fill="url(#nbp-lip)" />
      <rect x={x + 0.5} y={-24} width={w - 1} height={45.5} rx={9} fill="url(#nbp-handle)" stroke="#ffe2b0" strokeWidth={1} strokeOpacity={0.75} />
      <path d={`M${x + w / 2 - 12.5} -3.2h25M${x + w / 2 - 12.5} 2.8h25M${x + w / 2 - 12.5} 8.8h25`} stroke="#ffb566" strokeOpacity={0.8} strokeWidth={1.6} strokeLinecap="round" />
      <path d={`M${x + w / 2 - 12.5} -5.6h25M${x + w / 2 - 12.5} 0.4h25M${x + w / 2 - 12.5} 6.4h25`} stroke="#6b2604" strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

/**
 * The reveal's line in the same art, lying down in the box the page gives it (340 by 128 drawing units): each true spot in
 * green above the steel, each of your pins numbered below it, joined in orange (coral when it was not close).
 */
export function BallparkRevealLine({ rows, ends, trueLevels, pinLevels, x }: {
  rows: readonly { truth: number; you: number | null; close: boolean; bull: boolean }[];
  ends: readonly [string, string];
  trueLevels: readonly number[];
  pinLevels: readonly number[];
  x: (share: number) => number;
}) {
  const y = 58;
  return (
    <div className="nbp-reveal-line">
      <div className="nbp-steel" />
      <svg viewBox="0 0 340 128" aria-hidden="true">
        <defs><PinInks /></defs>
        {[0, 1].map((s) => (
          <g key={s}>
            <path d={`M${x(s)} ${y - 12}V${y + 12}`} stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
            <text x={s === 0 ? 4 : 336} y={92} textAnchor={s === 0 ? "start" : "end"} fontSize={17} fontWeight={800} fill="var(--jz-text)">{ends[s]}</text>
          </g>
        ))}
        {rows.map((r, i) => {
          // The true values arrive a moment after the reveal opens: nothing to draw until then.
          if (!Number.isFinite(r.truth)) return null;
          const tx = x(r.truth);
          const ty = y - 30 - trueLevels[i]! * 20;
          const px = r.you === null ? null : x(r.you);
          const py = y + 38 + pinLevels[i]! * 19;
          return (
            <g key={i} data-reveal-pair={i} data-close={r.close ? "" : undefined} data-bull={r.bull ? "" : undefined}>
              {px !== null ? <line x1={px} y1={py - 9} x2={tx} y2={y} stroke={r.close ? "#43cfe2" : "#ff8f6a"} strokeWidth={2.4} /> : null}
              <line x1={tx} y1={ty + 8} x2={tx} y2={y} stroke="#0db581" strokeWidth={2.4} />
              <circle cx={tx} cy={y} r={5} fill="url(#nbp-true)" stroke="#075a43" strokeWidth={0.8} />
              {r.bull ? <circle data-reveal-ring={i} cx={tx} cy={y} r={10} fill="none" stroke="#ff9d1c" strokeWidth={2.4} style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }} /> : null}
              <g data-reveal-true={i} data-from={px === null ? undefined : `${px - tx},${py - ty}`}>
                <circle cx={tx} cy={ty} r={9.6} fill="url(#nbp-true)" stroke="#a7f3d6" strokeWidth={1.2} />
                <text x={tx} y={ty + 4.6} textAnchor="middle" fontSize={13} fontWeight={800} fill="#04281e">{i + 1}</text>
              </g>
              {px !== null ? (
                <>
                  <circle cx={px} cy={py} r={9.6} fill="url(#nbp-badge)" stroke={r.close ? "url(#nbp-ring)" : "#ff8f6a"} strokeWidth={1.6} />
                  <text x={px} y={py + 4.6} textAnchor="middle" fontSize={13} fontWeight={800} fill="#fff">{i + 1}</text>
                </>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** The performance box: a gauge that slides out of the ruler; its cursor runs up the score and each part stops on a pin. */
export function BallparkBox() {
  const box = usePerformanceBox();
  const share = box.score.pending ? 0 : Math.max(0, Math.min(1, (box.score.shown ?? 0) / Math.max(1, box.score.max ?? 200)));
  return (
    <div className="nbb" data-still={box.still ? "" : undefined}>
      <div className="nbb-head">
        <b data-long={scoreLength(box.score)}>{box.score.text}</b>
        <span className="nbb-track"><i style={{ width: `${share * 100}%` }} /><em style={{ left: `${share * 100}%` }} /></span>
      </div>
      <div className="nbb-tube">
        <span className="nbb-scale" aria-hidden="true" />
        <ul data-count={box.parts.length}>
          {box.parts.map((part, i) => (
            <li key={part.name} style={{ "--i": i } as CSSProperties}><span>{part.name}</span><i /><b data-words={part.text.length > 3 ? "" : undefined}>{part.text}</b></li>
          ))}
        </ul>
        <p data-long={lineLength(box.line)}>{box.line}</p>
        <button type="button" onClick={box.button.onPress}>{box.button.label}</button>
      </div>
      <span className="nbb-foot" aria-hidden="true" />
    </div>
  );
}
