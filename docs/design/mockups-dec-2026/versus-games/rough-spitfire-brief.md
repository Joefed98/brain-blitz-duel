# Rough Spitfire on two phones: the brief

Joe agreed on 26 December 2026: a rough Spitfire that two people can fly, before any more art. **Not started.** It is app code, so it
needs its own session and branch.

**It doesn't need the live server to be switched on.** The live work already has a small server for two phones on the same Wi-Fi
(`scripts/live-play-server.ts` on `claude/live-consolidation-dec26`, used by `scripts/live-rally-play.ts`), with `?lag=80` to add delay and
the numbers as options.

**Build:** plain triangles on a flat sky, the ring, the storm, five cells each. Tilt to steer and tap to fire, with
slide to steer and lift to fire for anyone without tilt. How a tilt becomes an input is in the README. The rules
are on the gallery page, and rough numbers are in `source/measure/spitfire.mjs`.

**Try both controls against each other**, tilt against thumb, with the steadying rule on and off, and store which one each player used.

**What it has to answer:**

1. Can people keep a rival in the beam by tilting, without being told how?
2. How much do real hands shake, and does the better control win? The scripted figure rests on a guess, and
   this test has to come before any rated play. Until then tilt and thumb are rated separately (Joe, 27 December 2026).
3. Does the better player win? Scripted ones only managed 61 in 100 against a beginner.
4. Do rounds end before the clock? Half the scripted ones didn't.
5. Is it still fair and fun with 80 ms added, and with 160?
6. Does tilting hold up sitting, standing and lying down, and does an iPhone ask for motion again another day?

**Then stop.** If 1, 2 or 3 is a no, change the aim or drop the game before drawing anything else.
