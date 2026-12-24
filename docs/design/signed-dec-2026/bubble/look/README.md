# Coral Pop: the crab redrawn (December 2026)

An independent design review found that round 5's crab read as a skull and crossbones. This replaces that one icon. Pictures only.

- `sheet.jpg`: the current mid-play beside the new one at both phone sizes, and every bubble at its playing size.
- `mid-390x844.webp` and `mid-375x667.webp`: the new mid-play. Only the red bubbles differ from round 5.
- `close-390x844.webp`: every bubble close up.
- `source/assets/icon-crab.webp`: the crab to build from. It replaces `../../round-5/bubble/source/assets/icon-crab.webp`.

The crab has a round shell with its eyes on stalks, two open claws held up and three small legs a side. It sits a touch low so the bubble's highlight misses the claws. Its colour, relief and light are the other icons'.

Round 5's start, win and loss pictures still show the old crab.

## How it was made

`source/crab.py` draws the outline and renders it in Blender with round 5's `icons.py`. Run round 5's `serve.mjs`, then `source/shot.mjs`, then `source/sheet.mjs`.
