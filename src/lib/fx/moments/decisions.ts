/**
 * Lane D's moments, Joe's decisions of 6 Dec 2026 (docs/sound-picks-dec-2026/moments.md, docs/sound-cues/moments-decisions.md):
 * the held rows he answered "new pick" on the Sound Decisions page, each a `moment.<area>.<name>` slot with its file in
 * public/sounds, played from the one place its moment is drawn. Spread into the manifest by ./index.ts.
 * `ms` is each file's exact gapless length (src/lib/mp3Gapless.ts). The same decisions also repoint existing slots in
 * manifest.ts (time_up N166, warning_tick_final N067, shared.ui.tap and .confirm N143, shared.perfect N169,
 * shared.celebrate.streak and .streakBig N047).
 */
import type { SoundEntry } from "../manifest";

export const DECISION_MOMENTS = {
  // N140: your very first move in a puzzle round (FeedbackStage), on top of the ordinary move tick.
  "moment.puzzle.firstMove": { channel: "effects", frequency: 0, ms: 479, url: "/sounds/moment.puzzle.firstMove.mp3", gapMs: 1000, voices: 1 },
  // N141: either switch in the game menu (Sound effects, Music), one sound for on and off; the menu's switches opt out of shared.ui.on / off.
  "moment.menu.switch": { channel: "effects", frequency: 0, ms: 250, url: "/sounds/moment.menu.switch.mp3", gapMs: 80, voices: 1 },
  // N176: an arcade run that ended by itself (the timer's endedEarly with a run), over the game's own ending sound.
  "moment.arcade.runOver": { channel: "effects", frequency: 0, ms: 1000, url: "/sounds/moment.arcade.runOver.mp3", gapMs: 2000, voices: 1 },
  // N003 (flagged: Joe wants a better take, sparkly and golden): a point counted twice inside Overcharge's window (lib/feel/overcharge.ts).
  "moment.overcharge.doubled": { channel: "effects", frequency: 0, ms: 648, url: "/sounds/moment.overcharge.doubled.mp3", gapMs: 120, voices: 2 },
  // N015: an answer reopened from the Daily, challenge or archive results (AnswerReveal heroRun false), in place of correct / wrong and the score sound.
  "moment.reveal.reopened": { channel: "effects", frequency: 0, ms: 538, url: "/sounds/moment.reveal.reopened.mp3", gapMs: 1000, voices: 1 },
  // N116: the Daily's results open and the score line counts up (AsyncResults grid), in place of the count-up ticks and pop.
  "moment.daily.results": { channel: "effects", frequency: 0, ms: 1000, url: "/sounds/moment.daily.results.mp3", gapMs: 1500, voices: 1 },
  // N043: the other async results' total counting up (a challenge's or the Daily archive's AsyncResults rows), in place of the ticks and pop.
  "moment.results.countUp": { channel: "effects", frequency: 0, ms: 1480, url: "/sounds/moment.results.countUp.mp3", gapMs: 1500, voices: 1 },
  // N076: the podium's totals count up (Podium), once for the whole screen in place of the ticks and the ding.
  "moment.podium.countUp": { channel: "effects", frequency: 0, ms: 1480, url: "/sounds/moment.podium.countUp.mp3", gapMs: 2000, voices: 1 },
  // N081: the two-player final's totals count up (FinalResult), in place of the ticks and the ding.
  "moment.final.countUp": { channel: "effects", frequency: 0, ms: 1464, url: "/sounds/moment.final.countUp.mp3", gapMs: 2000, voices: 1 },
  // N024: the round results open and the scores show (RoundResultsTable, RoundResult), over the screen's sting.
  "moment.round.scoresCount": { channel: "effects", frequency: 0, ms: 1109, url: "/sounds/moment.round.scoresCount.mp3", gapMs: 1500, voices: 1 },
  // N096: a rated 4- or 8-player match's screen between two games (RatedBetween), once a game.
  "moment.rated.between": { channel: "effects", frequency: 0, ms: 849, url: "/sounds/moment.rated.between.mp3", gapMs: 2000, voices: 1 },
  // N075: the podium's spoken end-of-room line (draw, photo finish, clean sweep): a sting just before the line.
  "moment.podium.endLine": { channel: "effects", frequency: 0, ms: 988, url: "/sounds/moment.podium.endLine.mp3", gapMs: 2000, voices: 1 },
  // N080: the two-player final's spoken photo finish / clean sweep: a sting just before the line.
  "moment.final.endLine": { channel: "effects", frequency: 0, ms: 1480, url: "/sounds/moment.final.endLine.mp3", gapMs: 2000, voices: 1 },
} satisfies Record<string, SoundEntry>;
