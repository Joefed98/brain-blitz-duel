"""Version A: flat, Design System. `python3 render_a.py` writes a/<game>.svg (vector, 100 x 100 units)."""
import os, math, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tiles import *

def colours(game):
    c = CAT[game]
    return {"cat": c, "cat_dark": mix(c, PLATE, .42), "cat_mid": mix(c, PLATE, .2), "cat_hi": mix(c, "#FFFFFF", .3),
            "gold": GOLD, "gold_hi": mix(GOLD, "#FFFFFF", .35), "slate": SLATE, "cell": "#26376B", "well": "#0B1226",
            "ink": "#06080F", "gun": "#121A2E", "ball": "#EAFDFF"}

def f(v): return ("%.2f" % v).rstrip("0").rstrip(".")

def svg(game):
    col = colours(game); c = col["cat"]
    o = []
    for it in layout(game):
        k, role = it["k"], it["role"]
        fill = col[role]
        edge = mix(fill, "#FFFFFF", .38)
        if k == "rrect":
            sh = f'<rect x="{f(it["x"])}" y="{f(it["y"])}" width="{f(it["w"])}" height="{f(it["h"])}" rx="{f(it["r"])}"'
        elif k == "circle":
            sh = f'<circle cx="{f(it["cx"])}" cy="{f(it["cy"])}" r="{f(it["r"])}"'
        elif k == "poly":
            d = "M" + "L".join(f"{f(x)} {f(y)}" for x, y in it["pts"]) + "Z"
            sh = f'<path d="{d}"'
        elif k == "sphere":
            r = it["r"]
            if role == "ball":
                o.append(f'<circle cx="{f(it["cx"])}" cy="{f(it["cy"])}" r="13" fill="url(#glow)"/>')
                o.append(f'<circle cx="{f(it["cx"])}" cy="{f(it["cy"])}" r="{f(r)}" fill="{col["ball"]}" filter="url(#sh)"/>')
                o.append(f'<circle cx="{f(it["cx"]-1.4)}" cy="{f(it["cy"]-1.6)}" r="{f(r*.45)}" fill="#fff" opacity=".9"/>')
            else:
                o.append(f'<circle cx="{f(it["cx"])}" cy="{f(it["cy"])}" r="{f(r)}" fill="{fill}" filter="url(#sh)"/>')
                o.append(f'<circle cx="{f(it["cx"])}" cy="{f(it["cy"])}" r="{f(r)}" fill="url(#orb)"/>')
                o.append(f'<circle cx="{f(it["cx"])}" cy="{f(it["cy"])}" r="{f(r)}" fill="none" stroke="{edge}" stroke-width=".6" stroke-opacity=".55"/>')
            continue
        elif k == "spike":
            a = it["a"]; ca, sa = math.cos(a), math.sin(a); px, py = -sa, ca
            x0, y0 = it["cx"] + ca * it["r0"], it["cy"] + sa * it["r0"]
            x1, y1 = it["cx"] + ca * it["r1"], it["cy"] + sa * it["r1"]
            w = it["w"] / 2
            d = f"M{f(x0+px*w)} {f(y0+py*w)}L{f(x1)} {f(y1)}L{f(x0-px*w)} {f(y0-py*w)}Z"
            o.append(f'<path d="{d}" fill="{fill}" filter="url(#sh)"/>')
            o.append(f'<circle cx="{f(x1)}" cy="{f(y1)}" r="2" fill="{c}"/>')
            continue
        elif k == "band":
            o.append(f'<circle cx="{f(it["cx"])}" cy="{f(it["cy"])}" r="{f(it["r"]-3.6)}" fill="none" stroke="{GOLD}" stroke-width="1.5"/>')
            continue
        elif k == "ring":
            o.append(f'<circle cx="{f(it["cx"])}" cy="{f(it["cy"])}" r="{f(it["r"])}" fill="none" stroke="{GOLD}" stroke-width="{f(it["w"])}"/>')
            continue
        elif k == "tick":
            a = math.radians(it["a"]); ca, sa = math.cos(a), math.sin(a); h = it["len"] / 2
            o.append(f'<line x1="{f(it["cx"]-ca*h)}" y1="{f(it["cy"]-sa*h)}" x2="{f(it["cx"]+ca*h)}" y2="{f(it["cy"]+sa*h)}" stroke="{GOLD}" stroke-width="{f(it["w"])}" stroke-linecap="round"/>')
            continue
        elif k == "clay":
            cx, cy, R, rot = it["cx"], it["cy"], it["R"], it["rot"]
            ry = R * math.cos(math.radians(it["tilt"]))
            dark, mid = col["cat_dark"], col["cat"]
            o.append(f'<g transform="rotate({rot} {cx} {cy})">'
                     f'<ellipse cx="{cx}" cy="{cy+3.2}" rx="{R}" ry="{f(ry)}" fill="#000" opacity=".45" filter="url(#blur)"/>'
                     f'<ellipse cx="{cx}" cy="{cy+1.6}" rx="{R}" ry="{f(ry)}" fill="{mix(c,PLATE,.45)}"/>'
                     f'<ellipse cx="{cx}" cy="{cy}" rx="{R}" ry="{f(ry)}" fill="{mid}"/>'
                     f'<ellipse cx="{cx}" cy="{cy}" rx="{R}" ry="{f(ry)}" fill="url(#sheen)"/>'
                     f'<ellipse cx="{cx}" cy="{cy-.8}" rx="{f(R*.62)}" ry="{f(ry*.62)}" fill="{mix(c,"#FFFFFF",.18)}"/>'
                     f'<ellipse cx="{cx}" cy="{cy-.8}" rx="{f(R*.62)}" ry="{f(ry*.62)}" fill="url(#sheen)"/>'
                     f'<ellipse cx="{cx}" cy="{cy-.8}" rx="{f(R*.24)}" ry="{f(ry*.24)}" fill="none" stroke="{dark}" stroke-width="1.2"/></g>')
            continue
        elif k == "trail":
            continue
        shadow = ' filter="url(#sh)"' if it["z0"] + it["t"] > 1.5 or role.startswith(("cat", "gold")) else ""
        o.append(f'{sh} fill="{fill}"{shadow}/>')
        o.append(f'{sh} fill="url(#sheen)"/>')
        o.append(f'{sh} fill="none" stroke="{edge}" stroke-width=".5" stroke-opacity=".5"/>')
    defs = f'''<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0C1328"/><stop offset="1" stop-color="#04060C"/></linearGradient>
<radialGradient id="light" cx=".28" cy=".2" r=".85"><stop offset="0" stop-color="{c}" stop-opacity=".26"/><stop offset=".55" stop-color="{c}" stop-opacity=".06"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
<radialGradient id="orb" cx=".35" cy=".28" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient>
<radialGradient id="glow"><stop offset="0" stop-color="{c}" stop-opacity=".55"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></radialGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.3" stdDeviation="1.1" flood-color="#000" flood-opacity=".55"/></filter>
<filter id="blur"><feGaussianBlur stdDeviation="2.2"/></filter>
</defs>'''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="416" height="416">{defs}'
            f'<rect width="100" height="100" fill="url(#bg)"/><rect width="100" height="100" fill="url(#light)"/>'
            + "".join(o) + '<rect width="100" height="100" fill="url(#vig)"/></svg>')

if __name__ == "__main__":
    d = os.path.join(os.path.dirname(os.path.abspath(__file__)), "a"); os.makedirs(d, exist_ok=True)
    for g in ORDER: open(os.path.join(d, g + ".svg"), "w").write(svg(g))
    print("ok")
