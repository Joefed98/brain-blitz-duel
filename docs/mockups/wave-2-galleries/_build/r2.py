"""Round 2: Joe's picks with his changes (13 Dec 2026). Esports rule: only what is necessary, every screen optimal.

1 Roster: A with a Puzzles | Arcade switch in place of the sort chips; sorted by rating only.
2 Draft: B on the phone with C's scouting line on top (ranked 1v1 only). The TV stays round 1's A (02-draft-a-tv).
3 Ghost: A without the label; each ghost in its owner's player colour, the hero's size. TV: splits, each player's gap
  to the leader at each stretch.
4 Tug-of-war: TV only, the series and lead changes in the right strip; hidden for the final 20 %.
"""
from kit import *
import s1_roster, s2_draft, s3_ghost, s4_tug

SCREEN = "Round 2: Joe's picks with his changes"
PICK = "Final directions: 1 A + switch · 2 B (phone) + A (TV, round 1's page) · 3 A in colour + splits TV · 4 the rope, TV only."
OUTDIR = "round-2"
STATES = {}

# ------------------------------------------------------------------ 1. Roster: A with the Puzzles | Arcade switch
PUZZLE_RATING = 1296
PUZZLE_ROSTER = [  # illustrative per-game ratings, as the arcade ones
    ("strikeout", "Strikeout", "var(--category-word)", 1402, 9, 3),
    ("codeword", "Cryptogrid", "var(--category-word)", 1341, 7, 5),
    ("kakuro", "Kakuro", "var(--category-number)", 1318, 6, 5),
    ("fences", "Loopline", "var(--category-logic)", 1287, 5, 5),
    ("pipes", "Pipeline", "var(--category-pattern)", 1260, 4, 5),
    ("bridges", "Island Link", "var(--category-logic)", 1233, 3, 5),
    ("shikaku", "Shikaku", "var(--category-logic)", 1190, 2, 4),
]


def roster_phone(pool):
    rating = ARCADE_RATING if pool == "arcade" else PUZZLE_RATING
    games = ([(g[0], g[1], g[2], g[4], g[6], g[7]) for g in ROSTER] if pool == "arcade" else PUZZLE_ROSTER)
    t, d = tier_of(rating)
    lo, hi = s1_roster.next_floor(rating)
    rows = ""
    for gid, nm, cat, r, w, l in games:
        gt, gd = tier_of(r)
        rows += (f'<div class="row">{tile(gid, 44, cat)}<div class="mid"><b class="t-body" data-fit>{nm}</b>'
                 f'<div class="rankrow">{emblem(gt, 14)}<span class="t-small" style="color:{TIERS[gt][1]}">{TIERS[gt][0]} {gd}</span><span class="t-small c3">· {w}–{l}</span></div>'
                 f'<div class="bar" style="margin-top:5px"><i style="width:{s1_roster.div_share(r) * 100:.0f}%;--c:{TIERS[gt][1]}"></i></div></div>'
                 f'<div class="rt num">{r:,}</div></div>')
    seg = "".join(f'<span class="{"on" if k == pool else ""}">{n}</span>' for k, n in (("puzzles", "Puzzles"), ("arcade", "Arcade")))
    return phone(f"""
<div class="hd">{disc(ME, 40)}<div class="t-title" style="flex:1">Ranked roster</div><span class="chip">Season 1</span></div>
<div class="seg">{seg}</div>
<div class="hero">{emblem(t, 40)}<div style="flex:1;min-width:0"><div style="display:flex;align-items:baseline;gap:8px"><span class="num big">{rating:,}</span><span class="t-label" style="color:{TIERS[t][1]}">{TIERS[t][0]} {d}</span><span class="t-small c3" style="margin-left:auto">{hi - rating} to {tier_word(hi)}</span></div>
<div class="bar" style="margin-top:6px"><i style="width:{s1_roster.div_share(rating) * 100:.0f}%;--c:{TIERS[t][1]}"></i></div></div></div>
<div class="scroll"><div class="list">{rows}</div></div>
{tabbar("You")}""")


ROSTER_CSS = """
.hd{display:flex;align-items:center;gap:12px;padding:8px 16px 8px}
.seg{display:flex;margin:0 16px;padding:4px;border-radius:12px;background:var(--jz-surface)}
.seg span{flex:1;height:36px;display:flex;align-items:center;justify-content:center;border-radius:9px;font-size:15px;font-weight:800;color:var(--jz-text-2)}
.seg span.on{background:var(--jz-surface-3);color:var(--jz-text)}
.hero{margin:10px 16px 4px;padding:10px 14px;display:flex;gap:12px;align-items:center;background:var(--jz-surface);border-radius:var(--jz-radius-lg);border:1px solid var(--jz-line)}
.big{font-size:28px;line-height:32px}
.list{padding:0 16px}
.row{display:flex;align-items:center;gap:12px;padding:9px 0;border-bottom:1px solid var(--jz-line)}
.mid{flex:1;min-width:0}.mid b{display:block}
.rt{font-size:20px;width:64px;text-align:right}
.short .hd{padding:4px 16px 6px}.short .seg span{height:32px}.short .hero{padding:6px 12px;margin-top:6px}.short .big{font-size:24px;line-height:28px}
.short .row{padding:5px 0}.short .row .tile{width:36px!important;height:36px!important}
"""


def page_roster():
    states = ["arcade", "puzzles"]
    STATES["r2-roster"] = states
    body = "".join(roster_phone(s).replace('<div class="phone ', f'<div data-show="{s}" class="phone ', 1) for s in states)
    return page("R2 · 1 Roster: A with the Puzzles | Arcade switch", ("1. Roster", "A, round 2",
                "<i>A with the switch.</i> Puzzles | Arcade at the top (the server keeps the two ratings apart); the rating card shows the chosen pool and what it takes to the next division; every game below sorted by its rating, nothing else to sort by. Best scores stay on the career page."),
                body, ROSTER_CSS, states=states, default_state="arcade")


# ------------------------------------------------------------------ 2. Draft: B with the scouting line
def draft_row(state, gid):
    i, kind = s2_draft.status(state, gid)
    _, nm, grp, fam, r, pl, w, l, best, kr = GAME[gid]
    edge = r - kr
    cls, tag = "", ""
    if i is not None and kind == "ban":
        cls, tag = " dim", f'<span class="tg cl">{s2_draft.LABEL[i]}</span>'
    elif i is not None:
        cls, tag = " took", f'<span class="tg" style="color:{s2_draft.who_col(i)}">{s2_draft.LABEL[i]}</span>'
    elif kind == "out":
        cls, tag = " dim", '<span class="tg c3">Not drawn</span>'
    elif kind == "sel":
        cls = " sel"
    return (f'<div class="lr{cls}">{tile(gid, 36, grp)}<div class="ln"><div class="t-body" data-fit>{nm}</div>{tag}</div>'
            f'<span class="num rv" style="color:var(--jz-player-7)">{r:,}</span><span class="num rv" style="color:var(--jz-player-4)">{kr:,}</span>'
            f'<span class="ed num" style="color:{"var(--jz-win)" if edge > 0 else "var(--jz-loss-text)"}">{"+" if edge > 0 else "−"}{abs(edge)}</span></div>')


def draft_phone(state):
    slots = "".join(s2_draft.slot(state, i, 48) for i in range(5))
    rows = "".join(draft_row(state, g[0]) for g in ROSTER)
    scout = ('<div class="scout"><b class="cg">Your edge:</b> Meteor +115, Blockzone +89. '
             '<b class="cl">Theirs:</b> Gemstone −196, Grappler −143.</div>')
    return phone(f"""{s2_draft.faces(state)}{scout}
<div class="strip">{slots}</div>
<div class="lh t-small c3"><span style="flex:1">Game</span><span class="rv" style="color:var(--jz-player-7)">You</span><span class="rv" style="color:var(--jz-player-4)">Kez</span><span class="ed">Edge</span></div>
<div class="rows">{rows}</div>
<div style="flex:1"></div>
<div class="foot">{s2_draft.action(state)}</div>""")


DRAFT_CSS = s2_draft.COMMON + """
.scout{margin:2px 12px 6px;padding:8px 12px;border-radius:12px;background:var(--jz-surface);font-size:13px;line-height:18px;font-weight:600;color:var(--jz-text-2)}
.strip{display:flex;justify-content:space-between;margin:0 12px;padding:8px 8px;border-radius:var(--jz-radius-lg);background:var(--jz-surface)}
.slot{display:flex;flex-direction:column;align-items:center;gap:3px;width:64px}
.sw{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.06em}
.sl{font-size:12px;font-weight:700}
.empty{border-radius:12px;border:2px dashed var(--jz-line);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;color:var(--jz-cyan)}
.empty.cur{border:2px solid var(--jz-cyan);background:var(--jz-cyan-panel)}
.lh{display:flex;align-items:center;gap:8px;padding:8px 20px 2px}
.rows{padding:0 12px}
.lr{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:12px}
.lr.sel{background:var(--jz-cyan-panel);box-shadow:inset 0 0 0 2px var(--jz-cyan)}
.lr.dim{opacity:.5}.lr.took{background:var(--jz-surface)}
.ln{flex:1;min-width:0}.tg{font-size:12px;font-weight:700;display:block;line-height:14px}
.rv{width:46px;text-align:right;font-size:14px}.ed{width:42px;text-align:right;font-size:13px}
.short .faces{padding:2px 16px}.short .scout{padding:6px 10px;margin-bottom:4px}.short .strip{padding:5px 6px}
.short .strip .empty,.short .strip .tile{width:38px!important;height:38px!important}.short .lh{padding-top:4px}
.short .lr{padding:2px 8px}.short .lr .tile{width:30px!important;height:30px!important}
"""


def page_draft():
    states = s2_draft.STATE_NAMES
    STATES["r2-draft"] = states
    body = "".join(draft_phone(s).replace('<div class="phone ', f'<div data-show="{s}" class="phone ', 1) for s in states)
    return page("R2 · 2 Draft: B with the scouting line", ("2. Draft", "B, round 2",
                "<i>B with the scouting line.</i> Ranked 1v1 only; rooms never draft. The read from the scouting report on top, the five slots filling below it, every game with your rating, Kez's and the edge. The TV keeps round 1's A, the board (<a href=\"02-draft-a-tv.html\">02-draft-a-tv</a>)."),
                body, DRAFT_CSS, states=states, default_state="ban")


# ------------------------------------------------------------------ 3. Ghosts in their owners' colours
def ghost_hero(x, y, hook, col):
    """A ghost: the hero's own shape and size, in its owner's colour, see-through, its rope dashed."""
    hx, hy = hook
    return (f'<g opacity=".55"><line x1="{hx}" y1="{hy}" x2="{x}" y2="{y - 20}" stroke="{col}" stroke-width="3" stroke-dasharray="6 4"/>'
            f'<g transform="translate({x} {y})" stroke-linejoin="round" stroke="{col}">'
            f'<path d="M-10 -6 L-24 32 L-2 22 Z" fill="{col}" fill-opacity=".7" stroke-width="2"/>'
            f'<rect x="-11" y="-8" width="22" height="30" rx="8" fill="{col}" fill-opacity=".35" stroke-width="2.5"/>'
            f'<path d="M-6 22 L-10 44 M6 22 L12 42 M-10 -2 L-4 -26 M10 -2 L18 10" stroke-width="6" stroke-linecap="round" fill="none"/>'
            f'<circle cx="0" cy="-20" r="12" fill="{col}" fill-opacity=".45" stroke-width="2.5"/><rect x="-8" y="-24" width="16" height="6" rx="2" fill="#EEF2FF" stroke="none"/></g></g>')


GHOSTS = {  # state: (best run's hook, Kez's hook)
    "behind": (2, 3),
    "ahead": (0, 3),
}


def ghost_world(state, H=600):
    svg = s3_ghost.world_svg(state, "B", H)
    me_hook = s3_ghost.HOOKS[1] if state == "behind" else s3_ghost.HOOKS[2]
    solid = s3_ghost.hero(me_hook[0] + 16, me_hook[1] + 150, me_hook)
    b, k = GHOSTS[state]
    hb, hk = s3_ghost.HOOKS[b], s3_ghost.HOOKS[k]
    ghosts = ghost_hero(hk[0] + 14, hk[1] + 150, hk, "#8A65F0") + ghost_hero(hb[0] + 14, hb[1] + 150, hb, "#76F4F4")
    return svg.replace(solid, ghosts + solid, 1)


def ghost_phone(state):
    m = s3_ghost.MOMENT[state]
    ahead = m["gap"] > 0
    line = (f'<span class="key" style="--kc:var(--jz-player-7)"></span><b class="t-caption">Season best</b>'
            f'<span class="num t-caption" style="color:{"var(--jz-win)" if ahead else "var(--jz-loss-text)"}">{s3_ghost.fmt_gap(m["gap"])}</span>'
            f'<span class="key" style="--kc:var(--jz-player-4);margin-left:10px"></span><b class="t-caption">Kez</b>'
            f'<span class="num t-caption cl">−{2.1 if state == "behind" else 1.4:.1f} s</span>')
    return phone(f'{s3_ghost.match_bar(state)}<div class="slot">{line}</div><div class="arena">{ghost_world(state)}'
                 f'<div class="hud">STRETCH {m["stretch"]} / 45 · STREAK ×{m["streak"]}</div></div>')


GHOST_CSS = s3_ghost.BAR_CSS + ".key{width:12px;height:12px;border-radius:50%;background:color-mix(in srgb,var(--kc) 50%,transparent);box-shadow:inset 0 0 0 2px var(--kc)}"

# Gap to the leader at each stretch (stretch, Kez's gap, NovaByte's gap; seconds, 0 = leading).
LEADER_SPLITS = {
    "behind": [(7, 0.4, 0.0), (8, 0.0, 0.3), (9, 0.0, 0.8), (10, 0.0, 1.2), (11, 0.0, 1.6), (12, 0.0, 1.9), (13, 0.0, 2.0), (14, 0.0, 2.1)],
    "ahead": [(15, 0.0, 2.3), (16, 0.0, 2.5), (17, 0.0, 2.6), (18, 0.0, 2.4), (19, 0.0, 2.2), (20, 0.0, 1.9), (21, 0.0, 1.6), (22, 0.0, 1.4)],
}


def ghost_tv(state):
    m = s3_ghost.MOMENT[state]
    rows = ""
    for st, kez, me in LEADER_SPLITS[state]:
        def cell(v):
            return '<td class="lead">Leads</td>' if v == 0 else f'<td class="num cl">+{v:.1f} s</td>'
        rows += f'<tr><td>Stretch {st}</td>{cell(me)}{cell(kez)}</tr>'
    left = f"""<div class="wing l">
 <div class="wp">{disc(ME, 88, "var(--jz-player-7)")}<div><div class="wn">{ME['name']}</div><div class="num ws">{m['me']}</div></div></div>
 <div class="wp">{disc(OPP, 88, "var(--jz-player-4)")}<div><div class="wn">{OPP['name']}</div><div class="num ws">{m['opp']}</div></div></div>
 <div class="wsub c3">GAME 2 OF 3 · GRAPPLER · {m['left']}</div>
 <div class="wsub">Series <b style="color:var(--jz-player-7)">NovaByte 1</b> – <b style="color:var(--jz-player-4)">0 Kez</b></div></div>"""
    right = f"""<div class="wing r"><div class="wsub c3">GAP TO THE LEADER</div>
 <table class="spl"><tr><th></th><th style="color:var(--jz-player-7)">NovaByte</th><th style="color:var(--jz-player-4)">Kez</th></tr>{rows}</table></div>"""
    return f"""<div class="tv stage-bg" data-show="{state}">{left}<div class="tworld"><div class="world">{ghost_world(state, 640)}</div>
<div class="hud" style="font-size:22px;padding:6px 14px;left:20px;top:20px">STRETCH {m['stretch']} / 45 · STREAK ×{m['streak']}</div></div>{right}</div>"""


GHOST_TV_CSS = s3_ghost.TV_CSS + """
.spl{border-collapse:separate;border-spacing:0 10px;font-size:28px;font-weight:700;width:100%}
.spl th{font-size:24px;text-align:right;padding:0 12px}.spl td{padding:12px;background:var(--jz-surface);text-align:right}
.spl td:first-child{text-align:left;border-radius:12px 0 0 12px}.spl td:last-child{border-radius:0 12px 12px 0}
.spl td.lead{color:var(--jz-gold);font-weight:800}
"""


def page_ghost():
    states = s3_ghost.STATE_NAMES
    STATES["r2-ghost"] = states
    body = "".join(ghost_phone(s).replace('<div class="phone ', f'<div data-show="{s}" class="phone ', 1) for s in states)
    return page("R2 · 3 Ghosts: A in the owners' colours", ("3. Ghosts", "A, round 2",
                "<i>A in colour.</i> No label: each ghost is the hero's own shape and size, see-through, in its owner's player colour: your season-best run in yours, Kez's live run in Kez's. The line under the bar gives the gap to each. A live rival's ghost moves on the live server's 10-a-second inputs, the phone running Kez's game between updates; a recorded ghost plays its whole log smoothly."),
                body, GHOST_CSS, states=states, default_state="behind")


def page_ghost_tv():
    states = s3_ghost.STATE_NAMES
    STATES["r2-ghost-tv"] = states
    body = "".join(ghost_tv(s) for s in states)
    return page("R2 · 3 Ghosts, TV: the splits to the leader", ("3. Ghosts", "TV, round 2",
                "The world with both ghosts in the middle; the players and series left; right, each player's gap to the leader at each stretch (the leader reads Leads)."),
                body, GHOST_TV_CSS, tv=True, states=states, default_state="behind")


# ------------------------------------------------------------------ 4. Tug-of-war: TV only
LEAD_LOG = {  # (clock left, who, words); the swing state's whole log so far
    "early": [("1:24", "opp", "Kez takes the lead")],
    "swing": [("1:24", "opp", "Kez takes the lead"), ("0:52", "me", "NovaByte takes the lead"), ("0:47", "opp", "Kez back in front"), ("0:41", "me", "NovaByte takes the lead")],
}


def tug_tv(state):
    m = s4_tug.MOMENT[state]
    hid = m["opp"] is None
    opp = "—" if hid else m["opp"]
    top = f"""<div class="tvbar">
 <div class="tpl">{disc(ME, 92, "var(--jz-player-7)")}<div><div class="tn">{ME['name']}</div><div class="num tsc">{m['me']}</div></div></div>
 <div class="tce"><div class="tsub c3">GAME 3 OF 3 · ORBIT · THE DECIDER</div><div class="num tclk">{m['left']}</div></div>
 <div class="tpl r"><div style="text-align:right"><div class="tn">{OPP['name']}</div><div class="num tsc{" hid" if hid else ""}">{opp}</div></div>{disc(OPP, 92, "var(--jz-player-4)")}</div></div>"""
    games = "".join(f'<div class="wr">{tile(g["id"], 64, g["grp"])}<div style="flex:1"><div class="wg">Game {n} · {g["name"]}</div><div class="num ws2">{g["me"]}–{g["opp"]}</div></div><span class="{"tick" if g["me"] > g["opp"] else "cross"}"></span></div>' for n, g in enumerate(MATCH[:2], 1))
    games += f'<div class="wr cur">{tile("orbit", 64, "var(--group-action)")}<div style="flex:1"><div class="wg">Game 3 · Orbit</div><div class="ws2 cc">Live</div></div></div>'
    if hid:
        log = '<div class="hidp">Hidden for the final 20 %, with Kez\'s score and the rope. Everything shows at the end.</div>'
    else:
        log = "".join(f'<div class="lc"><span class="num c3">{t}</span><i style="background:{"var(--jz-player-7)" if w == "me" else "var(--jz-player-4)"}"></i><span>{x}</span></div>' for t, w, x in LEAD_LOG[state])
    right = (f'<div class="rs"><div class="rh">THE SERIES <span class="c2">· 1–1</span></div><div class="sr">{games}</div>'
             f'<div class="rh">LEAD CHANGES{"" if hid else f" <span class=c2>· {len(LEAD_LOG[state])}</span>"}</div>{log}</div>')
    return f'<div class="tv stage-bg" data-show="{state}">{top}<div class="tvrope">{s4_tug.rope(state, big=True).replace(">You +", ">NovaByte +")}</div><div class="tvw">{s4_tug.world_svg(560)}</div>{right}</div>'


TUG_TV_CSS = s4_tug.BASE_CSS + s4_tug.ROPE_CSS + """
.tvbar{display:flex;align-items:center;justify-content:space-between;padding:44px 96px 0}
.tpl{display:flex;align-items:center;gap:24px}.tn{font-size:32px;font-weight:800}.tsc{font-size:84px;line-height:88px}.tsc.hid{color:var(--jz-text-3)}
.tce{text-align:center}.tsub{font-size:24px;font-weight:700}.tclk{font-size:44px}
.tvrope{position:absolute;left:96px;right:96px;top:224px}
.tvrope .rope{border:0;padding:0}.tvrope .rtrack{height:28px;border-radius:14px}.tvrope .rtrack .fl{border-radius:14px}
.tvrope .knot{width:84px;height:52px;margin:-26px 0 0 -42px;border-radius:26px;box-shadow:inset 0 0 0 5px var(--kc)}.tvrope .knot .num{font-size:28px}
.tvrope .rc{margin-top:16px}.tvrope .rc .t-small,.tvrope .hidnote{font-size:26px;line-height:30px}
.tvw{position:absolute;left:96px;width:768px;top:340px;bottom:0;overflow:hidden;border-radius:24px 24px 0 0}
.rs{position:absolute;left:944px;right:96px;top:340px;display:flex;flex-direction:column;gap:18px}
.rh{font-size:24px;font-weight:800;letter-spacing:.08em;color:var(--jz-text-3)}
.sr{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:18px}
.wr{display:flex;align-items:center;gap:14px;padding:12px 14px;border-radius:16px;background:var(--jz-surface)}.wr.cur{box-shadow:inset 0 0 0 2px var(--jz-cyan)}
.wg{font-size:18px;font-weight:700;color:var(--jz-text-2);white-space:nowrap}.ws2{font-size:30px;font-weight:800;white-space:nowrap}
.wr .tick,.wr .cross{width:30px;height:30px}
.lc{display:flex;align-items:center;gap:18px;font-size:30px;font-weight:700;padding:12px 18px;border-radius:14px;background:var(--jz-surface)}
.lc .num{width:80px;font-size:28px}.lc i{width:16px;height:16px;border-radius:50%}
.hidp{font-size:30px;font-weight:700;line-height:40px;color:var(--jz-text-2);padding:20px 24px;border-radius:16px;background:var(--jz-surface)}
"""


def page_tug_tv():
    states = s4_tug.STATE_NAMES
    STATES["r2-tug-tv"] = states
    body = "".join(tug_tv(s) for s in states)
    return page("R2 · 4 Tug-of-war, TV only", ("4. Tug-of-war", "A, TV only, round 2",
                "The rope across the TV under the scores; the world left; the series and every lead change in the right strip. In the final 20 % the rope and the lead changes hide with Kez's score. The phone has no rope: its score bug already shows both scores and the gap."),
                body, TUG_TV_CSS, tv=True, states=states, default_state="swing")


PAGES = {"r2-roster": page_roster, "r2-draft": page_draft, "r2-ghost": page_ghost, "r2-ghost-tv": page_ghost_tv, "r2-tug-tv": page_tug_tv}
