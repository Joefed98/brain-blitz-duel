/**
 * Crazy Golf golfRev 7's changed pars (23 Dec 2026): the windmill holes whose par the club's 0.1 s swing moved, out of
 * 712 windmill holes and levels; every other par is golfRev 6's (minigolfHolesBankV6.server.ts). Built by
 * `bun scripts/minigolf-pars-v7.ts` (its rule is told there). Server-only.
 */
export const MINIGOLF_PARS_V7: Readonly<Record<string, number>> = {
  "610:expert": 6, // was 5
  "613:normal": 6, // was 5
  "613:expert": 5, // was 6
  "617:normal": 4, // was 5
  "909:expert": 4, // was 3
  "1000:expert": 5, // was 4
  "1011:expert": 4, // was 3
  "1107:hard": 4, // was 5
  "1107:expert": 6, // was 4
  "1108:expert": 5, // was 6
  "1110:normal": 3, // was 4
  "1114:expert": 6, // was 5
  "1207:expert": 5, // was 3
  "1211:expert": 4, // was 5
  "1513:normal": 4, // was 3
  "1816:expert": 3, // was 4
};
