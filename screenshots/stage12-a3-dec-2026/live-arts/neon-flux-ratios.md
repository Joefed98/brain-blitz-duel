# Neon Flux name colour: measured contrast on every card art

scripts/shots/name-colour-measure.tsx: the letters' darkest paint (5th percentile) against the brightest of what is drawn 1–3 device px round them (95th percentile), PlayerCard (full, 358 px) and the mini card (112 px), under Reduce Motion (the slide held at its start, no hum). Today lowest 1.95:1 (128 of 128 under 4.5); redrawn lowest 5.56:1 (0 under).

Every other moment of the slide: the letters' darkest paint is held at relative luminance 0.30 (`FLUX_FLOOR`) and the light round them is at most 0.018 on every card art. The hum dims the whole name, dark edge included, to 0.96 at most, letting the art (at most 0.148 under any name) show through both: at least (0.96 × 0.30 + 0.04 × 0.148 + 0.05) / (0.96 × 0.018 + 0.04 × 0.148 + 0.05) = 4.7:1.

| Card art | Card | Today (dark / light) | Redrawn (dark / light) |
| --- | --- | --- | --- |
| aurora | full | 2.28 / 2.28 | 6.65 / 6.65 |
| aurora | mini | 2.28 / 2.28 | 6.24 / 6.24 |
| bolt-stripes | full | 2.23 / 2.23 | 6.5 / 6.5 |
| bolt-stripes | mini | 2.27 / 2.27 | 6.21 / 6.21 |
| circuit | full | 2.04 / 2.04 | 5.98 / 5.98 |
| circuit | mini | 2.25 / 2.25 | 6.13 / 6.13 |
| crimson | full | 2.25 / 2.25 | 6.62 / 6.62 |
| crimson | mini | 2.27 / 2.27 | 6.23 / 6.23 |
| diamond-plate | full | 1.98 / 1.98 | 5.77 / 5.77 |
| diamond-plate | mini | 2.23 / 2.23 | 6.04 / 6.04 |
| dots | full | 2.26 / 2.26 | 6.66 / 6.66 |
| dots | mini | 2.27 / 2.27 | 6.23 / 6.23 |
| emerald | full | 2.01 / 2.01 | 5.98 / 5.98 |
| emerald | mini | 2.26 / 2.26 | 6.18 / 6.18 |
| frost | full | 2.14 / 2.14 | 6.24 / 6.24 |
| frost | mini | 2.24 / 2.24 | 6.11 / 6.11 |
| galaxy | full | 2.2 / 2.2 | 6.4 / 6.4 |
| galaxy | mini | 2.26 / 2.26 | 6.22 / 6.22 |
| gold-circuit | full | 2.14 / 2.14 | 6.33 / 6.33 |
| gold-circuit | mini | 2.26 / 2.26 | 6.16 / 6.16 |
| grid | full | 2.24 / 2.24 | 6.48 / 6.48 |
| grid | mini | 2.27 / 2.27 | 6.21 / 6.21 |
| grid-runner | full | 2.15 / 2.15 | 6.36 / 6.36 |
| grid-runner | mini | 2.26 / 2.26 | 6.2 / 6.2 |
| hexes | full | 2.23 / 2.23 | 6.48 / 6.48 |
| hexes | mini | 2.26 / 2.26 | 6.21 / 6.21 |
| joulz-navy | full | 2.21 / 2.21 | 6.42 / 6.42 |
| joulz-navy | mini | 2.25 / 2.25 | 6.17 / 6.17 |
| lava | full | 2.28 / 2.28 | 6.66 / 6.66 |
| lava | mini | 2.27 / 2.27 | 6.24 / 6.24 |
| neon-circuit | full | 2.09 / 2.09 | 5.83 / 5.83 |
| neon-circuit | mini | 2.26 / 2.26 | 6.17 / 6.17 |
| neon-city | full | 2.22 / 2.22 | 6.45 / 6.45 |
| neon-city | mini | 2.26 / 2.26 | 6.21 / 6.21 |
| neon-pulse | full | 2.19 / 2.19 | 6.21 / 6.21 |
| neon-pulse | mini | 2.26 / 2.26 | 6.18 / 6.18 |
| neon-skyline | full | 2.01 / 2.01 | 6.09 / 6.09 |
| neon-skyline | mini | 2.26 / 2.26 | 6.18 / 6.18 |
| neon-wave | full | 2.12 / 2.12 | 6.15 / 6.15 |
| neon-wave | mini | 2.25 / 2.25 | 6.15 / 6.15 |
| royal | full | 2.1 / 2.1 | 5.92 / 5.92 |
| royal | mini | 2.21 / 2.21 | 6 / 6 |
| static | full | 2.21 / 2.21 | 6.42 / 6.42 |
| static | mini | 2.25 / 2.25 | 6.17 / 6.17 |
| sunburst | full | 2.02 / 2.02 | 6.05 / 6.05 |
| sunburst | mini | 2.23 / 2.23 | 6.08 / 6.08 |
| sunset | full | 2.16 / 2.16 | 6.37 / 6.37 |
| sunset | mini | 2.26 / 2.26 | 6.21 / 6.21 |
| tier.charge | full | 2.28 / 2.28 | 6.66 / 6.66 |
| tier.charge | mini | 2.28 / 2.28 | 6.23 / 6.23 |
| tier.lightning | full | 2.12 / 2.12 | 5.81 / 5.81 |
| tier.lightning | mini | 2.23 / 2.23 | 6.16 / 6.16 |
| tier.spark | full | 2.26 / 2.26 | 6.64 / 6.64 |
| tier.spark | mini | 2.27 / 2.27 | 6.23 / 6.23 |
| tier.storm | full | 2.07 / 2.07 | 5.98 / 5.98 |
| tier.storm | mini | 2.25 / 2.25 | 6.21 / 6.21 |
| tier.surge | full | 2.26 / 2.26 | 6.59 / 6.59 |
| tier.surge | mini | 2.27 / 2.27 | 6.22 / 6.22 |
| tier.top-500 | full | 1.99 / 1.95 | 5.69 / 5.56 |
| tier.top-500 | mini | 2.23 / 2.23 | 6.07 / 6.07 |
| tier.volt | full | 2.25 / 2.25 | 6.57 / 6.57 |
| tier.volt | mini | 2.27 / 2.27 | 6.22 / 6.22 |
| waves | full | 2.04 / 2.04 | 5.86 / 5.86 |
| waves | mini | 2.25 / 2.25 | 6.13 / 6.13 |
