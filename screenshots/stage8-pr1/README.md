# Stage 8 PR 1: the show kit (components sheet, /dev-design)

- `rest-<size>-<theme>[-rm].png`: the Show kit block at rest.
- `versus-<size>-<theme>[-rm].png`: the versus cell's motion, frames at 0, 150, 300, 420, 600, 900, 1200 and 2600 ms
  (the cards slide in and settle 2 px, the rule draws from its centre at 460 ms, the arc strikes at 780 ms and dims at
  2100 ms). `-rm` is reduced motion: each piece fades in place and the arc doesn't dim.
- `namedrop-<size>-<theme>[-rm].png`: a name dropping onto a blank card, frames at 0, 150, 300 and 420 ms (the blank fades
  beneath it).

Sizes 375×667 and 390×844, dark and light. Drawn by a scratch tool on the components screen harness (frames by pausing
the CSS animations).
