// Shared by the five rough games: a seeded generator and small helpers. Plain script, no build step.
// Rough page only: a real build uses whole-number physics so the phone and the server never round differently.
(function (root) {
  const G = (root.JZ = root.JZ || {});
  G.TICK = 60;
  G.rng = function (seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
    next.pick = (list) => list[Math.floor(next() * list.length)];
    next.range = (lo, hi) => lo + next() * (hi - lo);
    next.shuffle = (list) => {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };
    return next;
  };
  G.clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  G.line = (max, got, of) => Math.floor((max * G.clamp(got, 0, of)) / of);
  G.LEVELS = ["Easy", "Normal", "Hard", "Expert"];
  G.games = G.games || {};
  // middle score of 100 rounds by three simulated players, Easy to Expert: beginner, good, great
  G.BANDS = {"flip":[[89,160,200],[90,167,190],[74,155,195],[22,92,185]],"surf":[[54,158,180],[60,148,180],[63,134,178],[61,108,160]],"bombs":[[94,168,200],[71,168,200],[66,148,200],[44,136,200]],"match":[[92,170,184],[79,156,177],[58,100,175],[60,88,173]],"words":[[110,190,200],[103,180,200],[92,146,200],[78,137,200]]};
  if (typeof module !== "undefined") module.exports = G;
})(typeof window !== "undefined" ? window : globalThis);
