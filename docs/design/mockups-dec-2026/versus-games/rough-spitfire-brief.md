# Rough Spitfire on two phones: the brief

Joe agreed on 26 December 2026: a rough Spitfire that two people can fly, before any more art. **Not started.** It is app code, so it
needs its own session and branch.

**It doesn't need the live server to be switched on.** The live work already has a small server for two phones on the same Wi-Fi
(`scripts/live-play-server.ts` on `claude/live-consolidation-dec26`, used by `scripts/live-rally-play.ts`), with `?lag=80` to add delay and
the numbers as options.

**Build:** plain triangles on a flat sky, the ring, the storm, five cells each. One thumb: slide to steer, lift to fire. The rules
are on the gallery page, and rough numbers are in `source/measure/spitfire.mjs`.

**Try both controls**, switched by an option: one thumb (lift to fire), and slide plus a guns button.

**What it has to answer:**

1. Can people keep a rival in the beam with a thumb, without being told how?
2. Does lifting to fire feel like nerve, or do people fire by accident?
3. Does the better player win? Scripted ones only managed 61 in 100 against a beginner.
4. Do rounds end before the clock? Half the scripted ones didn't.
5. Is it still fair and fun with 80 ms added, and with 160?

**Then stop.** If 1, 2 or 3 is a no, change the aim or drop the game before drawing anything else.
