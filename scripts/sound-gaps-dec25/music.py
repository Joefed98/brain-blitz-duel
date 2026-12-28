"""The music takes of 27 Dec 2026 (docs/sound-cues/music-shortlist-dec25.md): each cut to a whole number of bars, its end
crossfaded 40 ms into its start, levelled to the app's music (-18.45 LUFS, true peak -1 dBFS or under).
Usage: python3 -I scripts/sound-gaps-dec25/music.py <raw dir> <joulz.1 …>"""
import json, os, subprocess, sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "sound-audit-nov-2026"))
import fix  # noqa: E402
import measure  # noqa: E402

SR = 44100
OUT = os.path.join(HERE, "..", "..", "docs", "sound-cues", "review-gaps", "music")
# Beats a minute and the bars kept: measured (flight's phrases are 4 bars; the race takes fade out after bar 36).
# A third number is the bars left off the start: vertigo.2 opens quietly for 8 bars and fades after 32.
CUT = {"joulz.1": (128, 32), "joulz.2": (128, 32), "flight.1": (124, 28), "flight.2": (124, 28), "race.1": (150, 36), "race.2": (150, 36),
       "swerve.1": (160, 36), "swerve.2": (160, 36), "vertigo.1": (150, 36), "vertigo.2": (150, 24, 8)}
twice = lambda d: np.concatenate([d, d])  # noqa: E731
for key in sys.argv[2:]:
    track, take = key.split(".")
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(sys.argv[1], f"{track}.take{take}.mp3"), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    bpm, bars, *skip = CUT[key]
    x = x[round(sum(skip) * 240 / bpm * SR):]
    c = int(0.04 * SR)
    L = min(round(bars * 240 / bpm * SR), len(x) - c)
    y = fix.crossfade_loop(x, L + c, c)
    out = os.path.join(OUT, f"{track}.take{take}.mp3")
    gain = fix.MUSIC_LUFS - fix.ebur(twice(y), SR)[0]
    for _ in range(4):
        fix.write(out, y * 10 ** (gain / 20), SR, SR, 128, True)
        dec = fix.load(out)[0]
        lufs, tp = fix.ebur(twice(dec), SR)
        if tp > fix.TP_MAX:
            gain -= tp - fix.TP_MAX + 0.05
        elif abs(fix.MUSIC_LUFS - lufs) > 0.1 and fix.MUSIC_LUFS - lufs < fix.TP_MAX - tp - 0.05:
            gain += fix.MUSIC_LUFS - lufs
        else:
            break
    print(json.dumps({"take": key, "s": round(len(dec) / SR, 2), "bars": bars, "lufs": round(lufs, 1), "tp": round(tp, 1), "bytes": os.path.getsize(out), "join": measure.join(dec, SR)}, default=float), flush=True)
