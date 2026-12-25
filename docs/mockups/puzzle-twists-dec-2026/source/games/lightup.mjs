// Lamplighter · corner lamps on marked brackets: a corner lamp lights two neighbouring directions,
// tap to turn it. Light and clashes are computed from the lamps drawn, so every frame is consistent.
// Colours from src/polish-logic/lightup-redesign.css.
import { btn, T } from "../kit.mjs";

const COLS = 9, ROWS = 10, Z = 36, O = 8;
const WALLS = [[1, 1, null], [2, 1, 1], [6, 0, null], [6, 1, 0], [0, 4, null], [2, 4, 1], [8, 4, 2], [8, 5, null], [4, 7, 1], [5, 7, null], [1, 8, 0], [7, 8, null], [3, 2, null], [6, 6, 1], [2, 6, null], [4, 9, null]];
const FIXTURES = [[4, 4], [5, 2]];
const wall = new Map(WALLS.map(([x, y, n]) => [`${x},${y}`, n]));
const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const ARROW = { ul: "↖", ur: "↗", dl: "↙", dr: "↘" };

/** lamps: [{x,y,face?}] face = "ul"|"ur"|"dl"|"dr" for a corner lamp, none for a full lamp.
 *  The corner lamp's hood is a wall on its two dark sides: light arriving there stops. Light arriving
 *  on a side it lights, or reaching a full lamp, is a clash (lamps never light each other). */
const OPP = { u: "d", d: "u", l: "r", r: "l" };
function light(lamps) {
  const lit = new Set(), clash = new Set();
  const at = new Map(lamps.map((l) => [`${l.x},${l.y}`, l]));
  for (const l of lamps) {
    lit.add(`${l.x},${l.y}`);
    const ds = l.face ? [...l.face] : Object.keys(DIRS);
    for (const dn of ds) {
      const [dx, dy] = DIRS[dn];
      let x = l.x + dx, y = l.y + dy;
      while (x >= 0 && y >= 0 && x < COLS && y < ROWS && !wall.has(`${x},${y}`)) {
        const o = at.get(`${x},${y}`);
        if (o) { const side = OPP[dn]; if (!o.face || o.face.includes(side)) { clash.add(`${x},${y}`); clash.add(`${l.x},${l.y}`); } break; }
        lit.add(`${x},${y}`);
        x += dx; y += dy;
      }
    }
  }
  return { lit, clash };
}
export { light, FULL_FOR_CHECK };
const OPEN = COLS * ROWS - WALLS.length;

function board({ lamps, dots = [], hint = null }) {
  const { lit, clash } = light(lamps);
  let s = `<svg viewBox="0 0 ${COLS * Z + 2 * O} ${ROWS * Z + 2 * O}"><defs><radialGradient id="bulb" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffbea"/><stop offset=".5" stop-color="#f5b82e"/><stop offset="1" stop-color="#c68412"/></radialGradient><radialGradient id="pool"><stop offset="0" stop-color="#ffe496"/><stop offset="1" stop-color="#e8a034"/></radialGradient></defs>`;
  s += `<rect width="${COLS * Z + 2 * O}" height="${ROWS * Z + 2 * O}" rx="10" fill="#1e1a14"/>`;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const X = O + x * Z, Y = O + y * Z, key = `${x},${y}`;
    if (wall.has(key)) continue;
    s += `<rect x="${X + 1}" y="${Y + 1}" width="${Z - 2}" height="${Z - 2}" rx="3" fill="${lit.has(key) ? "#e8a034" : "#0c0d0f"}" stroke="${lit.has(key) ? "#b07626" : "#3a3e45"}"/>`;
  }
  for (const [fx, fy] of FIXTURES) {
    const X = O + fx * Z, Y = O + fy * Z;
    s += `<path d="M${X + 5} ${Y + 13}V${Y + 5}H${X + 13}M${X + Z - 13} ${Y + Z - 5}H${X + Z - 5}V${Y + Z - 13}" fill="none" stroke="#cfd6e4" stroke-width="2.6"/><path d="M${X + Z - 13} ${Y + 5}H${X + Z - 5}V${Y + 13}M${X + 5} ${Y + Z - 13}V${Y + Z - 5}H${X + 13}" fill="none" stroke="#cfd6e4" stroke-width="2.6" opacity=".5"/>`;
  }
  for (const [x, y, n] of WALLS) {
    const X = O + x * Z, Y = O + y * Z;
    s += `<rect x="${X + 2}" y="${Y + 4}" width="${Z - 2}" height="${Z - 2}" rx="3" fill="#07090c" opacity=".7"/><rect x="${X}" y="${Y}" width="${Z - 1}" height="${Z - 1}" rx="3" fill="#24272d"/><rect x="${X}" y="${Y}" width="${Z - 1}" height="${Z - 8}" rx="3" fill="#33373f"/><path d="M${X + 1} ${Y + Z - 9}V${Y + 1}H${X + Z - 2}" stroke="#ffffff40" fill="none"/>`;
    if (n !== null) s += `<text x="${X + Z / 2}" y="${Y + Z / 2 + 4}" text-anchor="middle" font-size="17" font-weight="900" fill="#fff">${n}</text>`;
  }
  for (const [x, y] of dots) s += `<circle cx="${O + x * Z + Z / 2}" cy="${O + y * Z + Z / 2}" r="4" fill="#7d838c"/>`;
  for (const l of lamps) {
    const X = O + l.x * Z + Z / 2, Y = O + l.y * Z + Z / 2, bad = clash.has(`${l.x},${l.y}`);
    s += `<circle cx="${X}" cy="${Y}" r="15" fill="url(#pool)" opacity=".55"/><circle cx="${X}" cy="${Y}" r="10" fill="${bad ? "#e5302a" : "url(#bulb)"}"/>`;
    if (l.face) {
      // the corner lamp's hood: a dark quarter-shade on the two sides it does not light
      const [a, b] = l.face;
      const hx = b === "l" ? X + 12 : X - 12, hy = a === "u" ? Y + 12 : Y - 12;
      s += `<path d="M${hx} ${hy - (a === "u" ? 22 : -22)}V${hy}H${hx + (b === "l" ? -22 : 22)}" fill="none" stroke="#1b1d22" stroke-width="5" stroke-linecap="round"/>`;
      s += `<text x="${X}" y="${Y + 5}" text-anchor="middle" font-size="13" font-weight="900" fill="#3a2508">${ARROW[l.face]}</text>`;
    }
    if (bad) s += `<circle cx="${X}" cy="${Y}" r="15" fill="none" stroke="#e5302a" stroke-width="2.5"/>`;
  }
  if (hint) s += `<rect x="${O + hint[0] * Z - 2}" y="${O + hint[1] * Z - 2}" width="${Z + 4}" height="${Z + 4}" rx="6" fill="none" stroke="${T.cyan}" stroke-width="2.5" stroke-dasharray="5 4"/>`;
  return s + "</svg>";
}
const fig = (lamps, label, sub) => { const n = light(lamps).lit.size; return { value: String(n), of: String(OPEN), label, sub }; };
const CTL = btn("↶ Undo") + btn("⟲ Reset");
const motif = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 28 28"><circle cx="14" cy="12" r="7" fill="none" stroke="${T.cat.logic}" stroke-width="2.4"/><path d="M11 21h6M12 25h4" stroke="${T.cat.logic}" stroke-width="2.4" stroke-linecap="round"/></svg>`;

function greedy(start) {
  const lamps = [...start];
  const fx = new Set(FIXTURES.map(([x, y]) => `${x},${y}`));
  for (;;) {
    const { lit } = light(lamps);
    let best = null;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const k = `${x},${y}`;
      if (wall.has(k) || lamps.some((l) => l.x === x && l.y === y)) continue;
      for (const face of fx.has(k) ? ["ul", "ur", "dl", "dr"] : [undefined]) {
        const t = [...lamps, { x, y, face }];
        const r = light(t);
        if (r.clash.size) continue;
        const gain = r.lit.size - lit.size;
        if (gain > 0 && (!best || gain > best.gain)) best = { gain, l: { x, y, face } };
      }
    }
    if (!best) return lamps;
    lamps.push(best.l);
  }
}
const GOOD = [{ x: 8, y: 3 }, { x: 4, y: 4, face: "ul" }, { x: 7, y: 4 }];
const FULL = greedy(GOOD);
for (const w of WALLS) if (w[2] !== null) w[2] = FULL.filter((l) => Math.abs(l.x - w[0]) + Math.abs(l.y - w[1]) === 1).length;
const BASE = [FULL[3], FULL[4]].filter(Boolean);
const BAD = [{ x: 8, y: 3 }, { x: 4, y: 4, face: "ur" }, { x: 7, y: 4 }, ...BASE];
const G5 = [...GOOD, ...BASE];

const FULL_FOR_CHECK = () => ({ FULL, ...light(FULL), open: OPEN });
export default {
  id: "lightup", name: "Lamplighter", category: "logic", clock: 90, motif, best: 177,
  twist: "Corner lamps",
  goal: "Light every square; lamps never light each other",
  frames: [
    {
      id: "twist", title: "The twist: a lamp on a bracket square is a corner lamp. It lights only two neighbouring sides, the arrow shows which; tap it to turn. Nothing bounces: light still stops at the first wall.",
      secondsLeft: 79, status: "Lamps 2",
      figure: fig(GOOD.slice(0, 2), "Squares lit", "Corner lamp facing up and left"),
      board: board({ lamps: GOOD.slice(0, 2), hint: [7, 4] }), controls: CTL,
    },
    {
      id: "great", title: "Great move: turn the corner lamp up and left. Its back stays dark, so the 2 on the right wall can take the lamp beside it on the same row.",
      secondsLeft: 70, status: "Lamps 5", race: { me: 0.45, rivals: [0.3, 0.5, 0.2] }, score: { label: "You", value: "45%" },
      figure: fig(G5, "Squares lit", "The 2 wall has both its lamps"),
      board: board({ lamps: G5 }), controls: CTL,
    },
    {
      id: "average", title: "Average move: face it up and right. It lights more squares, a perfectly good lamp, but now it shines on the 2 wall’s lamp and both turn red.",
      secondsLeft: 68, status: "Lamps 5",
      figure: fig(BAD, "Squares lit · 2 lamps clash", "Turn the corner lamp, or lose the 2 wall"),
      board: board({ lamps: BAD }), toast: { text: "These two lamps light each other", tone: "bad" }, controls: CTL,
    },
    {
      id: "win", title: "Win: every square lit with no clash, both corner lamps turned the only way that works. The board’s edge lights gold.",
      secondsLeft: 37, status: `Lamps ${FULL.length}`, finish: "win", score: { label: "Best", value: 190 },
      figure: { value: String(OPEN), of: String(OPEN), label: "Squares lit", sub: "No wrong lamp: full clean bonus" },
      board: board({ lamps: FULL }), controls: CTL,
    },
    {
      id: "loss", title: "Loss: the corner lamp was never turned back. The clash stayed and the left side was still dark at the buzzer.",
      secondsLeft: 0, status: "Lamps 7", finish: "loss",
      figure: fig([...BAD, FULL[5], FULL[6]], "Squares lit at the buzzer", "Two lamps still clash"),
      board: board({ lamps: [...BAD, FULL[5], FULL[6]], dots: [[0, 6]] }), controls: CTL,
    },
    {
      id: "reveal", title: "Answer reveal (#745 B): the solution, each corner lamp drawn with its arrow.",
      reveal: {
        score: 190, tier: "Clean", detail: "150 + 20 speed + 20 clean, no wrong lamp",
        summary: [`${FULL.length} of ${FULL.length} lamps`, "0 wrong", "2 corner lamps"],
        board: board({ lamps: FULL }),
        legend: ["Arrow · the two sides it lights", "Bracket · corner square"],
      },
    },
  ],
};
