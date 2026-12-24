/** Round Trip's map pieces (the signed look, Dec 2026): the market towns, their badges, the leg signs. Display only. */

const ROOF = { red: "#c8401f", rust: "#df6a35", navy: "#33587f", teal: "#3a7f82" } as const; /* design-lint-ignore: game art */
type Roof = keyof typeof ROOF;
type Tower = "church" | "mill" | null;

interface Look {
  back: Roof;
  main: Roof;
  front: Roof;
  tower: Tower;
  /** The front house stands to the left. */
  left?: boolean;
}
/** Start keeps the church; the others take a look each in turn. */
const LOOKS: readonly Look[] = [
  { back: "red", main: "navy", front: "red", tower: "church" },
  { back: "navy", main: "red", front: "navy", tower: "mill", left: true },
  { back: "rust", main: "navy", front: "red", tower: null },
  { back: "red", main: "red", front: "red", tower: "church", left: true },
  { back: "teal", main: "navy", front: "red", tower: null },
  { back: "red", main: "red", front: "red", tower: "mill", left: true },
  { back: "rust", main: "red", front: "rust", tower: null, left: true },
  { back: "navy", main: "navy", front: "red", tower: "church" },
];

function House({ x, y, w, h, roof }: { x: number; y: number; w: number; h: number; roof: Roof }) {
  const eave = h * 0.52;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-w * 0.44} 0V${-eave}H${w * 0.12}V0Z`} fill="#f3e3c4" />
      <path d={`M${w * 0.12} 0V${-eave}H${w * 0.44}V0Z`} fill="#c7a27a" />
      <path d={`M${-w * 0.02} 0V${-eave * 0.62}H${w * 0.2}V0Z`} fill="#3a2430" />
      <rect x={-w * 0.34} y={-eave * 0.78} width={w * 0.15} height={eave * 0.4} fill="#2f5f86" />
      <path d={`M${-w * 0.52} ${-eave}L${-w * 0.28} ${-h}H${w * 0.36}L${w * 0.54} ${-eave}Z`} fill={ROOF[roof]} stroke="#f4dfb4" strokeWidth={0.7} strokeLinejoin="round" />
      <path d={`M${w * 0.1} ${-eave}L${w * 0.2} ${-h}H${w * 0.36}L${w * 0.54} ${-eave}Z`} fill="rgb(60 16 20 / 0.24)" />
    </g>
  );
}

const Bush = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <>
    <circle cx={x} cy={y} r={r} fill="#2c6d3c" />
    <circle cx={x - r * 0.25} cy={y - r * 0.3} r={r * 0.55} fill="#4f9450" />
  </>
);

/** One market town at a point: a sand green with its houses, a church or a mill. `k`: 1 on a phone's board. */
export function MarketTown({ x, y, k, index, dim }: { x: number; y: number; k: number; index: number; dim?: boolean }) {
  const look = LOOKS[index % LOOKS.length]!;
  const front = look.left ? -11 : 10.5;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})`} opacity={dim ? 0.72 : undefined}>
      <ellipse cx={1.8} cy={2.6} rx={24} ry={16.5} fill="rgb(40 60 30 / 0.4)" />
      <ellipse cx={0} cy={0} rx={23} ry={15.8} fill="#dcc092" stroke="#f5e8c6" strokeWidth={1.4} />
      <path d="M8 5L24 6.5L16 10Z" fill="rgb(110 78 44 / 0.35)" />
      <Bush x={18.4} y={-7} r={4.6} />
      {look.tower === "church" ? (
        <g transform="translate(6.4 -4)">
          <path d="M-4.6 0V-16H1.4V0Z" fill="#f3e3c4" />
          <path d="M1.4 0V-16H4.8V0Z" fill="#c7a27a" />
          <path d="M-5.8 -16L0 -29L6 -16Z" fill={ROOF[look.main]} stroke="#f4dfb4" strokeWidth={0.7} strokeLinejoin="round" />
          <circle cx={0} cy={-30} r={1.2} fill="#28384e" />
          <circle cx={-0.6} cy={-11.6} r={2.3} fill="#fff6dc" stroke="#6b4a30" strokeWidth={0.8} />
        </g>
      ) : (
        <House x={5.6} y={-4.2} w={17} h={15.5} roof={look.main} />
      )}
      <House x={-8.4} y={-3.4} w={13} h={12.5} roof={look.back} />
      {look.tower === "mill" ? <path d="M0.5 -24L12.5 -11.5M12.5 -24L0.5 -11.5" stroke="#fff3d6" strokeWidth={1.9} strokeLinecap="round" /> : null}
      <House x={front} y={7} w={13.5} h={12} roof={look.front} />
      <Bush x={look.left ? -20 : -15.6} y={look.left ? 2 : 1.5} r={look.left ? 3.4 : 5.6} />
    </g>
  );
}

/** Where a town's badge stands under its middle (px at scale 1). */
export const BADGE_DROP = 9.5;

export function TownBadge({ x, y, k, text }: { x: number; y: number; k: number; text: string }) {
  return (
    <g data-rt-badge="" transform={`translate(${x.toFixed(1)} ${(y + BADGE_DROP * k).toFixed(1)}) scale(${k})`}>
      <circle cx={0.6} cy={1.4} r={10.6} fill="rgb(50 24 10 / 0.35)" />
      <circle cx={0} cy={0} r={9.4} fill="#8b3419" stroke="#fff2d2" strokeWidth={1.9} />
      <text x={0} y={4.1} textAnchor="middle" fontSize={12} fontWeight={800} fill="#fff8ea">
        {text}
      </text>
    </g>
  );
}

/** A leg's cost on its cream sign. */
export function LegSign({ x, y, text }: { x: number; y: number; text: string }) {
  const w = Math.max(27, 13 + text.length * 7.4);
  return (
    <g data-rt-leg-sign="" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <rect x={-w / 2} y={-9} width={w} height={18} rx={2.6} fill="#fdf6df" stroke="#9a5a36" strokeWidth={1} />
      <text x={0} y={4.2} textAnchor="middle" fontSize={12} fontWeight={800} fill="#14213a">
        {text}
      </text>
    </g>
  );
}

/** The pen: a red compass star, on a needle from the loop's open end. */
export function PenStar({ x, y }: { x: number; y: number }) {
  return <path transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} d="M0 -8.4L1.5 -1.5L7.4 0L1.5 1.5L0 8.4L-1.5 1.5L-7.4 0L-1.5 -1.5Z" fill="#a3301a" stroke="#7e2412" strokeWidth={0.6} />;
}
