/* Iron Wall, round 5: round 4's ruined town carried on up both sides of the road most of the way to the horizon, so
   the middle distance reads as town, not empty sand. The far blocks continue round 4's rows off the road (their
   nearest wall at least 232 px from the centre line, as today's scenery band), growing a little in plot size with
   distance so the rows keep their rhythm, while drawing smaller and smaller towards the horizon. They are added to
   round 4's house list, so round 4's house drawing, sorting and town items do the rest. Display only. */
(function () {
  "use strict";
  const AR = window.AR, I3 = AR.iron3, I4 = AR.iron4;
  const S = I3.S, VPX = 195;
  const H = (i) => { const x = Math.sin(i * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
  const near = I4.HOUSES.slice();
  const tones = near.map((b) => b.tone);
  const Z0 = 1250, Z1 = 9000;
  // aerial haze: far blocks fade towards the dust-lit sand colour, so the town recedes instead of turning to noise
  const mix = (a, b, k) => "#" + [0, 2, 4].map((i) => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - k) + parseInt(b.slice(1 + i, 3 + i), 16) * k).toString(16).padStart(2, "0")).join("");
  const SAND = "#C9A47F";
  let n = 5000;
  for (const side of [-1, 1]) {
    for (let z = Z0 + (side > 0 ? 40 : 0); z < Z1;) {
      const f = Math.pow(z / 1100, 0.75); // plot scale: a bit bigger with distance, so the rows don't turn to noise
      const maxOut = VPX / S(z) + 40; // as far out as the screen's edge shows at this depth
      let o = 232 + H(n) * 14 * f;
      const depth = (32 + H(n + 1) * 22) * f;
      while (o < maxOut) {
        n++;
        const w = (58 + H(n + 2) * 22) * f;
        if (H(n + 3) > 0.07) {
          HOUSE(side, o, o + w, z + H(n + 4) * 8 * f, depth, n);
        }
        o += w + (10 + H(n + 5) * 14) * f;
      }
      z += (depth + (14 + H(n + 6) * 26) * f);
    }
  }
  function HOUSE(side, o0, o1, z0, depth, id) {
    const f = Math.pow(z0 / 1100, 0.75);
    const hz = Math.min(0.62, Math.pow((z0 - Z0) / (Z1 - Z0), 0.7) * 0.62);
    const base = tones[Math.floor(H(id + 8) * tones.length)];
    I4.HOUSES.push({ side, o0, o1, z0, z1: z0 + depth, st: Math.min(5, Math.round((1 + (H(id + 7) < 0.45 ? 1 : 0)) * f)),
      tone: [mix(base[0], SAND, hz), mix(base[1], SAND, hz * 0.9)], roof: H(id + 9) < 0.55 ? "gable" : "flat", broken: H(id + 10), id });
  }
  AR.iron5 = { farCount: I4.HOUSES.length - near.length };
})();
