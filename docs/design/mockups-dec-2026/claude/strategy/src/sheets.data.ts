/** What each sheet says: the play area's size, and the one line on what changed from today's game and why. */
export const SHEETS: Record<
  string,
  { name: string; what: string; play: [string, string]; extra?: [string, string] }
> = {
  matchup: {
    name: "Gemstone",
    what: "Today's jewels are cut deeper and fill their cells inside a gold frame. The strip of four pills and the row of boxed counters are gone, so the goals and the six chest lights are all you read.",
    play: [
      "378 × 432 px, seven gems across. Gems 50 px in 54 px cells",
      "363 × 415 px, seven gems across. Gems 48 px in 52 px cells",
    ],
  },
  outpost: {
    name: "Outpost",
    what: "The dark crystal cave is now a bright valley held by a toy army. Olive defences face red attackers in five clear shapes. The pills, cards and wide button shrank to one slim row and a small tray, so the map runs the whole screen.",
    play: [
      "390 × 696 px between the row and the tray, on a valley 390 × 792 px. Attackers about 38 px",
      "375 × 519 px between the row and the tray, on a valley 375 × 615 px. Attackers about 38 px",
    ],
  },
  bubble: {
    name: "Coral Pop",
    what: "Today's reef with cleaner coral, soft light and glossy bubbles. Both strips are gone, and coral roots run through each section so you can see what holds it up before the first shot.",
    play: [
      "390 × 551 px from the header to the danger line. Bubbles 39 px, ten across",
      "375 × 500 px from the header to the danger line. Bubbles 38 px, ten across",
    ],
  },
  tilt: {
    name: "Tilt",
    what: "The round disc is now a rectangular walnut and brass table as wide as the phone, seen from nearly above. Tall walls with bright tops stand on a dark floor, so every opening reads. The pills and the instruction are gone.",
    play: [
      "390 px wide table, maze 356 × 370 px. Cells 33 px, marbles 30 px",
      "375 px wide table, maze 341 × 352 px. Cells 32 px, marbles 29 px",
    ],
    extra: ["portrait", "Extra: taller portrait maze, 11 × 17 cells"],
  },
  inkbridge: {
    name: "Rainbow Bridge",
    what: "The sky now runs to the foot of the screen. The worded strip is one slim ink bar with a par tick and ten level lights, and the three wide buttons are 44 px rounds. The coin, pot, anchors and rails are bigger, and Captain Joulz is from the new master sheet.",
    play: [
      "390 × 792 px, the whole sky. Coin 34 px, rails 17 px",
      "375 × 615 px, the whole sky. The course is drawn at 88%",
    ],
  },
};
