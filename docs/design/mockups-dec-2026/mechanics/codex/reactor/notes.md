# The Reactor  ·  Joulz  /  48

The three gauges already make a good solo balancing act. I would give the operator a way to bring a delayed consequence forward on purpose.

**My pick is Steam reserve.** A pressure problem can become the answer to the next demand peak. Filling the vessel makes the risk easy to read.

[Open the three strips](sheet.jpg)

100 for generation, 60 for systems maintained and 40 for the control sequence. Each row is a separate proposal.

## A · Steam reserve

Open the bypass → Store excess steam → Back off rods → Discharge at peak

- **Play**  Slide Vent toward Power to trap pressure in a small tank. Tap it later to drive the turbine. A full tank locks the bypass.
- **Mastery**  Fill before a demand rise and cool the core while stored pressure carries the peak.
- **Score**  8 per peak met on reserve with falling heat, five peaks.
- **Versus**  Race the same demand trace. Dumping steam now leaves less available later.

## B · Crossfeed

Spot rising heat → Join the loops → Equalise pressure → Isolate before surge

- **Play**  Hold Coolant and Vent together to trade heat for pressure without losing output. Release before both rise together.
- **Mastery**  Start early enough to use spare pressure headroom and separate just as coolant catches up.
- **Score**  10 each for joint recoveries keeping power above demand, up to four.
- **Versus**  Race the same faults. Simultaneous overload costs a full restart cycle.

## C · Coast

Watch the climb → Release Rods → Let output coast → Meet the narrow band

- **Play**  A brass notch marks the output request. Leave controls alone while delayed power climbs to it.
- **Mastery**  Release below target using the heat slope, then let the system settle without a trim.
- **Score**  5 per unassisted 30-tick settlement within two units, eight requests.
- **Versus**  Race to the energy target. Chasing a needle wastes generation.

## Deal check for Steam reserve

Five demand peaks need a preceding interval in which pressure can safely fill the bypass. Trace all three gauges together through the last release. A single steam unit cannot drive the turbine twice.

### Replay and art

Signed plate from [codex/joulz-round-one](https://github.com/Joefed98/brain-blitz-duel/tree/codex/joulz-round-one/docs/design/mockups-dec-2026/joulz/direction-fix/reactor-normal/), `mid-play-390x844.png`. See [the deal and scoring rules](../README.md) for the joint 200 test.

Local Practice probe at 390 × 844 on `b6cdac5858` using scripted controls. The stage reported tick 589 at the last sample. This run exercised the existing build. The deal check above is a proposed acceptance test.
