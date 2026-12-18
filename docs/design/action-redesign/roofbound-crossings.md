# Roofbound · crossing review

[Before and after](crossings.webp) · [Four gates at both sizes](roof-route.webp) · [Uninterrupted 60 fps MP4](roof-route.mp4) · [Per-frame measurements](roof-contact.csv)

![Identical crops at ticks 86, 147, 208 and 269](crossings.webp)

## What changed

The old screen-aligned crop was 62% of the Captain's height in width. It stayed upright when he leaned into the roll. That cut through his helmet and cape on all four crossings. The lit brush now draws the whole figure at the existing rotation. Its round boot stroke ends at the contact anchor because the planted boot's centre sits half a stroke width above it. The old crop had also hidden the lower part of the boots.

The old PERFECT effect rose from 52% of the arena height. Its glow reached into the helmet and route-marker area. The same effect now rises between WALL and FLOW, starting 38 CSS pixels below the arena top. Feedback duration, roll, lift, camera, scenery and route cues are unchanged. The roll and sprite rotation matched the prior build on every recorded tick.

## One replay, both viewports

The sheet pairs 390 × 844 and 375 × 667 at each moment. The recording shows both play canvases and their cave extensions side by side. The shared 52 px header is omitted. The video contains ticks 48 through 315 inclusive, 268 consecutive frames at 60 fps. It was rendered offline from the real revision 15 Normal simulation on seed 8. The input sequence earned four perfects with no saves. Wall names refer to the fixed cave. The camera turns with the runner.

| Open surface | Approach | Input | Crossing | Touchdown | Landed frame | PERFECT at gate |
|---|---:|---|---:|---:|---:|---:|
| Left wall | 64 | Swipe left at 77 | 86 | 95 | 96 | 100 |
| Right wall | 125 | Tap at 138 | 147 | 156 | 157 | 161 |
| Ceiling | 186 | Swipe right at 199 | 208 | 217 | 218 | 222 |
| Floor | 247 | Tap at 260 | 269 | 278 | 279 | 283 |

## Bounds and feedback

A temporary Chromium probe isolated the Captain draw on a transparent canvas and compared it to the same lit sprite on a larger surface without the old screen crop. It measured 536 recorded views plus 168 additional pose samples covering all four levels, starting walls and transfer phases. The outer edges and count of pixels with nonzero alpha matched the larger reference in all 704 views at the same origin. In 61 views a few alpha values differed, at most eight pixels per draw. The CSV records those differences. The extra samples exercise the renderer separately from the replay. No production instrumentation or assertion changes are included.

| Measurement | 390 × 844 | 375 × 667 |
|---|---:|---:|
| Recorded views with a clipped silhouette | 0 / 268 | 0 / 268 |
| Maximum planted sole error, CSS px | 0.60 | 0.90 |
| Maximum contact-anchor error, CSS px | < 0.001 | < 0.001 |
| Maximum projected gate-edge error, CSS px | < 0.001 | < 0.001 |
| Minimum PERFECT clearance to Captain, CSS px | 358 | 263 |
| Minimum PERFECT clearance to mint markers, CSS px | ≥ 115 | ≥ 67 |

Roofbound tests wall contact and gate intervals. It has no rectangular body hit box. For all 543 contact samples I projected the current wall normal during takeoff and the target wall normal on arrival, using the sim's four-tick contact windows. I measured the lowest nontransparent boot pixel edge against that contact line, excluding the decorative lava glow. Across 9,474 projected gate-edge samples I compared the face midpoint to the independent perspective projection of the first and last hazard ticks, before cave downsampling. The airborne part has no wall contact.

The feedback probe measured the entire nonzero-alpha text effect including its glow against the Captain's uppermost ink. The mint measurement uses the uppermost projected chevron vertex with six pixels of padding for the outline and cave scaling. At each size there were 108 visible feedback frames, including 60 with chevrons. The table reports minimum vertical clearances on this route.

## Checks

The following checks passed using the unchanged scripts.

- `action-redesign-check` including all 32 base grades and all-level server replay proofs
- `art-check`
- `design-lint-check`
- `reduced-motion-end-check`
- `tsc --noEmit -p tsconfig.json`

The isolated `arcade-play-check flip` met the frame limits of 29.5 ms relative and 33.4 ms absolute, and the movement limit of 45 px per tick. The unchanged fixed-aspect comparison at lines 699–700 failed on all four portrait sizes.

```text
[1/1] FAIL flip: layout 375x667: arena 375.0x599.0 is not the 390:730 world aspect
FAIL flip       runs  1 · ticks  957 · timer 60→45 s · frame 21.1 ms (baseline 17.0) · max step 44.2 px/tick (runner at tick 77)
       layout 375x667: arena 375.0x599.0 is not the 390:730 world aspect
       layout 390x700: arena 390.0x632.0 is not the 390:730 world aspect
       layout 390x844: arena 390.0x776.0 is not the 390:730 world aspect
       layout 430x932: arena 430.0x864.0 is not the 390:730 world aspect
FAIL: 1 of 1 arcade games: flip
```

The measurements use /usr/bin/chromium through the local shim. The offline replay video does not measure wall-clock performance. The portrait study from Round 4 was rejected and remains outside production.
