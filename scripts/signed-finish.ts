/**
 * Games whose signed look draws its own win and loss from the real end of the round, never the frame's shared light on the
 * board's edge (25 Dec 2026). puzzle-frame-check leaves its shared-light lines out for them; signed-finish-check wins and
 * loses each one for real in their place.
 */
export const SIGNED_FINISH: Readonly<Record<string, string>> = {
  kakuro: "docs/build-dec-2026/differences/kakuro.md",
  numpyramid: "docs/build-dec-2026/differences/numpyramid.md",
  target: "docs/build-dec-2026/differences/target.md",
  wordsearch: "docs/build-dec-2026/differences/wordsearch.md",
  numhunt: "docs/build-dec-2026/differences/numhunt.md",
};
