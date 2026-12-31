import { generatePuzzle } from "../../../src/lib/duel/generate.server";
import { replayAudit } from "./replay";
import { splitPuzzle } from "../../../src/lib/duel/secrets";
import {
  replayTrueColours,
  tcAnswers,
  encodeTrueColours,
  trueColoursRule,
  TRUE_COLOURS_LEVELS,
  TC_FIRST_MS,
  TC_LOCK_MS,
  TC_FLIP_MS,
  type TrueColoursPuzzleData,
  type TrueColoursTap,
} from "../../../src/lib/duel/trueColours";

const audit = replayAudit();
for (const level of TRUE_COLOURS_LEVELS) {
  let repeated = 0,
    noFlip = 0,
    noWord = 0,
    flat = 0,
    perfect = 0,
    maxRun = 0,
    missing = 0,
    bad = 0,
    early = 0,
    scores: number[] = [];
  const count = 500;
  for (let seed = 41030; seed < 41030 + count; seed++) {
    const p = generatePuzzle("truecolours", { bankSeed: seed, level }) as TrueColoursPuzzleData;
    const pub = splitPuzzle(p).pub as TrueColoursPuzzleData;
    const L = trueColoursRule(pub);
    const clues = pub.cards.map((c) => tcAnswers(c.items, L.n));
    const seen = new Set<string>();
    let run = 0;
    for (let i = 0; i < clues.length; i++) {
      const c = clues[i]!;
      if (c.set.length !== 1 || c.set[0] !== p.answers![i]) bad++;
      run = i && clues[i - 1]!.kind === c.kind ? run + 1 : 1;
      maxRun = Math.max(maxRun, run);
      seen.add(
        pub.cards[i]!.items.map((x) => JSON.stringify(x))
          .sort()
          .join(","),
      );
    }
    if (new Set(p.answers).size < L.n) missing++;
    if (seen.size < 20) repeated++;
    if (!pub.cards.some((c) => c.items.some((it) => it.flip))) noFlip++;
    if (!pub.cards.some((c) => c.items.some((it) => it.word))) noWord++;
    const first = pub.trueColoursRev >= 3 ? TC_FLIP_MS : TC_FIRST_MS;
    const at = (t: number) => replayTrueColours(pub, [{ o: clues[0]!.set[0]!, t }], t).right;
    if (at(first + 199) === 0 && at(first + 200) === 1 && replayTrueColours(pub, [], TC_FIRST_MS + L.windowMs).strikes === 1)
      early++;
    const play = (posMs: number, negMs: number, wrong = -1) => {
      let start = first;
      const taps: TrueColoursTap[] = clues.map((c, i) => {
        const o = c.set[0]!;
        const t = start + (c.kind === "true" ? posMs : negMs);
        start = t + (wrong === i ? TC_LOCK_MS : TC_FLIP_MS);
        return { o: wrong === i ? (o + 1) % L.n : o, t };
      });
      const left = Math.max(0, p.timeLimitMs - taps.at(-1)!.t);
      return audit.grade(p, encodeTrueColours(taps), left, undefined, left).score;
    };
    const values = [play(950, 1420, 6), play(590, 890), play(610, 660), play(350, 420), play(300, 300)];
    values.forEach((v, i) => (scores[i] = (scores[i] ?? 0) + v));
    if (values[2] === values[3]) flat++;
    if (values[4] === 200) perfect++;
  }
  console.log({
    level,
    count,
    repeated,
    noFlip,
    noWord,
    missing,
    bad,
    maxRun,
    flat,
    early,
    perfect,
    mean: scores.map((v) => v / count),
  });
}
audit.close();
