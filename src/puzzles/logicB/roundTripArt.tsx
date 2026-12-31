/** Round Trip's map pieces (the signed look, Dec 2026): the market towns, their badges, the leg signs. Display only. */

/** The map art fits a 376 px board. On narrower boards the buildings shrink but labels stay legible. */
export const mapArtScale = (width: number) => Math.max(0.4, Math.min(1, width / 376));

/** The roofs, town by town in turn, as the picture gives them out: red, blue, orange, plum, teal. */
const ROOFS = ["#ae4025", "#426583", "#d56b37", "#69454e", "#45776e"] as const; /* design-lint-ignore: game art */
const NAVY = "#3e5a71"; /* design-lint-ignore: game art */
const RED = "#a93e21"; /* design-lint-ignore: game art */
const FLAME = "#cb5229"; /* design-lint-ignore: game art */
const LINE = "#7c4326"; /* design-lint-ignore: game art */
const LIT = "#fbe6b4"; /* design-lint-ignore: game art */

/** A house by its walls' left foot: `w` wide, `h` to the eaves, a roof `rise` high over it. */
function House({ x, y, w, h, rise, roof }: { x: number; y: number; w: number; h: number; rise: number; roof: string }) {
  const eave = `M${-1.2} ${-h}L${w * 0.3} ${-h - rise}H${w * 0.74}L${w + 1.8} ${-h}Z`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={-h} width={w} height={h} fill="#f6ecc9" stroke={LINE} strokeWidth={0.8} />
      <path d={`M${w * 0.68} ${-h}H${w}V0H${w * 0.68}Z`} fill="#b29a74" />
      <rect x={w * 0.05} y={-h * 0.78} width={2.1} height={2.9} fill="#1f4f74" />
      <rect x={w * 0.36} y={-h * 0.6} width={3.4} height={h * 0.6} fill="#3d2630" />
      <path d={eave} fill={roof} stroke={LINE} strokeWidth={0.9} strokeLinejoin="round" />
      <path d={`M${-0.9} ${-h - 0.4}L${w * 0.31} ${-h - rise + 0.5}H${w * 0.73}`} fill="none" stroke={LIT} strokeWidth={0.9} strokeLinejoin="round" />
    </g>
  );
}

const Bush = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <>
    <circle cx={x + 1.6} cy={y + 1.3} r={r} fill="rgb(56 74 34 / 0.36)" />
    <circle cx={x} cy={y} r={r} fill="url(#rt-bush)" />
    <ellipse cx={x - r * 0.28} cy={y - r * 0.46} rx={r * 0.36} ry={r * 0.22} fill="rgb(196 212 122 / 0.5)" />
  </>
);

/** The bushes' light, once a map. */
export const TownDefs = () => (
  <linearGradient id="rt-bush" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stopColor="#6b9e46" />
    <stop offset="0.25" stopColor="#4d8a44" />
    <stop offset="0.55" stopColor="#347440" />
    <stop offset="1" stopColor="#205438" />
  </linearGradient>
);

/**
 * One market town at a point: a sand green with its houses, a church every third town and a mill every fourth, as the
 * picture gives them out (Start keeps its church). `k`: 1 on a phone's board.
 */
export function MarketTown({ x, y, k, index, dim }: { x: number; y: number; k: number; index: number; dim?: boolean }) {
  const odd = index % 2 === 1;
  const back = ROOFS[index % ROOFS.length]!;
  const main = odd ? RED : NAVY;
  const front = odd ? <House x={-17.5} y={8.3} w={13.4} h={6.8} rise={6} roof={back} /> : <House x={3.2} y={7.1} w={13.4} h={7.4} rise={6} roof={FLAME} />;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})`} opacity={dim ? 0.72 : undefined}>
      <ellipse cx={1.2} cy={5.4} rx={23.8} ry={13.2} fill="rgb(56 74 34 / 0.4)" />
      <ellipse cx={0} cy={3.4} rx={23} ry={12.6} fill="#dec490" stroke="#fbeecb" strokeWidth={1.3} />
      {odd ? <Bush x={-17.6} y={3} r={4.6} /> : null}
      <path d="M-2 -1.6H15.6L6 3.2Z" fill="rgb(84 58 30 / 0.5)" />
      <path d={odd ? "M-13 8.4L2.4 5.2L7 9.8L-7 12.6Z" : "M7 7L20 4.6L25 8.6L13 11.4Z"} fill="rgb(84 58 30 / 0.36)" />
      <House x={-13.4} y={-0.4} w={13.2} h={9.2} rise={6.6} roof={back} />
      <Bush x={17.8} y={-5.4} r={5} />
      {index % 3 === 0 ? (
        <g>
          <rect x={1.3} y={-18.8} width={10} height={15.8} fill="#f6ecc9" stroke={LINE} strokeWidth={0.8} />
          <path d="M7.6 -18.8H11.3V-3H7.6Z" fill="#b29a74" />
          <rect x={4.2} y={-7.2} width={3.4} height={4.2} fill="#3d2630" />
          <path d="M0.2 -18.8Q3 -24 4.4 -30.2L8.6 -29.4Q11.4 -25 12.9 -18.8Z" fill={main} stroke={LINE} strokeWidth={0.9} strokeLinejoin="round" />
          <path d="M0.8 -19.4Q3.4 -24.4 4.8 -29.8" fill="none" stroke={LIT} strokeWidth={0.9} />
          <circle cx={5} cy={-31.2} r={1.5} fill="#16203a" stroke="#c9cede" strokeWidth={0.5} />
          <circle cx={5} cy={-14.6} r={2.2} fill="#fffaf0" stroke="#8a5a3c" strokeWidth={0.9} />
        </g>
      ) : (
        <House x={-1.8} y={-1.6} w={16} h={10} rise={6.8} roof={main} />
      )}
      {index % 4 === 1 ? (
        <g fill="none" strokeLinecap="round">
          <path d="M0 -22.6L12.4 -10.4M12.4 -22.4L0.4 -11" stroke="#8a4a2c" strokeWidth={2.8} />
          <path d="M0 -22.6L12.4 -10.4M12.4 -22.4L0.4 -11" stroke="#fffaf0" strokeWidth={1.7} />
        </g>
      ) : null}
      {front}
      {odd ? null : <Bush x={-16} y={2} r={6} />}
    </g>
  );
}

type Point = { x: number; y: number };
export interface SignSpot extends Point {
  width: number;
  text: string;
  post?: Point;
}

interface RiverMarks {
  toll: Point | null;
  boat: Point | null;
}

export interface MapSigns extends RiverMarks {
  prices: SignSpot[];
}

/**
 * Lay out the fixed markers before the leg prices. Reserve even unvisited
 * towns so adding a stop never moves an earlier price. Work in board px,
 * once per route change. The finish uses these same positions.
 */
export function signSpots(
  towns: readonly Point[],
  order: readonly number[],
  prices: readonly string[],
  w: number,
  h: number,
  river: RiverMarks,
): MapSigns {
  if (w <= 0 || h <= 0 || (!river.toll && !prices.length)) return { ...river, prices: [] };
  const k = mapArtScale(w);
  const badges = k > 0.6 ? towns.map(({ x, y }) => ({ x, y: y + BADGE_DROP * k })) : [];
  const taken: (Point & { rx: number; ry: number })[] = [];
  const place = (mx: number, my: number, rx: number, ry: number, dx = 0, dy = 0): Point & { post?: Point } => {
    const fits = (x: number, y: number) => {
      if (x < rx + 2 || x > w - rx - 2 || y < ry + 2 || y > h - ry - 2) return false;
      if (taken.some((t) => Math.abs(t.x - x) < rx + t.rx + 2 && Math.abs(t.y - y) < ry + t.ry + 2)) return false;
      return !badges.some((b) => {
        const gapX = Math.max(0, Math.abs(b.x - x) - rx);
        const gapY = Math.max(0, Math.abs(b.y - y) - ry);
        // Allow for a two-digit badge and its cream rim.
        return gapX * gapX + gapY * gapY < 13 * 13;
      });
    };
    const reserve = (x: number, y: number) => {
      taken.push({ x, y, rx, ry });
      return { x, y };
    };
    if (fits(mx, my)) return reserve(mx, my);
    // Slide along the road first. Keep the price near the middle of its own leg.
    const length = Math.hypot(dx, dy);
    const ux = length ? dx / length : 0;
    const uy = length ? dy / length : 0;
    for (let d = 2; d <= Math.min(48, length * 0.36); d += 2) {
      if (fits(mx - ux * d, my - uy * d)) return reserve(mx - ux * d, my - uy * d);
      if (fits(mx + ux * d, my + uy * d)) return reserve(mx + ux * d, my + uy * d);
    }
    // A short leg can have no room at all. Put the sign beside it on a post.
    // A fixed river marker just needs the nearest clear patch of bank.
    const angle = Math.atan2(ux, -uy);
    for (let radius = length ? 18 : 2; radius <= 90; radius += 4) {
      for (let step = 0; step < 24; step++) {
        const a = angle + step * Math.PI / 12;
        const x = mx + Math.cos(a) * radius;
        const y = my + Math.sin(a) * radius;
        if (fits(x, y)) {
          const at = reserve(x, y);
          return length ? { ...at, post: { x: mx, y: my } } : at;
        }
      }
    }
    return reserve(mx, my);
  };
  const toll = river.toll && place(river.toll.x, river.toll.y, 25 * k, 10 * k);
  const boat = river.boat && place(river.boat.x, river.boat.y, 11.6 * k, 8 * k);
  const signs = prices.map((text, i) => {
    const a = towns[order[i]!]!;
    const b = towns[order[(i + 1) % order.length]!]!;
    const width = Math.max(27, 13 + text.length * 7.4);
    const at = place((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.8 * k, width / 2, 9, b.x - a.x, b.y - a.y);
    return { ...at, text, width };
  });
  return { toll, boat, prices: signs };
}

/** Where a town's badge stands under its middle (px at scale 1). */
export const BADGE_DROP = 9.5;

export const badgeRadius = (text: string) => text.length > 1 ? 11.5 : 10;
export const MAP_LABEL_PX = 13;

export function TownBadge({ x, y, k, text }: { x: number; y: number; k: number; text: string }) {
  const radius = badgeRadius(text);
  return (
    <g data-rt-badge="" transform={`translate(${x.toFixed(1)} ${(y + BADGE_DROP * k).toFixed(1)})`}>
      <circle cx={0.6} cy={1.4} r={radius + 1.2} fill="rgb(50 24 10 / 0.35)" />
      <circle cx={0} cy={0} r={radius} fill="#8b3419" stroke="#fff2d2" strokeWidth={1.9} />
      <text x={0} y={4.5} textAnchor="middle" fontSize={MAP_LABEL_PX} fontWeight={800} fill="#fff8ea">
        {text}
      </text>
    </g>
  );
}

/** A leg's cost on its cream sign. */
export function LegSign({ x, y, text, width: w }: SignSpot) {
  return (
    <g data-rt-leg-sign="" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <rect x={-w / 2} y={-9} width={w} height={18} rx={2.6} fill="#fdf6df" stroke="#9a5a36" strokeWidth={1} />
      <text x={0} y={4.5} textAnchor="middle" fontSize={MAP_LABEL_PX} fontWeight={800} fill="#14213a">
        {text}
      </text>
    </g>
  );
}

/** The pen: a red compass star, on a needle from the loop's open end. */
export function PenStar({ x, y }: { x: number; y: number }) {
  return <path transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} d="M0 -8.4L1.5 -1.5L7.4 0L1.5 1.5L0 8.4L-1.5 1.5L-7.4 0L-1.5 -1.5Z" fill="#a3301a" stroke="#7e2412" strokeWidth={0.6} />;
}
