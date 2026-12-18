// The nine games, in the order of the contact sheets and the README. `captions` come from each page's
// "// captions:" header (see src/pages/<id>.js), so a game's pictures are described next to the code that draws them.
export const GAMES = [
  { id: "codebreaker", name: "Codebreaker", kind: "Puzzle · Logic", goal: "Crack the hidden colour code in as few tries as you can." },
  { id: "blueprint", name: "Blueprint", kind: "Puzzle · Pattern", goal: "Build the stack of blocks that casts the three shadows you are shown." },
  { id: "vault", name: "The Vault", kind: "Puzzle · Attention (proposed)", goal: "Pick Tumblers locks by deduction; between vaults, bank what you carry or risk the next." },
  { id: "vertigo", name: "Vertigo", kind: "Arcade · Action", goal: "The ball runs forward on its own: steer and hop along the suspended course without falling." },
  { id: "puckrush", name: "Puck Rush", kind: "Arcade · Sports (was Air Strike)", goal: "Air hockey against a keeper bot: every shot has to beat the mallet guarding the goal." },
  { id: "goldrush", name: "Gold Rush", kind: "Arcade · Retro (proposed)", goal: "Dig for gems, dodge rocks and beetles, then escape with your haul or go deeper." },
  { id: "reactor", name: "The Reactor", kind: "Arcade · Joulz", goal: "Keep heat, power and pressure in their bands, and run each emergency sequence." },
  { id: "divide", name: "The Divide", kind: "Arcade · Joulz, flagship, solo targets", goal: "Leave safe ground, enclose land, and keep your exposed trail from being cut." },
  { id: "outpost", name: "Outpost", kind: "Arcade · Strategy (new id)", goal: "Hold your outpost through every wave by building the right towers in the right places." },
  { id: "landing", name: "Landing Lights", kind: "Attention · real time, 75 s (new)", goal: "Draw each arriving plane a path to the runway of its colour; two planes touching ends the run." },
  { id: "untangle", name: "Untangle", kind: "Puzzle · Pattern (new)", goal: "Drag the dots until no two lines cross, in as few moves as par." },
  { id: "roundtrip", name: "Round Trip", kind: "Puzzle · Logic (new)", goal: "Draw one loop through every town, as short as you can; scored against the true shortest loop." },
  { id: "touchdown", name: "Touchdown", kind: "Arcade · Retro (new)", goal: "Thrust and turn against gravity and wind; land gently and level on each pad before the fuel runs out." },
  { id: "haul", name: "The Haul", kind: "Puzzle · Number (new)", goal: "Pick gold bars whose total hits the target exactly, without going over, as fast as you can." },
  { id: "truecolours", name: "True Colours", kind: "Puzzle · Speed (new)", goal: "A card flips: grab the object shown in its true colour, or, if none is, the one that shares nothing with the card." },
];
export const STATES = ["start", "play-a", "play-b", "win", "loss", "reveal", "easy", "normal", "hard", "expert"];
export const STATE_NAMES = { start: "Start", "play-a": "Play 1", "play-b": "Play 2", win: "Win", loss: "Loss", reveal: "Reveal", easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
export const SIZES = [[390, 844], [375, 667]];
