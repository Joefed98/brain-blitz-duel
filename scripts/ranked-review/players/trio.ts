/** Trio: the repo's Trio kit (time to find a trio, and slips). It knows every trio on the table, so it measures pace, not whether the eye can find one; it does not slow down on the harder levels. */
import { trioKitLog } from "../../snap-trio-kits";
import type { Players, Who } from "../lib";
const at = (k: "weak" | "good" | "near" | "random" | "spam"): Who => (p, rng) => ({ answer: trioKitLog(p, k, rng.int(1, 1e6)), msLeft: 0 });
export default {
  beginner: at("weak"), good: at("good"), master: at("near"),
  rules: { "any three cards, every 1.2 s": at("random"), "any three cards, as fast as it allows": at("spam") },
  about: "The repo's Trio kit: a trio every 14 s with 25 slips in 100 (beginner), 6.5 s and 6 (good), 3.8 s and 1 (master). It is told every trio on the table and its pace is the same on every level, so the levels' difficulty is not in these numbers.",
} satisfies Players;
