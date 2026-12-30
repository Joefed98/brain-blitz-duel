# Fragile · #26 · Speed

## Scope changed on 30 December

The controls, input stamp, aiming guide, demo, copy and review in `49cef93e1` have been withdrawn. The earlier [experiment and measurements](https://github.com/Joefed98/brain-blitz-duel/blob/49cef93e1/docs/audit-dec30/perfect/fragile.md) refer to revision 1. On the desktop check that build missed the 18.3 ms limit at 19.2 ms. The untouched revision 1 production build also missed at 21.2 ms. Those numbers say nothing about the performance of revision 2.

The revision 1 run appended in that commit is still stored unchanged. Its extra input tag has no bearing on the original revision 1 simulation. No generator deals it. The next comparison uses the revision 2 gameplay from [PR 1050](https://github.com/Joefed98/brain-blitz-duel/pull/1050) and covers performance only. Reset the renderer as well so that any retained optimisation has to earn its place against that version.

