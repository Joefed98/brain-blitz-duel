import { curlingGameFor } from "@/lib/arcade/curling";
import { breakerGameFor } from "@/lib/arcade/breaker";
import { hoverSkimGameFor } from "@/lib/arcade/hoverSkim";
import type { PuzzleData } from "@/lib/duel/types";
import type { Recorded } from "./Film";
import type { Box, GuideGame } from "./lesson";

const rec = (m: { default: unknown }) => m.default as Recorded;
const figure = (p: PuzzleData, key: string) => (p as unknown as Record<string, number>)[key]!;

/** Both of Common Ground's plates. */
const CARDS: Box = [0, 22, 390, 742];

/** The six lessons. Boxes are px of the play region (390 across) or names the recorder noted; times are ms of the clip. */
export const GAMES: GuideGame[] = [
  {
    id: "breaker",
    name: "Breaker",
    goal: "Clear the wall in 90 seconds.",
    clips: () => import("../clips/breaker.json").then(rec as never),
    source: () => import("@/puzzles/breaker").then((m) => ({ Stage: m.breakerPuzzle.Stage, sim: (p) => breakerGameFor(figure(p, "brkRev")) })),
    score: [
      { points: 100, name: "Bricks", how: "the share of the wall you break" },
      { points: 60, name: "Gold hits", how: "full when gold does half the wall", master: true },
      { points: 20, name: "Clear the wall", how: "every brick gone" },
      { points: 20, name: "Speed", how: "full by 75 seconds" },
    ],
    steps: [
      {
        kind: "goal",
        title: "Break the whole wall",
        words: "Every brick, before the 90 seconds run out.",
        parts: [
          { clip: "control", to: 1100, cam: [{ at: 0, on: [0, 10, 390, 430] }] },
          { clip: "half", cam: [{ at: 0, on: [0, 10, 390, 430] }] },
          { clip: "last", cam: [{ at: 0, on: [0, 10, 390, 430] }], },
        ],
      },
      {
        kind: "controls",
        title: "Drag, then tap",
        words: "Slide the paddle. Tap to launch the ball.",
        parts: [{ clip: "control", holds: [[0, 400]], cam: [{ at: 0, on: [0, 360, 390, 416] }, { at: 1500, on: [0, 20, 390, 416], ms: 900 }] }],
      },
      {
        kind: "skill",
        title: "Stand still for gold",
        words: "Get under the ball early and wait. It leaves gold and breaks up to five bricks.",
        parts: [
          {
            clip: "still",
            holds: [[300, 1100], [930, 700]],
            cam: [{ at: 0, on: [0, 330, 390, 446] }, { at: 930, on: [0, 20, 390, 446], ms: 700 }],
            marks: [{ at: 300, ms: 1700, kind: "ring", on: ["still.paddle"], say: "Already here, not moving", side: "above" }],
          },
        ],
      },
      { kind: "score", title: "Where the 200 points are", words: "Gold hits are worth more than clearing the wall and speed together.", parts: [] },
      {
        kind: "master",
        title: "Aim the gold ball",
        words: "Stand so it lands off centre: it leaves at a slant. Send it through the thickest bricks.",
        parts: [
          {
            clip: "aim",
            holds: [[2500, 1900]],
            cam: [{ at: 0, on: [0, 330, 390, 446] }, { at: 2560, on: [0, 20, 390, 446], ms: 700 }],
            marks: [{ at: 2500, ms: 1900, kind: "way", on: ["aim.way"] }, { at: 2500, ms: 1900, kind: "say", on: ["aim.ball"], say: "Left of centre", side: "right" }],
          },
        ],
      },
    ],
  },
  {
    id: "hover",
    name: "Hover",
    goal: "Fly to the finish line in 90 seconds.",
    clips: () => import("../clips/hover.json").then(rec as never),
    source: () => import("@/puzzles/hover").then((m) => ({ Stage: m.hoverPuzzle.Stage, sim: (p) => hoverSkimGameFor(null, figure(p, "raceBest")) })),
    score: [
      { points: 150, name: "Distance", how: "all of it at the finish line" },
      { points: 50, name: "Speed", how: "full at this course’s best time", master: true },
    ],
    steps: [
      { kind: "goal", title: "Reach the finish line", words: "Fly the whole course in 90 seconds.", parts: [{ clip: "finish", cam: [{ at: 0, on: [0, 300, 390, 430] }] }] },
      { kind: "controls", title: "One thumb each side", words: "Hold both sides to climb. Let go to fall.", parts: [
          {
            clip: "control",
            holds: [[540, 900], [1200, 900]],
            cam: [{ at: 0, on: [0, 90, 390, 560] }],
            marks: [
              { at: 540, ms: 900, kind: "say", on: [[165, 586, 60, 52]], say: "Both down: climb", side: "above" },
              { at: 1200, ms: 900, kind: "say", on: [[165, 586, 60, 52]], say: "Both off: fall", side: "above" },
            ],
          },
        ] },
      { kind: "skill", title: "Skip off the lit ledges", words: "Come down flat and let it bounce. Each touch makes you faster.", parts: [{ clip: "skip", holds: [[735, 1100]], marks: [{ at: 735, ms: 1100, kind: "say", on: [[60, 620, 60, 50]], say: "Flat on top: it skips", side: "right" }], cam: [{ at: 0, on: [0, 340, 390, 430] }] }] },
      { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. The rest is how fast you get there.", parts: [] },
      { kind: "master", title: "Roll in clear air", words: "Hold one side only until you turn right over. Skips and rolls in a row add up.", parts: [{
            clip: "roll",
            holds: [[330, 1100]],
            rate: [[250, 0.6], [1900, 1]],
            cam: [{ at: 0, on: [0, 262, 390, 430] }, { at: 1150, on: [0, 346, 390, 430] }],
            marks: [{ at: 330, ms: 1100, kind: "ring", round: true, on: [[282, 586, 52, 52]], say: "Hold this side only", side: "above" }],
          }] },
    ],
  },
  {
    id: "curling",
    name: "Curl Champ",
    goal: "Stop your four stones nearest the middle.",
    clips: () => import("../clips/curling.json").then(rec as never),
    source: () => import("@/puzzles/curling").then((m) => ({ Stage: m.curlingPuzzle.Stage, sim: (p) => curlingGameFor(figure(p, "curlRev"), (p as { level?: unknown }).level) })),
    score: [
      { points: 120, name: "Four stones", how: "up to 30 each, full in the middle", master: true },
      { points: 80, name: "Still there at the end", how: "20 for each stone left in the rings" },
    ],
    steps: [
      {
        kind: "goal",
        title: "Stop nearest the middle",
        words: "You have four stones. Beat the reds to the centre of the rings.",
        parts: [{ clip: "rest", to: 1410, holds: [[1380, 2300]], cam: [{ at: 0, on: [0, 180, 390, 430] }], marks: [{ at: 1380, kind: "say", on: [[165, 226, 60, 10]], say: "Yellow is yours, and nearest", side: "above" }] }],
      },
      { kind: "controls", title: "Drag to aim", words: "The gold ghost shows where you want to stop. Find a clear way past the reds.", parts: [{ clip: "aim", holds: [[0, 500]], cam: [{ at: 0, on: [0, 130, 390, 420] }], marks: [{ at: 2100, kind: "ring", round: true, on: ["ghost"] }] }] },
      { kind: "skill", title: "Push to the white mark", words: "Push up from your stone. Let go when you reach the mark.", parts: [{ clip: "push", to: 2100, holds: [[1290, 1300]], cam: [{ at: 0, on: [0, 380, 390, 396] }], marks: [{ at: 1290, ms: 1300, kind: "say", on: [[345, 480, 30, 24]], say: "Let go", side: "left" }] }] },
      { kind: "score", title: "Where the 200 points are", words: "Every stone counts, and it pays again if it is still there at the end.", parts: [] },
      {
        kind: "master",
        title: "Sweep the frost",
        words: "Frost stops a stone short. Hold to sweep, and let go when the ring meets the gold.",
        parts: [{ clip: "sweep", holds: [[570, 1000], [1425, 1200]], cam: [{ at: 0, on: [0, 120, 390, 430] }], marks: [{ at: 570, ms: 1000, kind: "say", on: [[165, 470, 60, 60]], say: "Frost ahead: hold", side: "above" }, { at: 1425, ms: 1200, kind: "say", on: [[165, 470, 60, 60]], say: "The rings meet: let go", side: "above" }] }, { clip: "rest", to: 1560, cam: [{ at: 0, on: [0, 180, 390, 430] }] }],
      },
    ],
  },
  {
    id: "shikaku",
    name: "Shikaku",
    goal: "Cut the grid into rectangles, one number in each.",
    clips: () => import("../clips/shikaku.json").then(rec as never),
    source: () => import("@/puzzles/shikaku").then((m) => ({ Stage: m.shikakuPuzzle.Stage })),
    score: [
      { points: 150, name: "Finish the grid", how: "part credit for a part-filled grid" },
      { points: 30, name: "Speed", how: "full by 45 seconds", master: true },
      { points: 20, name: "No wrong rectangles", how: "each one costs 5", master: true },
    ],
    steps: [
      { kind: "goal", title: "Cut it into rectangles", words: "Fill the grid, one number in each.", parts: [{ clip: "goal", cam: [{ at: 0, on: "board" }] }] },
      {
        kind: "controls",
        title: "Drag corner to corner",
        words: "The number is how many squares its rectangle covers.",
        parts: [{ clip: "control", holds: [[2150, 1300]], cam: [{ at: 0, on: "board" }], marks: [{ at: 2150, ms: 1900, kind: "say", on: ["twelve"], say: "3 by 4 is 12 squares", side: "below" }] }],
      },
      {
        kind: "skill",
        title: "Start with the sure ones",
        words: "Look for a number that fits only one way. This 5 has room only here.",
        parts: [{ clip: "sure", holds: [[200, 1700]], cam: [{ at: 0, on: "board" }], marks: [{ at: 0, ms: 1900, kind: "ring", on: ["five"] }, { at: 200, ms: 1500, kind: "area", on: ["sure"] }] }],
      },
      { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and no mistakes are worth the last 50.", parts: [] },
      {
        kind: "master",
        title: "Ask who can reach it",
        words: "Pick an empty square. If only one number can reach it, you know whose it is.",
        parts: [
          {
            clip: "only",
            holds: [[100, 1600], [200, 1900]],
            cam: [{ at: 0, on: "board" }],
            marks: [
              { at: 100, ms: 1600, kind: "ring", on: ["corner"], say: "Who can reach this?", side: "left" },
              { at: 200, ms: 1900, kind: "ring", on: ["only"], say: "Only the 4", side: "left" },
              { at: 200, ms: 1900, kind: "area", on: ["onlyRect"] },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "swapword",
    name: "Swapword",
    goal: "Swap tiles until every word reads.",
    clips: () => import("../clips/swapword.json").then(rec as never),
    source: () => import("@/puzzles/swapword").then((m) => ({ Stage: m.swapwordPuzzle.Stage })),
    score: [
      { points: 150, name: "Finish the words", how: "part credit for the tiles in place" },
      { points: 30, name: "Speed", how: "full by 60 seconds" },
      { points: 20, name: "Fewest swaps", how: "full for the fewest this board needs", master: true },
    ],
    steps: [
      { kind: "goal", title: "Make every word read", words: "Across and down, until every tile is gold.", parts: [{ clip: "goal", cam: [{ at: 0, on: "board" }] }] },
      { kind: "controls", title: "Drag to swap two tiles", words: "Drop one on another and they change places. Gold is home.", parts: [{ clip: "control", cam: [{ at: 0, on: "board" }] }] },
      { kind: "skill", title: "Read the colours", words: "Gold is home. Mint fits this word, in another square. Cream fits another word.", parts: [
          {
            clip: "colours",
            holds: [[100, 1900], [150, 1900], [200, 1900]],
            cam: [{ at: 0, on: "board" }],
            marks: [
              { at: 100, ms: 1900, kind: "ring", on: ["tile.1"], say: "Gold: home", side: "right" },
              { at: 150, ms: 1900, kind: "ring", on: ["tile.0"], say: "Mint: in SWAN, but not here", side: "below" },
              { at: 200, ms: 1900, kind: "ring", on: ["tile.4"], say: "Cream: not in this word", side: "right" },
            ],
          },
        ] },
      { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. The last 50 are for speed and wasting no swaps.", parts: [] },
      { kind: "master", title: "One swap, two golds", words: "Find two tiles that want each other’s squares. One swap sends both home.", parts: [{ clip: "pair", holds: [[60, 1700]], cam: [{ at: 0, on: "board" }], marks: [{ at: 60, ms: 1700, kind: "ring", on: ["tile.2", "tile.13"] }, { at: 60, ms: 1700, kind: "say", on: ["tile.13"], say: "Each wants the other’s square", side: "above" }] }] },
    ],
  },
  {
    id: "commonground",
    name: "Common Ground",
    goal: "Tap the one picture both cards share.",
    clips: () => import("../clips/commonground.json").then(rec as never),
    source: () => import("@/puzzles/commonGround").then((m) => ({ Stage: m.commonGroundPuzzle.Stage })),
    score: [
      { points: 150, name: "22 pairs", how: "each one counts the same" },
      { points: 30, name: "Speed", how: "full if you find them in 36 seconds", master: true },
      { points: 20, name: "No wrong taps", how: "each costs 4, and locks the cards a moment" },
    ],
    steps: [
      { kind: "goal", title: "Find the shared picture", words: "Exactly one is on both cards. Tap it.", parts: [{ clip: "goal", holds: [[80, 1700]], cam: [{ at: 0, on: CARDS }], marks: [{ at: 80, ms: 1700, kind: "ring", round: true, on: ["a0", "b0"] }], tail: 500 }] },
      { kind: "skill", title: "Look for the shape", words: "Pick one picture up top, then hunt for it below. It may be turned or a new size.", parts: [{ clip: "shape", holds: [[60, 1500], [120, 1500]], cam: [{ at: 0, on: CARDS }], marks: [{ at: 60, ms: 3000, kind: "ring", round: true, on: ["a2"], say: "This one", side: "left" }, { at: 120, ms: 1500, kind: "ring", round: true, on: ["b2"], say: "Turned", side: "left" }], tail: 500 }] },
      { kind: "score", title: "Where the 200 points are", words: "Find 22 pairs in 60 seconds. Quick and careful earns the last 50.", parts: [] },
      { kind: "master", title: "Hunt the new card", words: "The bottom card moves up, and you know it already. Only the one coming in is new.", parts: [{ clip: "carry", holds: [[1000, 2400]], cam: [{ at: 0, on: CARDS }], marks: [{ at: 1000, ms: 2400, kind: "say", on: ["top"], say: "You read this one below", side: "above" }, { at: 1000, ms: 2400, kind: "say", on: ["bottom"], say: "Only this one is new", side: "above" }] }] },
    ],
  },
];
