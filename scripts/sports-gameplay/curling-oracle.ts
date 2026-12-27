/**
 * Curl Champ's perfect-run search on curlRev 6 (script only; scripts/sports-gameplay/curling.ts, sports-gameplay-deal.ts):
 * eight throws whose best six deliveries each come to rest on the button and that leave four stones in the house nearer
 * the button than every red, the red team's scheduled throws played between them (afterRed). A beam search over the
 * sim's own motion (curlMotionTick), unswept: broom, weight and turn swept coarse, then the best refined to 1 cm and 1
 * weight. Null when the beam finds none on that seed.
 *
 * perfectPlanV8 is the same search on curlRev 8: four throws, every one on the button.
 *
 * The far end of the slide is the only part a sheet changes, so each throw's free run down to ENTRY is kept once.
 */
import {
  CU,
  CURL6_BEST,
  CURL8_STONES,
  CURL6_HOUSE_BEST,
  curlStoneMax,
  CURL_TRAVEL_CAP,
  CURLING_STONES,
  HOG_FAR,
  HOG_NEAR,
  STONE_R,
  TEAM_MINE,
  TEAM_THEIRS,
  cm,
  curlDist,
  curlHouseStones,
  curlInHouse,
  curlMotionTick,
  curlRelease,
  curlStonePointsFor,
  curlingGameFor,
  type CurlingState,
} from "../../src/lib/arcade/curling";
import { afterRed, sheetOf, type Sheet, type Throw } from "../curling-oracle";

/** Stones in play sit short of the far hog line; above this y (cm) a thrown stone cannot have met one yet. */
const ENTRY = HOG_FAR + STONE_R * 2 + 30;
type Entry = readonly [x: number, y: number, vx: number, vy: number, ticks: number];
const entries = new Map<number, Entry | null>();
function entryOf(bx: number, weight: number, turn: number): Entry | null {
  const key = ((bx + 200) * 1001 + weight) * 2 + turn;
  let e = entries.get(key);
  if (e !== undefined) return e;
  const v = curlRelease(bx, 0, weight, 0, 6);
  const s = { x: [0], y: [HOG_NEAR * CU], vx: [v.vx], vy: [v.vy], live: [1], curl: [turn === 0 ? 1 : -1] };
  let ticks = 0;
  e = null;
  while (ticks < CURL_TRAVEL_CAP) {
    ticks++;
    if (!curlMotionTick(s, 0).moving || !s.live[0]) break;
    if (s.y[0]! < cm(ENTRY)) {
      e = [s.x[0]!, s.y[0]!, s.vx[0]!, s.vy[0]!, ticks];
      break;
    }
  }
  entries.set(key, e);
  return e;
}

/** The end a plan is searched on: its revision, the throws there are, how many must stop on the button, and when the house counts most. */
interface Rules {
  rev: number;
  stones: number;
  best: number;
  settle: number;
}
const V6: Rules = { rev: 6, stones: CURLING_STONES, best: CURL6_BEST, settle: 6 };
const V8: Rules = { rev: 8, stones: CURL8_STONES, best: CURL8_STONES, settle: 3 };

interface Node {
  sheet: Sheet;
  throws: Throw[];
  /** Deliveries not on the button so far, and the slack of the best six. */
  spare: number;
  value: number;
}

function slide(sheet: Sheet, bx: number, weight: number, turn: number): Sheet | null {
  const e = entryOf(bx, weight, turn);
  if (!e) return null;
  const zero = sheet.x.map(() => 0);
  const s = { x: [...sheet.x, e[0]], y: [...sheet.y, e[1]], vx: [...zero, e[2]], vy: [...zero, e[3]], live: [...sheet.live, 1], curl: [...zero, turn === 0 ? 1 : -1] };
  for (let t = e[4] + 1; ; t++) if (!curlMotionTick(s, 0).moving || t >= CURL_TRAVEL_CAP) break;
  const i = s.x.length - 1;
  if (s.live[i] && s.y[i]! > cm(HOG_FAR)) s.live[i] = 0;
  return { x: s.x, y: s.y, team: [...sheet.team, TEAM_MINE], live: s.live };
}

/** How good a sheet is for the final house: stones counting, then how near your fourth is and how far the reds are. */
function worth(sheet: Sheet, theirs: number, thrown: number, settle: number): number {
  const counting = curlHouseStones({ ...sheet, theirs }).length;
  let red = 200;
  for (let i = 0; i < theirs; i++) if (sheet.team[i] === TEAM_THEIRS && sheet.live[i] && curlInHouse(sheet.x[i]!, sheet.y[i]!)) red = Math.min(red, curlDist(sheet.x[i]!, sheet.y[i]!) / CU);
  const mine: number[] = [];
  for (let i = theirs; i < sheet.x.length; i++) if (sheet.live[i]) mine.push(curlDist(sheet.x[i]!, sheet.y[i]!) / CU);
  mine.sort((a, b) => a - b);
  let near = 0;
  for (let k = 0; k < CURL6_HOUSE_BEST; k++) near += Math.min(200, mine[k] ?? 200);
  return Math.min(CURL6_HOUSE_BEST, counting) * 60 + Math.min(red, 160) * (thrown >= settle ? 1.2 : 0.8) - near * 0.25;
}

function step(node: Node, start: CurlingState, keep: number, rules: Rules): Node[] {
  const k = node.throws.length;
  const theirs = start.theirs;
  const full = curlStoneMax(rules.rev);
  const judge = (bx: number, weight: number, turn: number) => {
    const after = slide(node.sheet, bx, weight, turn);
    if (!after) return null;
    const i = after.x.length - 1;
    const pts = after.live[i] ? curlStonePointsFor(rules.rev, after.x[i]!, after.y[i]!) : 0;
    const d = after.live[i] ? curlDist(after.x[i]!, after.y[i]!) / CU : 400;
    return { after, bx, weight, turn, pts, d };
  };
  type C = NonNullable<ReturnType<typeof judge>>;
  const rank = (c: C) => (c.pts === full ? 60 : 30 - Math.min(150, c.d) * 0.6) + worth(c.after, theirs, k + 1, rules.settle);
  const coarse: { c: C; r: number }[] = [];
  for (let turn = 0; turn < 2; turn++)
    for (let bx = -100; bx <= 100; bx += 4)
      for (let w = 280; w <= 760; w += w < 420 ? 10 : 24) {
        const c = judge(bx, w, turn);
        if (c) coarse.push({ c, r: rank(c) });
      }
  coarse.sort((a, b) => b.r - a.r);
  const fine: { c: C; r: number }[] = [];
  const seen = new Set<string>();
  for (const { c } of coarse.slice(0, 14))
    for (let bx = c.bx - 3; bx <= c.bx + 3; bx++)
      for (let w = c.weight - 9; w <= c.weight + 9; w += 3) {
        const key = `${bx}:${w}:${c.turn}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const f = judge(bx, w, c.turn);
        if (!f) continue;
        const spare = node.spare + (f.pts === full ? 0 : 1);
        if (spare > rules.stones - rules.best) continue;
        fine.push({ c: f, r: rank(f) - 25 * spare });
      }
  fine.sort((a, b) => b.r - a.r);
  // The best few, then what the red due next does to each.
  const out: Node[] = [];
  const kinds = new Set<string>();
  for (const { c } of fine) {
    const kind = `${c.turn}:${c.bx >> 2}:${c.weight >> 4}`;
    if (kinds.has(kind)) continue;
    kinds.add(kind);
    const sheet = afterRed(start, c.after, k + 1);
    const spare = node.spare + (c.pts === full ? 0 : 1);
    out.push({ sheet, throws: [...node.throws, { bx: c.bx, by: 0, weight: c.weight, turn: c.turn }], spare, value: worth(sheet, theirs, k + 1, rules.settle) - 40 * spare });
    if (out.length >= keep) break;
  }
  return out;
}

/** Eight throws (fewer when the end is over sooner) for exactly 200, or null. */
export function perfectPlanV6(seed: number, level: string, beam = 4): Throw[] | null {
  return perfectPlan(seed, level, beam, V6);
}
/** Four throws for exactly 200 on curlRev 8, or null (a wider beam: every stone has to stop on the button). */
export function perfectPlanV8(seed: number, level: string, beam = 6): Throw[] | null {
  return perfectPlan(seed, level, beam, V8);
}
function perfectPlan(seed: number, level: string, beam: number, rules: Rules): Throw[] | null {
  const start = curlingGameFor(rules.rev, level).init(seed);
  let nodes: Node[] = [{ sheet: sheetOf(start), throws: [], spare: 0, value: 0 }];
  for (let k = 0; k < rules.stones; k++) {
    const next = nodes.flatMap((n) => step(n, start, 12, rules));
    const done = next.find((n) => k + 1 >= rules.best && k + 1 - n.spare >= rules.best && curlHouseStones({ ...n.sheet, theirs: start.theirs }).length >= CURL6_HOUSE_BEST);
    if (done) return done.throws;
    next.sort((a, b) => b.value - a.value);
    nodes = next.slice(0, beam);
    if (nodes.length === 0) return null;
  }
  return null;
}
