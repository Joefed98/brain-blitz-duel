"""Round 2 of the finish and box sounds: the eight a player hears most, briefed as game reward audio.
Each prompt says what the moment means to the player, its role, its instruments and its key, never what is on screen.
The game's own reward sounds (correct, complete, the count ding, the victory sting, the winner reveal) sit in C major, so
these do too: any of them can follow any other. A = glass bells and warm synth, B = electric synth plucks. C and D were
written after measuring A and B: the count did not climb, the loss sat too low for a phone, the prizes wanted more sparkle.
Run it to print each prompt as JSON. To make the review takes from the downloaded originals (<generation id>.mp3):
  python3 -I scripts/sound-finish-dec24/round2.py <originals dir> <generations.json>
which writes docs/sound-cues/review-dec24/round2/*.mp3 and round2.csv. Each take starts on its first sound, has its tail
cut 45 dB down, and is levelled by the house's own pipeline; a loss sits LOSS_DB softer. Nothing here is wired.
"""
import csv, importlib.util, json, os, sys

BELLS = " Glassy bells and warm synth, C major. Polished video game reward sound, instant start, clean ending, no voice."
SYNTH = " Bright electric synth plucks with golden sparkle, C major. Modern game sound design, instant start, clean ending, no voice."
# key: (title, what it tells the player, seconds asked for, most ms kept, loop asked of A and B, wordings A, B, C, D)
ROUND2 = {
    "r2.box.win": ("The box arrives on a win", "You did it, and here is your prize.", 1.8, 1750, False,
        "Winning a prize: a quick rising run of notes that blooms into a warm, generous, glowing chord, with a shimmer and a little lift at the end. Thrilling and happy." + BELLS,
        "Reward unlocked: fast rising arpeggio landing on a big, warm, satisfying major chord, sparkling upward at the very end. Generous, exciting, confident." + SYNTH,
        "Treasure for the winner: sparkling high bells run quickly upward and land on a bright, rich major chord, golden shimmer ringing on top, then one last little sparkle higher still. Joyful, generous, thrilling. C major. Premium game reward sound, instant start, no voice."),
    "r2.box.loss": ("The box arrives on a loss", "Not this time. Have another go.", 1.2, 1150, False,
        "Gentle near miss: two or three soft, mellow notes stepping down and settling kindly on a warm low note. Tender, short, encouraging, never sad." + BELLS,
        "Soft try-again sound: a short, warm, rounded falling phrase on mellow electric piano and soft synth, C major, ending gently and hopefully. Kind, quiet. Modern game sound design, instant start, no voice.",
        "Kind near miss: three soft, clear celesta notes stepping down in a middle-high register, the last one warm and settled. Light, hopeful, an invitation to try again. C major. Premium game sound, instant start, short, no voice."),
    "r2.count.loop": ("The count-up (loops)", "Here it comes. How high will it go?", 1.0, 1000, True,
        "Score counting up: a fast, even run of tiny bell ticks, each note higher than the last, climbing a major scale, light and eager, building anticipation, no final note. Glassy bells, C major. Polished video game sound, dry, no voice.",
        "Points tallying up quickly: rapid, evenly spaced, short pitched blips climbing step by step, light, excited, rising tension, no final note. Bright electric synth plucks, C major. Modern game sound design, dry, no voice.",
        "Score racing upward: eight quick staccato marimba and bell notes running straight up the C major scale from low to high, perfectly even, bright and eager. Dry, premium game sound, instant start, no voice.",
        "Points climbing: fast staccato electric synth plucks stepping up a pentatonic scale, each clearly higher than the one before, light, excited, reaching for the top. C major, dry, premium game sound, instant start, no voice."),
    "r2.count.land": ("The final number lands", "That is your score.", 0.9, 850, False,
        "Score locked in: one bright, crisp, confident chord hit with a short golden ring, the satisfying answer to a rising count." + BELLS,
        "Final score confirmed: a single punchy, bright, happy chord stab, crisp attack, warm body, quick sparkling ring." + SYNTH),
    "r2.count.200": ("The number lands on 200", "Perfect. The best score there is.", 1.8, 1780, False,
        "Perfect score, the biggest reward in the game: a lightning-fast rising flourish bursting into a huge, radiant, triumphant chord with a cascade of golden shimmer. Euphoric." + BELLS,
        "Jackpot, maximum score: explosive rising sweep into a massive, bright, victorious major chord, synth brass and bells, sparkling energy lifting at the end. Ecstatic." + SYNTH,
        "The ultimate win: bells and bright synth race upward, burst into a huge glittering major chord, then leap higher to a second, even brighter chord ringing out in gold. Overjoyed, spectacular. C major. Premium game reward sound, instant start, no voice."),
    "r2.part": ("One scoring part lands", "And you earned this too.", 0.5, 420, False,
        "Small bonus earned: one short, sweet, rounded bell pluck on a single clear note, light and pleasing." + BELLS,
        "Little points pickup: one short, juicy, bright pluck on a single clear note, snappy and satisfying." + SYNTH),
    "r2.line": ("The result line appears", "That is how you did it.", 0.7, 650, False,
        "Friendly notification: two soft bell notes, the second one higher, warm, clear and reassuring." + BELLS,
        "Result confirmed: a smooth, quick two-note rising synth chime, warm, confident and light." + SYNTH),
    "r2.continue": ("Continue", "Ready. Next one.", 0.5, 260, False,
        "Main button press in a game: a tiny, soft, crisp tap with a bright upward note inside it, eager and inviting. Very short." + BELLS,
        "Go button: a very short, snappy, warm synth pop that flicks upward in pitch, energetic and clean." + SYNTH,
        "Go! One short, bright, rounded pluck that hops upward, two quick notes, G then a higher C, eager and friendly. The main button of a premium game. Very short, dry, C major, no voice."),
}

# The three takes that went to review, by generation id. A count is (id, the run's length in ms, times through) or,
# for "climb", one pluck stepped up C major pentatonic by the house's own pitch shift (sound batch 2's series).
PICKS = {
    "r2.box.win": ["cW6DFjgIWbmSlCFH6HYw", "GQLviyp1Pq1F5FnFGKmC", "c8XjN3CHQaLu5Gn9fX7w"],
    "r2.box.loss": ["MwUIJWTEws0r5dpMtL3D", "pRoj9fUnGOwdoQd1dx31", "PA3vTZkGeqEPs6C00ugO"],
    "r2.count.loop": [("RIdKqfJidFponSUpPIAi", 368, 2), ("BxUrCjx8F0VaVRZLTI4p", 325, 2), ("7cH2F9Yf7YAqo6RQx115", "climb", 1)],
    "r2.count.land": ["5IC1zkmztCpxtMaTthxC", "Np0LijWecCF42MJkJrx0", "DT9zfFW9Jn7uTo2l1XEa"],
    "r2.count.200": ["nwHRpDtcXYBIzceaL0nn", "9vuDi3VfKqO4PYGFCGpl", "QXt3pOMwwhsjrVBIH18m"],
    "r2.part": ["oP9U5wCdOAiD5FtIFtcl", "omLFFXxN1ad7NTYkpmcp", "Bn2RFEWoS4IAKHUvzCgo"],
    "r2.line": ["Bez9zB9TMyIRq1nTFWBj", "C1aBvd6nZKW2oQpDLsiF", "bsSYAput1eM4I8zgZVWZ"],
    "r2.continue": ["7Rb8jr5ZjWkG7xmPVYIF", "IuX4un43mUkhcyzKxr2S", "SU3vN7rJOIWDkDYPMvcr"],
}
CLIMB = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]  # C5 to C7
TICK_MS = 64  # eleven ticks fill the box's 700 ms count
LOSS_DB = 3
FIELDS = ["file", "sound", "take", "wording", "made", "ms", "lufs", "target_lufs", "true_peak", "generation", "credits", "prompt"]


def process(src, gens_path):
    import numpy as np
    here = os.path.dirname(os.path.abspath(__file__))
    spec = importlib.util.spec_from_file_location("sound_batch_2", os.path.join(here, "..", "sound-batch-2", "process.py"))
    B2 = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(B2)
    P, SR = B2.P, B2.SR
    review = os.path.join(here, "..", "..", "docs", "sound-cues", "review-dec24")
    out = os.path.join(review, "round2")
    os.makedirs(out, exist_ok=True)
    gens = {g["id"]: g for g in json.load(open(gens_path))}
    house = P.target_lufs
    fade = lambda x, ms: np.concatenate([x[:-(n := min(len(x), int(ms * SR / 1000)))], x[-n:] * 0.5 * (1 + np.cos(np.linspace(0, np.pi, n)))])

    def clean(gid):
        x = P.decode(os.path.join(src, gid + ".mp3"))[0]
        peak = np.abs(x).max()
        x = x[max(0, np.nonzero(np.abs(x) > 0.02 * peak)[0][0] - SR // 1000):]
        x = x[:np.nonzero(np.abs(x) > peak * 10 ** (-45 / 20))[0][-1] + 1]
        x[:44] *= np.linspace(0, 1, 44)
        return x

    rows = []
    for key, picks in PICKS.items():
        _, _, _, most, _, *words = ROUND2[key]
        for take, pick in enumerate(picks, 1):
            gid, how, times = pick if isinstance(pick, tuple) else (pick, None, 1)
            x, made = clean(gid), ""
            if how == "climb":
                step, y = int(TICK_MS * SR / 1000), np.zeros(int(TICK_MS * SR / 1000) * len(CLIMB))
                for i, semis in enumerate(CLIMB):
                    t = B2.shift(x, semis + 0.2)  # the pluck was recorded a fifth of a semitone flat
                    t = fade(t[:int(2.2 * step)], 40)[:len(y) - i * step]
                    y[i * step:i * step + len(t)] += t
                x, made = fade(y, 8), "one pluck from this prompt, stepped up two octaves"
            elif how:
                x, made = np.tile(fade(x[:int(how * SR / 1000)], 8), times), "the run played twice, to fill the count"
            elif len(x) > most * SR / 1000:
                x = fade(x[:int(most * SR / 1000)], 80)
            else:
                x = fade(x, 20)
            name = f"{key}.take{take}.mp3"
            P.target_lufs = lambda s, l: house(s, l) - (LOSS_DB if key == "r2.box.loss" else 0)
            P.level(x, os.path.join(out, name), False)
            y = B2.fix.load(os.path.join(out, name))[0]
            lufs, tp = B2.fix.ebur(y, SR)
            prompt = next((k, "ABCD"[i], p) for k, v in ROUND2.items() for i, p in enumerate(v[5:]) if p.startswith(gens[gid]["prompt"][:200]))
            assert prompt[0] == key or how == "climb", (key, gid)
            rows.append({"file": name, "sound": key, "take": take, "wording": prompt[1], "made": made, "ms": round(len(x) / SR * 1000),
                         "lufs": round(float(lufs), 1), "target_lufs": round(P.target_lufs(len(x) / SR, False), 1), "true_peak": round(float(tp), 1),
                         "generation": gid, "credits": round(gens[gid]["credits"], 2), "prompt": prompt[2]})
            print({k: v for k, v in rows[-1].items() if k not in ("prompt", "generation", "made")})
    with open(os.path.join(review, "round2.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, FIELDS)
        w.writeheader()
        w.writerows(rows)


if __name__ == "__main__":
    assert all(len(p) <= 450 for v in ROUND2.values() for p in v[5:])
    if len(sys.argv) > 1:
        process(*sys.argv[1:3])
    else:
        print(json.dumps([{"key": k, "wording": w, "s": v[2], "loop": v[4] and w in "AB", "prompt": p}
                          for k, v in ROUND2.items() for w, p in zip("ABCD", v[5:])], indent=1))
