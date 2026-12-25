"""Round 4: the 13 sounds Joe turned down in his picks of 25 December 2026, made again from his notes, three takes each.

  python3 -I scripts/sound-finish-dec24/round4.py <originals dir> <gens.json>

Levelled as round 3 was (round3.take). They wait for Joe's listen: nothing here is in the app.
"""
import concurrent.futures, csv, json, os, shutil, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import round3 as R3

REVIEW = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "docs", "sound-cues", "review-dec24")
STING = " Premium game reward sound, C major, instant start, no voice."
STING_LOSS = " Video game loss sting, instant start, quick clean ending. No voice, no music bed."
WIN = " Punchy video game win sound, clean and tight, instant start, short bright tail in C major. No voice, no crowd, no music bed."
LOSS = " Video game loss sound, instant start, quick clean ending. No voice, no music bed."

# slot: (prompt, Joe's note)
SOUNDS = {
    "logic.finish.win": ("Solved it, the big triumphant moment: a fast sparkling run of bells and harp racing up C E G C, bursting into a huge warm golden major chord with a shimmering crown on top. Joyful, proud, unmistakably a win." + STING, "None are a good win sound."),
    "strategy.finish.win": ("Your plan worked, total victory: a bold heroic fanfare of three quick bright synth brass notes, G C E, landing on a huge golden C major chord with a sweep of sparkle. Proud, commanding, triumphant." + STING, "None of them are good win sounds."),
    "retro.finish.loss": ("Classic 8-bit arcade game over sting: five fast square-wave chip notes tumbling down the scale, ending on a low wobbling pitch bend. Punchy, authentic retro chiptune, crisp and short. An original phrase." + STING_LOSS, "They should be more of a retro sting."),
    "action.finish.loss": ("Defeat in an intense action game: a hard distorted synth stab, then a fast dark electric sweep plunging downward into a tight punchy hit. Urgent, dramatic, adrenaline cut short." + STING_LOSS, "More suited to an intense action game with a loss sting."),
    "strategy.finish.loss": ("Defeat in an intense strategy game: a dramatic two-note fall of dark brass and strings, G down to C minor, over one tight war drum hit, with a cold metallic shimmer fading. Serious and weighty." + STING_LOSS, "More suited to an intense strategy game with a loss sting."),
    "curling.finish.win": ("The winning stone in curling: two granite stones clack together, then an instant bright golden fanfare, three quick rising bell notes bursting into a wide icy sparkling major chord. Triumphant and happy." + WIN, "None are a good win sound."),
    "puckrush.finish.win": ("The winning goal in air hockey: a sharp puck smack into the goal, a neon goal light zinging on, then a fast rising three-note electric synth fanfare to a bright happy major chord." + WIN, "None are a good win sound."),
    "matchup.finish.win": ("Jewels bursting into gold: a quick cascade of sparkling gem chimes running up the scale and exploding into a big happy golden major chord with coins glittering down. Joyful, rich and rewarding." + WIN, "Should be golden and happy."),
    "wordhunt.finish.win": ("Letter tiles turning to gold in a sunny forest: a quick happy rising run of marimba and bells, up C E G C, opening into a big warm golden major chord with a leafy sparkle. Cheerful and rewarding." + WIN, "More golden and happy."),
    # Its first wording ("one crisp ice crack, then...") came back all crack: quiet and hardly tonal. Not kept.
    "iceslide.finish.win": ("Golden treasure shining through ice: a brilliant fast run of golden bells and glassy icicle chimes racing up C E G C, landing on a big gleaming warm happy major chord, glittering. Joyful and rewarding, all melody, no crash, no crunch." + WIN, "Need to be more golden."),
    "pinball.finish.win": ("Jackpot on a classic retro pinball table: rapid bumper pings and ringing chime bells racing up the scale, flashing-light bleeps, a loud knocker pop and a bright happy bell chord. Upbeat, exciting, arcade." + WIN, "More upbeat retro, exciting classic pinball sounds and lights."),
    "touchdown.finish.loss": ("A retro moon lander losing power: a smooth synth tone sliding quickly down in pitch, three slowing electronic warning bleeps and a soft metal landing thud. Clean and tonal, no engine noise, no sputter." + LOSS, "Sounds too much like a cough."),
    "pinball.finish.loss": ("A classic pinball machine powering down: the last bells slowing and bending down in pitch, relays clicking off one after another, and the electric hum of the table winding down to silence. Retro arcade." + LOSS, "More of a retro sounding game loss. A pinball table powering down."),
}
SECONDS = {"win": 1.8, "loss": 1.5}
IN_C = {"logic.finish.win", "strategy.finish.win"}  # the loss stings are meant to be dark: never moved to C major


def one(job):
    R3.CATEGORY = {job[0].split(".")[0]: 1} if job[0] in IN_C else {}
    return R3.take(job)


def main(src, gens_path):
    gens = [g for g in json.load(open(gens_path)) if os.path.exists(os.path.join(src, g["id"] + ".mp3"))]
    out = os.path.join(REVIEW, "round4")
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out)
    jobs = [(slot, p, SECONDS[slot.split(".")[2]], g, src, out) for slot, (p, _) in SOUNDS.items() for g in gens if p.startswith(g["prompt"][:200])]
    with concurrent.futures.ProcessPoolExecutor(4) as ex:
        done = list(ex.map(one, jobs))
    rows = []
    for slot in SOUNDS:
        mine = sorted((r for r in done if r["sound"] == slot), key=lambda r: (bool(r["faults"]), r["score"]))
        assert len(mine) == 3, (slot, len(mine))
        for n, r in enumerate(mine, 1):
            r["credits"] = round(SECONDS[slot.split(".")[2]] / 0.6, 2)
            os.rename(os.path.join(out, r["generation"] + ".mp3"), os.path.join(out, f"{slot}.take{n}.mp3"))
            rows.append({"file": f"{slot}.take{n}.mp3", "take": n, **r})
    with open(os.path.join(REVIEW, "round4.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, R3.FIELDS)
        w.writeheader()
        w.writerows(rows)
    print(len(rows), "takes; credits", round(sum(r["credits"] for r in rows), 1))
    for r in rows:
        print(r["file"], r["ms"], r["lufs"], "/", r["target_lufs"], "tp", r["true_peak"], "end", r["end_db"], "low", r["low"], "C", r["in_c"], r["moved"], r["faults"])


if __name__ == "__main__":
    main(*sys.argv[1:3])
