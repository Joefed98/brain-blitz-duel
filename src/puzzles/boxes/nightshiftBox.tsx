/**
 * Night Shift's performance box (December 2026): the vault's own steel door, which slides in on its two bolts. Its dial turns
 * with the count, a bar drops in its slot for every bar of gold, and its lamps are green for a heist and red for a night in
 * the cells. The same door for both; every figure is the stored one (`usePerformanceBox`). The stored "Gold and escapes"
 * is shown as the signed door shows it, in its two halves: ten a bar and twenty an escape, as the rules score them.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { digitsOf, FitText, useArrival } from "./boxKit";

const NIGHT = "#0c1328";
const EDGE = "#12253f";
const GOLD = "#ffcd4b";
const PALE = "#dde8fb";
const CX = 101.3;
const CY = 131.5;
const FONT = "Archivo, system-ui, sans-serif";
const TICKS = Array.from({ length: 63 }, (_, i) => {
  const a = Math.PI + (i / 63) * Math.PI * 2;
  const big = i % 7 === 0;
  const at = (r: number) => `${(CX + Math.sin(a) * r).toFixed(2)} ${(CY - Math.cos(a) * r).toFixed(2)}`;
  return { d: `M${at(big ? 70 : 73)}L${at(78)}`, big };
});

/** The stored core points in halves: every escape is a bar and a way out (30), a bar in hand is 10 more. */
export function nightshiftHalves(core: number): { bars: number; gold: number; escapes: number } {
  const out = Math.floor(core / 30);
  const bars = Math.min(3, out + (core % 30 >= 10 ? 1 : 0));
  return { bars, gold: bars * 10, escapes: out * 20 };
}

export function NightshiftBox() {
  const box = usePerformanceBox();
  const ref = useArrival<HTMLDivElement>(box.still, [{ transform: "translateX(112vw)" }, { transform: "translateX(-7px)", offset: 0.78, easing: "ease-out" }, { transform: "none" }], { duration: 780, easing: "cubic-bezier(.2,.75,.3,1)" });
  const digits = digitsOf(box.score.text);
  const core = box.parts.find((p) => p.name === "Gold and escapes");
  const halves = core?.shown != null ? nightshiftHalves(core.shown) : null;
  const plates: { name: string; text: string }[] = [];
  for (const part of box.parts) {
    if (part === core) {
      plates.push({ name: "Gold", text: halves ? String(halves.gold) : part.text }, { name: "Escapes", text: halves ? String(halves.escapes) : "" });
    } else plates.push({ name: part.name === "Unseen" && (part.value ?? 0) >= 50 ? "Unseen + perfect" : part.name, text: part.text });
  }
  const lamp = box.outcome.result === "win" ? "#7df2ab" : "#ff453c";
  const words = box.outcome.result === "win" ? "#c4fae6" : "#ffb9ad";
  // The stored line is a count ("3 of 3 bars, 3 of 3 escapes"); the signed door says what it came to. Any other line is said as it is.
  const said = box.outcome.result === "win" ? "All three bars secured" : box.outcome.cause === "beam" ? "Caught in the beam" : "Time ran out";
  const line = /^\d+ of \d+ /.test(box.line) ? said : box.line;
  const turn = digits ? (Math.min(200, Number(digits)) / 200) * 270 - 135 : -135;
  return (
    <div ref={ref} data-box="nightshift" style={{ position: "relative", width: "min(331px, 89vw)", aspectRatio: "331 / 338" }}>
      <svg viewBox="10 9 331 338" width="100%" height="100%" style={{ display: "block", overflow: "visible", filter: "drop-shadow(0 6px 8px rgba(2,6,20,.6))" }}>
        <defs>
          <linearGradient id="nsb-steel" x1="0" y1="0" x2="0.25" y2="1">
            <stop offset="0" stopColor="#6f747e" />
            <stop offset="0.22" stopColor="#8d99aa" />
            <stop offset="0.45" stopColor="#7c8899" />
            <stop offset="0.72" stopColor="#97a7bb" />
            <stop offset="1" stopColor="#8296ad" />
          </linearGradient>
          <linearGradient id="nsb-bolt" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#66758c" />
            <stop offset="0.38" stopColor="#e2eaf5" />
            <stop offset="0.62" stopColor="#b8c5d6" />
            <stop offset="1" stopColor="#4c5a70" />
          </linearGradient>
          <pattern id="nsb-brush" width="90" height="13" patternUnits="userSpaceOnUse">
            <path d="M0 1.500h52M20 4.500h70M0 7.500h34M48 7.500h42M8 10.500h60" stroke="#ffffff" strokeOpacity="0.13" strokeWidth="1" />
            <path d="M0 3h70M30 6h60M0 9h40M52 12h38" stroke="#1c2738" strokeOpacity="0.16" strokeWidth="1" />
          </pattern>
        </defs>
        <path d="M59 9H310L333 32V280L311 305H60L36 276V41z" fill={EDGE} />
        {["url(#nsb-steel)", "url(#nsb-brush)"].map((fill) => (
          <path key={fill} d="M59 25H312L327 40V274L311 298H62L43 272V41z" fill={fill} stroke={fill.includes("steel") ? "#b4c1d2" : "none"} strokeWidth="1" />
        ))}
        {[33, 232].map((y) => (
          <g key={y}>
            <rect x="326" y={y - 1.5} width="14.5" height="43" fill="#0c1728" />
            <rect x="326" y={y} width="13.5" height="40" fill="url(#nsb-bolt)" />
            <path d={`M326 ${y + 5.5}h13.500M326 ${y + 34.5}h13.5`} stroke="#1b2a42" strokeWidth="1.5" />
          </g>
        ))}
        {[68, 132].map((x) => (
          <g key={x}>
            <circle cx={x} cy="42" r="20" fill={lamp} opacity="0.16" />
            <circle cx={x} cy="42" r="12" fill="#26343f" />
            <circle cx={x} cy="42" r="9.5" fill={lamp} />
          </g>
        ))}
        <circle cx={CX} cy={CY} r="91" fill="#0b1424" />
        <circle cx={CX} cy={CY} r="86.5" fill={NIGHT} stroke="#d3deed" strokeWidth="4" />
        <circle cx={CX} cy={CY} r="82.5" fill="none" stroke="#6579a0" strokeWidth="3.5" />
        {TICKS.map(({ d, big }) => (
          <path key={d} d={d} stroke={big ? "#fff3d6" : "#93a0b4"} strokeWidth={big ? 2.2 : 1.1} />
        ))}
        <circle cx={CX} cy={CY} r="63.5" fill="none" stroke="#8a9ab2" strokeWidth="3" />
        <circle cx={CX} cy={CY} r="60" fill="none" stroke="#3a475d" strokeWidth="3" />
        <path d="M0 -52V-77" transform={`translate(${CX} ${CY}) rotate(${turn})`} stroke={GOLD} strokeWidth="4.5" />
        <text x={CX} y="112" textAnchor="middle" style={{ fontFamily: FONT, fontWeight: 700, fontSize: 13, letterSpacing: "0.06em", fill: "#a9b8da" }}>VAULT</text>
        {digits ? (
          <text x={CX} y="158" textAnchor="middle" style={{ fontFamily: FONT, fontWeight: 800, fontSize: 50, fill: "#fff6dc", fontVariantNumeric: "tabular-nums" }}>{digits}</text>
        ) : (
          <FitText x={CX} y={145} size={17} max={108} style={{ fill: "#fff6dc", fontWeight: 800 }}>{box.score.text}</FitText>
        )}
        {[0, 1, 2, 3].map((i) => {
          const y = 34 + i * 45;
          const plate = plates[i];
          return (
            <g key={i}>
              <rect x="192" y={y} width="122" height="42.5" rx="4" fill={NIGHT} />
              {plate ? (
                <>
                  <path d={`M197 ${y + 40.3}h112`} stroke="#8c9bb6" strokeWidth="1.8" />
                  <FitText x={253} y={y + 14.5} size={13} max={114} style={{ fill: PALE }}>{plate.name}</FitText>
                  <FitText x={253} y={y + 35} size={18.5} max={112} style={{ fill: GOLD, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{plate.text}</FitText>
                </>
              ) : (
                <path d={`M210 ${y + 12}h86M210 ${y + 17}h86M210 ${y + 22}h86M210 ${y + 27}h86M210 ${y + 32}h86`} stroke="#3c4a66" strokeWidth="1.6" />
              )}
            </g>
          );
        })}
        <rect x="65" y="222" width="256.5" height="31" rx="4" fill={NIGHT} />
        {[0, 1, 2].map((i) => {
          const x = 78 + i * 81;
          return (
            <g key={i}>
              <rect x={x - 1} y="228" width="70.5" height="19.5" fill="#1a2742" />
              {halves && i < halves.bars ? (
                <g>
                  <path d={`M${x + 1} 242.500H${x + 67.5}L${x + 68.5} 247.500H${x}z`} fill="#b9761b" />
                  <path d={`M${x + 8} 227H${x + 60.5}L${x + 68.5} 242.500H${x}z`} fill="#ffcf5c" />
                  <path d={`M${x + 8} 227H${x + 60.5}L${x + 62} 230H${x + 6.5}z`} fill="#fff0c4" />
                </g>
              ) : null}
            </g>
          );
        })}
        <path d="M72 257H315L321.5 264V283L315 289H72L66 283V264z" fill="#101d35" stroke="#2f4463" strokeWidth="1" />
        <FitText x={193.5} y={278.5} size={15.5} max={236} style={{ fill: words }}>{line}</FitText>
        {[124, 243].map((x) => (
          <path key={x} d={`M${x} 318V297q0-4 4-4h12q4 0 4 4V318z`} fill={EDGE} />
        ))}
      </svg>
      <button
        type="button"
        onClick={box.button.onPress}
        style={{ position: "absolute", left: "27.5%", top: "87%", width: "50%", height: "14%", minHeight: 46, border: 0, padding: 0, background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        <span style={{ position: "relative", display: "flex", width: "100%", height: 38, alignItems: "center", justifyContent: "center", borderRadius: 9, background: "linear-gradient(135deg, #d6e6f7, #bdd2ea)", boxShadow: "0 0 0 1px #17304f, 1px 4px 0 #17304f", color: "#0f1b30", fontFamily: FONT, fontWeight: 800, fontSize: 18.5 }}>
          <span aria-hidden="true" style={{ position: "absolute", left: 12, right: 12, top: 4, height: 2, background: "#fffbe6" }} />
          {box.button.label}
        </span>
      </button>
    </div>
  );
}
export { NightshiftBox as Box };
