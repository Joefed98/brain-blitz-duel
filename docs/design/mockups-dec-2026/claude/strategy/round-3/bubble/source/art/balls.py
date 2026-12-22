"""Coral Pop round 3: style B's solid shiny ball with nothing on it, one per colour. The pale mark inside is drawn by ../marks.js.
   <venv>/bin/python art/balls.py [crab starfish fish jellyfish shell chest]    writes ../assets/ball-*.webp"""
import os, sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../../bubble-round-2/source/art")))
from reef import *  # the same glass, light and colours as round 2
import lib

lib.ASSETS = Path(__file__).resolve().parent.parent / "assets"
for k in sys.argv[1:] or [*HUE, "chest"]:
    stage()
    glass_b(("#5a2604", "#c06c18", "#ffc860") if k == "chest" else HUE[k][0])
    render(f"ball-{k}.webp", 400, 400, quality=95)
