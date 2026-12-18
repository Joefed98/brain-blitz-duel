# Puck Rush (Sports, `puckrush`, was "Air Strike")

**Goal:** score a target number of goals at air hockey past a keeper bot that guards the goal.

Clip (8 s): [GIF](../../../../screenshots/new-games-dec-2026/clips/puckrush.gif) · [MP4](../../../../screenshots/new-games-dec-2026/clips/puckrush.mp4). Contact sheet: [puckrush-sheet.png](../../../../screenshots/new-games-dec-2026/puckrush-sheet.png).

## Round 2: what changed

| Joe's ask | What is drawn |
| --- | --- |
| Rename Air Strike | Now **Puck Rush** everywhere (page, header, design page, id `puckrush`). The "AIR HOCKEY" decal on the table is gone. |
| Must not feel like Rally | The pads, pillars-only setups and "keep the puck off your back line" are gone. Every shot now has to beat a **keeper bot mallet** that patrols the goal on a short track. You attack; you never defend a back line. |
| Show the keeper's position and reach | The keeper sits on a lit track in front of the goal. Its dashed cyan ring is how far it can get before a shot arrives. The goal lip lights **gold where the keeper can't reach** (open) and cyan where it covers. |
| Show the shot angle past it | Wind-up: drag back from the puck (a gold dotted band to your mallet) and the white aim line shows the path, rail bounces included. The keeper's read is a cyan dotted line: where it thinks the puck is going. |
| Bank shots that wrong-foot it | The keeper follows the puck's current line, so a bank off a side rail pulls it the wrong way first. Play 1 and the clip show it. A goal that wrong-foots the keeper scores a bonus. |
| A save | Play 2: a straight shot into the reach ring, "Saved", and the rebound comes back down the table for a one-timer while the keeper is still out of place. |
| In-world win and loss | Win: the 10th goal, the goal lamp on the deck, the net and the rails light gold, light rays from the goal, the keeper left tilted on the wrong side. Loss: time up on 6 of 10, the keeper holding the last puck at the goal mouth, the lamp and the goal lip red, the table dimmed. |
| Levels | Keeper reach grows, the goal narrows, blockers are added (see the table below). |
| New header and reveal | #739 header (motif: goal, keeper and a banked puck; red countdown "8" in Play 2, "0" on the loss). #745 B reveal: 186 at the top, then the finished table with every shot drawn on it: goals in gold, saves cyan with a cross at the keeper, the best bank lit. |
| Clip | Puck to the spot, wind-up with the aim swinging from straight to the left-rail bank, the keeper leaning to the straight line, the hit, the keeper lunging left, bounce, goal in the right corner ("Wrong-footed +4"). Then the next puck: a quick straight one-timer, saved. |

## How it's played

An air hockey table fills the portrait screen. The puck is served to a spot in your half. Drag back from it to wind up, aim with the line, and let go to shoot; your gold mallet swings through. At the top a keeper bot slides along its track to meet the shot. It reads the puck's current line (never your finger), moves at a fixed speed and can only reach so far. Goals re-serve the puck; saves send it back down the table, where you can let it settle or one-time it while the keeper recovers. Reach the target before the clock runs out (60 s).

**Why it's skilful.** Each shot is a small duel: read where the keeper is and how far it reaches, pick the side it can't get to, and use a rail to send it the wrong way first. The one-timer off a save is the risk-reward reflex: faster, harder to aim, but the keeper is out of position.

## How it reaches 200 (arcade standard, `puckRev` 1)

| Part | Max | How |
| --- | --- | --- |
| Goals (core) | 120 | a straight line over the goals, full at the level's target |
| Wrong-foots | 40 | goals where the keeper was moving the wrong way when the puck crossed its read line |
| Speed | 25 | time left when the target is reached |
| Accuracy | 15 | share of shots that score |

The run ends when the target is reached (win) or the clock runs out (loss: goals and wrong-foots still count; speed is 0).

## Fairness

Serve spots, the keeper's speed, reach and reaction delay, and the blocker beats are dealt from the seed, identical for every player. The keeper is a fixed rule (follow the puck's line at a capped speed after a set delay), so it is fully deterministic on the 60-tick integer sim and the server replays the mallet's path. It never reads the touch, only the puck. Every deal must be proved to reach 200 by the oracle (a bot that finds a wrong-footing bank for every serve).

## Levels

| Level | Goal width | Keeper | Blockers | Target |
| --- | --- | --- | --- | --- |
| Easy | wide | slow, short reach | none | 8 |
| Normal | medium | a bit wider reach | none | 10 |
| Hard | narrower | quicker | a pillar in front of the goal | 10 |
| Expert | narrow | quick, long reach | two pillars and a sliding bar | 12 |

## How close to a game we have (honest verdict)

**Rally** (Retro) is a paddle at the foot of the screen keeping a ball alive and hitting targets: its skill is defence and returns. With the keeper, Puck Rush no longer reads as Rally. You never guard a line, the puck waits for you, and every point is won by beating a defender that reacts to you. The pictures read as air hockey against a goalie, not as a paddle game.

The new nearest neighbours are **Cue Ball** and **Crazy Golf** (bank a shot round obstacles). What keeps Puck Rush apart from them is the moving keeper and the one-timer off a save: both are real time, where those two are one stroke and wait.

**Verdict: keep, for a test.** The keeper makes it its own game. Two risks to watch: the hand movement (drag a mallet in your half) is still Rally's, so the wind-up must feel like a shot, not a paddle; and if players find one bank that always beats the keeper, it collapses into a trick.

## The one question and a stop rule

**The one question.** Does beating the keeper still feel like a fresh duel on the 20th shot, or does it turn into the same bank every time? **Stop if** the bots find one bank (or one serve-spot pattern) that scores on more than about 80% of shots at every level, or if players in the first test describe it as "Rally with a goalie".

## Found while drawing

1. The keeper's reach ring has to stay small enough that the gold "open" lip shows at rest on every level; on Expert it nearly closes the goal, so Expert relies on the keeper being moved by a bank first. Tune with the oracle.
2. The rebound after a save comes towards you; if it can reach your back line it would bring back Rally's defending. The design keeps it slowing to a stop in your half (no back-line loss).
3. The target is shown in the Goals pill (for example 3/10); the level pill sits at the top right as the kit asks.
