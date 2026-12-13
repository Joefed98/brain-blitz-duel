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


KEZ_HOOK = 3  # Kez's live ghost hangs from HOOKS[3] in both states (Kez leads the course)
KEZ_GAP = {"behind": 2.1, "ahead": 1.4}  # seconds Kez is ahead on the course


def ghost_world(state, H=600, view=None):
    """Ranked: the hero and the opponent's live ghost only (a season-best ghost is for practice and solo)."""
    svg = s3_ghost.world_svg(state, "B", H)
    me_hook = s3_ghost.HOOKS[1] if state == "behind" else s3_ghost.HOOKS[2]
    solid = s3_ghost.hero(me_hook[0] + 16, me_hook[1] + 150, me_hook)
    hk = s3_ghost.HOOKS[KEZ_HOOK]
    svg = svg.replace(solid, ghost_hero(hk[0] + 14, hk[1] + 150, hk, "#8A65F0") + solid, 1)
    if view:
        svg = svg.replace(f'viewBox="0 0 390 {H}"', f'viewBox="0 {view[0]} 390 {view[1]}"', 1)
    return svg


def ghost_phone(state):
    m = s3_ghost.MOMENT[state]
    line = (f'<span class="key" style="--kc:var(--jz-player-4)"></span><b class="t-caption">Kez</b>'
            f'<span class="num t-caption cl">{KEZ_GAP[state]:.1f} s ahead</span>')
    return phone(f'{s3_ghost.match_bar(state)}<div class="slot">{line}</div><div class="arena">{ghost_world(state)}'
                 f'<div class="hud">STRETCH {m["stretch"]} / 45 · STREAK ×{m["streak"]}</div></div>')


GHOST_CSS = s3_ghost.BAR_CSS + ".key{width:12px;height:12px;border-radius:50%;background:color-mix(in srgb,var(--kc) 50%,transparent);box-shadow:inset 0 0 0 2px var(--kc)}"

# Gap to the leader at each of the last 5 stretches (stretch, Kez's gap, NovaByte's gap; seconds, 0 = leading).
LEADER_SPLITS = {
    "behind": [(10, 0.0, 1.2), (11, 0.0, 1.6), (12, 0.0, 1.9), (13, 0.0, 2.0), (14, 0.0, 2.1)],
    "ahead": [(18, 0.0, 2.4), (19, 0.0, 2.2), (20, 0.0, 1.9), (21, 0.0, 1.6), (22, 0.0, 1.4)],
}

# The TV: the game full height at 60 % of the width (1152 px), one panel beside it (768 px).
TV_SIDE_CSS = """
.tgame{position:absolute;left:0;top:0;width:1152px;height:1080px;overflow:hidden}
.tgame .wsvg{position:absolute;inset:0;width:100%;height:100%}
.tgame .hud{font-size:24px;padding:8px 16px;left:28px;top:28px}
.side{position:absolute;left:1152px;right:0;top:0;bottom:0;padding:52px 56px;display:flex;flex-direction:column;justify-content:space-between;gap:20px;border-left:1px solid var(--jz-line)}
.meta{font-size:24px;font-weight:700;color:var(--jz-text-3);letter-spacing:.06em;display:flex;justify-content:space-between}
.meta b{color:var(--jz-text);font-size:30px}
.pcard{display:flex;align-items:center;gap:20px;padding:14px 22px;border-radius:20px;background:var(--jz-surface)}
.pcard .pn{flex:1;font-size:32px;font-weight:800}.pcard .ps{font-size:72px;line-height:76px}.pcard .ps.hid{color:var(--jz-text-3)}
.pcard .tag2{font-size:18px;font-weight:800;color:var(--jz-text-3);letter-spacing:.06em}
.ttl{font-size:24px;font-weight:800;letter-spacing:.08em;color:var(--jz-text-3)}
"""


def pcard(p, score, col, hid=False, sub=""):
    return (f'<div class="pcard">{disc(p, 76, col)}<div class="pn">{p["name"]}{f"<div class=tag2>{sub}</div>" if sub else ""}</div>'
            f'<span class="num ps{" hid" if hid else ""}">{score}</span></div>')


def ghost_tv(state):
    m = s3_ghost.MOMENT[state]
    rows = ""
    for st, kez, me in LEADER_SPLITS[state]:
        def cell(v):
            return '<td class="lead">Leads</td>' if v == 0 else f'<td class="num cl">+{v:.1f} s</td>'
        rows += f'<tr><td>Stretch {st}</td>{cell(me)}{cell(kez)}</tr>'
    side = f"""<div class="side g">
 <div class="meta"><span>GAME 2 OF 3 · GRAPPLER</span><b class="num">{m['left']}</b></div>
 {pcard(ME, m['me'], "var(--jz-player-7)", sub="SERIES 1")}
 {pcard(OPP, m['opp'], "var(--jz-player-4)", sub="SERIES 0")}
 <div class="ttl">GAP TO THE LEADER · LAST 5 STRETCHES</div>
 <table class="spl"><tr><th></th><th style="color:var(--jz-player-7)">NovaByte</th><th style="color:var(--jz-player-4)">Kez</th></tr>{rows}</table></div>"""
    return f"""<div class="tv stage-bg" data-show="{state}"><div class="tgame">{ghost_world(state, 500, (112, 366))}
<div class="hud">STRETCH {m['stretch']} / 45 · STREAK ×{m['streak']}</div></div>{side}</div>"""


GHOST_TV_CSS = s3_ghost.BAR_CSS + TV_SIDE_CSS + """
.side.g{justify-content:flex-start;gap:38px}.side.g .meta{margin-bottom:6px}.side.g .ttl{margin-top:14px}
.spl{border-collapse:separate;border-spacing:0 12px;font-size:32px;font-weight:700;width:100%;margin:-12px 0}
.spl th{font-size:24px;text-align:right;padding:0 16px}.spl td{padding:27px 16px;background:var(--jz-surface);text-align:right}
.spl td:first-child{text-align:left;border-radius:14px 0 0 14px}.spl td:last-child{border-radius:0 14px 14px 0}
.spl td.lead{color:var(--jz-gold);font-weight:800}
"""


def page_ghost():
    states = s3_ghost.STATE_NAMES
    STATES["r2-ghost"] = states
    body = "".join(ghost_phone(s).replace('<div class="phone ', f'<div data-show="{s}" class="phone ', 1) for s in states)
    return page("R2 · 3 Ghosts: A in the owners' colours", ("3. Ghosts", "A, round 2",
                "<i>A, ranked: the opponent's ghost only.</i> No label: Kez's live run is the hero's own shape and size, see-through, in Kez's player colour; the line under the bar gives how far ahead it is. A season-best ghost is for practice and solo only. A live rival's ghost moves on the live server's 10-a-second inputs, the phone running Kez's game between updates; a recorded ghost plays its whole log smoothly."),
                body, GHOST_CSS, states=states, default_state="behind")


def page_ghost_tv():
    states = s3_ghost.STATE_NAMES
    STATES["r2-ghost-tv"] = states
    body = "".join(ghost_tv(s) for s in states)
    return page("R2 · 3 Ghosts, TV: the splits to the leader", ("3. Ghosts", "TV, round 2",
                "The game full height at 60 % of the width, Kez's ghost beside the hero; the panel beside it holds the clock, both players with score and series, and each player's gap to the leader over the last 5 stretches (the leader reads Leads)."),
                body, GHOST_TV_CSS, tv=True, states=states, default_state="behind")


# ------------------------------------------------------------------ 4. Tug-of-war: TV only
LEAD_LOG = {  # (clock left, who, words), oldest first; the panel shows the last 5
    "early": [("1:51", "me", "NovaByte takes the lead"), ("1:38", "opp", "Kez takes the lead"), ("1:31", "me", "NovaByte back in front"), ("1:24", "opp", "Kez takes the lead")],
    "swing": [("1:51", "me", "NovaByte takes the lead"), ("1:38", "opp", "Kez takes the lead"), ("1:31", "me", "NovaByte back in front"), ("1:24", "opp", "Kez takes the lead"),
              ("0:52", "me", "NovaByte takes the lead"), ("0:47", "opp", "Kez back in front"), ("0:41", "me", "NovaByte takes the lead")],
}
LEAD_LOG["hidden"] = LEAD_LOG["swing"]


def tug_tv(state):
    m = s4_tug.MOMENT[state]
    hid = m["opp"] is None
    log = LEAD_LOG[state]
    games = "".join(f'<div class="wr"><div class="wt">{tile(g["id"], 56, g["grp"])}<span class="{"tick" if g["me"] > g["opp"] else "cross"}"></span></div><div class="wg">Game {n} · {g["name"]}</div><div class="num ws2">{g["me"]}–{g["opp"]}</div></div>' for n, g in enumerate(MATCH[:2], 1))
    games += f'<div class="wr cur"><div class="wt">{tile("orbit", 56, "var(--group-action)")}</div><div class="wg">Game 3 · Orbit</div><div class="ws2 cc">Live</div></div>'
    shown = log[-4:] if hid else log[-5:]
    rows = "".join(f'<div class="lc"><span class="num c3">{t}</span><i style="background:{"var(--jz-player-7)" if w == "me" else "var(--jz-player-4)"}"></i><span>{x}</span></div>' for t, w, x in shown)
    if hid:
        rows += '<div class="lc off"><span class="num">0:24</span><i></i><span>Hidden for the final 20 %</span></div>'
    n = len(log)
    head = f"LEAD CHANGES · {n}" + (", the last 5" if n > 5 and not hid else "") + (" before the final 20 %" if hid else "")
    rope = s4_tug.rope(state, big=True).replace(">You +", ">NovaByte +").replace("Final 20 % · Kez's score and the rope are hidden", "Final 20 % · rope hidden")
    side = f"""<div class="side">
 <div class="meta"><span>GAME 3 OF 3 · ORBIT · THE DECIDER</span><b class="num">{m['left']}</b></div>
 {pcard(ME, m['me'], "var(--jz-player-7)")}
 {pcard(OPP, "—" if hid else m['opp'], "var(--jz-player-4)", hid=hid)}
 <div class="tvrope">{rope}</div>
 <div class="ttl">THE SERIES · 1–1</div><div class="sr">{games}</div>
 <div class="ttl">{head}</div><div class="log">{rows}</div></div>"""
    return f'<div class="tv stage-bg" data-show="{state}"><div class="tgame">{s4_tug.world_svg(366)}<div class="hud">CATCHES 14</div></div>{side}</div>'


TUG_TV_CSS = s4_tug.BASE_CSS + s4_tug.ROPE_CSS + TV_SIDE_CSS + """
.tvrope .rope{border:0;padding:0}.tvrope .rtrack{height:24px;border-radius:12px}.tvrope .rtrack .fl{border-radius:12px}
.tvrope .knot{width:76px;height:46px;margin:-23px 0 0 -38px;border-radius:23px;box-shadow:inset 0 0 0 5px var(--kc)}.tvrope .knot .num{font-size:26px}
.tvrope .rc{margin-top:14px}.tvrope .rc .t-small,.tvrope .hidnote{font-size:24px;line-height:28px}
.sr{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.wr{display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:16px;background:var(--jz-surface)}.wr.cur{box-shadow:inset 0 0 0 2px var(--jz-cyan)}
.wt{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}
.wg{font-size:18px;font-weight:700;color:var(--jz-text-2);white-space:nowrap}.ws2{font-size:30px;font-weight:800;white-space:nowrap;line-height:34px}
.wr .tick,.wr .cross{width:30px;height:30px}
.log{display:flex;flex-direction:column;gap:10px}
.lc{display:flex;align-items:center;gap:18px;font-size:26px;font-weight:700;padding:10px 18px;border-radius:14px;background:var(--jz-surface)}
.lc .num{width:72px;font-size:24px}.lc i{width:14px;height:14px;border-radius:50%;flex:none}
.lc.off{color:var(--jz-text-3);background:transparent;box-shadow:inset 0 0 0 2px var(--jz-line)}.lc.off i{background:var(--jz-text-3)}
"""


def page_tug_tv():
    states = s4_tug.STATE_NAMES
    STATES["r2-tug-tv"] = states
    body = "".join(tug_tv(s) for s in states)
    return page("R2 · 4 Tug-of-war, TV only", ("4. Tug-of-war", "A, TV only, round 2",
                "The game full height at 60 % of the width; beside it the clock, both scores, the rope, the series and the last 5 lead changes. In the final 20 % the rope and Kez's score hide and the lead changes stop at the 20 % mark. The phone has no rope: its score bug already shows both scores and the gap."),
                body, TUG_TV_CSS, tv=True, states=states, default_state="swing")


PAGES = {"r2-roster": page_roster, "r2-draft": page_draft, "r2-ghost": page_ghost, "r2-ghost-tv": page_ghost_tv, "r2-tug-tv": page_tug_tv}
