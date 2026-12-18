// The nine games, in the order of the contact sheets and the README. `captions` come from each page's
// "// captions:" header (see src/pages/<id>.js), so a game's pictures are described next to the code that draws them.
export const GAMES = [
  { id: "codebreaker", name: "Codebreaker", kind: "Puzzle · Logic", goal: "Crack the hidden colour code in as few tries as you can." },
  { id: "blueprint", name: "Blueprint", kind: "Puzzle · Pattern", goal: "Build the stack of blocks that casts the three shadows you are shown." },
  { id: "vault", name: "The Vault", kind: "Puzzle · Attention (proposed)", goal: "Crack a run of vaults and decide, after each, whether to bank what you carry or risk the next." },
  { id: "vertigo", name: "Vertigo", kind: "Arcade · Action", goal: "Roll the ball across the suspended course to the far platform, as fast as you can without falling." },
  { id: "airstrike", name: "Air Strike", kind: "Arcade · Sports", goal: "Score goals at air hockey past barriers, and hit the aim pads on the way." },
  { id: "goldrush", name: "Gold Rush", kind: "Arcade · Retro (proposed)", goal: "Dig for gems, dodge rocks and beetles, then escape with your haul or go deeper." },
  { id: "reactor", name: "The Reactor", kind: "Arcade · Joulz", goal: "Keep heat, power and pressure in their bands, and run each emergency sequence." },
  { id: "divide", name: "The Divide", kind: "Arcade · Joulz, flagship, solo targets", goal: "Leave safe ground, enclose land, and keep your exposed trail from being cut." },
  { id: "outpost", name: "Outpost", kind: "Arcade · Strategy (new id)", goal: "Hold your outpost through every wave by building the right towers in the right places." },
];
export const STATES = ["start", "play-a", "play-b", "win", "loss", "easy", "normal", "hard", "expert"];
export const STATE_NAMES = { start: "Start", "play-a": "Play 1", "play-b": "Play 2", win: "Win", loss: "Loss", easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
export const SIZES = [[390, 844], [375, 667]];
