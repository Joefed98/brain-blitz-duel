"""The app's own Archivo, cut from the variable font in public/fonts, for lettering modelled in Blender."""

import os, shutil
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

OUT = os.path.join(os.environ["WORK"], "assets")
SRC = os.path.abspath(
    os.path.join(os.path.dirname(__file__), *[".."] * 7, "public/fonts/archivo-var-latin.woff2")
)
os.makedirs(OUT, exist_ok=True)
for name, wght, wdth in (("black", 900, 125), ("bold", 800, 100)):
    font = instantiateVariableFont(TTFont(SRC), {"wght": wght, "wdth": wdth})
    font.flavor = None
    font.save(f"{OUT}/archivo-{name}.ttf")
shutil.copy(SRC, f"{OUT}/archivo-var.woff2")
