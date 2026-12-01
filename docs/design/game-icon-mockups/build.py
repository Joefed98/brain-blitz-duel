import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from icons import ICONS, FAMILIES
root = os.path.dirname(os.path.abspath(__file__))
for style in "AB":
    d = os.path.join(root, "svg", style); os.makedirs(d, exist_ok=True)
    for i in ICONS:
        inner = i[style]
        attrs = ('fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
                 if style == "A" else 'fill="currentColor"')
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" {attrs} '
               f'color="{FAMILIES[i["family"]]}">{inner}</svg>\n')
        open(os.path.join(d, i["id"] + ".svg"), "w").write(svg)
print("ok")
