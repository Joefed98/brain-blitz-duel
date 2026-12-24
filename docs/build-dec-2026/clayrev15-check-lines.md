# Pull! `clayRev 15`: the check lines and the fixture that need Joe's yes

Written 24 Dec 2026. Nothing here is changed on the branch: until it is, `clayshoot-agreed-check` and `speed-demos-check` fail
because rooms deal clayRev 15, and `deal-identity-check` fails one line more than its base. Every line was tried on a throwaway copy: clayshoot-agreed-check then passes 6,308 checks (200 on
60 of 60 deals at every level) and speed-demos-check 54 of 54. No limit moves; only the stamp and the body it is measured with.

## `scripts/clayshoot-agreed-check.ts`

| Line | Before | After |
| --- | --- | --- |
| 118 | `ok(p.clayRev === 14 && !s0.dp ...` | `ok(p.clayRev === 15 && !s0.dp ...` |
| 118, its label | `clayRev 14, no gold, streak or Overcharge` | `clayRev 15, no gold, streak or Overcharge` |
| 127 | `clayTallFlight(side[i]!, launchY[i]!, vx[i]!, vy[i]!)` | `clayTallFlight(side[i]!, launchY[i]!, vx[i]!, vy[i]!, s0.body)` |
| 197 | `... - Math.round(by)) <= 30)` | `... - Math.round(by)) <= s0.body!.r)` |
| 219 | `play({ type: "clayshoot", clayRev: 14, seed: ...` | `play({ type: "clayshoot", clayRev: 15, seed: ...` |

## `scripts/speed-demos-check.ts`

| Line | Before | After |
| --- | --- | --- |
| 11, comment | `(whackRev 8, tenRev 9, clayRev 14)` | `(whackRev 8, tenRev 9, clayRev 15)` |
| 25 | `import { CLAY_REV_AGREED } from` | `import { CLAY_REV_BODY } from` |
| 45 | `clayshoot: ["clayRev", CLAY_REV_AGREED]` | `clayshoot: ["clayRev", CLAY_REV_BODY]` |
| 99 | `p\.clayRev !== CLAY_REV_AGREED\) return null/.test(src), "Pull!'s demo plays only on clayRev 14 (older demos stop)"` | `p\.clayRev !== CLAY_REV_BODY\) return null/.test(src), "Pull!'s demo plays only on clayRev 15 (older demos stop)"` |
| 100 | `CLAY_REV_AGREED === 14, "the rules' stamps are 8, 9 and 14"` | `CLAY_REV_BODY === 15, "the rules' stamps are 8, 9 and 15"` |
| 114 | `whackRev 8, tenRev 9 and clayRev 14, each` | `whackRev 8, tenRev 9 and clayRev 15, each` |

With them, `src/lib/duel/introDemo.functions.ts:366`: `p.clayRev !== CLAY_REV_AGREED` becomes `p.clayRev !== CLAY_REV_BODY` (and its
import). Until then the intro keeps playing the clayRev 14 demo, with the smaller clays.

## `scripts/deal-identity-lib.ts`

| Line | Before | After |
| --- | --- | --- |
| 157, the end of `POST_RECORDING_PINS` | `"pinballPreTall", "goldrushPreDeep"];` | `"pinballPreTall", "goldrushPreDeep", "clayPreBody"];` |

The new pin is newer than the check's recording, like the others in that list. With it the check fails the same 88 lines as the
base branch, none of them this change's; without it, 89.

## `scripts/fixtures/speed-demos.json`, Pull!'s row only (`bun scripts/speed-demos-record.ts`)

| | Before | After |
| --- | --- | --- |
| `puzzle.clayRev` | 14 | 15 |
| `input_log.run` | `2107625504\|199\|90:11:312:329:0:0,318:11:268:336...` | `2107625504\|199\|90:11:314:329:0:0,318:11:270:336...` |
| `proof.clayshoot` | 199, elite | 199, elite |

Bonk's and Tenfall's rows stay byte for byte. The saved demo itself is written later by the "Save intro demos" step, as before.
