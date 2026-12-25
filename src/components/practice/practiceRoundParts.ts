/**
 * The practice round's screens, loaded on their own (speed fix F1, Dec 2026, docs/audit-dec-2026/speed-and-smoothness.md):
 * the Games catalogue and a game's page live in the same route as practice play (src/routes/practice.tsx), so every
 * piece of the round (the intro, the stage, the reveal with its renderers and help copy) used to download and run with
 * the catalogue. The route asks for this module only when a round is dealt (`loadPracticeRound`, beside the deal and
 * the game's own code), so the intro draws from its first frame and the catalogue carries none of it. What comes after
 * the round (the reveal and its renderers) is practiceRevealParts.ts, so Play never waits for it (Dec 2026).
 */
export { RoundIntro } from "@/components/duel/RoundIntro";
export { FrameScore } from "@/components/duel/GameFrame";
export { SteadyOrPlain } from "@/components/duel/SteadyStage";
export { GameStage } from "@/components/duel/GameParts";
export { PuzzleHelp } from "@/components/duel/PuzzleInstructions";
export { TimerBar } from "@/components/duel/TimerBar";
export { hasIntroDemo } from "@/components/duel/IntroDemo";
export { DemoRecorder } from "@/lib/duel/puzzleDemo";
