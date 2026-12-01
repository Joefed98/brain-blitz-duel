/**
 * The live-score publisher (stage 2a PR 2b, 29 Nov 2026; src/lib/gameFrame/liveScorePublisher.ts). happy-dom, ~3 s. Fails unless:
 *  1. each of the eleven stages that run their own frame loop (Breaker, Tempo, Hover, Rally, Meteor, Pinball, Spacewalk, High Rise,
 *     Coral Pop, Gemstone, Ball Tracker) makes exactly one call, `useLiveScorePublisher(() => <its game>.score(state.current))`,
 *     and nothing else about the score changed: the call reads its own sim's score on the state the stage already holds;
 *  2. the hook imports only React and the live-score channel, writes nothing but the channel, and never touches a sim, an input
 *     log, a score claim or a replay (no assignment to a state, no engine or grading import);
 *  3. it behaves: nothing is published while no reader has asked (the channel is off), it publishes the score once a reader asks
 *     and again each second as it changes, a score that throws or is not ready never throws out of the hook (and publishes
 *     nothing), a null reading clears the channel, and after the stage unmounts nothing more is published.
 *
 *   bun scripts/live-score-publisher-check.tsx
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

// 1. The eleven stage calls.
const STAGES: Record<string, string> = {
  breaker: "game",
  beat: "beatGame",
  hover: "hoverGame",
  rally: "rallyGame",
  snake: "snakeGame",
  pinball: "game",
  cross: "crossGame",
  skyline: "skylineGame",
  bubble: "bubbleGame",
  matchup: "matchupGame",
  ballTrack: "game",
};
for (const [file, game] of Object.entries(STAGES)) {
  const src = read(`src/puzzles/${file}.tsx`);
  const calls = src.match(/useLiveScorePublisher\(/g) ?? [];
  check(calls.length === 1, `${file}: exactly one useLiveScorePublisher call (found ${calls.length})`);
  check(src.includes(`useLiveScorePublisher(() => ${game}.score(state.current));`), `${file}: it reads ${game}.score(state.current)`);
  check(/import \{ useLiveScorePublisher \} from "@\/lib\/gameFrame\/liveScorePublisher";/.test(src), `${file}: imports the hook from lib/gameFrame`);
  const callAt = src.indexOf("useLiveScorePublisher(");
  check(callAt > src.indexOf("const state = useRef<"), `${file}: the call comes after the stage's state is held`);
}

// 2. The hook's own source.
const hook = read("src/lib/gameFrame/liveScorePublisher.ts");
const hookCode = hook.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
const imports = [...hookCode.matchAll(/from "([^"]+)"/g)].map((m) => m[1]);
check(imports.length === 2 && imports.includes("react") && imports.includes("@/lib/rated/liveScore"), `the hook imports only React and the live-score channel (${imports.join(", ")})`);
check(!/state\.current\s*=|\.current\s*=\s*(?!read)|engine|grade|replay|claimedScore|appendClientCounters/.test(hookCode.replace("readRef.current = read", "")), "the hook writes no state and touches no sim, input log, score claim or replay");
check(/publishLiveScore\(readRef\.current\(\)\)/.test(hookCode) && /liveScoreWanted\(\)/.test(hookCode), "the hook publishes only while a reader asks");

// 3. Behaviour in a page.
const { Window } = await import("happy-dom");
const win = new Window({ url: "https://joulz.uk/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event"]) {
  const value = (win as unknown as Record<string, unknown>)[key];
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
}
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { useLiveScorePublisher } = await import("../src/lib/gameFrame/liveScorePublisher");
const channel = await import("../src/lib/rated/liveScore");

let value: number | null = 7;
let mode: "value" | "throw" = "value";
function Stage() {
  useLiveScorePublisher(() => {
    if (mode === "throw") throw new Error("state not ready");
    return value;
  });
  return null;
}
async function mount() {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host as unknown as HTMLElement);
  await act(async () => root.render(React.createElement(Stage)));
  return { unmount: () => act(async () => root.unmount()) };
}
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

// No reader: nothing is published.
let stage = await mount();
check(channel.readLiveScore() === null, "no reader asked: nothing is published");
await stage.unmount();

// A reader asks: the first reading is published at once, then each second as it changes.
const release = channel.wantLiveScore();
value = 7;
stage = await mount();
check(channel.readLiveScore() === 7, "a reader asked: the score is published when the stage mounts");
value = 42;
await act(async () => wait(1150));
check(channel.readLiveScore() === 42, "the score is published again a second later, as it changed");

// Not ready: never throws, publishes nothing new.
mode = "throw";
value = 99;
let threw = false;
try {
  await act(async () => wait(1150));
} catch {
  threw = true;
}
check(!threw && channel.readLiveScore() === 42, "a score that throws never throws out of the hook and publishes nothing");
mode = "value";
value = null;
await act(async () => wait(1150));
check(channel.readLiveScore() === null, "a null reading clears the channel");

// Unmounted: nothing more.
value = 5;
await act(async () => wait(1150));
check(channel.readLiveScore() === 5, "still publishing while mounted");
await stage.unmount();
value = 123;
await wait(1150);
check(channel.readLiveScore() === 5, "after the stage unmounts nothing more is published");
release();

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL: live-score-publisher-check: ${failures.length} of ${failures.length + passes}`);
  process.exit(1);
}
console.log(`PASS: live-score-publisher-check: eleven stages each one read-only call, the hook writes only the live-score channel, and publishes on request, each second, never throws, stops on unmount (${passes} assertions)`);
process.exit(0);
