/**
 * Outpost's tray for the December 2026 look (outpostRev 2; signed: strategy/review-fix/outpost): the coins, the three towers
 * and Send early along the foot of the valley, and a held tower's two upgrades in a bubble over it. The stage
 * (outpost.tsx) owns every action; this only draws the buttons.
 */
import { useEffect, useRef } from "react";

import { OP_COSTS, OP_PATH_NAMES, OP_TOWER_NAMES } from "@/lib/arcade/outpost";
import { onOutpostPaint, TOWER_PAINT } from "@/lib/arcade/outpostPaint";
import { drawValleyTower } from "@/lib/arcade/outpostValley.renderer";
import { canvasRatio } from "@/lib/battery";

import "./outpostTray.css";

export interface TrayView {
  coins: number;
  canSend: boolean;
  over: boolean;
  tw: readonly number[];
  canUp: readonly boolean[];
}

function Coin({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      <circle cx="8" cy="8" r="7.4" fill="#A9650F" />
      <circle cx="8" cy="7.7" r="6.6" fill="#FFC93C" />
      <circle cx="8" cy="7.8" r="4.4" fill="#F0A21E" />
      <path d="M8 4.4L10.9 7.8L8 11.2L5.1 7.8Z" fill="#FFF0B0" />
    </svg>
  );
}

/** The picture's own units, and the px it takes on the page (outpostTray.css `.op-tray__pic`). */
const PIC = 58;
const PIC_CSS = 36;
/** A tower's own picture, painted once by the game's painter. */
function TowerPicture({ kind }: { kind: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const x = c?.getContext("2d");
    if (!c || !x) return;
    const k = Math.min(3, canvasRatio());
    c.width = c.height = Math.round(PIC_CSS * k);
    x.setTransform((k * PIC_CSS) / PIC, 0, 0, (k * PIC_CSS) / PIC, 0, 0);
    const paint = () => drawValleyTower(x, kind, PIC, PIC);
    paint();
    return onOutpostPaint((name) => {
      if (name === TOWER_PAINT[kind]![0]) paint();
    });
  }, [kind]);
  return <canvas ref={ref} className="op-tray__pic" aria-hidden="true" />;
}

const PATH_ART = [
  [
    <g key="arc" fill="none" stroke="#FFC52E" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"><path d="M4 21L13 9L20 19L27 7L36 15" /><g fill="#FFF3B0" stroke="none"><circle cx="4" cy="21" r="2.6" /><circle cx="13" cy="9" r="2.6" /><circle cx="20" cy="19" r="2.6" /><circle cx="27" cy="7" r="2.6" /><circle cx="36" cy="15" r="2.6" /></g></g>,
    <g key="lance"><path d="M20 3L30 8V19L20 26L10 19V8Z" fill="#56657C" stroke="#93A5BE" strokeWidth="1.4" /><path d="M5 22L29 9.5" stroke="#FFC52E" strokeWidth="3" strokeLinecap="round" /><path d="M36 6L26.4 7.2L30.6 14.4Z" fill="#FFE486" /></g>,
  ],
  [
    <g key="glacier" stroke="#E8FEFF" strokeWidth="1"><path d="M20 2L26 14L20 27L14 14Z" fill="#6FE6F8" /><path d="M10 9L14 18L10 27L6 18Z" fill="#3FBFE4" /><path d="M30 9L34 18L30 27L26 18Z" fill="#3FBFE4" /></g>,
    <g key="shatter" fill="#6FE6F8" stroke="#E8FEFF" strokeWidth="0.9"><path d="M20 12L18 2L24 9Z" /><path d="M24 13L35 7L28 16Z" /><path d="M24 17L34 25L22 21Z" /><path d="M18 18L14 28L13 18Z" /><path d="M15 14L4 11L16 9Z" /></g>,
  ],
  [
    <g key="cluster" stroke="#FFE3A0" strokeWidth="1.2"><circle cx="20" cy="9" r="6" fill="#FF8420" /><circle cx="11" cy="20" r="6" fill="#E8661A" /><circle cx="29" cy="20" r="6" fill="#E8661A" /></g>,
    <g key="skyburst"><path d="M20 27L15.6 21V11C15.6 7 20 3 20 3S24.4 7 24.4 11V21Z" fill="#FF8420" stroke="#FFE3A0" strokeWidth="1.2" /><path d="M15.6 17L10 25L15.6 23ZM24.4 17L30 25L24.4 23Z" fill="#FFC23A" /><path d="M8 5L12 9M32 5L28 9M4 13H9M36 13H31" stroke="#FFE486" strokeWidth="2" strokeLinecap="round" /></g>,
  ],
] as const;

export function OutpostTray({ info, pad, bubble, onBuild, onPath, onSend }: {
  info: TrayView;
  /** The chosen socket (−1 none). */
  pad: number;
  /** The held tower's bubble: where it points (px in the field), and the field's width. */
  bubble: { x: number; y: number; w: number } | null;
  onBuild: (kind: number) => void;
  onPath: (path: number) => void;
  onSend: () => void;
}) {
  const kind = bubble && pad >= 0 ? info.tw[pad] ?? -1 : -1;
  const open = pad >= 0 && (info.tw[pad] ?? 0) < 0;
  const W = 132, left = bubble ? Math.max(8, Math.min(bubble.w - W - 8, bubble.x - W / 2)) : 0;
  const under = bubble !== null && bubble.y < 138;
  // Keep the two signed 64 px targets centred on the tower. Reserve the
  // shared price on whichever side has room without moving either choice.
  const room = 62, priceLeft = bubble !== null && bubble.x > bubble.w / 2;
  const start = priceLeft ? left - room : left;
  return (
    <>
      {bubble && kind >= 0 ? (
        <div className="op-paths" data-under={under || undefined} style={{
          left: start, top: under ? bubble.y + 34 : bubble.y - 92, width: W + room,
          paddingLeft: priceLeft ? room : 0, paddingRight: priceLeft ? 0 : room, ["--tail" as string]: `${bubble.x - start}px`,
        }}>
          <span className="op-paths__price" aria-hidden="true" data-left={priceLeft || undefined}>
            <Coin size={14} />
            {OP_COSTS.path[kind]}
          </span>
          {[0, 1].map((p) => (
            <button
              key={p}
              type="button"
              data-outpost-card={`p${p}`}
              aria-label={`${OP_TOWER_NAMES[kind]} upgrade ${OP_PATH_NAMES[kind]![p]}, ${OP_COSTS.path[kind]} coins`}
              disabled={info.coins < OP_COSTS.path[kind]! || !info.canUp[pad]}
              onClick={() => onPath(p)}
            >
              <svg width="40" height="29" viewBox="0 0 40 29" aria-hidden="true">{PATH_ART[kind]![p]}</svg>
              <span>{OP_PATH_NAMES[kind]![p]}</span>
            </button>
          ))}
        </div>
      ) : null}
      <div className="op-tray" data-game-controls="build" data-over={info.over || undefined}>
        <span className="op-tray__coins" aria-label={`${info.coins} coins`}>
          <Coin size={16} />
          {info.coins}
        </span>
        {[0, 1, 2].map((k) => {
          const short = info.coins < OP_COSTS.tower[k]!;
          return (
            <button
              key={k}
              type="button"
              className="op-tray__tower"
              data-outpost-card={`t${k}`}
              data-kind={k}
              data-ready={(open && !short && !info.over) || undefined}
              data-short={short || undefined}
              aria-label={`${OP_TOWER_NAMES[k]}, ${OP_COSTS.tower[k]} coins`}
              disabled={!open || short || info.over}
              onClick={() => onBuild(k)}
            >
              <TowerPicture kind={k} />
              <span>
                <Coin size={13} />
                {OP_COSTS.tower[k]}
              </span>
            </button>
          );
        })}
        <button type="button" className="op-tray__send" data-outpost-send="" disabled={!info.canSend || info.over} onClick={onSend}>
          Send early
        </button>
      </div>
    </>
  );
}
