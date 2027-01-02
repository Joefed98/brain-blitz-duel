/** How a bid is said, on the phone and the TV: "six 4s". Pure. */
import type { Bid } from "@/lib/live/games/party/bluff";

const COUNTS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen"];
export const countWord = (n: number): string => COUNTS[n] ?? String(n);
export const bidWords = ([n, face]: Bid): string => `${countWord(n)} ${face}${n === 1 ? "" : "s"}`;
export const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);
