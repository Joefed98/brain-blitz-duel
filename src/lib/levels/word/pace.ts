/**
 * The Word games' level lines on the level pace (2 Jan 2027): the line beside each leaves out the clock, which every screen shows from
 * `levelClocks.data.ts`. The lines in each game's own file name the clocks those levels had before. Plain data.
 */
import type { Level } from "../levels";

export const WORD_PACE_ABOUT: Readonly<Record<string, Partial<Record<Exclude<Level, "normal">, string>>>> = {
  letterwheel: {
    easy: "Six letters on the wheel and a smaller crossword.",
    hard: "Find 16 to 19 words, several with the same ending.",
    expert: "Eight letters on the wheel, 20 or more words, and sets of anagrams.",
  },
  strikeout: {
    easy: "Four starting letters on every word, four vowel guesses and 14 strikes.",
    expert: "Only the first letter shows, and every word has close look-alikes.",
  },
  swapword: {
    hard: "Three loops of words: 30 tiles on a bigger board and 8 spare swaps.",
    expert: "A window of six 7-letter words, 33 tiles and 6 spare swaps.",
  },
  tilegrid: {
    easy: "Eight tiles and one cross to fill on a small 6 by 6 board.",
    hard: "Nineteen tiles on an 8 by 8 board, and one cross that needs its own letter.",
    expert: "Twenty-three tiles, three linked crosses, and words checked only on Done.",
  },
  wordhunt: {
    easy: "Three-letter words count on a board rich in words.",
    hard: "Only words of five letters or more count, and rare letters sit round the edge.",
    expert: "Five letters or more, few words through the rare letters.",
  },
  wordsmith: {
    easy: "Three-letter words count, every word scores more, and there are several vowels to use.",
    hard: "Only words of five letters or more count, and most want the same letters.",
    expert: "Five letters or more, most words want one scarce vowel.",
  },
};
