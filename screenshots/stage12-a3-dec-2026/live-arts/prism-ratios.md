# Prism name colour: measured contrast on every card art

scripts/shots/name-colour-measure.tsx: the letters' darkest paint (5th percentile) against the brightest of what is drawn 1–3 device px round them (95th percentile), PlayerCard (full, 358 px) and the mini card (112 px), under Reduce Motion (the slide held at its start). Today lowest 1.21:1 (128 of 128 under 4.5); redrawn lowest 6.11:1 (0 under).

Every other moment of the slide: the letters' darkest paint is held at relative luminance 0.30 wherever the bar sits (`PRISM_FLOOR`), and the light round them is at most 0.016 on every card art, so at least (0.30 + 0.05) / (0.016 + 0.05) = 5.3:1.

| Card art | Card | Today (dark / light) | Redrawn (dark / light) |
| --- | --- | --- | --- |
| aurora | full | 3.76 / 3.76 | 7.51 / 7.51 |
| aurora | mini | 4.3 / 4.3 | 7.91 / 7.91 |
| bolt-stripes | full | 3.5 / 3.5 | 7.35 / 7.35 |
| bolt-stripes | mini | 4.28 / 4.28 | 7.88 / 7.88 |
| circuit | full | 1.97 / 1.97 | 6.7 / 6.7 |
| circuit | mini | 4.14 / 4.14 | 7.79 / 7.79 |
| crimson | full | 3.57 / 3.57 | 7.43 / 7.43 |
| crimson | mini | 4.29 / 4.29 | 7.9 / 7.9 |
| diamond-plate | full | 1.33 / 1.33 | 6.32 / 6.32 |
| diamond-plate | mini | 3.97 / 3.97 | 7.7 / 7.7 |
| dots | full | 3.66 / 3.66 | 7.51 / 7.51 |
| dots | mini | 4.3 / 4.3 | 7.91 / 7.91 |
| emerald | full | 1.38 / 1.38 | 7.06 / 7.06 |
| emerald | mini | 4.25 / 4.25 | 7.88 / 7.88 |
| frost | full | 2.4 / 2.4 | 7.01 / 7.01 |
| frost | mini | 4.08 / 4.08 | 7.77 / 7.77 |
| galaxy | full | 3.15 / 3.15 | 7.21 / 7.21 |
| galaxy | mini | 4.28 / 4.28 | 7.89 / 7.89 |
| gold-circuit | full | 2.06 / 2.06 | 7.15 / 7.15 |
| gold-circuit | mini | 4.22 / 4.22 | 7.81 / 7.81 |
| grid | full | 3.43 / 3.43 | 7.3 / 7.3 |
| grid | mini | 4.28 / 4.28 | 7.88 / 7.88 |
| grid-runner | full | 2.57 / 2.57 | 7.28 / 7.28 |
| grid-runner | mini | 4.24 / 4.24 | 7.87 / 7.87 |
| hexes | full | 3.05 / 3.05 | 7.28 / 7.28 |
| hexes | mini | 4.28 / 4.28 | 7.88 / 7.88 |
| joulz-navy | full | 3.29 / 3.29 | 7.24 / 7.24 |
| joulz-navy | mini | 4.22 / 4.22 | 7.84 / 7.84 |
| lava | full | 3.77 / 3.77 | 7.51 / 7.51 |
| lava | mini | 4.3 / 4.3 | 7.91 / 7.91 |
| neon-circuit | full | 2.22 / 2.22 | 6.58 / 6.58 |
| neon-circuit | mini | 4.24 / 4.24 | 7.85 / 7.85 |
| neon-city | full | 3.35 / 3.35 | 7.27 / 7.27 |
| neon-city | mini | 4.28 / 4.28 | 7.88 / 7.88 |
| neon-pulse | full | 2.99 / 2.99 | 7.01 / 7.01 |
| neon-pulse | mini | 4.23 / 4.23 | 7.85 / 7.85 |
| neon-skyline | full | 2.07 / 2.07 | 6.74 / 6.74 |
| neon-skyline | mini | 4.15 / 4.15 | 7.83 / 7.83 |
| neon-wave | full | 2.17 / 2.17 | 7.12 / 7.12 |
| neon-wave | mini | 4.11 / 4.11 | 7.82 / 7.82 |
| royal | full | 2.17 / 2.17 | 6.63 / 6.63 |
| royal | mini | 3.87 / 3.87 | 7.58 / 7.58 |
| static | full | 3.18 / 3.18 | 7.25 / 7.25 |
| static | mini | 4.17 / 4.17 | 7.84 / 7.84 |
| sunburst | full | 1.74 / 1.74 | 7.34 / 7.34 |
| sunburst | mini | 4.07 / 4.07 | 7.74 / 7.74 |
| sunset | full | 2.28 / 2.28 | 7.13 / 7.13 |
| sunset | mini | 4.21 / 4.21 | 7.87 / 7.87 |
| tier.charge | full | 3.83 / 3.83 | 7.52 / 7.52 |
| tier.charge | mini | 4.3 / 4.3 | 7.91 / 7.91 |
| tier.lightning | full | 1.98 / 1.98 | 7.02 / 7.02 |
| tier.lightning | mini | 4.03 / 4.03 | 7.81 / 7.81 |
| tier.spark | full | 3.69 / 3.69 | 7.46 / 7.46 |
| tier.spark | mini | 4.29 / 4.29 | 7.9 / 7.9 |
| tier.storm | full | 1.3 / 1.3 | 6.75 / 6.75 |
| tier.storm | mini | 4.17 / 4.17 | 7.83 / 7.83 |
| tier.surge | full | 3.66 / 3.66 | 7.44 / 7.44 |
| tier.surge | mini | 4.29 / 4.29 | 7.9 / 7.9 |
| tier.top-500 | full | 1.42 / 1.28 | 6.34 / 6.11 |
| tier.top-500 | mini | 3.97 / 3.97 | 7.7 / 7.7 |
| tier.volt | full | 3.64 / 3.64 | 7.41 / 7.41 |
| tier.volt | mini | 4.3 / 4.3 | 7.9 / 7.9 |
| waves | full | 1.21 / 1.21 | 6.46 / 6.46 |
| waves | mini | 4.05 / 4.05 | 7.82 / 7.82 |
