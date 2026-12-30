/** Time live Practice deals on the disposable production server only.
 * Run after staged-demos-serve.ts, before opening a game on that build.
 * The browser measurements in opening.ts separately include page and HUD. */
import { devServerCall } from "../../staged-demos/call";
import { isPlayable } from "../../../src/lib/duel/catalogue";
import type { PuzzleType } from "../../../src/lib/duel/types";

const game = process.argv[2] as PuzzleType;
const port = process.argv[3] ?? "5398";
if (!game || !isPlayable(game) || !/^\d{4,5}$/.test(port))
  throw Error("Give a game and optional local port");
const call = await devServerCall("http://127.0.0.1:" + port);
for (let i = 0; i < 4; ++i) {
  const start = performance.now();
  const reply = (await call("practiceGenerateFn", { type: game, example: false })) as {
    puzzle: { type: PuzzleType };
    sealed: string;
  };
  const time = performance.now() - start;
  if (reply.puzzle?.type !== game || !reply.sealed) throw Error("Expected a sealed Practice deal");
  console.log(game, i + 1, time.toFixed(1), "ms for Practice deal");
}
