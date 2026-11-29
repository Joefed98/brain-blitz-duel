"""
The 54 badges and the 7 tier emblems in Blender (S5 step 2, PR B).

Badges: each one an enamel pin in the shape Joe approved for it (docs/art/blender/badge-shapes.md: round for skill,
hexagon for streaks, shield for competition, the 5-point star for collection), its rarity's metal and enamel (Common
bronze, Rare silver, Epic gold, Elite black nickel, Legendary platinum: identity_art.RARITY), and its own approved icon
or number (docs/art/badges/source/badges2.py, read as SVG: filled shapes become raised polished slabs, strokes raised
tubes, numbers raised Archivo 900, dark details inset black enamel). No sparkles (Joe, 28 Nov 2026).

Emblems: identity_art.build_emblem, the approved set (style sheet 2 and the Lightning / Top 500 revision), without the
division pips (the app draws them under the shield). Top 500 keeps its numbered plate.

Every piece is rendered with an orthographic camera over the exact box the app draws it in, so it sits where today's
drawing does:
    badges   -8..128 square (the approved badge SVGs' viewBox)
    emblems  x -40..160, y -40..190 (the shield's EMBLEM_BOX, -10 -14 140 164, with room round it for the glow,
             rays and wings; drawn with overflow visible)
    top-500  -40 -40 200 250 (public/art/emblems/top-500.svg's viewBox)

Usage (Blender as a Python module, outside the project; see identity_art.py):
    <venv>/bin/python scripts/identity-art/badge_build.py <out dir> [badge-<slug>|emblem-<tier>|emblem-top500 ...]
        [--font=<Archivo 900 ttf>] [--samples=64] [--ss=2]
Writes <out>/badges/<slug>.png and <out>/emblems/<tier>.png at the shipped sizes (BADGE_PX, EMBLEM_PX, TOP500_PX).
"""
import importlib.util
import json
import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import bpy
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import identity_art as ia  # noqa: E402
from avatar_build import affine, shape_path, subs_of  # noqa: E402

ROOT = ia.ROOT
# Shipped sizes: 2x the largest use (badges 56 px in Customise and Profile's collection; emblems 176 px wide, the rated
# rank reveal, so 2 x 176 / 140 px a unit; Top 500's own image 16 x 20 in rows, rendered at 4x for its small plate).
BADGE_PX = 128
EMBLEM_BOX = (-40, -40, 200, 230)
EMBLEM_PX_PER_UNIT = 2 * 176 / 140
TOP500_BOX = (-40, -40, 200, 250)
TOP500_PX = (64, 80)
# Joe, 28 Nov 2026 (second pass): the art fills more of its box, so the render's box is tighter than the approved
# SVGs' -8..128 (the pin reads about 10 % larger in the same image box; its soft glow runs to the edge).
BADGE_BOX = (-3, -3, 126, 126)
# Legendary (Joe, 29 Nov 2026: the showpieces, a step above Elite): a wider box, so the glow behind it shows at 56 px
# and on the card.
LEGENDARY_BOX = (-14, -14, 148, 148)


# The second pass (Joe, 28 Nov 2026): Volt a richer metallic gold with a darker bolt; Top 500 its own silhouette and
# metal (a holographic shield in a gold laurel under the grand crown, a violet current) so it never reads as Lightning.
ia.METALS["gold-rich"] = ("#FFE7A8", "#E0AE48", "#C99232", "#EECB72")
ia.INK_ON["gold-rich"] = "#060402"
ia.TIERS["volt"] = dict(metal="gold-rich", finish="polished", fins=2, bolt="solid", ink="#050302", ink_rough=0.35)
ia.TIERS["top500"] = dict(metal="holo", finish="polished", fins=0, laurel=True, bolt="inkgold", crown="grand",
                          current=True, current_colour="#C08BFF", plate=True)

# Earned badges warm and bright, popping by rarity (Joe, 28 Nov 2026): a bright enamel in each rarity's own colour
# under the polished metal; Epic and up a stronger metal and a soft glow; Legendary a holographic face, a gold icon
# and the brightest glow.
LOOK = {
    "Common": dict(metal="bronze", enamel="#7A2E10", glow=None),
    "Rare": dict(metal="silver", enamel="#0B7A52", glow=None),
    "Epic": dict(metal="gold-rich", enamel="#8E1129", glow=("#FFC75A", 3.0, 0.75)),
    "Elite": dict(metal="obsidian", enamel="#4E1CB8", glow=("#A979FF", 3.5, 0.85)),
    "Legendary": dict(metal="platinum", enamel="#0A2766", glow=("#7FE8FF", 5.0, 0.95)),
}

SHAPE_WORD = {"Round": "round", "Hexagon": "hexagon", "Shield": "shield", "Star": "star5"}
INK_ON_RARITY = {"Common": "#3A2210", "Rare": "#2A3248", "Epic": "#3A2A08", "Elite": "#B98CFF", "Legendary": "#0E2A4A"}
HEAVY_ICONS = {"sword"}  # Joe, 27 Nov 2026: the sword must hold at 36 px


def badges2():
    spec = importlib.util.spec_from_file_location("badges2", ROOT / "docs/art/badges/source/badges2.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def slugify(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def catalogue():
    """slug -> (shape, rarity, icon, number), from badges.json, badge-shapes.md and badges2.CAT."""
    b2 = badges2()
    by_name = {slugify(n): (icon, num) for _, n, _, icon, num in b2.CAT}
    shapes = {}
    for line in (ROOT / "docs/art/blender/badge-shapes.md").read_text().splitlines():
        m = re.match(r"\| [^|]+ \| `([a-z0-9-]+)` \| [^|]+ \| [^|]+ \| [^|]+ \| (\w+) ", line)
        if m:
            shapes[m.group(1)] = SHAPE_WORD[m.group(2)]
    out = {}
    for rec in json.loads((ROOT / "docs/art/badges/badges.json").read_text()):
        icon, num = by_name[rec["slug"]]
        out[rec["slug"]] = (shapes[rec["slug"]], rec["rarity"], icon, num)
    return out, b2


def ortho(box, frame):
    """An orthographic camera straight down over an SVG box (x, y, w, h), in `frame`'s units."""
    x, y, w, h = box
    cd = bpy.data.cameras.new("cam")
    cd.type = "ORTHO"
    cd.ortho_scale = max(w, h) * ia.S
    ob = bpy.data.objects.new("cam", cd)
    cx, cy = frame.xy((x + w / 2, y + h / 2))
    ob.location = (cx, cy, 8)
    bpy.context.collection.objects.link(ob)
    bpy.context.scene.camera = ob


def set_size(w, h):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = w, h


# ---------------------------------------------------------------------------------------------------- badges


def icon_elements(b2, icon, num, ink):
    """The approved icon (or number) as SVG elements in the 120-unit pin space."""
    frag = b2.T(num, 30 if len(num) <= 2 else 24, ink) if num else b2.ic(icon, ink)
    root = ET.fromstring(f"<g xmlns='http://www.w3.org/2000/svg'>{frag.replace('–', '-')}</g>")
    return list(root)


def build_badge(slug, shape, rarity, icon, num, b2, font):
    f = ia.Frame(60, 60)
    look = LOOK[rarity]
    mname = look["metal"]
    elite = mname == "obsidian"
    base = ia.obsidian("blacknickel") if elite else ia.metal(mname, ia.METALS[mname], "polished")
    raised = ia.obsidian("blacknickel2") if elite else ia.metal(mname + "-hi", ia.METALS[mname], "polished")
    if elite:
        p = raised.node_tree.nodes["Principled BSDF"]
        p.inputs["Base Color"].default_value = ia.hexc("#C9CFEA")
        p.inputs["Metallic"].default_value = 1.0
        p.inputs["Roughness"].default_value = 0.06
    founding = slug == "founding-player"
    legendary = rarity == "Legendary"
    if legendary:
        # Joe, 29 Nov 2026: the showpieces in Joulz's own language (dark navy, gold, electric cyan), no rainbow. The
        # icon is the hero: white-gold, lit from within, with a dark outline.
        raised = ia.metal("white-gold", ("#FFFBEA", "#FFE3A0", "#E2C07A", "#FFF0C4"), "polished")
        pr = raised.node_tree.nodes["Principled BSDF"]
        pr.inputs["Emission Color"].default_value = ia.hexc("#FFD36B")
        pr.inputs["Emission Strength"].default_value = 0.8
        base = ia.metal("gold-rim", ia.METALS["gold-rich"], "polished")
    fill = ia.enamel("enamel", look["enamel"], guilloche=True)
    if legendary and not founding:
        # Near-black navy, matte under a thin coat, so the studio's softbox doesn't lift it to grey.
        fill = ia.enamel("enamel-dark", "#050B26", 0.35)
        fill.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0.12
    if legendary and founding:
        # Founding Player keeps its lit cyan star face, its signature (the old orb's light).
        p = fill.node_tree.nodes["Principled BSDF"]
        p.inputs["Emission Color"].default_value = ia.hexc("#38B8FF")
        p.inputs["Emission Strength"].default_value = 2.2
    if rarity == "Common":
        raised = ia.metal("bronze-hi", ("#FFE6CC", "#F2BE8E", "#C08050", "#F8D2AE"), "polished")
    inset = ia.enamel("inset", ia.INK, 0.06)
    d = ia.PIN_SHAPES[shape]
    about = (60, 58) if shape == "shield" else (60, 60)
    if legendary:
        # A soft cyan glow behind the badge, a small cousin of the Lightning emblem's halo.
        ia.glow_disc("bloom", f, 60, 60, 73, ia.CYAN, -0.32, strength=3.5, alpha=1.0, falloff=0.75)
    elif look["glow"]:
        colour, strength, alpha = look["glow"]
        ia.glow_disc("bloom", f, 60, 60, 64, colour, -0.3, strength=strength, alpha=alpha)
    ia.slab("plate", d, f, 0.0, 0.12, 0.04, base)
    if legendary:
        # A bright polished gold rim, thicker than the Elite rims, round the near-black enamel, and thin cyan arcs
        # crackling round it (a fixed seed per badge, so the same every render).
        ia.tube("rim", d, f, 0.125, 0.085, base, sc=0.92, about=about, flat=0.7)
        ia.slab("enamel", d, f, 0.1, 0.05, 0.012, fill, sc=0.82, about=about)
        ia.current_arcs(f, sum(map(ord, slug)), about[0], about[1] + 2, 55, 57, 0.32, n=6, strong=False)
    else:
        ia.tube("rim", d, f, 0.125, 0.055, ia.metal(mname + "-rim", ia.METALS[mname], "polished") if not elite else raised, sc=0.93, about=about, flat=0.7)
        ia.slab("enamel", d, f, 0.1, 0.05, 0.012, fill, sc=0.86, about=about)
    sc_icon = (0.8 if founding else 0.62) if shape == "star5" else 1.0  # as the approved pins (Founding Player's bolt larger)
    if legendary:
        sc_icon *= 1.12  # the hero: larger, so it reads at 22 px
    centre = (60, 60)
    ink = INK_ON_RARITY[rarity]
    for el in icon_elements(b2, icon, num, ink):
        tag = el.tag.split("}")[-1]
        m = affine(el.get("transform"))
        k = sc_icon
        place = (k, 0.0, 0.0, k, centre[0] - 60 * k, centre[1] - 60 * k)
        a, b, c, dd, e, ff = place
        A, B, C, D, E, F = m
        mm = (a * A + c * B, b * A + dd * B, a * C + c * D, b * C + dd * D, a * E + c * F + e, b * E + dd * F + ff)
        colour = (el.get("fill") or "").upper()
        dark = colour in (ia.INK.upper(), "#06080F")
        faint = float(el.get("opacity", 1)) < 1
        if tag == "text":
            cu = bpy.data.curves.new("num", "FONT")
            cu.body = (el.text or "").strip().replace("–", "-")
            cu.font = font
            size = float(el.get("font-size")) * k
            cu.size = size * ia.S * 1.0
            cu.align_x = "CENTER"
            cu.extrude = 0.035
            cu.bevel_depth = 0.012
            cu.bevel_resolution = 3
            ob = bpy.data.objects.new("num", cu)
            x, y = float(el.get("x")), float(el.get("y"))
            px, py = f.xy((mm[0] * x + mm[2] * y + mm[4], mm[1] * x + mm[3] * y + mm[5]))
            ob.location = (px, py, 0.19)
            ob.scale.x = 1.12  # font-stretch 112 %
            ob.data.materials.append(raised)
            bpy.context.collection.objects.link(ob)
            if legendary:
                # The number's dark outline under the gold (a fattened copy of the same text).
                cu2 = cu.copy()
                cu2.offset = 0.022
                cu2.materials.clear()
                cu2.materials.append(inset)
                ob2 = bpy.data.objects.new("numline", cu2)
                ob2.location = (px, py, 0.17)
                ob2.scale.x = 1.12
                bpy.context.collection.objects.link(ob2)
            continue
        dpath = shape_path(el)
        if not dpath:
            continue
        subs = subs_of(dpath, mm)
        stroke = el.get("stroke")
        sw = float(el.get("stroke-width", 0) or 0) * k
        if stroke and stroke != "none" and (el.get("fill") in (None, "none") or tag in ("path",) and el.get("fill") == "none"):
            dash = el.get("stroke-dasharray")
            mat = inset if stroke.upper() in (ia.INK.upper(),) else raised
            r = (0.09 if icon in HEAVY_ICONS else max(0.03, sw / 2 * ia.S * 1.45))
            if dash:
                # The ticket's perforation: a row of short inset beads.
                ia.tube("perf", None, f, 0.155, 0.012, inset, subs=subs, flat=0.5)
            else:
                ia.tube("icon", None, f, 0.17, r, mat, subs=subs, flat=0.8)
                if legendary:
                    # A dark outline under the gold, so the icon reads on the rainbow face.
                    ia.tube("iconline", None, f, 0.155, r + 0.022, inset, subs=subs, flat=0.5)
            continue
        if dark:
            ia.slab("inset", None, f, 0.175, 0.04, 0.01, inset, subs=subs)
        elif colour == "#FFE600":
            ia.slab("spark", None, f, 0.2, 0.05, 0.015, ia.enamel("yellow", "#FFE600", 0.05), subs=subs)
        else:
            ia.slab("icon", None, f, 0.14 if not faint else 0.125, 0.08 if not faint else 0.05, 0.025, raised, subs=subs)
            if legendary:
                ia.tube("iconline", None, f, 0.15, 0.022, inset, subs=subs, flat=0.5)
        if stroke and stroke != "none" and sw:
            ia.tube("iconedge", None, f, 0.215, max(0.008, sw / 2 * ia.S), inset, subs=subs, flat=0.6)
    ortho(LEGENDARY_BOX if legendary else BADGE_BOX, f)


# ---------------------------------------------------------------------------------------------------- run


def render_to(path, w, h, ss):
    set_size(w * ss, h * ss)
    tmp = path.with_suffix(".full.png")
    ia.render(tmp)
    Image.open(tmp).resize((w, h), Image.LANCZOS).save(path)
    tmp.unlink()


def main():
    args = sys.argv[1:]
    opts = {a.split("=")[0][2:]: a.split("=", 1)[1] for a in args if a.startswith("--") and "=" in a}
    pos = [a for a in args if not a.startswith("--")]
    out = Path(pos[0])
    cat, b2 = catalogue()
    names = pos[1:] or [f"emblem-{t}" for t in ia.TIERS] + ["emblem-top500-large"] + [f"badge-{s}" for s in cat]
    samples = int(opts.get("samples", 64))
    ss = int(opts.get("ss", 2))
    for n in names:
        ia.reset(64, samples)
        ia.studio_lights()  # the approved sheet's lights and studio, only the camera is the app's box
        if n.startswith("badge-"):
            slug = n[6:]
            font = bpy.data.fonts.load(opts.get("font", str(ROOT / "node_modules/.cache/archivo-900.ttf")))
            build_badge(slug, *cat[slug], b2, font)
            (out / "badges").mkdir(parents=True, exist_ok=True)
            render_to(out / "badges" / f"{slug}.png", BADGE_PX, BADGE_PX, ss)
        else:
            tier = n[7:]
            ia.build_emblem("top500" if tier == "top500-large" else tier, pips=False, lights=False)
            f = ia.Frame(60, 72)
            (out / "emblems").mkdir(parents=True, exist_ok=True)
            if tier == "top500":
                ortho(TOP500_BOX, f)
                render_to(out / "emblems" / "top500.png", *TOP500_PX, ss * 2)
            elif tier == "top500-large":
                # Top 500 at the tiers' size (Joe, 28 Nov 2026): the ladder, the rank reveal and the rated screens.
                ortho(EMBLEM_BOX, f)
                w, h = (round(EMBLEM_BOX[2] * EMBLEM_PX_PER_UNIT), round(EMBLEM_BOX[3] * EMBLEM_PX_PER_UNIT))
                render_to(out / "emblems" / "top500-large.png", w, h, ss)
            else:
                ortho(EMBLEM_BOX, f)
                w, h = (round(EMBLEM_BOX[2] * EMBLEM_PX_PER_UNIT), round(EMBLEM_BOX[3] * EMBLEM_PX_PER_UNIT))
                render_to(out / "emblems" / f"{tier}.png", w, h, ss)
        print("rendered", n, flush=True)


if __name__ == "__main__":
    main()
