"""Screen 3: ghosts, racing a recorded run. Game 2 of the match, Grappler (Kez's pick). NovaByte races their own season
best (176, recorded in an earlier rated game) as a ghost while Kez plays live. Three directions, two states (behind,
ahead), a TV page each. The arena is Grappler's own poster art (public/posters/swing.webp) standing in for the live world."""
from kit import *

SCREEN = "3. Ghosts: racing a recorded run"
PICK = "My pick: A, the shadow, with C's splits in the TV's wing."
STATE_NAMES = ["behind", "ahead"]
STATES = {}

# The moment in each state: clock left, scores, metres, the ghost's metres, the gap to the ghost in seconds, stretch.
MOMENT = {
    "behind": dict(left="0:52", me=61, opp=74, m=212, gm=236, gap=-1.2, stretch=14, ghost_pts=66, streak=3),
    "ahead": dict(left="0:31", me=98, opp=112, m=331, gm=318, gap=0.6, stretch=22, ghost_pts=95, streak=6),
}
SPLITS = {  # last stretches: (stretch, delta s; negative = slower than the best)
    "behind": [(12, -0.4), (13, -0.3), (14, -0.5)],
    "ahead": [(20, +0.9), (21, +0.6), (22, +0.3)],
}
BEST = 176

HOOKS = [(45, 250), (125, 165), (205, 225), (282, 140), (360, 205)]


def hero(x, y, hook, ghost=False, scale=1.0):
    """The Joulz hero hanging on a rope from a hook: gold cape, gold-outlined black body, masked head, cyan visor."""
    hx, hy = hook
    if ghost:
        body = (f'<g opacity=".55" filter="url(#glow)"><line x1="{hx}" y1="{hy}" x2="{x}" y2="{y - 20}" stroke="#EEF2FF" stroke-width="2" stroke-dasharray="4 4"/>'
                f'<g transform="translate({x} {y}) scale({scale})" fill="none" stroke="#EEF2FF" stroke-width="2.5" stroke-linejoin="round">'
                '<path d="M-10 -6 L-22 30 L-2 22 Z"/><rect x="-11" y="-8" width="22" height="30" rx="8"/><circle cx="0" cy="-20" r="12"/>'
                '<path d="M-6 22 L-10 44 M6 22 L12 42 M-10 -2 L-4 -26 M10 -2 L18 10"/></g></g>')
        return body
    return (f'<line x1="{hx}" y1="{hy}" x2="{x}" y2="{y - 20}" stroke="#9BE35B" stroke-width="3" stroke-dasharray="6 4"/>'
            f'<g transform="translate({x} {y}) scale({scale})" stroke-linejoin="round">'
            '<path d="M-10 -6 L-24 32 L-2 22 Z" fill="#E2C07A" stroke="#06080F" stroke-width="2"/>'
            '<rect x="-11" y="-8" width="22" height="30" rx="8" fill="#0B0F1C" stroke="#E2C07A" stroke-width="2.5"/>'
            '<path d="M0 -4 L-5 8 L1 8 L-3 18 L6 3 L0 3 Z" fill="#E2C07A"/>'
            '<path d="M-6 22 L-10 44 M6 22 L12 42" stroke="#0B0F1C" stroke-width="7" stroke-linecap="round"/>'
            '<path d="M-6 22 L-10 44 M6 22 L12 42" stroke="#E2C07A" stroke-width="2" stroke-linecap="round" fill="none"/>'
            '<path d="M-10 -2 L-4 -26" stroke="#0B0F1C" stroke-width="6" stroke-linecap="round"/><circle cx="-4" cy="-27" r="4" fill="#E2C07A"/>'
            '<path d="M10 -2 L18 10" stroke="#0B0F1C" stroke-width="6" stroke-linecap="round"/>'
            '<circle cx="0" cy="-20" r="12" fill="#0B0F1C" stroke="#E2C07A" stroke-width="2.5"/><rect x="-8" y="-24" width="16" height="6" rx="2" fill="#22E4FF"/></g>')


def world_svg(state, kind, H=600):
    behind = state == "behind"
    me_hook = HOOKS[1] if behind else HOOKS[2]
    me = (me_hook[0] + 16, me_hook[1] + 150)
    g_hook = HOOKS[3] if behind else HOOKS[1]
    gpos = (g_hook[0] + 14, g_hook[1] + 150)
    leaves = "".join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}"/>' for x, y, rx, ry, c in
                     [(20, 40, 70, 50, "#1f6b39"), (110, 20, 80, 46, "#2a8a46"), (210, 45, 75, 48, "#1f6b39"), (300, 18, 80, 44, "#2a8a46"), (380, 50, 70, 50, "#1f6b39"),
                      (60, 70, 50, 30, "#174f2c"), (260, 80, 55, 30, "#174f2c")])
    hooks = "".join(f'<line x1="{x}" y1="0" x2="{x}" y2="{y - 18}" stroke="#4f8f3a" stroke-width="3"/><circle cx="{x}" cy="{y}" r="22" fill="rgba(155,227,91,.12)"/>'
                    f'<circle cx="{x}" cy="{y}" r="14" fill="none" stroke="#B6F26A" stroke-width="6"/><circle cx="{x}" cy="{y - 15}" r="5" fill="#F2B640"/>' for x, y in HOOKS)
    extra = ""
    if kind == "A":
        extra = hero(gpos[0], gpos[1], g_hook, ghost=True)
    if kind == "C":
        pts = [(0, 420), (60, 380), (120, 300), (200, 360), (230, 380), (290, 300), (320, 290), (400, 330)]
        d = "M" + " L".join(f"{x} {y}" for x, y in pts)
        rx, ry = (320, 290) if behind else (120, 300)
        extra = (f'<path d="{d}" fill="none" stroke="rgba(238,242,255,.6)" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>'
                 f'<circle cx="{rx}" cy="{ry}" r="10" fill="rgba(238,242,255,.2)" stroke="#EEF2FF" stroke-width="2.5"/>')
    tag = ""
    if kind == "A":
        tag = f'<g transform="translate({gpos[0]} {gpos[1] - 62})"><rect x="-58" y="-14" width="116" height="24" rx="8" fill="rgba(6,8,15,.72)" stroke="rgba(255,255,255,.12)"/><text x="0" y="3" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="12" fill="#EEF2FF">Your best · 176</text></g>'
    return (f'<svg class="wsvg" viewBox="0 0 390 {H}" preserveAspectRatio="xMidYMid slice"><defs><filter id="glow"><feGaussianBlur stdDeviation="1.5"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
            f'<linearGradient id="cav" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123f26"/><stop offset=".7" stop-color="#0d2c20"/><stop offset="1" stop-color="#0b2a26"/></linearGradient></defs>'
            f'<rect width="390" height="{H}" fill="url(#cav)"/><ellipse cx="90" cy="330" rx="120" ry="90" fill="#164a2e" opacity=".5"/><ellipse cx="320" cy="420" rx="130" ry="100" fill="#164a2e" opacity=".45"/>'
            f'{leaves}{hooks}{extra}{hero(me[0], me[1], me_hook)}{tag}'
            f'<path d="M0 {H - 70} Q 50 {H - 80} 100 {H - 70} T 200 {H - 70} T 300 {H - 70} T 400 {H - 70} V {H} H 0 Z" fill="#0b3a4a"/>'
            f'<path d="M0 {H - 70} Q 50 {H - 80} 100 {H - 70} T 200 {H - 70} T 300 {H - 70} T 400 {H - 70}" fill="none" stroke="#3fa7b8" stroke-width="2" opacity=".6"/></svg>')


def fmt_gap(g):
    return f'{"+" if g > 0 else "−"}{abs(g):.1f} s'


def match_bar(state, tv=False):
    m = MOMENT[state]
    dots = ('<i style="background:var(--jz-player-7)"></i><i class="cur"></i><i></i>')
    share = m["me"] / (m["me"] + m["opp"]) * 100
    return f"""<div class="mbar">
 <div class="pl">{disc(ME, 34, "var(--jz-player-7)")}<div><div class="t-small c2">{ME['name']}</div><div class="num sc">{m['me']}</div></div></div>
 <div class="ce"><div class="t-small c3">Game 2 of 3 · Grappler</div><div class="num clk">{m['left']}</div><div class="dots">{dots}</div></div>
 <div class="pl r"><div style="text-align:right"><div class="t-small c2">{OPP['name']}</div><div class="num sc">{m['opp']}</div></div>{disc(OPP, 34, "var(--jz-player-4)")}</div>
</div>
<div class="gapbar"><i style="width:{share:.1f}%"></i></div>"""


BAR_CSS = """
.mbar{display:flex;align-items:center;justify-content:space-between;padding:6px 14px 6px;flex:none}
.pl{display:flex;align-items:center;gap:8px}
.sc{font-size:26px;line-height:28px}
.ce{text-align:center}.clk{font-size:15px;color:var(--jz-text)}
.dots{display:flex;gap:5px;justify-content:center;margin-top:3px}.dots i{width:8px;height:8px;border-radius:50%;background:var(--jz-surface-2)}
.dots i.cur{background:transparent;box-shadow:inset 0 0 0 2px var(--jz-cyan)}
.gapbar{height:6px;margin:0 14px;border-radius:3px;background:var(--jz-player-4);overflow:hidden;flex:none}.gapbar i{display:block;height:100%;background:var(--jz-player-7)}
.slot{height:30px;flex:none;display:flex;align-items:center;gap:8px;padding:0 14px;border-bottom:1px solid var(--jz-line)}
.arena{flex:1;min-height:0;position:relative;overflow:hidden;background:#0d2c20}
.wsvg{position:absolute;inset:0;width:100%;height:100%}
.arena .world{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);width:100%;aspect-ratio:1}
.arena .world img{width:100%;height:100%}
.ghost{position:absolute;background-image:url(assets/posters/swing.webp);background-repeat:no-repeat;filter:grayscale(1) brightness(1.7) drop-shadow(0 0 6px rgba(238,242,255,.7));opacity:.5}
.tag{position:absolute;transform:translateX(-50%);white-space:nowrap;padding:3px 8px;border-radius:8px;background:var(--jz-card-pill);border:1px solid var(--jz-card-pill-edge);font-size:12px;font-weight:800;color:var(--jz-text)}
.hud{position:absolute;left:10px;top:10px;padding:3px 8px;border-radius:8px;background:var(--jz-card-pill);font-size:12px;font-weight:800;color:var(--jz-gold);letter-spacing:.05em}
.short .mbar{padding:3px 14px}.short .sc{font-size:22px;line-height:24px}
"""


def ghost_sprite(w_world, left_frac, top_frac, scale=0.8):
    """The hero cut from the poster (x 380–720, y 250–860 of 1040), drawn as a ghost at a fraction of the world."""
    s = w_world / 1040
    cw, ch = 340 * s, 610 * s
    return (f'<div class="ghost" style="left:{left_frac * w_world:.0f}px;top:{top_frac * w_world:.0f}px;width:{cw:.0f}px;height:{ch:.0f}px;'
            f'background-size:{w_world:.0f}px;background-position:{-380 * s:.0f}px {-250 * s:.0f}px;transform:scale({scale});transform-origin:top left"></div>')


# ------------------------------------------------------------------ A: the shadow
def a_arena(state, W):
    m = MOMENT[state]
    gx = 0.60 if state == "behind" else 0.06
    gy = 0.10 if state == "behind" else 0.30
    tagx = (gx + 0.13) * W
    return (f'<div class="arena"><div class="world" style="width:{W}px;height:{W}px">{ "" }<img src="assets/posters/swing.webp" alt="">'
            f'{ghost_sprite(W, gx, gy)}<div class="tag a-fade" style="left:{tagx:.0f}px;top:{gy * W - 26:.0f}px">Your best · {BEST}</div></div>'
            f'<div class="hud">STRETCH {m["stretch"]} / 45 · STREAK ×{m["streak"]}</div></div>')


def a_phone(state):
    m = MOMENT[state]
    ahead = m["gap"] > 0
    line = (f'<span class="ic" style="background:{"var(--jz-win)" if ahead else "var(--jz-text-3)"}"></span>'
            f'<b class="t-caption">{"Ahead of your best" if ahead else "Your best is ahead"}</b>'
            f'<span class="num t-caption" style="color:{"var(--jz-win)" if ahead else "var(--jz-loss-text)"}">{fmt_gap(m["gap"])}</span>'
            f'<span class="t-small c3" style="margin-left:auto">{abs(m["m"] - m["gm"])} m</span>')
    return phone(f'{match_bar(state)}<div class="slot">{line}</div><div class="arena">{world_svg(state, "A")}<div class="hud">STRETCH {m["stretch"]} / 45 · STREAK ×{m["streak"]}</div></div>')


A_CSS = BAR_CSS + ".ic{width:10px;height:10px;border-radius:50%}"


# ------------------------------------------------------------------ B: the progress rail (nothing in the world)
def rail(state, width_px=None):
    m = MOMENT[state]
    course = 700  # metres along the course (illustrative scale)
    kez_m = 268 if state == "behind" else 377
    lanes = [("You", m["m"], "var(--jz-player-7)", ""), ("Best", m["gm"], "var(--jz-text)", " gh"), ("Kez", kez_m, "var(--jz-player-4)", "")]
    return '<div class="rail">' + "".join(
        f'<div class="ln3"><span class="lb" style="color:{c}">{n}</span><div class="tr"><i style="width:{x / course * 100:.1f}%;background:{c}" class="{g.strip()}"></i><b class="{g.strip()}" style="left:{x / course * 100:.1f}%;--mc:{c}"></b></div></div>'
        for n, x, c, g in lanes) + "</div>"


def b_phone(state):
    m = MOMENT[state]
    ahead = m["gap"] > 0
    chip = (f'<div class="dchip" style="--dc:{"var(--jz-win)" if ahead else "var(--jz-loss-text)"}"><span class="t-small c2">vs best</span><span class="num">{fmt_gap(m["gap"])}</span></div>')
    return phone(f'{match_bar(state)}<div class="rslot">{rail(state)}{chip}</div>'
                 f'<div class="arena">{world_svg(state, "B")}<div class="hud">STRETCH {m["stretch"]} / 45 · STREAK ×{m["streak"]}</div></div>')


RAIL_CSS = """
.rail{flex:1;display:flex;flex-direction:column;gap:4px}
.ln3{display:flex;align-items:center;gap:8px}
.ln3 .lb{width:34px;font-size:12px;font-weight:800;line-height:14px}
.tr{position:relative;flex:1;height:4px;border-radius:2px;background:var(--jz-surface-2)}
.tr i{position:absolute;left:0;top:0;bottom:0;border-radius:2px;opacity:.55}.tr i.gh{opacity:.25}
.tr b{position:absolute;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:var(--mc)}
.tr b.gh{background:var(--jz-bg);box-shadow:inset 0 0 0 2px var(--mc)}
"""
B_CSS = BAR_CSS + RAIL_CSS + """
.rslot{height:58px;flex:none;display:flex;align-items:center;gap:12px;padding:0 14px;border-bottom:1px solid var(--jz-line)}
.dchip{flex:none;display:flex;flex-direction:column;align-items:flex-end;padding:4px 8px;border-radius:10px;background:var(--jz-surface)}
.dchip .num{font-size:16px;color:var(--dc)}
"""


# ------------------------------------------------------------------ C: the splits (the recorded line in the world)
def trail_svg(W, state):
    # the best run's recorded line through the hooks: a dotted path in the world (poster coordinates / 1040)
    pts = [(0.0, 0.55), (0.12, 0.40), (0.23, 0.18), (0.40, 0.33), (0.55, 0.52), (0.70, 0.40), (0.83, 0.27), (1.0, 0.36)]
    d = "M" + " L".join(f"{x * W:.0f} {y * W:.0f}" for x, y in pts)
    gx = 0.83 if state == "behind" else 0.40
    gy = 0.27 if state == "behind" else 0.33
    return (f'<svg class="trail" viewBox="0 0 {W} {W}" width="{W}" height="{W}"><path d="{d}" fill="none" stroke="rgba(238,242,255,.55)" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>'
            f'<circle cx="{gx * W:.0f}" cy="{gy * W:.0f}" r="9" fill="rgba(238,242,255,.25)" stroke="#EEF2FF" stroke-width="2"/></svg>')


def c_phone(state):
    m = MOMENT[state]
    st, d = SPLITS[state][-1]
    col = "var(--jz-win)" if d > 0 else "var(--jz-loss-text)"
    mini = "".join(f'<span class="sp num" style="color:{"var(--jz-win)" if x > 0 else "var(--jz-loss-text)"}">{fmt_gap(x)}</span>' for _, x in SPLITS[state][:-1])
    line = (f'<b class="t-caption">Stretch {st}</b><span class="num t-caption" style="color:{col}">{fmt_gap(d)}</span>'
            f'<span class="t-small c3">split</span><span style="margin-left:auto;display:flex;gap:6px">{mini}</span>')
    return phone(f'{match_bar(state)}<div class="slot">{line}</div>'
                 f'<div class="arena">{world_svg(state, "C")}<div class="hud">STRETCH {m["stretch"]} / 45 · STREAK ×{m["streak"]}</div></div>')


C_CSS = BAR_CSS + """
.trail{position:absolute;inset:0}
.sp{font-size:12px;opacity:.75}
"""


# ------------------------------------------------------------------ TV pages: the world in the middle, wings each side
def tv_page(state, kind):
    m = MOMENT[state]
    world = world_svg(state, kind, H=640)
    splits = "".join(f'<div class="srow"><span>Stretch {s}</span><b class="num" style="color:{"var(--jz-win)" if d > 0 else "var(--jz-loss-text)"}">{fmt_gap(d)}</b></div>' for s, d in SPLITS[state])
    ahead = m["gap"] > 0
    left = f"""<div class="wing l">
 <div class="wp">{disc(ME, 88, "var(--jz-player-7)")}<div><div class="wn">{ME['name']}</div><div class="num ws">{m['me']}</div></div></div>
 <div class="wp">{disc(OPP, 88, "var(--jz-player-4)")}<div><div class="wn">{OPP['name']}</div><div class="num ws">{m['opp']}</div></div></div>
 <div class="wsub c3">GAME 2 OF 3 · GRAPPLER · {m['left']}</div>
 <div class="wsub">Series <b style="color:var(--jz-player-7)">NovaByte 1</b> – <b style="color:var(--jz-player-4)">0 Kez</b></div></div>"""
    right_extra = rail(state) if kind == "B" else ""
    right = f"""<div class="wing r">
 <div class="wsub c3">RACING A RECORDED RUN</div>
 <div class="wbig">{"Ahead of" if ahead else "Behind"} NovaByte's best</div>
 <div class="num wgap" style="color:{"var(--jz-win)" if ahead else "var(--jz-loss-text)"}">{fmt_gap(m['gap'])}</div>
 <div class="wsub c2">Best run {BEST} · at this point {m['ghost_pts']} · now {m['me']}</div>
 {f'<div class="tvrail">{right_extra}</div>' if right_extra else ''}
 {f'<div class="splits"><div class="wsub c3">SPLITS</div>{splits}</div>' if kind in ("A", "C") else ''}</div>"""
    return f"""<div class="tv stage-bg" data-show="{state}">{left}<div class="tworld"><div class="world">{world}</div>
<div class="hud" style="font-size:22px;padding:6px 14px;left:20px;top:20px">STRETCH {m['stretch']} / 45 · STREAK ×{m['streak']}</div></div>{right}</div>"""


TV_CSS = BAR_CSS + RAIL_CSS + """
.tworld{position:absolute;left:576px;width:768px;top:0;height:1080px;overflow:hidden;background:#0d2c20}
.tworld .world{position:absolute;inset:0}.wsvg{position:absolute;inset:0;width:100%;height:100%}
.trail{position:absolute;inset:0}
.wing{position:absolute;top:0;bottom:0;width:576px;padding:72px 56px;display:flex;flex-direction:column;gap:28px}
.wing.l{left:0}.wing.r{right:0}
.wp{display:flex;align-items:center;gap:20px}.wn{font-size:30px;font-weight:800}.ws{font-size:64px;line-height:68px}
.wsub{font-size:22px;font-weight:700;line-height:30px}
.wbig{font-size:40px;font-weight:800;font-stretch:115%;line-height:46px}
.wgap{font-size:88px;line-height:92px}
.splits{display:flex;flex-direction:column;gap:10px;margin-top:10px}
.srow{display:flex;justify-content:space-between;font-size:28px;font-weight:700;padding:10px 16px;border-radius:12px;background:var(--jz-surface)}
.tvrail .rail{gap:18px}.tvrail .ln3 .lb{width:80px;font-size:26px;line-height:30px}.tvrail .tr{height:8px;border-radius:4px}.tvrail .tr b{width:24px;height:24px;margin:-12px 0 0 -12px}.tvrail .tr b.gh{box-shadow:inset 0 0 0 4px var(--mc)}
"""


def build(letter, fn, css, title, idea, tv_idea):
    slug = f"03-ghost-{letter.lower()}"
    STATES[slug] = STATE_NAMES
    STATES[slug + "-tv"] = STATE_NAMES

    def p():
        body = "".join(fn(s).replace('<div class="phone ', f'<div data-show="{s}" class="phone ', 1) for s in STATE_NAMES)
        return page(f"3 {letter} · {title}", (SCREEN, letter, idea), body, css, states=STATE_NAMES, default_state="behind")

    def t():
        body = "".join(tv_page(s, letter) for s in STATE_NAMES)
        return page(f"3 {letter} · {title}, TV", (SCREEN, letter + " (TV)", tv_idea), body, TV_CSS, tv=True, states=STATE_NAMES, default_state="behind")
    return {slug: p, slug + "-tv": t}


PAGES = {}
PAGES.update(build("A", a_phone, A_CSS, "The shadow",
                   "<i>The shadow.</i> Your season-best Grappler run (176) plays in the world as a pale see-through hero tagged “Your best · 176”, never solid, never in the way of a hook. The 30 px line under the bar says the gap in seconds and metres. Kez plays live; their score stays in the bar.",
                   "TV: the world in the middle with the shadow; the players and series on the left; the gap and the last three splits on the right."))
PAGES.update(build("B", b_phone, B_CSS, "The progress rail",
                   "<i>The progress rail.</i> Nothing extra in the world. A course rail in the slot under the bar shows where you, your best (a hollow marker) and Kez are along the course, with the gap to your best in seconds beside it.",
                   "TV: the rail big in the right wing, so the room reads the race at a glance."))
PAGES.update(build("C", c_phone, C_CSS, "The splits",
                   "<i>The splits.</i> Your best run's line drawn as a faint dotted path through the hooks with a small ring where it is now; each stretch you finish gives a split against it in the slot (green faster, red slower), speedrun style.",
                   "TV: the dotted line in the world and the split table in the right wing."))
