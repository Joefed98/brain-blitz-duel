import type { Play } from "../lib";

/** The dealt pile by its own clock: `at` holds when each card lands. Between clips every match is tapped as it comes. */
export default (async (d) => {
  const { cards, at, phases, rules } = d.puzzle as { cards: { r: number; c: number }[]; at: number[]; phases: number[]; rules: number[] };
  const from = (await d.page.evaluate(`window.__sd.props().phaseStartedAt`)) as number;
  const now = () => Date.now() - from;
  const matches = (i: number) => {
    const phase = phases.filter((p) => p <= i).length - 1;
    // The first card under a rule has nothing to match.
    if (i === phases[phase]) return false;
    const [a, b] = [cards[i - 1]!, cards[i]!];
    return rules[phase] === 0 ? a.r === b.r : rules[phase] === 1 ? a.c === b.c : a.r + b.r === 10;
  };
  let next = 0;
  /** Lets the pile run to `t` on the round's clock, tapping the matches `late` ms after they land. */
  const run = async (t: number, late: number) => {
    for (; next < at.length && at[next]! + late < t; next++) {
      if (!matches(next)) continue;
      const wait = at[next]! + late - now();
      if (wait > 0) await d.wait(wait);
      await d.tap("[data-snap-tap]", { hold: 90, after: 0, fy: 0.86 });
    }
    if (t > now()) await d.wait(t - now());
  };
  await run(1_350, 420);
  await d.clip("Same number? Tap", () => run(at[2]! + 1_250, 470));
  await run(at[20]! - 900, 420);
  await d.clip("New rule: match the colour", () => run(at[22]! + 1_050, 470));
  await run(at[33]! - 330, 380);
  await d.clip("Old rule? Do not tap", () => run(at[36]! - 60, 470));
  await run(at[40]! - 900, 380);
  await d.clip("Two that make ten? Tap", () => run(at[44]! + 830, 470));
}) satisfies Play;
