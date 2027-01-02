/** The words the scripted Word Thief players know: the solo game's own list. Never app code. */
import { thiefWords } from "../src/lib/duel/wordThief.server";

export const THIEF_BOT_WORDS: readonly string[] = thiefWords().map((x) => x.w);
