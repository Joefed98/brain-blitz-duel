/**
 * Slider `wordSlideRev 8`'s deal, server only (rules in slider.ts). Boards come from a bank (sliderBank.server.ts,
 * scripts/slider-play-bank.ts): each stores its par, the proven fewest moves under the real rules (padlocks, linked
 * columns, last-row swaps, any dictionary words in the rows), and a legal line that takes it.
 */
import type { Level } from "@/lib/levels/levels";
import type { WordSlidePuzzleData } from "../types";
import { rngBelow, seededRng, wordGameSeed } from "../wordSeed.server";
import { SLIDER_PLAY, SLIDER_PLAY_CLOCK_MS } from "./slider";
import { SLIDER_PLAY_BANK, type SliderBankEntry } from "./sliderBank.server";
import { WORD_PLAY_STAMPS } from "./stamps";

export function sliderPuzzle(level: Level, e: SliderBankEntry): WordSlidePuzzleData {
  const s = SLIDER_PLAY[level];
  const [grid, words, par, , links] = e;
  return {
    type: "wordslide",
    grid: [...grid],
    par,
    words: words.split(" "),
    wordSlideRev: WORD_PLAY_STAMPS.wordslide!.rev,
    size: s.size,
    timeLimitMs: SLIDER_PLAY_CLOCK_MS,
    fullByMs: s.fullByMs,
    ...(s.padlocks === null ? {} : { padlocks: s.padlocks }),
    ...(links ? { links: links.map((p) => [...p] as [number, number]) } : {}),
  };
}

export function dealSliderPlay(level: Level, seed: number | undefined): WordSlidePuzzleData {
  const bank = SLIDER_PLAY_BANK[level];
  return sliderPuzzle(level, bank[rngBelow(seededRng(wordGameSeed(`wordslide:play:${level}`, seed)), bank.length)]!);
}
