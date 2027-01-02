/**
 * High Rise's performance box (December 2026): the site's own crane sign, yellow and black, which swings in along its jib and
 * stops. The mast's windows light with the count, one a floor (skylineRev 16 has no top floor: all 40 are lit from there on).
 * Its plate says what a floor is worth (skylineRev 15) or counts the level floors (skylineRev 16, two parts). The same sign for a win and a loss; every figure is the
 * stored one (`usePerformanceBox`): the server records each placed floor in blocks.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { SKY15 } from "@/lib/arcade/skyline";

import { digitsOf, FitText, twoRows, useArrival } from "./boxKit";

const YELLOW = "#ffc21f";
const INK = "#121722";
const LIT = "#fff27a";

/** Five by seven dots a figure, one row a number (bit 4 is the left dot). */
const DOTS: Readonly<Record<string, readonly number[]>> = {
  "0": [14, 17, 17, 17, 17, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 2, 4, 8, 31],
  "3": [14, 17, 1, 14, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [14, 16, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 1, 14],
};
const STRIPES = Array.from({ length: 13 }, (_, i) => 7 + i * 24);

function Rail({ y }: { y: number }) {
  return (
    <g>
      <rect x="0" y={y} width="321" height="17" fill={INK} />
      {STRIPES.map((x) => (
        <path key={x} d={`M${x} ${y + 14}h12.5l8-11h-12.5z`} fill={YELLOW} />
      ))}
      {[14, 306].map((x) => (
        <g key={x}>
          <circle cx={x} cy={y + 8} r="4.6" fill="#d9d4c6" stroke={INK} strokeWidth="1" />
          <circle cx={x} cy={y + 8} r="3" fill="#3a3f4c" />
          <path d={`M${x - 2} ${y + 10}l4-4`} stroke="#d9d4c6" strokeWidth="1.2" />
        </g>
      ))}
    </g>
  );
}

/** The whole tower: every floor of a run (skylineRev 15). */
const TOWER_FLOORS = SKY15.floors;

export function SkylineBox() {
  const box = usePerformanceBox();
  const ref = useArrival<HTMLDivElement>(box.still, [{ transform: "translateX(-112vw)" }, { transform: "translateX(10px)", offset: 0.8, easing: "ease-out" }, { transform: "none" }], { duration: 760, easing: "cubic-bezier(.16,.8,.3,1)" });
  const digits = digitsOf(box.score.text);
  const cells = digits ? digits.padStart(3, "0").split("") : [" ", " ", " "];
  const part = box.parts[0];
  const floors = box.count("blocks");
  // The stored line counts the floors, which the sign has already; the signed base says how it ended. Any other line is said as it is.
  const thrown = part?.name === "Height";
  const level = box.count("perfects");
  const how = thrown ? (box.outcome.result === "win" ? "Standing tall" : box.outcome.cause === "lives" ? "Third floor missed" : "Time ran out") : box.outcome.result === "win" ? (floors !== null && floors < TOWER_FLOORS ? "Standing tall" : "Tower complete") : box.outcome.cause === "lives" ? "Last floor fell" : "Time ran out";
  const lines = twoRows(/^\d+ of \d+ floors$/i.test(box.line) ? how : box.line, 20);
  return (
    <div ref={ref} data-box="skyline" style={{ position: "relative", width: "min(321px, 82.3vw, 45.2dvh)", top: "min(8px, 1dvh)", aspectRatio: "321 / 342" }}>
      <svg viewBox="0 0 321 342" width="100%" height="100%" style={{ display: "block", overflow: "visible", filter: "drop-shadow(0 5px 7px rgba(6,4,20,.55))" }}>
        <defs>
          <filter id="skb-soft" x="-.2" y="-.3" width="1.4" height="1.6">
            <feGaussianBlur stdDeviation="3.6" />
          </filter>
          <filter id="skb-grain" x="0" y="0" width="1" height="1">
            <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" />
            <feColorMatrix values="0 0 0 0 .1  0 0 0 0 .07  0 0 0 0 0  0 0 0 1.3 -.56" />
            <feComposite operator="in" in2="SourceGraphic" />
          </filter>
        </defs>
        <g stroke={INK} strokeWidth="6.5">
          <path d="M191 14L33 82M191 34L42 82" />
        </g>
        <g stroke={YELLOW} strokeWidth="3">
          <path d="M191 14L33 82M191 34L42 82" />
        </g>
        <rect x="189" y="0" width="103" height="80" fill={INK} />
        <rect x="197" y="5" width="87.5" height="75" fill={YELLOW} />
        <path d="M202 10l77 26M279 10l-77 26M202 36l77 27M279 36l-77 27M202 63l50 17M279 63l-50 17" stroke={INK} strokeWidth="4" fill="none" />
        <rect x="10" y="94" width="301.5" height="70" fill={YELLOW} />
        <rect x="10" y="94" width="301.5" height="70" filter="url(#skb-grain)" opacity=".18" />
        <rect x="10" y="95" width="301.5" height="5" fill="#241500" opacity=".5" filter="url(#skb-soft)" />
        <path d="M23 98.500h160l4 4v53l-4 4H23l-4-4v-53z" fill="#101826" />
        {cells.map((c, i) => (
          <g key={i}>
            {Array.from({ length: 35 }, (_, n) => {
              const on = ((DOTS[c]?.[Math.floor(n / 5)] ?? 0) >> (4 - (n % 5))) & 1;
              return <circle key={n} cx={38.2 + i * 49 + (n % 5) * 8.05} cy={105.500 + Math.floor(n / 5) * 8.05} r="3.5" fill={on ? LIT : "#3b3a38"} />;
            })}
          </g>
        ))}
        {digits === null && box.score.text ? <FitText x={103} y={134} size={16} max={150} style={{ fill: LIT, fontWeight: 800 }}>{box.score.text}</FitText> : null}
        {part ? (
          <>
            <FitText x={249} y={118} size={15} max={112} style={{ fill: INK, fontWeight: 800 }}>{thrown ? "Floors" : part.name}</FitText>
            <text x="249" y="151.5" textAnchor="middle" style={{ fontFamily: "Archivo, system-ui, sans-serif", fontWeight: 800, fontSize: 30, fill: INK, fontVariantNumeric: "tabular-nums" }}>{floors ?? ""}</text>
          </>
        ) : null}
        <rect x="46.5" y="178" width="5.5" height="28" fill={INK} />
        <rect x="134" y="178" width="5.5" height="28" fill={INK} />
        <path d="M36 208h114l9 9v44l-9 9H36l-9-9v-44z" fill="#060414" opacity=".6" filter="url(#skb-soft)" />
        <path d="M34 202.500h118l9 9v47l-9 9H34l-9-9v-47z" fill={INK} />
        <path d="M36 206.500h114l7 7v43l-7 7H36l-7-7v-43z" fill={YELLOW} />
        <FitText x={93} y={227} size={15} max={116} style={{ fill: INK, fontWeight: 800 }}>{thrown ? "Level floors" : "Per floor"}</FitText>
        <text x="93" y="254" textAnchor="middle" style={{ fontFamily: "Archivo, system-ui, sans-serif", fontWeight: 800, fontSize: 25, fill: INK }}>{thrown ? (level ?? "") : `× ${SKY15.points}`}</text>
        <rect x="189" y="178" width="103" height="118" fill={INK} />
        <rect x="197" y="179.5" width="6" height="115" fill={YELLOW} />
        <rect x="278.500" y="179.5" width="6" height="115" fill={YELLOW} />
        {Array.from({ length: SKY15.floors }, (_, n) => (
          <rect key={n} x={207.5 + (n % 4) * 17.1} y={285 - Math.floor(n / 4) * 11} width="13" height="8" fill={floors !== null && n < floors ? "#fff9a0" : "#4a443c"} />
        ))}
        <path d="M36 206.500h114l7 7v43l-7 7H36l-7-7v-43z" filter="url(#skb-grain)" opacity=".18" />
        <rect x="4" y="172" width="313" height="13" fill="#060414" opacity=".62" filter="url(#skb-soft)" />
        <Rail y={78.5} />
        <Rail y={162.5} />
        <rect x="187" y="286" width="107" height="9" fill="#060414" opacity=".6" filter="url(#skb-soft)" />
        <rect x="19" y="294.5" width="288.500" height="42" fill={INK} />
        <rect x="19" y="335.5" width="288.500" height="6" fill={YELLOW} />
        {lines.map((row, i) => (
          <FitText key={i} x={98.5} y={320.5 + (i - (lines.length - 1) / 2) * 16} size={lines.length > 1 ? 13.5 : 15} max={150} style={{ fill: "#fff6e2", fontWeight: 800 }}>{row}</FitText>
        ))}
      </svg>
      <button
        type="button"
        onClick={box.button.onPress}
        style={{ position: "absolute", left: "55.8%", top: "86%", width: "38%", height: "13%", minHeight: 44, border: 0, padding: 0, background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        <span style={{ display: "flex", width: "100%", height: 32, alignItems: "center", justifyContent: "center", background: "#ffd226", color: "#2a1a10", fontFamily: "Archivo, system-ui, sans-serif", fontWeight: 800, fontSize: 18 }}>{box.button.label}</span>
      </button>
    </div>
  );
}
export { SkylineBox as Box };
