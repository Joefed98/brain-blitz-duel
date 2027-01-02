/** Every state of live Curl Champ that was drawn (docs/live/next-live, k-01 to k-24), by the match it is in: for its screen check and its compare sheets. Not a check. */
import type { Page } from "playwright";
import { curlScene, speed } from "./live-curlchamp-bench";
import type { CurlScene } from "./live-curlchamp-harness";

export interface CurlState {
  /** Its number in the drawings; above 24, a state that wasn't drawn. */
  n: number;
  /** When it is there: of `r` (the page's own note), `say` (the card), `mode`, `mine` (my stones let go), `phase` (what the finger does). */
  when: string;
  /** What the card, the page or the header must say. */
  says?: RegExp;
  /** How fast the match may go up to it, for one that is soon over. */
  fast?: number;
}
/** What `when` may ask of. */
export const LOOK = `(() => {
  const r = window.__curl, live = document.querySelector("[data-curl-live]"), page = document.querySelector("[data-curl-result]"), replay = document.querySelector("[data-curl-replay]");
  return { r, at: r?.at ?? { turns: -1, since: 0 }, mode: replay ? "replay" : page ? "result" : live?.dataset.curlLive ?? null, say: live?.querySelector(".sr-only")?.textContent ?? "",
    text: (replay ?? page ?? live)?.innerText?.replace(/\\s+/g, " ") ?? "", age: r?.at?.open ? r.tick - r.openAt - r.at.since : 0 };
})()`;
const S = (n: number, when: string, says?: RegExp): CurlState => ({ n, when, ...(says ? { says } : {}) });

/** The last moments of a count: the camera has come to rest over the house. */
const SETTLED = "at.clearAt - (r.tick - r.openAt) < 50";

export interface CurlShow {
  scene: CurlScene;
  states: CurlState[];
}
/** This player nearer at the start, so with the last stone of the first end; it comes to 1, and the second to the rival's 2. */
const lost = (): CurlShow => ({
  scene: curlScene(31, [1, -2], { opener: 0, rivalAfter: 900, think: 420, theirThink: 420, slow: 3 }),
  states: [
    S(3, `mode === "count"`),
    S(4, `/^Nearest picks/.test(say) && r.tick > 60`, /Nearest picks the order\. You both throw one, hidden till they stop/),
    S(5, `/You choose\\. 4/.test(say)`, /Yours is nearer\. You choose\. [456] seconds/),
    S(9, `at.turns === 0 && /red ring/.test(say) && age > 380`, /Marlowe’s stone\. The red ring is where they’re aiming/),
    S(10, `at.turns === 0 && /Watch/.test(say) && at.moving && age > 620`, /Marlowe’s stone\. Watch where it stops/),
    S(6, `at.turns === 1 && /Stone 1 of 3/.test(say) && age > 130`, /Stone 1 of 3\. Drag to aim, push up to throw/),
    S(7, `at.turns === 1 && /let go/i.test(say)`, /let go/i),
    S(11, `at.turns === 5 && /^3 seconds/.test(say)`, /3 seconds\. Throw, or you lose this stone/),
    S(12, `/^You score 1/.test(say) && ${SETTLED}`, /You score 1\. Next end: you first, Marlowe last/),
    S(15, `/^For the match/.test(say) && age > 200`, /For the match\. Marlowe’s last stone/),
    S(21, `mode === "result"`, /Marlowe wins.*(Marlowe’s last stone counted two|Two in the last end)\..*1.*2.*Every stone.*40 for each point/),
  ],
});
/** The other way round. */
const won = (): CurlShow => ({
  scene: curlScene(77, [-1, 2], { opener: 1, think: 300, theirThink: 200 }),
  states: [
    S(25, `/They choose/.test(say)`, /Marlowe is nearer\. They choose who throws first/),
    S(26, `/throw first/.test(say)`, /You throw first\. Marlowe has the last stone/),
    S(13, `/ scores 1\\. Next end/.test(say) && ${SETTLED}`, /Marlowe scores 1\. Next end: Marlowe first, you last/),
    S(14, `/^For the match/.test(say) && age > 100`, /For the match\. Your last stone\. (Nearest|Two nearest) wins? it/),
    S(20, `mode === "result"`, /You win.*Your last stone counted two\..*2.*1.*Every stone.*40 for each point/),
    S(23, `mode === "replay"`, /Curl Champ.*You 2–1 Marlowe.*From above/),
  ],
});
/** One each, and two extra stones each that nobody throws. */
const draw = (): CurlShow => ({
  scene: curlScene(7, [1, -1, 0, 0], { opener: 0, think: 200, theirThink: 160 }),
  states: [
    S(27, `/One more stone each/.test(say)`, /(You score|Marlowe scores) 1\. Level\. One more stone each/),
    S(19, `/^Level\\. One stone each/.test(say)`, /Level\. One stone each\. Nearest the middle wins/),
    S(28, `/^Level again/.test(say)`, /Level again\. One more stone each/),
    S(22, `mode === "result"`, /A draw.*Two extra stones each, and still level\..*1.*1/),
  ],
});
/** The rival's line goes on their own turn and comes back in it; then this player's does on theirs. */
const lines = (): CurlShow => ({
  scene: curlScene(120, [1], { opener: 0, think: 420, theirThink: 600, sweep: 1, drops: [{ who: "them", tick: 1_230, forMs: 5_200 }, { who: "me", tick: 4_150, forMs: 5_500 }] }),
  states: [
    S(16, `/gone quiet/.test(say)`, /Marlowe’s gone quiet\. Their shot clock keeps running/),
    S(17, `/’s back/.test(say)`, /Marlowe’s back\. Still their stone/),
    { ...S(8, `at.turns === 1 && at.moving && /^Sweep/.test(say)`, /Sweep! Bring the ring in/), fast: 1 },
    S(18, `mode === "lost"`, /Connection lost Reconnecting The match is still going\. You have \d+ seconds to get back\. Try again/),
  ],
});
const never = (): CurlShow => ({
  scene: curlScene(120, [1], { rivalAfter: null }),
  states: [
    S(1, `mode === "wait" && /is connecting/.test(text)`, /Marlowe is connecting You’re in/),
    S(2, `mode === "wait" && /has 9 seconds/.test(text)`, /Marlowe has 9 seconds If they don’t make it, nobody scores this round\. You’re in/),
    S(24, `mode === "result"`, /Marlowe didn’t connect Nobody scores this round\./),
  ],
});
export const CURL_SHOWS = { lost, won, draw, lines, never };

/** True once it is there; the page holds its clock and keeps what it said in the same breath, so nothing moves on in between. */
const ask = (when: string, hold: number) => `(() => { const seen = ${LOOK}; const { r, at, mode, say, text, age } = seen; if (!(${when})) return false; window.__speed(${hold}); window.__seen = { mode, say, text }; return true; })()`;
/** Runs the page on to each state and holds it there for `look`. `fast`: how much faster than life the match goes between them. Gives the states never seen. */
export async function walk(page: Page, show: CurlShow, look: (state: CurlState, seen: { mode: string; say: string; text: string }) => Promise<void>, fast = 4): Promise<number[]> {
  const missed: number[] = [];
  for (const state of show.states) {
    await speed(page, state.fast ?? fast);
    if (state.n === 23) await page.getByRole("button", { name: "Watch the replay" }).click();
    const still = state.n === 23 || state.n === 20 || state.n === 21 || state.n === 22 || state.n === 24;
    const there = await page.waitForFunction(ask(state.when, still ? 1 : 0.02), null, { timeout: 75_000, polling: 15 }).then(() => true, () => false);
    if (!there) {
      missed.push(state.n);
      continue;
    }
    const seen = (await page.evaluate("window.__seen")) as { mode: string; say: string; text: string };
    await page.waitForTimeout(still ? 900 : 250);
    await look(state, still ? ((await page.evaluate(LOOK)) as typeof seen) : seen);
  }
  return missed;
}
