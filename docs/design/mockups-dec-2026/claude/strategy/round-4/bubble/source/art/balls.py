"""Coral Pop rounds 3 and 4: style B's solid shiny ball with nothing on it, one per colour. The pale mark inside is drawn by ../marks.js.
   <venv>/bin/python art/balls.py [crab starfish fish jellyfish shell joker mine torpedo]    writes ../assets/ball-*.webp"""
import os, sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../../bubble-round-2/source/art")))
from reef import *  # the same glass, light and colours as round 2
import lib

lib.ASSETS = Path(__file__).resolve().parent.parent / "assets"
# The three earned specials, in colours no reef bubble has: night for the Joker, steel for the Mine, deep teal for the Torpedo.
OWN = {"joker": ("#120a34", "#3a2c86", "#8a7ae0"), "mine": ("#1c2632", "#5a6a7c", "#a9b9c8"), "torpedo": ("#003a40", "#058a8c", "#5ce0d4")}
for k in sys.argv[1:] or [*HUE, *OWN]:
    stage()
    glass_b(OWN[k] if k in OWN else HUE[k][0])
    render(f"ball-{k}.webp", 400, 400, quality=95)
