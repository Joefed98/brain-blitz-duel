"""Joins the recommended set to the signed screens: python3 match.py <clips dir> <today dir> <n> <out dir>"""
import json, subprocess, sys, os
C, T, n, O = sys.argv[1:]; n8 = n != "2"; sfx = f"-{n}" if n8 else ""
S = []  # name, file, start, length, new
def new(name, f, d): S.append((name, f"{C}/{f}.mp4", 0, d, True))
def old(name, f, d, a=0): S.append((name, f"{T}/{n}/{f}.mp4", a, d, False))
new("Room starting", "start-A" + sfx, 1.6); new("Prepare to Duel", "prepare-A" + sfx, 6)
for r in range(1, 7):
    if r == 6: new("Final round", "final-C" + sfx, 4)
    else: new(f"Round {r} title", {1: "title-A", 3: "title-A-short"}.get(r, f"title-A-r{r}"), 3 if r == 1 else 1.2)
    old("Intro (cut short)", f"r{r}-intro", 1.6); old("Countdown", f"r{r}-countdown", 3); old("Game (cut short)", f"r{r}-play", 1.2)
    new("Round over", "hand-A" if r == 1 and not n8 else f"m-hand-r{r}-{n}", 1.1 if r in (1, 6) else 0.6)
    old("Its reveal (cut short)", f"r{r}-reveal", 3.6 if r in (1, 6) else 2.4)
    if r < 6:
        old("Round result (cut short)", f"r{r}-result", 1.8 if r == 1 else 1.3)
        if r == 3: new("The lead changes", "lead-A" + sfx, 2)
        old("Standings (cut short)", f"r{r}-standings", 3)
new("Scores are in", "seal-A" + sfx, 3.5); old("Winner", "winner", 11 if n8 else 7.3); old("Match finish", "finish", 3)
inp = []; f = []; t = 0; beats = []
for i, (name, p, a, d, isnew) in enumerate(S):
    assert os.path.exists(p), p
    inp += ["-i", p]; f.append(f"[{i}:v]trim=start={a}:duration={d},setpts=PTS-STARTPTS,fps=60,scale=586:1268:flags=lanczos,setsar=1,format=yuv420p,trim=end_frame={round(d*60)}[v{i}]")
    beats.append({"name": name, "t": t, "d": d, "new": isnew}); t += d
f.append("".join(f"[v{i}]" for i in range(len(S))) + f"concat=n={len(S)}:v=1[o]")
subprocess.check_call(["ffmpeg", "-v", "error", "-y", *inp, "-filter_complex", ";".join(f), "-map", "[o]", "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", f"{O}/match-{n}.mp4"])
json.dump(beats, open(f"{O}/match-{n}.json", "w")); print(n, len(S), t)
