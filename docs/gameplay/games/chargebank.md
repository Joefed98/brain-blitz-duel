# Charge & Bank

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `chargebank` | Arcade · Joulz | `bankRev=1` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Joulz**  
**Agreed** · 21 December 2026 · gameplay decision

> **Superseded for new rounds, 1 January 2027.** Charge & Bank is now the beat and the catch Joe agreed in
> [races-final-dec31.md](../../build-dec-2026/races-final-dec31.md) (`bankRev` 4): charge on a beat that quickens with the multiplier, a miss
> costs one step, and tapping as the bolts meet doubles the dial or loses it. The late bank's extra is 5 %, not 25 %, and nothing leaks. Its rules
> and numbers are in [the scoring page](../../arcade-standard/chargebank.md). What follows is `bankRev` 1 to 3, kept for their stored rounds.

## Objective

**Agreed** · Bank as much energy as possible in 60 seconds. Read the warning, decide how much charge to risk and time the deposit. A secured lead can be defended. A player behind can still win with a well-timed final deposit. No lives or early elimination.

## Keep

**Agreed** · **Value** — Keep a rising multiplier from ×1 to ×6. **Trial** Start with the existing curve of ×2.25 after five seconds and ×6 after ten seconds of holding energy. Show the ordinary deposit value before any clutch bonus. Reward keeping energy through a false alarm through continued growth. No separate reward for recognising one.

**Agreed** · Joe approved timed charging, readable true and false warnings, the clutch bank, a guaranteed final surge and scoring based entirely on secured energy. The agreed design still needs implementation and playtesting. Compare precision charging with the current rapid taps on the same warning schedules.

## Cut

**Agreed** · The [development version](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/docs/arcade-standard/chargebank.md) accepts up to ten CHARGE taps per second. A false alarm ends after one or two lights. Only real surges reach the third, so a player who can react quickly enough can ignore the earlier warning. The original points split was 130 for total banked, 40 for clutch banks, 15 for the biggest deposit and 15 for deposits under pressure.

## Change

**Agreed** · Both real and false warnings run through three lights. Show the distinguishing cue from the first light, before a player has to commit. Use repeated chevrons surrounding the warning lights. Keep the direction visible even with sound off, limited colour vision or reduced motion. Reinforce inward chevrons with a rising electrical pitch and outward chevrons with a falling pitch. Sound is optional.

| Status | Signal | Outcome | Decision |
|---|---|---|---|
| **Agreed** | Chevrons point inward towards the centre | Real surge | Bank early for safety or wait until the third light for a clutch bank. |
| **Agreed** | Chevrons point outward from the centre | False alarm | Carry the charge through or take an ordinary deposit. No clutch bonus. |

**Agreed** · Show the same brief timing window after the third light for both warning types. Only a real surge pays the bonus. Banking after the third light and before a real surge earns **25% extra** on that deposit. An earlier deposit secures its ordinary value. A bank on the impact tick is too late. Keep the BANK button neutral until the action resolves so it cannot give away the answer. Show the deposit amount and any bonus immediately after the press. A real surge wipes only unbanked energy. The multiplier resets and the player can start rebuilding after the brief surge pause. A false alarm leaves the meter and multiplier intact. Never conceal the cue or vary what the two directions mean.

**Trial** · **Example** — With 1,200 in hand, a safe bank secures 1,200. A successful clutch at the same held value banks 1,500. Missing the real surge loses the 1,200 in hand. Earlier deposits remain safe. With outward chevrons the player can wait through all three lights and continue building the multiplier.

## Add

| Status | Time | Rhythm and pressure |
|---|---|---|
| **Trial** | First 15 seconds | Introduce a clear real surge and a clear false alarm. Show the two meanings in the intro and let players practise before a competitive round. |
| **Trial** | Middle 30 seconds | Mix true and false warnings with varying but readable gaps. Allow occasional long holds so the maximum multiplier is attainable. |
| **Trial** | Final 15 seconds | Bring warnings closer together. Finish with one clearly signalled real surge at the buzzer, with a choice between an early deposit and one last clutch. No extra end multiplier. |

## Controls

**Agreed** · **CHARGE** — Use a contracting ring on the CHARGE pad. Gradually increase the pace during the round. Tap as the ring reaches the mark. An accurate tap earns full charge and a slightly early or late tap earns less. Count only the first press per pulse so tapping repeatedly cannot improve a missed beat. A miss loses that opportunity. Test roughly two pulses per second on Normal and keep them readable without audio. Show charge gained immediately.

**Agreed** · **BANK** — Tap at any time with energy held to secure its displayed value plus any earned clutch bonus. Clear the held meter and reset the multiplier. Keep the half-second lock after a deposit and show when the pad is ready again. An empty bank has no effect. If a valid bank and charge fall on the same simulation tick, give the bank priority and ignore the charge.

**Agreed** · **Access** — Keep two large thumb targets. On desktop use Space or J for CHARGE and B or Enter for BANK. Holding a key cannot repeat taps. Players can stop charging to concentrate on a warning. A gentle leak should allow that choice without immediately destroying the accumulated value.

## Levels

| Status | Level | Trial direction |
|---|---|---|
| **Trial** | Easy | Broad pulse and clutch windows, clear pauses, labelled directions and slow leakage. |
| **Trial** | Normal | Full warning system, unlabelled directional cues, manageable changes in pace and a visible clutch window. |
| **Trial** | Hard | More changes of pace and shorter recovery gaps. Put tempting charge pulses close to the banking decision. |
| **Trial** | Expert | Link warning sequences and vary the intervals. Require precise decisions without hiding the cue or relying on device latency. |

## Scoring

**Agreed** · **One scoring measure** — Total secured value, including any clutch uplift. Scale it proportionally to 200 against a verified target for that deal and difficulty. Round down and cap at 200. Only reaching the target gives 200. No points without a deposit. Calibrate the target for each deal and difficulty with the new pulse system before use.

## At time or failure

**Agreed** · The last bank must be committed in simulation time before expiry. All unbanked energy is lost at the buzzer. A final wipe cannot cost previously secured points.

## Open details

**Trial** · In the existing report across 100 fresh Normal schedules, the weak bot averaged 9.8 deposits under warning and the elite bot 9.3. Nine already earns the full pressure award. That measure gives little separation. Remove separate awards for deposits under pressure, clutch count and biggest deposit. These figures describe the earlier build only.

**Agreed** · **Playtest priorities** — Compare rapid taps against timed pulses on identical warning schedules. Verify that reading the warnings beats banking at every third light, that spamming either pad cannot dominate, and that losing one deposit leaves a realistic route back into contention. Check for dominant automatic banking at ×6. Calibrate cue lead time, pulse value, depletion, caps and clutch timing on touch and keyboard. Test whether a beginner can explain a wipe after one round and whether a skilled player can improve on repeated attempts. Prove a human-feasible 200 for every dealt schedule through server replay. Exact timings and targets remain provisional.

## Mode fit

**Trial** · **Ranked tiebreak** · Strong  /  **Best fit** · Room finale  /  Shared pulse schedule, individual deposits.

**Agreed** · **Results** — Higher individual score wins. Keep the 60-second run open for other competitors. Show banked scores and major lead changes. Avoid rival input indicators, ghosts and live calls that reveal false alarms. On TV show what is safe and what is at risk.

**Agreed** · **Fairness** — Give every player identical pulse times, lights, cues, surge times, multiplier and target. Nothing responds to the opponent’s score. Verify using the input log and simulation clock. Keep all essential signals playable in silence.

**Trial** · **Fit** — Joulz category. Exceptional potential for Room finales and excellent for Knockout and Weekend Cup. Strong fit for Score Attack. Strong Ranked tiebreak candidate subject to control parity, cue readability, skill separation and tie frequency.
