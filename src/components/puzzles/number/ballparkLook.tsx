/**
 * Ballpark's signed look (December 2026; docs/build-dec-2026/puzzle-finals.md "numline"): a brushed-steel ruler standing
 * on a deep teal room, an orange handle, and numbered blue pins. Drawing only: numlineRuler.tsx keeps the markers, the
 * encoding (a share of the line, bottom to top) and every hold.
 */
import type { CSSProperties } from "react";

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

const INK = "#1b3347";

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
}

/** The scale's lines and numbers on the steel. */
function Scale({ layout, ticks, minor, ends }: { layout: BallparkLayout; ticks: readonly { share: number; label: string }[]; minor: number; ends: (share: number) => string }) {
  const { left, width, one, zero, top, height } = layout;
  const cx = left + width / 2;
  const y = (s: number) => zero - s * (zero - one);
  const line = (key: string, s: number, half: number, minorLine: boolean) => (
    <g key={key} {...(minorLine ? { "data-numline-minor": "" } : {})}>
      <path d={`M${cx - half} ${y(s) + 1.8}H${cx + half}`} stroke="#fff" strokeOpacity={0.75} strokeWidth={2} strokeLinecap="round" />
      <path d={`M${cx - half} ${y(s)}H${cx + half}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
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
      <text x={cx} y={(top + one) / 2 + 6} textAnchor="middle" fontSize={25} fontWeight={800} fill="#13202c">{ends(1)}</text>
      <text x={cx} y={(top + height + zero) / 2 + 10} textAnchor="middle" fontSize={25} fontWeight={800} fill="#13202c">{ends(0)}</text>
    </>
  );
}

/** The pins' own inks, for the play screen's drawing and the reveal's. */
function PinInks() {
  return (
    <>
        <radialGradient id="nbp-badge" cx="0.36" cy="0.26" r="0.85"><stop offset="0" stopColor="#4cc7dc" /><stop offset="0.45" stopColor="#0f7f9c" /><stop offset="1" stopColor="#06425c" /></radialGradient>
        <radialGradient id="nbp-true" cx="0.35" cy="0.26" r="0.9"><stop offset="0" stopColor="#5af0b4" /><stop offset="0.45" stopColor="#0db581" /><stop offset="1" stopColor="#04674d" /></radialGradient>
        <linearGradient id="nbp-ring" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9f3f7" /><stop offset="0.5" stopColor="#5c8798" /><stop offset="1" stopColor="#c4eef2" /></linearGradient>
    </>
  );
}

/** Push the badges apart so two never overlap; each keeps its own line to its pin. */
type Spread = (ys: readonly number[], lo: number, hi: number, gap: number) => number[];

const DUR = 0.2;
/** When pin `i` starts to fire, as a share of the win. */
const fire = (i: number) => 0.04 + 0.1 * i;

function Rays({ x, y, r, n, opacity }: { x: number; y: number; r: number; n: number; opacity: number }) {
  return (
    <path
      d={Array.from({ length: n }, (_, k) => {
        const a = (k * 2 * Math.PI) / n + 0.3;
        const len = r * (0.55 + 0.45 * (((k * 7) % 5) / 4));
        return `M${(x + Math.cos(a) * 14).toFixed(1)} ${(y + Math.sin(a) * 14).toFixed(1)}L${(x + Math.cos(a) * len).toFixed(1)} ${(y + Math.sin(a) * len).toFixed(1)}`;
      }).join("")}
      stroke="#fff2b0" strokeWidth={1.1} opacity={opacity}
    />
  );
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
  const gold = win ? Math.max(0, Math.min(1, (p - 0.095) / 0.525)) : 0;
  const goldY = zero - gold * (zero - one);
  const burst = win ? Math.sin(Math.PI * Math.max(0, Math.min(1, (p - 0.6) / 0.28))) : 0;
  const slip = lost ? span(p, 0, 0.3) : 0;
  return (
    <>
      {gold > 0 ? <div className="nbp-aura" style={{ left, width: layout.width, top: goldY, height: zero - goldY }} /> : null}
      <div className="nbp-steel" style={{ left, width: layout.width, top, height: layout.height }}>
        {gold > 0 ? <div className="nbp-gold" style={{ top: goldY - top, bottom: layout.height - (zero - top) }} /> : null}
      </div>
      {win ? <div className="nbp-lit" style={{ opacity: span(p, 0.1, 0.6) }} /> : null}
      <svg className="nl-layer nbp-svg" viewBox={`0 0 ${width} ${height}`} data-ruler="" style={{ left: 0, top: 0, width, height }} aria-hidden="true">
        <defs>
          <PinInks />
          <radialGradient id="nbp-pin" cx="0.35" cy="0.26" r="0.85"><stop offset="0" stopColor="#5fd6e6" /><stop offset="0.4" stopColor="#0f86a2" /><stop offset="1" stopColor="#04354d" /></radialGradient>
          <radialGradient id="nbp-ball" cx="0.36" cy="0.24" r="0.85"><stop offset="0" stopColor="#ffc27a" /><stop offset="0.45" stopColor="#ff7a1e" /><stop offset="1" stopColor="#cf3f06" /></radialGradient>
          <linearGradient id="nbp-ring-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3b2" /><stop offset="0.5" stopColor="#c78e34" /><stop offset="1" stopColor="#ffe9a0" /></linearGradient>
          <linearGradient id="nbp-handle" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stopColor="#ffb254" /><stop offset="0.36" stopColor="#ff9a38" /><stop offset="0.4" stopColor="#ff6d14" /><stop offset="0.7" stopColor="#ff7d22" /><stop offset="1" stopColor="#ffa648" /></linearGradient>
          <radialGradient id="nbp-flare"><stop offset="0" stopColor="#ffe98a" stopOpacity="0.85" /><stop offset="1" stopColor="#ffcf4a" stopOpacity="0" /></radialGradient>
        </defs>
        {gold > 0 ? (
          <g>
            <path d={`M${left + 5} ${goldY}V${zero}M${right - 5} ${goldY}V${zero}`} stroke="#fffbe0" strokeWidth={2} />
            {gold < 1 || burst > 0 ? (
              <>
                <ellipse cx={cx} cy={goldY} rx={layout.width * 0.78} ry={26} fill="url(#nbp-flare)" opacity={gold < 1 ? 0.8 : burst} />
                <path d={`M${left - 14} ${goldY}H${right + 14}`} stroke="#fff6c0" strokeWidth={2.4} opacity={gold < 1 ? 0.9 : burst} />
                <Rays x={cx} y={goldY} r={gold < 1 ? 74 : 60 + 60 * burst} n={gold < 1 ? 12 : 22} opacity={gold < 1 ? 0.7 : burst} />
              </>
            ) : null}
          </g>
        ) : null}
        <Scale layout={layout} ticks={ticks} minor={minor} ends={ends} />
        {pins.map((pin, i) => {
          const py = y(pin.you);
          const by = badges[i]!;
          const t = win ? Math.max(0, Math.min(1, (p - fire(i)) / DUR)) : 1;
          const shot = win ? Math.sin(Math.PI * t) : 0;
          const open = win ? span(p, fire(i), fire(i) + DUR) : opened;
          const bx = badgeX + (cx - 38 - badgeX) * shot;
          const ty = pin.truth === null ? py : y(pin.truth);
          const tx = cx + (seatX - cx) * open;
          const atY = py + (ty - py) * open;
          const seen = pin.truth !== null && open > 0.02;
          return (
            <g key={i} className={clock || opened > 0 ? undefined : "nbp-in"} data-numline-placed={i}>
              {shot > 0.05 ? <path d={`M${badgeX - 16} ${by}H${bx - 20}`} stroke="#ffe682" strokeWidth={8} strokeLinecap="butt" opacity={0.85 * shot} /> : null}
              {shot > 0.05 ? <path d={`M${badgeX - 8} ${by - 8}H${bx - 18}M${badgeX - 4} ${by + 8}H${bx - 18}`} stroke="#fff3b4" strokeWidth={2} opacity={0.8 * shot} /> : null}
              <path d={`M${bx + 18} ${by}${Math.abs(by - py) > 1 ? `L${left + 22} ${py}` : ""}H${cx}`} fill="none" stroke="#0a4b63" strokeWidth={4.4} />
              <path d={`M${bx + 18} ${by - 0.6}${Math.abs(by - py) > 1 ? `L${left + 22} ${py - 0.6}` : ""}H${cx}`} fill="none" stroke="#43cfe2" strokeWidth={2} />
              {seen ? (
                <g data-ruler-gap={i}>
                  <path d={`M${cx} ${py}L${tx} ${atY}`} stroke={win ? "#c4691a" : "#ef8a18"} strokeWidth={win && t >= 1 ? 1.6 : 3} />
                  {shot > 0.05 ? <circle cx={tx} cy={atY} r={34} fill="url(#nbp-flare)" opacity={shot} /> : null}
                  {shot > 0.2 ? <Rays x={tx} y={atY} r={52} n={12} opacity={0.75 * shot} /> : null}
                  {win ? null : <circle className="nbp-halo" cx={tx} cy={atY} r={15.5} fill="none" stroke="#ff9d1c" strokeWidth={3.4} opacity={open} />}
                  <circle cx={tx} cy={atY} r={(win ? 11.5 : 8.5) * (1 + 0.45 * shot)} fill="url(#nbp-true)" stroke="#0a7a5c" strokeWidth={0.8} />
                </g>
              ) : null}
              <circle cx={cx} cy={py} r={win ? 10 : 11} fill="url(#nbp-pin)" stroke={win && t > 0 ? "#c98b32" : "#bfe3ea"} strokeWidth={1.3} />
              <circle cx={bx} cy={by} r={22 * (1 + 0.13 * shot)} fill="url(#nbp-badge)" stroke={win ? "url(#nbp-ring-gold)" : "url(#nbp-ring)"} strokeWidth={2.4} />
              <text x={bx} y={by + 7.6} textAnchor="middle" fontSize={21.5} fontWeight={800} fill="#fff">{i + 1}</text>
              {seen && pin.error !== null && open > 0.6 ? (
                <text x={Math.min(width - 3, right + 13)} y={atY + 6} data-ruler-off={i} fontSize={width - right < 74 ? 16.5 : 18.5} fontWeight={700} fill={pin.close ? "#7cf5e0" : "#ffae7e"} opacity={span(open, 0.6, 1)}>
                  {`${(pin.error * 100).toFixed(1)}%`}
                </text>
              ) : null}
            </g>
          );
        })}
        {/* Easy's numbers go on last, edged in steel, so a pin at a line never strikes its number out. */}
        {labels ? Array.from({ length: Math.max(0, minor - 1) }, (_, i) => (i + 1) / minor).map((s) => (
          <text key={`l${s}`} data-numline-mark-label="" x={left + 21} y={y(s) + 7.4} textAnchor="middle" fontSize={labels(s).length > 3 ? 14 : 21} fontWeight={700} fill={INK} stroke={y(s) > goldY && win ? "#ffd873" : "#cbd7de"} strokeWidth={5} strokeLinejoin="round" paintOrder="stroke">{labels(s)}</text>
        )) : null}
        {marker !== null && !win ? (
          <g data-numline-marker="" data-ruler-handle="">
            {lost ? (
              <g opacity={slip}>
                <path d={`M12 ${y(marker)}H${cx - 18}`} stroke="#ff9b4c" strokeWidth={2} className="nbp-halo" />
                <circle cx={cx} cy={y(marker)} r={16.5} fill="none" stroke="#e8935a" strokeWidth={2} />
              </g>
            ) : null}
            {slip < 1 ? (
              <g transform={`translate(${(slip * 150).toFixed(1)} ${(y(marker) + slip * slip * 90).toFixed(1)}) rotate(${(slip * 14).toFixed(1)})`} opacity={1 - slip}>
                <path d={`M-20 0H${right}`} stroke="#c84708" strokeWidth={6} />
                <path d={`M-20 -1.2H${right}`} stroke="#ff8b36" strokeWidth={3} />
                <circle cx={cx} cy={0} r={18.3} fill="url(#nbp-ball)" stroke="#a9cbd4" strokeWidth={2.6} />
                <Handle x={Math.min(width - 14, right + 61) - layout.width * 0.43} w={layout.width * 0.43} />
              </g>
            ) : null}
          </g>
        ) : null}
        {burst > 0 ? <path d={[left + 5, right - 5, cx - 54, cx + 52].map((x, k) => { const at = k < 2 ? goldY : goldY - 22; const r = 14; return `M${x - r} ${at}H${x + r}M${x} ${at - r}V${at + r}`; }).join("")} stroke="#fffce6" strokeWidth={2} opacity={burst} /> : null}
      </svg>
      {lost ? <div className="nbp-cool" style={{ left, width: layout.width, top, height: layout.height, backgroundPosition: `0 ${(110 - 130 * Math.min(1, p / 0.85)).toFixed(1)}%`, opacity: 0.35 + 0.65 * (1 - span(p, 0.55, 1)) }} /> : null}
    </>
  );
}

function Handle({ x, w }: { x: number; w: number }) {
  return (
    <g>
      <rect x={x} y={-22} width={w} height={48} rx={9} fill="#02101c" opacity={0.4} />
      <rect x={x} y={-24.5} width={w} height={49} rx={9} fill="#c23f05" />
      <rect x={x} y={-24.5} width={w} height={45.5} rx={9} fill="url(#nbp-handle)" stroke="#ffd9a0" strokeWidth={1} strokeOpacity={0.7} />
      <path d={`M${x + w / 2 - 12.5} -7.5h25M${x + w / 2 - 12.5} -1.5h25M${x + w / 2 - 12.5} 4.5h25`} stroke="#6b2f10" strokeWidth={2.5} strokeLinecap="round" />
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
