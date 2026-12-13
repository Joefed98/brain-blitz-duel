import { levels, today } from "../shotkit.mjs";
export const GAME = { id: "safecracker", name: "Safe Cracker", plan: "A 3D vault door: brushed steel with a bevel, corner bolts, hinges, locking pins into the frame and a spoked wheel; the dials are gold drums set into the door, tries are indicator lamps, the clues sit on a paper card clipped above. Fix: every level keeps all its dials in one row, the drums shrinking with the door's width, so Expert's six dials fit both phones (today they run off both sides)." };
export const SHOTS = [
  today("safecracker"),
  ...levels("safecracker", [
    "Easy: three drums of 0–9 and four simple clues; three lamps lit. The card and door sit centred in the space.",
    "Normal: four drums, five clues; one try used (one lamp out).",
    "Hard: five drums of 0–15, seven clues, two tries.",
    "Expert: six drums of 0–15 in one row, nine clues, one try; every drum inside the screen at 375×667 and 390×844.",
  ]),
  { game: "safecracker", name: "safecracker-5-tried", url: "safecracker.html?s=tried", cap: "A wrong try (Normal): a lamp goes out and the clues that try broke are struck through in red with a cross." },
  { game: "safecracker", name: "safecracker-6-win", url: "safecracker.html?s=win", cap: "Win: the pins slide in, the wheel spins, the door swings open on gold bars; “Cracked”." },
  { game: "safecracker", name: "safecracker-6-win", url: "safecracker.html?s=win", strip: [0.2, 0.6, 1.2, 1.9], cap: "Win, frame strip: pins, wheel, door." },
  { game: "safecracker", name: "safecracker-7-loss", url: "safecracker.html?s=loss", cap: "Loss: every lamp red, the clues the last try broke struck out, the drums roll to the right code in gold; “Locked out”." },
  { game: "safecracker", name: "safecracker-7-loss", url: "safecracker.html?s=loss", strip: [0.2, 0.6, 1.1, 1.5], cap: "Loss, frame strip." },
];
