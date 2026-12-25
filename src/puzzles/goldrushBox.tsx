/**
 * Gold Rush's performance box (the signed December 2026 pictures): a brass mine cart rolled up on its two wheels and
 * heaped with one of each find; the score on its plate, the result line under it, the button between the wheels. The gems
 * carry no figures: banked value and trips stand on their own tags. Every figure comes from
 * `usePerformanceBox()`.
 */
import { useEffect, useRef } from "react";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { findArt, GEM_LIGHT } from "@/lib/arcade/goldrushArt.renderer";
import { BOX_TOP, FitText, settle, useAssembly } from "./retroBoxKit";

const GEM = { w: 74, h: 66 };
const CUT = [[1, 30], [21, 3], [53, 3], [73, 30], [70, 62], [64, 65], [10, 65], [4, 62]] as const;
const HEAP = [{ x: 8, y: 31 }, { x: 87, y: 0 }, { x: 167, y: 15 }, { x: 246, y: 34 }] as const;
const PLATE = "polygon(12px 0, calc(100% - 12px) 0, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 12px), 0 12px)";

/** A great cut stone of one find's own crystal. */
function Gem({ tier }: { tier: number }) {
  const node = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = node.current?.getContext("2d");
    const art = findArt(tier, 2);
    if (!c || !art) return;
    const k = 2;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, GEM.w, GEM.h);
    const path = () => {
      c.beginPath();
      CUT.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
    };
    c.save();
    path();
    c.clip();
    c.imageSmoothingEnabled = false;
    // The heart of the stone, the ground it stood in cut away.
    const from = [[0.12, 0.1], [0.14, 0.12], [0.16, 0.1], [0.16, 0.06]][tier]!;
    c.fillStyle = "#14101F";
    c.fillRect(0, 0, GEM.w, GEM.h);
    c.drawImage(art, art.width * from[0]!, art.height * from[1]!, art.width * 0.72, art.height * 0.72, 0, 0, GEM.w, GEM.h);
    const g = c.createLinearGradient(0, 0, GEM.w * 0.3, GEM.h);
    g.addColorStop(0, "rgba(255,255,255,0.28)");
    g.addColorStop(0.4, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(16,6,28,0.72)");
    c.fillStyle = g;
    c.fillRect(0, 0, GEM.w, GEM.h);
    // Three broad facets reflect the mine lamp above the rail.
    for (const [x, y, w, h, alpha] of [[1, 30, 21, 3, 0.26], [21, 3, 53, 3, 0.36], [53, 3, 73, 30, 0.15]] as const) {
      c.fillStyle = `rgba(255,255,255,${alpha})`;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(w, h);
      c.lineTo(37, 36);
      c.fill();
    }
    c.restore();
    path();
    c.strokeStyle = GEM_LIGHT[tier]!;
    c.lineWidth = 1.8;
    c.stroke();
    c.fillStyle = "#FFFFFF";
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 1.6 : 7;
      c.lineTo(24 + Math.cos((i * Math.PI) / 4) * r, 14 + Math.sin((i * Math.PI) / 4) * r);
    }
    c.fill();
  }, [tier]);
  return <canvas ref={node} width={GEM.w * 2} height={GEM.h * 2} style={{ display: "block", width: GEM.w, height: GEM.h, filter: "drop-shadow(0 3px 4px rgba(6,2,16,0.6))" }} />;
}

/** The cart itself: brass sheet between two gold rails, screwed down, on two wheels. */
const CART = (
  <svg aria-hidden="true" width={330} height={300} viewBox="0 0 330 300" style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: "drop-shadow(0 6px 10px rgba(4,1,12,0.65))" }}>
    <defs>
      <linearGradient id="gr-cart-sheet" x1="0" x2="1" y1="0" y2="0.18">
        <stop offset="0" stopColor="#B9773E" />
        <stop offset="0.24" stopColor="#CB8C52" />
        <stop offset="0.5" stopColor="#4A3A48" />
        <stop offset="0.76" stopColor="#CB8C52" />
        <stop offset="1" stopColor="#B06C36" />
      </linearGradient>
      <linearGradient id="gr-cart-rail" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#E2A844" />
        <stop offset="0.3" stopColor="#8E5622" />
        <stop offset="0.72" stopColor="#FFF0A0" />
        <stop offset="1" stopColor="#C98A32" />
      </linearGradient>
    </defs>
    {[72, 258].map((x) => (
      <g key={x}>
        <circle cx={x} cy={265} r={31} fill="#14101F" />
        <circle cx={x} cy={265} r={26} fill="none" stroke="#D987B8" strokeWidth={7} />
        <circle cx={x} cy={265} r={15} fill="#8A5A34" />
        <circle cx={x} cy={265} r={4} fill="#5C5870" stroke="#14101F" strokeWidth={1.5} />
      </g>
    ))}
    <path d="M0 72H330L285 255H46Z" fill="url(#gr-cart-sheet)" stroke="#FFB24A" strokeWidth={2} />
    <path d="M60 98h5M92 104h4M136 100h6M178 110h5M212 97h4M240 106h6M108 92h4M196 92h5M60 250h4M118 251h5M180 249h6M240 251h4" stroke="#F2C890" strokeOpacity={0.45} />
    <path d="M13 117L50 248" stroke="#14101F" strokeOpacity={0.45} strokeWidth={13} strokeLinecap="round" />
    <path d="M317 117L280 248" stroke="#14101F" strokeOpacity={0.45} strokeWidth={13} strokeLinecap="round" />
    <path d="M13 117L50 248L50.1 248" stroke="url(#gr-cart-rail)" strokeWidth={9.5} strokeLinecap="round" fill="none" />
    <path d="M317 117L280 248L279.9 248" stroke="url(#gr-cart-rail)" strokeWidth={9.5} strokeLinecap="round" fill="none" />
    {([[16, 126], [32, 182], [48, 238], [314, 126], [298, 182], [282, 238]] as const).map(([x, y]) => (
      <g key={`${x}.${y}`}>
        <circle cx={x} cy={y} r={4.6} fill="#77728C" stroke="#14101F" strokeWidth={1.6} />
        <path d={`M${x - 2.4} ${y + 1}l4.8-2`} stroke="#14101F" strokeWidth={1.2} />
      </g>
    ))}
  </svg>
);

export function GoldrushBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  const step = useAssembly(8, still, 130);
  return (
    <div data-goldrush-box="" style={{ position: "relative", top: BOX_TOP, width: 330, height: 300, fontFamily: "var(--jz-font)", color: "#FFE2B0", ...settle(step >= 1, still, "translateX(-60px) rotate(-5deg)", 380) }}>
      {CART}
      {HEAP.map((at, i) => (
        <div key={i} aria-hidden="true" style={{ position: "absolute", left: at.x, top: at.y, ...settle(step >= 2 + i, still, "translateY(-70px) rotate(12deg)", 280) }}>
          <Gem tier={i} />
        </div>
      ))}
      <div style={{ position: "absolute", ...(parts.length > 1 ? { left: 36, top: 98, width: 258 } : { left: 86, top: 88, width: 158 }), display: "flex", justifyContent: "center", gap: 8, ...settle(step >= 6, still, "translateY(-12px)") }}>
        {parts.map((part) => (
          <div key={part.name} style={{ ...(parts.length > 1 ? { flex: "1 1 0", minWidth: 0, padding: "3px 5px" } : { minWidth: 96, maxWidth: 158, padding: "4px 12px" }), textAlign: "center", background: "#14101F", border: "2px solid #FFCE54", borderRadius: 5, color: "#FFCE54", fontWeight: 800, lineHeight: 1.15, textTransform: "uppercase", fontVariantNumeric: "tabular-nums" }}>
            <FitText px={16}>
              {part.name} {part.text}
            </FitText>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 52, top: 128, width: 226, height: 78, clipPath: PLATE, background: "linear-gradient(180deg, #B4793A, #F2D488)" }}>
        <div style={{ position: "absolute", inset: 4, clipPath: PLATE, background: "#22141F", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 10px" }}>
          <div aria-label={score.text} style={{ width: 196, textAlign: "center", fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
            <FitText px={score.pending ? 22 : 58} style={{ backgroundImage: "linear-gradient(180deg, #FFFBE4 12%, #FFD98A 45%, #FFA62E 90%)", backgroundClip: "text", WebkitBackgroundClip: "text", color: "transparent" }}>
              {score.text}
            </FitText>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 63, top: 210, width: 204, minHeight: 32, background: "#130E22", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontWeight: 800, lineHeight: 1.1, textTransform: "uppercase", ...settle(step >= 7, still, "translateY(10px)") }}>
        <div style={{ width: 192 }}>
          <FitText px={15} style={{ transform: "scaleX(0.91)", letterSpacing: "0.04em" }}>{line}</FitText>
        </div>
      </div>
      <button
        type="button"
        onClick={button.onPress}
        style={{ position: "absolute", left: 87, top: 252, width: 156, height: 44, padding: 5, border: 0, borderRadius: 9, background: "#14101F", color: "#1C1018", fontWeight: 800, fontSize: 16, textTransform: "uppercase", ...settle(step >= 8, still, "translateY(18px)") }}
      >
        <span style={{ display: "grid", placeItems: "center", width: "100%", height: "100%", borderRadius: 5, background: "linear-gradient(180deg, #F09A48, #D26A1E)", boxShadow: "inset 0 1.5px 0 #FFC27A, inset 0 -1.5px 0 #A84C10" }}>{button.label}</span>
      </button>
    </div>
  );
}
