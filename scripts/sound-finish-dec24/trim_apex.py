"""Apex's win sting (30 Dec 2026): Joe's own pick, the Sports win sting's take 2, with its tail faded out sooner.

  python3 scripts/sound-finish-dec24/trim_apex.py

Apex's finish shows for 3,400 ms and its sting starts at 1,980 ms, so the take's 1,462 ms ran 42 ms past the box. This is
the same sound to 1,340 ms, then a 60 ms fade to nothing, in a file of its own; the other games keep the whole take.
wire.py knows nothing of it: run this after it, and give `racing.sting.win` this file and length again.
"""
import os, subprocess
import numpy as np

SOUNDS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "sounds")
SR, KEEP_MS, FADE_MS = 44100, 1400, 60
MP3_GAIN = 0.9469  # what the encoder takes off, measured against the take: given back, so it is as loud as Joe picked it

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(SOUNDS, "sting.sports.win2.mp3"), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                     capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.float32)[: SR * KEEP_MS // 1000].copy()
n = SR * FADE_MS // 1000
x[-n:] *= 0.5 * (1 + np.cos(np.linspace(0, np.pi, n)))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "96k",
                os.path.join(SOUNDS, "racing.sting.win.mp3")], input=(x / MP3_GAIN).astype(np.float32).tobytes(), check=True)
