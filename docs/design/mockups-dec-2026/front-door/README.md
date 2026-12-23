# Joulz · Front door

Joe, pick one letter per sheet. Open the icon sheet at 100% to judge the small sizes.

## 1 · [App icons](icons.png)

| Option | Idea | 1024 × 1024 PNGs |
| --- | --- | --- |
| A · Black block | A solid black bolt stands above satin gold, with a gold reflection along its side and a soft shadow. | [Master](icons/A-master.png) · [Maskable](icons/A-maskable.png) |
| B · Raised gold on gold | A recessed dark edge separates the struck bolt from the medal at small sizes. | [Master](icons/B-master.png) · [Maskable](icons/B-maskable.png) |
| C · Solid gold, lit from within | Warm light escapes from under the bevel and falls away into Joulz black. | [Master](icons/C-master.png) · [Maskable](icons/C-maskable.png) |
| D · Black enamel | A polished gold rim frames a sunken black face so the bolt reads as an outline. | [Master](icons/D-master.png) · [Maskable](icons/D-maskable.png) |

All four widen the six-point Charge bolt. The metal, bevels and shadows are Blender Cycles renders. C adds a halo from the silhouette. The cyan circle on the sheet marks the central 80% diameter and stays off the exports. Camera and Mail flank the actual-size samples on light and dark home-screen strips.

![Four metal finishes and size tests](icons.png)

## 2 · [Opening Joulz](opening.png)

- **A · Power up · 800 ms** — The bolt fills with gold and shrinks into the Play button as its label fades in.
- **B · Live wire · 640 ms** — A cyan arc under the wordmark widens into the gap above Today and fades.
- **C · Pilot dial · 920 ms** — A ring ticks around the enamel bolt, then the mark shrinks into the player avatar.

These times assume Home is ready. Skip ahead on a warm start. On a slow start, hold the middle pose until Home can appear. Keep Home in its final position throughout the last 200 ms. With reduced motion, crossfade directly to Home in 120 ms.

The redraw uses the new-player Gridlock state. At 375 × 667, smaller tile art, closer spacing and a shorter bottom inset keep Daily Arcade and Play friends visible. Both sizes use the four-tab layout with Shop off.

![Three launch sequences at two sizes](opening.png)

## 3 · [In-app waits](in-app.png)

- **A · Orbit** — A small cyan arc turns beside “Loading scores” while six Leaderboards rows hold their places.
- **B · Relay** — Three angled bars pulse in sequence inside the Join from link button while it says “Joining”.
- **C · Charge** — A bolt fills beside “Loading words” in the Nucleus round intro, then gives way to Ready.

These are redraws of Leaderboards, JoinFromLink and RoundIntro with sample player and room data. Under reduced motion the arc and bars hold still and the bolt fills in four steps. None of these waits adds a delay.

![Three waits in context at both sizes](in-app.png)
