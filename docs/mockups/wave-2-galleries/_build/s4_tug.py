"""Screen 4: the tug-of-war bar during a match (display only). Game 3, the decider, Orbit. Three directions, three
states (early: Kez leads; swing: NovaByte leads; hidden: the final 20 %, where Kez's score and the bar are hidden as
today's rated rule hides them), a TV page each."""
from kit import *

SCREEN = "4. The tug-of-war bar during a match (display only)"
PICK = "My pick: A, the rope, on the phone and the TV."
STATE_NAMES = ["early", "swing", "hidden"]
STATES = {}

MOMENT = {
    "early": dict(left="1:12", me=41, opp=52, lead=-11),
    "swing": dict(left="0:34", me=118, opp=109, lead=9),
    "hidden": dict(left="0:12", me=152, opp=None, lead=9),  # the bar holds its last shown place, greyed
}
SPAN = 50  # a lead of 50 points pulls the rope to the end


def world_svg(H=600):
    stars = "".join(f'<circle cx="{(i * 97) % 390}" cy="{(i * 53) % H}" r="{1 + (i % 3) * .5}" fill="#EEF2FF" opacity="{.25 + (i % 4) * .15}"/>' for i in range(60))
    return (f'<svg class="wsvg" viewBox="0 0 390 {H}" preserveAspectRatio="xMidYMid slice"><rect width="390" height="{H}" fill="#05070F"/>{stars}'
            f'<circle cx="200" cy="{H * .58:.0f}" r="118" fill="none" stroke="#2F6FE0" stroke-width="6" stroke-dasharray="22 14" opacity=".8"/>'
            f'<circle cx="200" cy="{H * .58:.0f}" r="64" fill="#2B63C9"/><circle cx="182" cy="{H * .58 - 18:.0f}" r="22" fill="#5B8FEA" opacity=".6"/>'
            f'<ellipse cx="200" cy="{H * .58:.0f}" rx="80" ry="16" fill="none" stroke="#9DB4E0" stroke-width="4" opacity=".6" transform="rotate(-20 200 {H * .58:.0f})"/>'
            f'<circle cx="310" cy="{H * .2:.0f}" r="40" fill="#1F9D55"/><circle cx="300" cy="{H * .2 - 8:.0f}" r="10" fill="#167A41"/><circle cx="322" cy="{H * .2 + 10:.0f}" r="7" fill="#167A41"/>'
            f'<circle cx="80" cy="{H * .22:.0f}" r="26" fill="#C2562A"/><circle cx="72" cy="{H * .22 - 6:.0f}" r="6" fill="#9C3F1B"/>'
            f'<g transform="translate(118 {H * .58 - 70:.0f}) rotate(-40)"><path d="M0 -26 C 12 -14 12 10 8 20 L-8 20 C-12 10 -12 -14 0 -26Z" fill="#F3F1EC"/>'
            f'<circle cx="0" cy="-4" r="5" fill="#2F6FE0"/><path d="M-8 12 L-16 24 L-8 20Z M8 12 L16 24 L8 20Z" fill="#F2B640"/><path d="M-6 22 L0 44 L6 22Z" fill="#FF9A3D"/></g>'
            f'</svg>')


def header(state, rope=True):
    m = MOMENT[state]
    opp = "—" if m["opp"] is None else m["opp"]
    return f"""<div class="mbar">
 <div class="pl">{disc(ME, 34, "var(--jz-player-7)")}<div><div class="t-small c2">{ME['name']}</div><div class="num sc">{m['me']}</div></div></div>
 <div class="ce"><div class="t-small c3">Game 3 of 3 · Orbit</div><div class="num clk">{m['left']}</div><div class="dots"><i style="background:var(--jz-player-7)"></i><i style="background:var(--jz-player-4)"></i><i class="cur"></i></div></div>
 <div class="pl r"><div style="text-align:right"><div class="t-small c2">{OPP['name']}</div><div class="num sc{" hid" if m['opp'] is None else ""}">{opp}</div></div>{disc(OPP, 34, "var(--jz-player-4)")}</div>
</div>"""


BASE_CSS = """
.mbar{display:flex;align-items:center;justify-content:space-between;padding:6px 14px 4px;flex:none}
.pl{display:flex;align-items:center;gap:8px}
.sc{font-size:26px;line-height:28px}.sc.hid{color:var(--jz-text-3)}
.ce{text-align:center}.clk{font-size:15px}
.dots{display:flex;gap:5px;justify-content:center;margin-top:3px}.dots i{width:8px;height:8px;border-radius:50%;background:var(--jz-surface-2)}
.dots i.cur{background:transparent;box-shadow:inset 0 0 0 2px var(--jz-cyan)}
.arena{flex:1;min-height:0;position:relative;overflow:hidden;background:#05070F}
.wsvg{position:absolute;inset:0;width:100%;height:100%}
.hud{position:absolute;left:10px;top:10px;padding:3px 8px;border-radius:8px;background:var(--jz-card-pill);font-size:12px;font-weight:800;color:var(--jz-gold);letter-spacing:.05em}
.hidnote{font-size:12px;font-weight:700;color:var(--jz-text-3)}
.short .mbar{padding:3px 14px 2px}.short .sc{font-size:22px;line-height:24px}
"""


def lead_txt(m):
    if m["lead"] > 0:
        return f"You +{m['lead']}"
    return f"Kez +{-m['lead']}"


# ------------------------------------------------------------------ A: the rope
def rope(state, big=False):
    m = MOMENT[state]
    hid = m["opp"] is None
    x = 50 + max(-1, min(1, m["lead"] / SPAN)) * 50
    col = "var(--jz-player-7)" if m["lead"] > 0 else "var(--jz-player-4)"
    lo, hi = (50, x) if x > 50 else (x, 50)
    fill = f'<i class="fl" style="left:{lo:.1f}%;width:{hi - lo:.1f}%;background:{col}"></i>'
    knot = f'<b class="knot" style="left:{x:.1f}%;--kc:{col}"><span class="num">{"?" if hid else (("+" if m["lead"] > 0 else "+") + str(abs(m["lead"])))}</span></b>'
    cap = ('<div class="rc"><span class="hidnote">Final 20 % · Kez\'s score and the rope are hidden</span></div>' if hid else
           f'<div class="rc"><span class="t-small" style="color:var(--jz-player-7)">← NovaByte</span><span class="t-small" style="color:{col};font-weight:800">{lead_txt(m)}</span><span class="t-small" style="color:var(--jz-player-4)">Kez →</span></div>')
    return f'<div class="rope{" hid" if hid else ""}{" big" if big else ""}"><div class="rtrack"><i class="mid"></i>{"" if hid else fill}{"" if hid else knot}</div>{cap}</div>'


ROPE_CSS = """
.rope{padding:6px 14px 6px;flex:none;border-bottom:1px solid var(--jz-line)}
.rtrack{position:relative;height:12px;border-radius:6px;background:linear-gradient(90deg,color-mix(in srgb,var(--jz-player-7) 22%,var(--jz-surface)),var(--jz-surface-2) 50%,color-mix(in srgb,var(--jz-player-4) 26%,var(--jz-surface)))}
.rtrack .mid{position:absolute;left:50%;top:-4px;bottom:-4px;width:2px;margin-left:-1px;background:var(--jz-text-3)}
.rtrack .fl{position:absolute;top:0;bottom:0;border-radius:6px}
.knot{position:absolute;top:50%;width:34px;height:22px;margin:-11px 0 0 -17px;border-radius:11px;background:var(--jz-bg);box-shadow:inset 0 0 0 2.5px var(--kc);display:flex;align-items:center;justify-content:center}
.knot .num{font-size:12px;color:var(--jz-text)}
.rc{display:flex;justify-content:space-between;margin-top:5px;min-height:16px}
.rope.hid .rtrack{opacity:.45}.rope.hid .rc{justify-content:center}
"""


def a_phone(state):
    return phone(f'{header(state)}{rope(state)}<div class="arena">{world_svg()}<div class="hud">CATCHES 14</div></div>')


# ------------------------------------------------------------------ B: the edge tug (a vertical bar beside the world)
def edge(state, h_cls="", tv=False):
    m = MOMENT[state]
    hid = m["opp"] is None
    y = 50 - max(-1, min(1, m["lead"] / SPAN)) * 50
    col = "var(--jz-player-7)" if m["lead"] > 0 else "var(--jz-player-4)"
    lo, hi = (y, 50) if y < 50 else (50, y)
    inner = "" if hid else f'<i class="fl" style="top:{lo:.1f}%;height:{hi - lo:.1f}%;background:{col}"></i><b class="kn" style="top:{y:.1f}%;--kc:{col}"></b>'
    return f'<div class="edge{" hid" if hid else ""} {h_cls}"><span class="et" style="color:var(--jz-player-7)">{"NOVABYTE" if tv else "YOU"}</span><div class="et2"><i class="mid"></i>{inner}</div><span class="et" style="color:var(--jz-player-4)">KEZ</span></div>'


EDGE_CSS = """
.edge{width:22px;flex:none;display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 0}
.et{font-size:10px;font-weight:800;letter-spacing:.04em;writing-mode:vertical-rl;transform:rotate(180deg)}
.et2{position:relative;flex:1;width:8px;border-radius:4px;background:var(--jz-surface-2)}
.et2 .mid{position:absolute;left:-5px;right:-5px;top:50%;height:2px;margin-top:-1px;background:var(--jz-text-3)}
.et2 .fl{position:absolute;left:0;right:0;border-radius:4px}
.kn{position:absolute;left:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:var(--jz-bg);box-shadow:inset 0 0 0 3px var(--kc)}
.edge.hid .et2{opacity:.4}
"""


def b_phone(state):
    m = MOMENT[state]
    hid = m["opp"] is None
    col = "var(--jz-player-7)" if m["lead"] > 0 else "var(--jz-player-4)"
    slot = ('<span class="hidnote">Final 20 % · the bar is hidden with Kez\'s score</span>' if hid else
            f'<span class="t-caption" style="color:{col};font-weight:800">{lead_txt(m)}</span><span class="t-small c3">the bar on the left leans to the leader</span>')
    return phone(f'{header(state)}<div class="bslot">{slot}</div><div class="row2">{edge(state)}<div class="arena">{world_svg()}<div class="hud">CATCHES 14</div></div></div>')


# ------------------------------------------------------------------ C: charge cells, with the series at the ends
def cells(state, n=5):
    m = MOMENT[state]
    hid = m["opp"] is None
    lit = 0 if hid else min(n, (abs(m["lead"]) + 4) // 5)
    side = "me" if m["lead"] > 0 else "opp"
    left = "".join(f'<i class="{"on me" if (not hid and side == "me" and i < lit) else ""}"></i>' for i in range(n))[::-1]
    left = "".join(f'<i class="{"on me" if (not hid and side == "me" and (n - 1 - i) < lit) else ""}"></i>' for i in range(n))
    right = "".join(f'<i class="{"on opp" if (not hid and side == "opp" and i < lit) else ""}"></i>' for i in range(n))
    return (f'<div class="cells{" hid" if hid else ""}"><span class="ser" style="--sc:var(--jz-player-7)"><b></b>1</span><div class="cl">{left}</div><span class="bolt"></span>'
            f'<div class="cl">{right}</div><span class="ser" style="--sc:var(--jz-player-4)">1<b></b></span></div>')


CELLS_CSS = """
.cells{display:flex;align-items:center;gap:6px;padding:6px 14px;flex:none}
.cl{flex:1;display:flex;gap:3px}
.cl i{flex:1;height:14px;background:var(--jz-surface-2);clip-path:polygon(4px 0,100% 0,calc(100% - 4px) 100%,0 100%)}
.cl i.on.me{background:var(--jz-player-7)}.cl i.on.opp{background:var(--jz-player-4)}
.bolt{width:12px;height:18px;background:var(--jz-gold);clip-path:polygon(60% 0,0 58%,45% 58%,35% 100%,100% 40%,55% 40%);flex:none}
.ser{display:flex;align-items:center;gap:4px;font-size:13px;font-weight:800;color:var(--sc)}.ser b{width:8px;height:8px;border-radius:50%;background:var(--sc)}
.cells.hid .cl{opacity:.4}
"""


def c_phone(state):
    m = MOMENT[state]
    hid = m["opp"] is None
    col = "var(--jz-player-7)" if m["lead"] > 0 else "var(--jz-player-4)"
    line = ('<span class="hidnote">Final 20 % · the cells are hidden with Kez\'s score</span>' if hid else
            f'<span class="t-caption" style="color:{col};font-weight:800">{lead_txt(m)}</span><span class="t-small c3">one cell for each 5 points · games won at the ends</span>')
    return phone(f'{header(state)}{cells(state)}<div class="bslot">{line}</div><div class="arena">{world_svg()}<div class="hud">CATCHES 14</div></div>')


SLOT_CSS = """
.bslot{height:30px;flex:none;display:flex;align-items:center;gap:8px;padding:0 14px;border-bottom:1px solid var(--jz-line)}
.row2{flex:1;min-height:0;display:flex}
"""


# ------------------------------------------------------------------ TV
def tv_page(state, kind):
    m = MOMENT[state]
    hid = m["opp"] is None
    opp = "—" if hid else m["opp"]
    top = f"""<div class="tvbar">
 <div class="tpl">{disc(ME, 92, "var(--jz-player-7)")}<div><div class="tn">{ME['name']}</div><div class="num tsc">{m['me']}</div></div></div>
 <div class="tce"><div class="tsub c3">GAME 3 OF 3 · ORBIT · THE DECIDER</div><div class="num tclk">{m['left']}</div><div class="tsub">Series <b style="color:var(--jz-player-7)">1</b> – <b style="color:var(--jz-player-4)">1</b></div></div>
 <div class="tpl r"><div style="text-align:right"><div class="tn">{OPP['name']}</div><div class="num tsc{" hid" if hid else ""}">{opp}</div></div>{disc(OPP, 92, "var(--jz-player-4)")}</div></div>"""
    if kind == "A":
        bar = f'<div class="tvrope">{rope(state, big=True)}</div>'
        body = f'{top}{bar}<div class="tvw" style="top:330px">{world_svg(560)}</div>'
    elif kind == "B":
        body = f'{top}<div class="tvedge l">{edge(state, tv=True)}</div><div class="tvw" style="top:250px">{world_svg(560)}</div><div class="tvedge r">{edge(state, tv=True)}</div>'
    else:
        body = f'{top}<div class="tvcells">{cells(state, 10)}</div><div class="tvw" style="top:330px">{world_svg(560)}</div>'
    games = "".join(f'<div class="wr">{tile(g["id"], 64, g["grp"])}<div style="flex:1"><div class="wg">Game {n} · {g["name"]}</div><div class="num ws2">{g["me"]}–{g["opp"]}</div></div><span class="{"tick" if g["me"] > g["opp"] else "cross"}"></span></div>' for n, g in enumerate(MATCH[:2], 1))
    games += f'<div class="wr cur">{tile("orbit", 64, "var(--group-action)")}<div style="flex:1"><div class="wg">Game 3 · Orbit</div><div class="ws2 cc">Live</div></div></div>'
    story = ('<div class="wsub2 c2">Final 20 %: Kez\'s score and the bar stay hidden until the end, as in every rated game.</div>' if hid else
             f'<div class="wsub2"><span class="c3">Lead changes</span> <b class="num">{3 if state == "swing" else 1}</b></div><div class="wsub2"><span class="c3">Biggest lead</span> <b style="color:var(--jz-player-4)">Kez +14</b></div>'
             + ('<div class="wsub2"><span class="c3">Took the lead</span> <b style="color:var(--jz-player-7)">NovaByte at 0:41</b></div>' if state == "swing" else ''))
    wings = f'<div class="tw l"><div class="wsub2 c3">THE SERIES</div>{games}</div><div class="tw r"><div class="wsub2 c3">THIS GAME</div>{story}</div>'
    return f'<div class="tv stage-bg" data-show="{state}">{body}{wings}</div>'


TV_CSS = BASE_CSS + ROPE_CSS + EDGE_CSS + CELLS_CSS + """
.tw{position:absolute;top:340px;width:400px;display:flex;flex-direction:column;gap:18px}.tw.l{left:56px}.tw.r{right:56px}
.wr{display:flex;align-items:center;gap:16px;padding:12px 16px;border-radius:16px;background:var(--jz-surface)}.wr.cur{box-shadow:inset 0 0 0 2px var(--jz-cyan)}
.wg{font-size:22px;font-weight:700;color:var(--jz-text-2)}.ws2{font-size:34px;font-weight:800}.wsub2{font-size:26px;font-weight:700;line-height:34px}
.tw .tick,.tw .cross{width:32px;height:32px}
.tvbar{display:flex;align-items:center;justify-content:space-between;padding:44px 96px 0}
.tpl{display:flex;align-items:center;gap:24px}.tn{font-size:32px;font-weight:800}.tsc{font-size:84px;line-height:88px}.tsc.hid{color:var(--jz-text-3)}
.tce{text-align:center}.tsub{font-size:24px;font-weight:700}.tclk{font-size:44px}
.tvw{position:absolute;left:576px;width:768px;bottom:0;overflow:hidden;border-radius:24px 24px 0 0}
.tvrope{position:absolute;left:96px;right:96px;top:230px}
.tvrope .rope{border:0;padding:0}.tvrope .rtrack{height:28px;border-radius:14px}.tvrope .rtrack .fl{border-radius:14px}
.tvrope .knot{width:84px;height:52px;margin:-26px 0 0 -42px;border-radius:26px;box-shadow:inset 0 0 0 5px var(--kc)}.tvrope .knot .num{font-size:28px}
.tvrope .rc{margin-top:16px}.tvrope .rc .t-small,.tvrope .hidnote{font-size:26px;line-height:30px}
.tvedge{position:absolute;top:250px;bottom:40px;width:80px}.tvedge.l{left:476px}.tvedge.r{right:476px}
.tvedge .edge{width:80px;height:100%;gap:16px}.tvedge .et{font-size:24px}.tvedge .et2{width:24px;border-radius:12px}.tvedge .kn{width:44px;height:44px;margin:-22px 0 0 -22px;box-shadow:inset 0 0 0 6px var(--kc)}
.tvedge .et2 .mid{left:-12px;right:-12px;height:4px}
.tvcells{position:absolute;left:96px;right:96px;top:236px}.tvcells .cells{padding:0;gap:16px}.tvcells .cl i{height:40px;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%)}.tvcells .cl{gap:8px}
.tvcells .bolt{width:30px;height:46px}.tvcells .ser{font-size:36px;gap:10px}.tvcells .ser b{width:20px;height:20px}
"""


def build(letter, fn, css, title, idea, tv_idea):
    slug = f"04-tug-{letter.lower()}"
    STATES[slug] = STATE_NAMES
    STATES[slug + "-tv"] = STATE_NAMES

    def p():
        body = "".join(fn(s).replace('<div class="phone ', f'<div data-show="{s}" class="phone ', 1) for s in STATE_NAMES)
        return page(f"4 {letter} · {title}", (SCREEN, letter, idea), body, BASE_CSS + SLOT_CSS + css, states=STATE_NAMES, default_state="swing")

    def t():
        body = "".join(tv_page(s, letter) for s in STATE_NAMES)
        return page(f"4 {letter} · {title}, TV", (SCREEN, letter + " (TV)", tv_idea), body, TV_CSS, tv=True, states=STATE_NAMES, default_state="swing")
    return {slug: p, slug + "-tv": t}


PAGES = {}
PAGES.update(build("A", a_phone, ROPE_CSS, "The rope",
                   "<i>The rope.</i> One bar under the scores, NovaByte's end and Kez's end tinted in their colours, a centre mark, and a knot that slides toward whoever leads with the gap inside it (a 50-point lead pulls it to the end). It replaces Wave 1's gap bar in the same place, so the arena never moves. In the final 20 % it greys out with Kez's score.",
                   "TV: the rope the width of the screen under the scores, the knot huge."))
PAGES.update(build("B", b_phone, EDGE_CSS, "The edge tug",
                   "<i>The edge tug.</i> A thin vertical bar beside the world (the world gives up 22 px), leaning up toward You or down toward Kez; the 30 px line says the lead in words. Nothing is added to the header.",
                   "TV: a tall bar each side of the world, readable across the room."))
PAGES.update(build("C", c_phone, CELLS_CSS, "Charge cells",
                   "<i>Charge cells.</i> Five cells each side of a gold bolt; one lights in the leader's colour for each 5 points of lead, and the games each player has won sit at the ends, so the match and the game read in one row.",
                   "TV: ten cells each side across the top."))
