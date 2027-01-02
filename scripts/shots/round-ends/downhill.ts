/**
 * Downhill's round ends by real play on the live stamp (downhillRev 5, the race), as the input log. The win is the deal's stored
 * best run; the losses are a run straight down the hill past the gates (penalty), a beginner whose last word is a part behind
 * the best run (slower). The clock alone has no recipe: par is the best run there is, so a run that misses nothing and is never
 * behind it always gets home; that picture is asked for.
 * Mid-play is a master's hardest turn past a gate, held still for the picture.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { downhillGameFor, downhillStep, DOWNHILL_REV, type DownhillState } from "../../../src/lib/arcade/downhill";
import { downhillSetback } from "../../../src/lib/roundEnd/downhillSetback";
import { bestEvents } from "../../downhill-race/proof";
import { PLAYERS, playRun } from "../../downhill-race-players";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import { driveOn } from "./drive";
import type { Recipes } from "./recipe";

type Level = "easy" | "normal" | "hard" | "expert";
interface Deal { seed: number; level: Level; parAt: number[] }
const deal = (p: FullPuzzle): Deal => {
  const q = p as unknown as { seed: number; level?: Level; parAt: number[] };
  return { seed: q.seed, level: q.level ?? "normal", parAt: q.parAt };
};
type Run = { events: ArcadeInputEvent[]; state: DownhillState };

/** The run an input log makes on a dealt mountain. */
export function downhillRunOf(d: Deal, events: ArcadeInputEvent[]): Run {
  const g = downhillGameFor(d.level, DOWNHILL_REV, d.parAt), at = new Map(events.map((e) => [e.t, e]));
  let s = g.init(d.seed) as DownhillState;
  while (!g.isOver(s)) s = g.step(s, at.get(s.tick + 1) ?? null) as DownhillState;
  return { events: events.filter((e) => e.t <= s.tick), state: s };
}
/** A beginner's run that ends on the clock with a part behind par after his last missed gate. */
function slower(d: Deal): Run {
  const plan = downhillGameFor(d.level, DOWNHILL_REV, d.parAt).init(d.seed).plan.race!;
  for (let n = 1; n <= 12; n++) {
    const run = downhillRunOf(d, playRun(plan, PLAYERS.beginner, n).events);
    if (run.state.ended === 2 && downhillSetback(run.state) === "slower") return run;
  }
  throw new Error(`downhill: no beginner's run on ${d.level} ${d.seed} ends behind par`);
}
export const DOWNHILL_LOSSES = {
  "loss-penalty": (d: Deal) => downhillRunOf(d, []),
  "loss-slower": slower,
} as const;

/** On down the race from wherever he is, to the hardest turn just past one of the next gates. */
const toTurn = (ctx: DriverCtx) =>
  driveOn<DownhillState>(ctx, "__DUELZ_DOWNHILL_STATE__", (s) => downhillStep(s, null), (from) => {
    const race = from.plan.race!, to = race.gates[Math.min(race.gates.length - 1, from.next + 9)]!.y;
    const { events } = playRun(race, PLAYERS.master, 1, { q: from.ski!, tick: from.tick }, to), at = new Map(events.map((e) => [e.t, e]));
    let s = from, best = -1, tick = from.tick;
    while (!s.ended && s.py < to * 256) {
      s = downhillStep(s, at.get(s.tick + 1) ?? null);
      const gate = race.gates[s.next - 1], edge = Math.abs(s.ski!.edge);
      if (gate && s.next > from.next + 2 && s.py / 256 - gate.y < 22 && !s.ski!.hold && edge > best) (best = edge), (tick = s.tick);
    }
    return { events, tick };
  });

/** Stood in the start gate: the signed first picture. */
const atGate = ({ page }: DriverCtx) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => {
        const raf = window.requestAnimationFrame.bind(window);
        const look = () => {
          if (((window as unknown as { __DUELZ_DOWNHILL_STATE__?: DownhillState }).__DUELZ_DOWNHILL_STATE__?.tick ?? 0) < 1) return void raf(look);
          window.requestAnimationFrame = () => 0;
          done();
        };
        raf(look);
      }),
  );

const loss = (id: keyof typeof DOWNHILL_LOSSES) => (p: FullPuzzle): AuditInput => ({ events: DOWNHILL_LOSSES[id](deal(p)).events });
export default {
  easy: { level: "easy", play: atGate },
  expert: { level: "expert", play: toTurn },
  win: { audit: (p) => ({ events: bestEvents(deal(p).level, deal(p).seed)! }) },
  "loss-penalty": { audit: loss("loss-penalty") },
  "loss-slower": { audit: loss("loss-slower") },
} satisfies Recipes;
