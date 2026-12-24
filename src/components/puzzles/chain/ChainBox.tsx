/** Don't Break the Chain's performance box (December 2026): a gold locket on a chain that swings open; each stone a part. */
import { useBoxCounting } from "@/components/puzzles/boxCounting";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

/** The stored parts in the signed picture's words, and its order. */
const PARTS: readonly (readonly [stored: string, shown: string])[] = [["Finish", "Chain"], ["Progress", "Links made"], ["Speed", "Speed"], ["Clean", "Accuracy"]];
const placeOf = (name: string) => { const at = PARTS.findIndex(([stored]) => stored === name); return at < 0 ? PARTS.length : at; };

/** A cut stone's eight facets, lightest first, and the dark table the figure sits on. */
const STONES = [
  { cut: ["#4dffe4", "#0a8d78", "#0b6f60", "#0a8d78"], table: "#0c4f57" },
  { cut: ["#6bcbff", "#1b55d8", "#12307e", "#1b55d8"], table: "#10287a" },
  { cut: ["#ff9a9a", "#d8123f", "#7d0626", "#d8123f"], table: "#4c0a35" },
] as const;
const ray = (turn: number, r: number) => `${(Math.sin((turn * Math.PI) / 4) * r).toFixed(2)} ${(-Math.cos((turn * Math.PI) / 4) * r).toFixed(2)}`;

export function CutStone({ kind, size }: { kind: number; size: number }) {
  const stone = STONES[kind % STONES.length]!;
  return (
    <svg className="chain-stone" width={size} height={size} viewBox="-32 -32 64 64" aria-hidden="true">
      <circle r="31.500" fill="#2b1208" />
      <circle r="30.500" fill="url(#chain-box-rim)" />
      {Array.from({ length: 8 }, (_, k) => <path key={k} d={`M${ray(k - 0.5, 27.5)}L${ray(k + 0.5, 27.5)}L${ray(k + 0.5, 15)}L${ray(k - 0.5, 15)}Z`} fill={stone.cut[(k * 5 + kind) % 4 === 0 || k === 0 ? 0 : (k % 3) + 1]} />)}
      <ellipse rx="22" ry="19" fill={stone.table} fillOpacity="0.86" />
      <ellipse cx="-6" cy="-12" rx="9" ry="3.600" fill="#fff" fillOpacity="0.22" transform="rotate(-6)" />
    </svg>
  );
}

const RUN = Array.from({ length: 13 }, (_, i) => i);
const BEADS = Array.from({ length: 60 }, (_, i) => i);
const PETALS = Array.from({ length: 12 }, (_, i) => i);

export function ChainBox() {
  const box = usePerformanceBox();
  const counting = useBoxCounting(box);
  const parts = [...box.parts].sort((a, b) => placeOf(a.name) - placeOf(b.name)).slice(0, 3);
  return (
    <div className="chain-box" data-still={box.still ? "" : undefined} data-counting={counting ? "" : undefined} data-parts={parts.length}>
      <svg className="chain-box-gold" viewBox="0 0 303 303" width="303" height="303" aria-hidden="true">
        <defs>
          <linearGradient id="chain-box-rim" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#fff6cf" /><stop offset="0.45" stopColor="#e69a34" /><stop offset="1" stopColor="#ffe27a" /></linearGradient>
          <linearGradient id="chain-box-case" x1="0.3" x2="0.6" y1="0" y2="1"><stop stopColor="#fbeaae" /><stop offset="0.32" stopColor="#c9893a" /><stop offset="0.55" stopColor="#fbe59a" /><stop offset="0.8" stopColor="#d58c46" /><stop offset="1" stopColor="#a9541f" /></linearGradient>
          <linearGradient id="chain-box-dial" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#136557" /><stop offset="0.5" stopColor="#052e38" /><stop offset="1" stopColor="#04111f" /></linearGradient>
        </defs>
        {[1, -1].map((side) => (
          <g key={side} className="chain-box-run" transform={`translate(151.500 -8) scale(${side} 1)`}>
            {RUN.map((i) => {
              const t = i / 12;
              return <ellipse key={i} cx={13 + 117 * t} cy={-2 - 104 * t} rx={i === 12 ? 12 : i % 2 ? 9.5 : 11} ry={i === 12 ? 9 : i % 2 ? 4 : 6.5} transform={`rotate(-42 ${13 + 117 * t} ${-2 - 104 * t})`} fill="none" stroke="#5b3410" strokeWidth="5" />;
            })}
            {RUN.map((i) => {
              const t = i / 12;
              return <ellipse key={i} cx={13 + 117 * t} cy={-2 - 104 * t} rx={i === 12 ? 12 : i % 2 ? 9.5 : 11} ry={i === 12 ? 9 : i % 2 ? 4 : 6.5} transform={`rotate(-42 ${13 + 117 * t} ${-2 - 104 * t})`} fill="none" stroke="#f3dc98" strokeWidth="3" />;
            })}
          </g>
        ))}
        <path d="M139 6V-8a12.500 14.500 0 0 1 25 0V6" fill="none" stroke="#f9eab0" strokeWidth="6.500" />
        <circle cx="151.500" cy="154" r="151" fill="#7a3a12" />
        <circle cx="151.500" cy="151.500" r="151" fill="url(#chain-box-case)" />
        {BEADS.map((i) => <circle key={i} cx={151.5 + Math.sin((i * Math.PI) / 30) * 146} cy={151.5 - Math.cos((i * Math.PI) / 30) * 146} r="1.900" fill="#fff6cf" />)}
        <circle cx="151.500" cy="151.500" r="141.500" fill="#5a2a0e" />
        <circle cx="151.500" cy="151.500" r="139" fill="url(#chain-box-dial)" />
        <circle cx="151.500" cy="151.500" r="135.500" fill="none" stroke="#e8b65c" strokeWidth="1.600" />
      </svg>
      <div className="chain-box-inside">
        <strong className="chain-box-score" data-words={box.score.shown === null ? "" : undefined}>{box.score.text}</strong>
        {parts.map((part, i) => (
          <div key={part.name} className="chain-box-part" data-at={i}>
            <CutStone kind={i} size={64} />
            <b data-words={part.value === null ? "" : undefined}>{part.text}</b>
            <span>{PARTS[placeOf(part.name)]?.[1] ?? part.name}</span>
          </div>
        ))}
        {box.line ? <p className="chain-box-line">{box.line}</p> : null}
        <button type="button" className="chain-box-button" onClick={box.button.onPress}>{box.button.label}</button>
      </div>
      <div className="chain-box-lid" aria-hidden="true">
        <svg viewBox="0 0 303 303" width="303" height="303">
          <circle cx="151.500" cy="151.500" r="139" fill="url(#chain-box-dial)" />
          <circle cx="151.500" cy="151.500" r="135.500" fill="none" stroke="#e8b65c" strokeWidth="1.600" />
          <g transform="translate(151.500 151.500)">
            {PETALS.map((i) => <path key={i} d="M0-54C-34-84-24-118 0-122C24-118 34-84 0-54Z" transform={`rotate(${i * 30 - 13})`} fill="none" stroke="#f9e6a0" strokeWidth="1.900" />)}
            {PETALS.map((i) => { const a = ((i * 30 - 13) * Math.PI) / 180; return <g key={i} transform={`translate(${Math.sin(a) * 108} ${-Math.cos(a) * 108}) scale(0.54)`}><CutStoneFace kind={i} /></g>; })}
            <g transform="scale(1.930)"><CutStoneFace kind={0} /></g>
          </g>
        </svg>
      </div>
    </div>
  );
}

function CutStoneFace({ kind }: { kind: number }) {
  return <g transform="translate(-32 -32)"><CutStone kind={kind} size={64} /></g>;
}
