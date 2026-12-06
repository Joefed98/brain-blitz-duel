# Held check edit: offline-media-refresh-check, the lazy Lovable sound count (#631)

**APPLIED on #631 with Joe's approval, 6 Dec 2026 (line 165, 134 to 121).** The merged batch's line (114 to 101) is the captain's to apply on the same approval.

## Why it fails

#631 (the 63 voice lines) replaces 13 voice files that were Lovable copies pinned in
`assets-archive/lovable-sounds/sources.json` (round1 to round7, prepareToDuel, finalRound, gg, roundTaken, roundLost,
winnerIs; precedent: befa221db). It removes their 13 records from `sources.json`, so they are no longer "copied Lovable
sounds" and no longer lazy media. `sources.json` goes from 150 records to 137, and the check's count of lazy copied
Lovable sounds drops by those 13:

    FAIL 134 copied Lovable sounds are lazy (got 121)

This is the same kind of edit as the count change Joe approved for #639 (pins leaving). It is not a regression: the 13
files are our own recordings now, and they are in the install download like any other kept file.

## On #631 alone (base main): scripts/offline-media-refresh-check.ts line 165

OLD:

    check(lazyReal.length === 134, `134 copied Lovable sounds are lazy (got ${lazyReal.length})`);  // Changed with Joe's approval, 18 Nov 2026 (new sounds switched on): pz_safe_open deleted

NEW:

    check(lazyReal.length === 121, `121 copied Lovable sounds are lazy (got ${lazyReal.length})`);  // Changed with Joe's approval, 18 Nov 2026 (new sounds switched on): pz_safe_open deleted; Changed with Joe's approval, 6 Dec 2026: the 13 voice lines' pins left (63 voice lines)

## On the merged batch (after #639's approved line)

The same line reads `114` there (the captain's run: "114 vs 101"). It becomes `101` (114 minus the same 13):

OLD: `lazyReal.length === 114`, `114 copied Lovable sounds are lazy`
NEW: `lazyReal.length === 101`, `101 copied Lovable sounds are lazy`, with the same 6 Dec 2026 comment.

Whichever merge lands second needs only its own number: 134 to 121 on #631 alone, 114 to 101 on the batch.
