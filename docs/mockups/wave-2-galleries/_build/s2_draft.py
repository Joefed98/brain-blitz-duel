"""Screen 2: the draft, pick and ban before a match. Three directions, each with three states (ban, pick, done) and a
1920x1080 TV page (the room TV shows the draft while both phones draft)."""
from kit import *

SCREEN = "2. The draft: pick and ban before a match"
PICK = "My pick: A, the board, with B's sequence strip on the TV."

STATE_NAMES = ["ban", "pick", "done"]
STATES = {}

# The draft order (lower rating first): NovaByte bans, Kez bans, NovaByte picks game 1, Kez picks game 2, the decider is
# drawn from the three left. 15 s a turn; a turn that runs out bans or picks at random.
STEPS = [("ban", "me", "Your ban"), ("ban", "opp", "Kez bans"), ("pick", "me", "Your pick"), ("pick", "opp", "Kez picks"), ("decider", None, "Decider")]
DONE_BY = {"ban": 0, "pick": 3, "done": 5}   # steps finished in each state
SEL = {"ban": "matchup", "pick": None, "done": None}
TURN = {"ban": ("Your ban", 11, "me"), "pick": ("Kez picks", 8, "opp"), "done": ("Line-up set", None, None)}
FILL = ["matchup", "blockfall", "snake", "swing", "orbit"]  # what each step took
LABEL = {0: "Banned · you", 1: "Banned · Kez", 2: "Game 1 · your pick", 3: "Game 2 · Kez's pick", 4: "Game 3 · decider"}
SHORT = {0: "Banned", 1: "Banned", 2: "Game 1", 3: "Game 2", 4: "Decider"}


def status(state, gid):
    """(step index, kind) if the game was taken in this state, else (None, 'sel'|'free'|'out')."""
    done = DONE_BY[state]
    for i in range(done):
        if FILL[i] == gid:
            return i, STEPS[i][0]
    if state == "done":
        return None, "out"
    return None, ("sel" if SEL[state] == gid else "free")


def who_col(i):
    return "var(--jz-player-7)" if STEPS[i][1] == "me" else ("var(--jz-player-4)" if STEPS[i][1] == "opp" else "var(--jz-gold)")


def ring(sec, size=44, col="var(--jz-cyan)"):
    if sec is None:
        return ""
    c = 2 * 3.14159 * (size / 2 - 3)
    return (f'<div class="ring" style="width:{size}px;height:{size}px"><svg viewBox="0 0 {size} {size}"><circle cx="{size/2}" cy="{size/2}" r="{size/2-3}" fill="none" stroke="var(--jz-surface-2)" stroke-width="4"/>'
            f'<circle cx="{size/2}" cy="{size/2}" r="{size/2-3}" fill="none" stroke="{col}" stroke-width="4" stroke-linecap="round" stroke-dasharray="{c * sec / 15:.1f} {c:.1f}" transform="rotate(-90 {size/2} {size/2})"/></svg>'
            f'<span class="num">{sec}</span></div>')


def rating_pair(gid, cls=""):
    r, kr = GAME[gid][4], GAME[gid][9]
    return (f'<div class="rp {cls}"><span class="num" style="color:var(--jz-player-7)">{r:,}</span>'
            f'<span class="c3">·</span><span class="num" style="color:var(--jz-player-4)">{kr:,}</span></div>')


def faces(state):
    t, sec, who = TURN[state]
    return (f'<div class="faces">{disc(ME, 36, "var(--jz-player-7)")}<div class="fx"><div class="t-small c3">Ranked · Best of 3 · All arcade</div>'
            f'<div class="t-body" data-fit>{ME["name"]} <span class="c3">v</span> {OPP["name"]}</div></div>{disc(OPP, 36, "var(--jz-player-4)")}</div>')


def action(state, tv=False):
    if state == "ban":
        return '<div class="btn-gold">Ban Gemstone</div>'
    if state == "pick":
        return (f'<div class="wait"><span class="dot"></span><span class="t-label">Kez is picking game 2</span><span class="num t-label cc">8 s</span></div>')
    return ('<div class="wait gold"><span class="t-label">Game 1 · Meteor starts in</span><span class="num cg" style="font-size:22px">3</span></div>')


COMMON = """
.faces{display:flex;align-items:center;gap:10px;padding:6px 16px}
.fx{flex:1;min-width:0;text-align:center}
.ring{position:relative;flex:none}.ring svg{position:absolute;inset:0}.ring .num{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:16px}
.rp{display:flex;gap:4px;justify-content:center;font-size:13px;line-height:16px}
.wait{display:flex;align-items:center;justify-content:center;gap:10px;height:56px;border-radius:14px;background:var(--jz-surface);border:1px solid var(--jz-line)}
.wait.gold{border-color:var(--jz-gold-ledge)}
.dot{width:8px;height:8px;border-radius:50%;background:var(--jz-cyan)}
.slash{position:absolute;inset:0;background:linear-gradient(135deg,transparent 46%,var(--jz-loss) 46%,var(--jz-loss) 54%,transparent 54%)}
.tile.banned img{filter:grayscale(1) brightness(.45)}
.foot{padding:10px 16px 34px;flex:none}
.short .foot{padding:6px 16px 8px}
"""


# ------------------------------------------------------------------ A: the board
def board_cell(state, gid, size):
    i, kind = status(state, gid)
    nm = GAME[gid][1]
    grp = GAME[gid][2]
    if i is not None and kind == "ban":
        t = tile(gid, size, "var(--jz-line)", "banned", inner='<div class="slash"></div>')
        lab = f'<div class="lab cl">{LABEL[i]}</div>'
    elif i is not None:
        t = tile(gid, size, grp, style=f"box-shadow:0 0 0 3px {who_col(i)}")
        lab = f'<div class="lab" style="color:{who_col(i)}">{LABEL[i]}</div>'
    elif kind == "out":
        t = tile(gid, size, "var(--jz-line)", style="opacity:.35")
        lab = '<div class="lab c3">Not drawn</div>'
    elif kind == "sel":
        t = tile(gid, size, "var(--jz-cyan)", style="box-shadow:0 0 0 3px var(--jz-cyan)")
        lab = '<div class="lab cc">Selected</div>'
    else:
        t = tile(gid, size, grp)
        lab = rating_pair(gid)
    return f'<div class="cell">{t}<div class="t-label nm" data-fit>{nm}</div>{lab}</div>'


def a_phone(state):
    t, sec, who = TURN[state]
    col = "var(--jz-player-7)" if who == "me" else ("var(--jz-player-4)" if who == "opp" else "var(--jz-gold)")
    pips = "".join(f'<i style="background:{who_col(i) if i < DONE_BY[state] else "var(--jz-surface-2)"}"></i>' for i in range(5))
    cells = "".join(board_cell(state, r[0], 72) for r in ROSTER)
    return phone(f"""{faces(state)}
<div class="turn a-rise"><div style="flex:1"><div class="t-small c3">Step {min(DONE_BY[state] + 1, 5)} of 5</div><div class="t-title" style="color:{col}">{t}</div><div class="pips">{pips}</div></div>{ring(sec, 48)}</div>
<div class="key t-small c3"><span style="color:var(--jz-player-7)">●</span> your rating <span style="color:var(--jz-player-4)">●</span> Kez's rating</div>
<div class="grid">{cells}</div>
<div style="flex:1"></div>
<div class="foot">{action(state)}</div>""", cls="")


A_CSS = COMMON + """
.turn{display:flex;align-items:center;gap:12px;margin:4px 16px 0;padding:10px 14px;background:var(--jz-surface);border-radius:var(--jz-radius-lg)}
.pips{display:flex;gap:4px;margin-top:6px}.pips i{width:28px;height:4px;border-radius:2px}
.key{padding:8px 16px 2px;display:flex;gap:6px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px 8px;padding:8px 16px 0}
.cell{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0}
.cell .nm{width:100%;text-align:center;margin-top:3px}
.lab{font-size:12px;font-weight:700;line-height:15px;text-align:center}
.short .grid{gap:6px 8px;padding-top:4px}.short .cell .tile{width:56px!important;height:56px!important}.short .turn{padding:6px 12px}
.short .faces{padding:2px 16px}.short .key{padding:4px 16px 0}
"""


def a_tv(state):
    t, sec, who = TURN[state]
    col = "var(--jz-player-7)" if who == "me" else ("var(--jz-player-4)" if who == "opp" else "var(--jz-gold)")
    cells = "".join(board_cell(state, r[0], 196) for r in ROSTER)
    return f"""<div class="tv stage-bg" data-show="{state}">
<div class="tvtop"><div class="side">{disc(ME, 96, "var(--jz-player-7)")}<div><div class="tvn">{ME['name']}</div><div class="tvs" style="color:{tier_col(ME['rating'])}">{tier_word(ME['rating'])} · {ME['rating']:,}</div></div></div>
<div class="mid"><div class="tvs c3">RANKED · BEST OF 3 · ALL ARCADE</div><div class="tvturn" style="color:{col}">{t.upper()}</div></div>
<div class="side r"><div style="text-align:right"><div class="tvn">{OPP['name']}</div><div class="tvs" style="color:{tier_col(OPP['rating'])}">{tier_word(OPP['rating'])} · {OPP['rating']:,}</div></div>{disc(OPP, 96, "var(--jz-player-4)")}</div></div>
<div class="tvring">{ring(sec, 110)}</div>
<div class="tvgrid">{cells}</div></div>"""


A_TV_CSS = COMMON + """
.tvtop{display:flex;align-items:center;justify-content:space-between;padding:56px 96px 0}
.side{display:flex;align-items:center;gap:24px}.tvn{font-size:44px;font-weight:800;font-stretch:115%}.tvs{font-size:24px;font-weight:700}
.mid{text-align:center}.tvturn{font-size:72px;font-weight:800;font-stretch:120%;line-height:80px}
.tvring{position:absolute;left:905px;top:300px}.tvring .num{font-size:40px}
.tvgrid{position:absolute;left:120px;right:120px;top:500px;display:grid;grid-template-columns:repeat(7,1fr);gap:24px}
.tvgrid .cell .nm{font-size:28px;line-height:34px;font-weight:800}.tvgrid .lab{font-size:20px;line-height:26px}.tvgrid .rp{font-size:22px;line-height:28px}
.tvgrid .tile{border-radius:20px;border-width:3px}
"""


# ------------------------------------------------------------------ B: the sequence strip
def slot(state, i, size):
    done = DONE_BY[state]
    kind, who, lab = STEPS[i]
    if i < done:
        gid = FILL[i]
        inner = tile(gid, size, GAME[gid][2], "banned" if kind == "ban" else "", inner='<div class="slash"></div>' if kind == "ban" else "")
        cap = f'<div class="sl" style="color:{who_col(i)}">{SHORT[i]}</div>' + (f'<div class="tgn">{GAME[gid][1]}</div>' if size > 100 else "")
    else:
        cur = i == done and state != "done"
        inner = f'<div class="empty{" cur" if cur else ""}" style="width:{size}px;height:{size}px">{TURN[state][1] if cur else ""}</div>'
        cap = f'<div class="sl c3">{"Now" if cur else SHORT[i]}</div>'
    whose = "You" if who == "me" else ("Kez" if who == "opp" else "Draw")
    return f'<div class="slot"><div class="sw" style="color:{who_col(i)}">{whose}</div>{inner}{cap}</div>'


def list_row(state, gid):
    i, kind = status(state, gid)
    _, nm, grp, fam, r, pl, w, l, best, kr = GAME[gid]
    edge = r - kr
    right = (f'<div class="rr"><span class="num" style="color:var(--jz-player-7)">{r:,}</span><span class="num" style="color:var(--jz-player-4)">{kr:,}</span></div>'
             f'<div class="ed num" style="color:{"var(--jz-win)" if edge > 0 else "var(--jz-loss-text)"}">{"+" if edge > 0 else "−"}{abs(edge)}</div>')
    cls, tag = "", ""
    if i is not None and kind == "ban":
        cls, tag = " dim", f'<span class="tg cl">{LABEL[i]}</span>'
    elif i is not None:
        cls, tag = " took", f'<span class="tg" style="color:{who_col(i)}">{LABEL[i]}</span>'
    elif kind == "out":
        cls, tag = " dim", '<span class="tg c3">Not drawn</span>'
    elif kind == "sel":
        cls = " sel"
    return (f'<div class="lr{cls}">{tile(gid, 40, grp)}<div class="ln"><div class="t-body" data-fit>{nm}</div>'
            f'{tag or f"<span class=tg>{fam}</span>"}</div>{right}</div>')


def b_phone(state):
    slots = "".join(slot(state, i, 52) for i in range(5))
    rows = "".join(list_row(state, r[0]) for r in ROSTER)
    return phone(f"""{faces(state)}
<div class="strip a-rise">{slots}</div>
<div class="lh t-small c3"><span>Game</span><span><span style="color:var(--jz-player-7)">You</span> · <span style="color:var(--jz-player-4)">Kez</span></span></div>
<div class="scroll"><div class="rows">{rows}</div></div>
<div class="foot">{action(state)}</div>""")


B_CSS = COMMON + """
.strip{display:flex;justify-content:space-between;margin:4px 12px 0;padding:10px 8px;border-radius:var(--jz-radius-lg);background:var(--jz-surface)}
.slot{display:flex;flex-direction:column;align-items:center;gap:4px;width:64px}
.sw{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.06em}
.sl{font-size:12px;font-weight:700}
.empty{border-radius:12px;border:2px dashed var(--jz-line);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;color:var(--jz-cyan)}
.empty.cur{border:2px solid var(--jz-cyan);background:var(--jz-cyan-panel)}
.lh{display:flex;justify-content:space-between;padding:10px 64px 4px 18px}
.rows{padding:0 16px}
.lr{display:flex;align-items:center;gap:12px;padding:7px 8px;border-radius:12px}
.lr.sel{background:var(--jz-cyan-panel);box-shadow:inset 0 0 0 2px var(--jz-cyan)}
.lr.dim{opacity:.5}.lr.took{background:var(--jz-surface)}
.ln{flex:1;min-width:0}.tg{font-size:12px;font-weight:700;color:var(--jz-text-3)}
.rr{display:flex;flex-direction:column;align-items:flex-end;font-size:14px;line-height:18px}
.ed{width:40px;text-align:right;font-size:13px}
.short .strip{padding:6px 6px}.short .slot .empty,.short .slot .tile{width:42px!important;height:42px!important}
.short .lr{padding:3px 8px}.short .lr .tile{width:34px!important;height:34px!important}.short .lh{padding-top:6px}
.short .faces{padding:2px 16px}
"""


def b_tv(state):
    slots = "".join(slot(state, i, 220) for i in range(5))
    return f"""<div class="tv stage-bg" data-show="{state}">
<div class="tvtop"><div class="side">{disc(ME, 90, "var(--jz-player-7)")}<div class="tvn">{ME['name']}</div></div>
<div class="tvs c3">RANKED DRAFT · BEST OF 3</div>
<div class="side"><div class="tvn">{OPP['name']}</div>{disc(OPP, 90, "var(--jz-player-4)")}</div></div>
<div class="tvstrip">{slots}</div>
<div class="tvnow">{TURN[state][0]}{f' · <span class="cc">{TURN[state][1]} s</span>' if TURN[state][1] else ''}</div></div>"""


B_TV_CSS = COMMON + """
.tvtop{display:flex;align-items:center;justify-content:space-between;padding:64px 120px 0}
.side{display:flex;align-items:center;gap:24px}.tvn{font-size:48px;font-weight:800;font-stretch:115%}.tvs{font-size:26px;font-weight:700;letter-spacing:.08em}
.tvstrip{position:absolute;left:140px;right:140px;top:330px;display:flex;justify-content:space-between}
.tvstrip .slot{width:300px;gap:14px}.tvstrip .sw{font-size:26px}.tvstrip .sl{font-size:28px;font-weight:800}
.tvstrip .tgn{font-size:34px;font-weight:800;margin-top:-6px}
.tvstrip .tile{border-radius:22px;border-width:3px}.tvstrip .empty{border-radius:22px;border-width:4px;font-size:56px}
.tvnow{position:absolute;left:0;right:0;top:860px;text-align:center;font-size:64px;font-weight:800;font-stretch:120%}
"""


# ------------------------------------------------------------------ C: split sides
def c_side(state, who):
    idx = [i for i, s in enumerate(STEPS) if s[1] == who]
    out = ""
    for i in idx:
        kind, _, lab = STEPS[i]
        if i < DONE_BY[state]:
            gid = FILL[i]
            t = tile(gid, 64, GAME[gid][2], "banned" if kind == "ban" else "", inner='<div class="slash"></div>' if kind == "ban" else "")
            out += f'<div class="ss">{t}<div class="sl" style="color:{who_col(i) if kind != "ban" else "var(--jz-loss-text)"}">{SHORT[i]}</div><div class="t-small" data-fit>{GAME[gid][1]}</div></div>'
        else:
            cur = i == DONE_BY[state] and state != "done"
            out += f'<div class="ss"><div class="empty{" cur" if cur else ""}">{TURN[state][1] if cur else ""}</div><div class="sl c3">{"Now" if cur else lab.split()[-1].capitalize()}</div></div>'
    return out


def c_phone(state):
    pool = ""
    for r in ROSTER:
        gid = r[0]
        i, kind = status(state, gid)
        if i is not None:
            continue
        if kind == "out":
            continue
        sel = kind == "sel"
        pool += (f'<div class="pi{" sel" if sel else ""}">{tile(gid, 40, "var(--jz-cyan)" if sel else r[2])}<div style="min-width:0;flex:1"><div class="t-label" data-fit>{r[1]}</div>{rating_pair(gid, "left")}</div></div>')
    dec = ""
    if state == "done":
        dec = (f'<div class="dec a-pop">{tile("orbit", 64, "var(--group-action)", style="box-shadow:0 0 0 3px var(--jz-gold)")}<div><div class="sl cg">Game 3 · decider</div>'
               f'<div class="t-body">Orbit</div><div class="t-small c3">Drawn from Orbit, Roofbound, Hover</div></div></div>')
        pool = ""
    t, sec, who = TURN[state]
    return phone(f"""
<div class="cols">
 <div class="lane me{" act" if who == "me" else ""}"><div class="ln2">{disc(ME, 40, "var(--jz-player-7)")}<div class="t-label" data-fit>{ME['name']}</div></div>{c_side(state, "me")}</div>
 <div class="pool"><div class="t-small c3 ph">{"Pool · " + str(sum(1 for r in ROSTER if status(state, r[0])[0] is None)) + " left" if state != "done" else "Line-up"}</div>{pool}{dec}
 {'' if state != 'done' else '<div class="lineup">' + ''.join(f'<div class="lu"><span class="num cg">{n}</span>{tile(g["id"], 30, g["grp"])}<span class="t-label" style="flex:1">{g["name"]}</span><span class="t-small c3">{g["how"]}</span></div>' for n, g in enumerate(MATCH, 1)) + '</div>'}</div>
 <div class="lane opp{" act" if who == "opp" else ""}"><div class="ln2">{disc(OPP, 40, "var(--jz-player-4)")}<div class="t-label" data-fit>{OPP['name']}</div></div>{c_side(state, "opp")}</div>
</div>
<div class="foot">{action(state)}</div>""")


C_CSS = COMMON + """
.cols{flex:1;min-height:0;display:grid;grid-template-columns:88px 1fr 88px;gap:0}
.lane{display:flex;flex-direction:column;align-items:center;gap:12px;padding:10px 6px}
.lane.me{background:linear-gradient(180deg,color-mix(in srgb,var(--jz-player-7) 14%,transparent),transparent 80%)}
.lane.opp{background:linear-gradient(180deg,color-mix(in srgb,var(--jz-player-4) 18%,transparent),transparent 80%)}
.lane.act{box-shadow:inset 0 3px 0 var(--jz-cyan)}
.ln2{display:flex;flex-direction:column;align-items:center;gap:4px;width:100%;text-align:center}
.ss{display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;text-align:center}
.ss .empty{width:64px;height:64px}
.sl{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.05em}
.empty{border-radius:12px;border:2px dashed var(--jz-line);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;color:var(--jz-cyan)}
.empty.cur{border:2px solid var(--jz-cyan);background:var(--jz-cyan-panel)}
.pool{padding:10px 8px;display:flex;flex-direction:column;gap:6px;min-width:0}
.ph{text-align:center}
.pi{display:flex;align-items:center;gap:8px;padding:5px 6px;border-radius:12px;background:var(--jz-surface)}
.pi.sel{background:var(--jz-cyan-panel);box-shadow:inset 0 0 0 2px var(--jz-cyan)}
.rp.left{justify-content:flex-start}
.dec{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:14px 6px;border-radius:14px;background:var(--jz-surface);border:1px solid var(--jz-gold-ledge)}
.lineup{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.lu{display:flex;align-items:center;gap:6px;padding:4px 6px;border-radius:10px;background:var(--jz-bg-raised)}
.short .lane{gap:6px;padding-top:6px}.short .ss .tile,.short .ss .empty{width:52px!important;height:52px!important}
.short .pi{padding:3px 6px}.short .pi .tile{width:32px!important;height:32px!important}.short .pool{gap:4px;padding-top:6px}
.short .dec{padding:8px 6px}
"""


def c_tv(state):
    t, sec, who = TURN[state]

    def lane(who_, p, col):
        items = ""
        for i, s in enumerate(STEPS):
            if s[1] != who_:
                continue
            if i < DONE_BY[state]:
                gid = FILL[i]
                ban = s[0] == "ban"
                items += f'<div class="tslot">{tile(gid, 190, GAME[gid][2], "banned" if ban else "", inner=chr(60) + "div class=slash></div>" if ban else "")}<div><div class="tsl" style="color:{"var(--jz-loss-text)" if ban else col}">{LABEL[i]}</div><div class="tgn">{GAME[gid][1]}</div></div></div>'
            else:
                cur = i == DONE_BY[state] and state != "done"
                items += f'<div class="tslot"><div class="empty{" cur" if cur else ""}" style="width:190px;height:190px">{sec if cur else ""}</div><div class="tsl c3">{s[2]}</div></div>'
        return f'<div class="tlane{" act" if who == who_ else ""}" style="--pc:{col}"><div class="tlh">{disc(p, 90, col)}<div class="tvn">{p["name"]}</div></div>{items}</div>'

    centre = ""
    if state == "done":
        centre = "".join(f'<div class="tlu">{tile(g["id"], 160, g["grp"])}<div><div class="tsl cg">Game {n}</div><div class="tgn">{g["name"]}</div><div class="tvs c3">{g["how"]}</div></div></div>' for n, g in enumerate(MATCH, 1))
    else:
        centre = '<div class="tpool">' + "".join(f'<div class="tpi">{tile(r[0], 170, r[2] if SEL[state] != r[0] else "var(--jz-cyan)")}<div class="tvs">{r[1]}</div></div>' for r in ROSTER if status(state, r[0])[0] is None) + "</div>"
    return f"""<div class="tv stage-bg" data-show="{state}">
{lane("me", ME, "var(--jz-player-7)")}
<div class="tcentre"><div class="tvs c3" style="letter-spacing:.08em">RANKED DRAFT · BEST OF 3 · ALL ARCADE</div><div class="tturn">{t.upper()}</div>{centre}</div>
{lane("opp", OPP, "var(--jz-player-4)")}</div>"""


C_TV_CSS = COMMON + """
.tlane{position:absolute;top:0;bottom:0;width:440px;padding:72px 40px;display:flex;flex-direction:column;gap:64px;background:linear-gradient(180deg,color-mix(in srgb,var(--pc) 16%,transparent),transparent 85%)}
.tlane:first-child{left:0}.tlane:nth-child(3){right:0}
.tlane.act{box-shadow:inset 0 6px 0 var(--jz-cyan)}
.tlh{display:flex;align-items:center;gap:20px}.tvn{font-size:44px;font-weight:800;font-stretch:115%}
.tslot{display:flex;align-items:center;gap:24px}.tsl{font-size:22px;font-weight:800;text-transform:uppercase;letter-spacing:.06em}.tgn{font-size:34px;font-weight:800}
.empty{border-radius:20px;border:3px dashed var(--jz-line);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:52px;color:var(--jz-cyan)}
.empty.cur{border:3px solid var(--jz-cyan);background:var(--jz-cyan-panel)}
.tcentre{position:absolute;left:440px;right:440px;top:120px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:20px}
.tvs{font-size:24px;font-weight:700}.tturn{font-size:72px;font-weight:800;font-stretch:120%}
.tpool{display:flex;flex-wrap:wrap;justify-content:center;gap:36px;margin-top:80px;width:960px}
.tpi{display:flex;flex-direction:column;align-items:center;gap:10px;width:190px}
.tlu{display:flex;align-items:center;gap:28px;width:620px;padding:18px 24px;border-radius:20px;background:var(--jz-surface);text-align:left}
"""


def build(letter, phone_fn, css, tv_fn, tv_css, title, idea, tv_idea):
    slug = f"02-draft-{letter.lower()}"
    STATES[slug] = STATE_NAMES
    STATES[slug + "-tv"] = STATE_NAMES

    def p():
        body = "".join(phone_fn(s).replace('<div class="phone ', f'<div data-show="{s}" class="phone ', 1) for s in STATE_NAMES)
        return page(f"2 {letter} · {title}", (SCREEN, letter, idea), body, css, states=STATE_NAMES, default_state="ban")

    def t():
        body = "".join(tv_fn(s) for s in STATE_NAMES)
        return page(f"2 {letter} · {title}, TV", (SCREEN, letter + " (TV)", tv_idea), body, tv_css, tv=True, states=STATE_NAMES, default_state="pick")
    return {slug: p, slug + "-tv": t}


PAGES = {}
PAGES.update(build("A", a_phone, A_CSS, a_tv, A_TV_CSS, "The board",
                   "<i>The board.</i> All seven games on one board with both ratings under each. A big turn banner with the 15 s ring says whose step it is; a ban greys the tile with a red slash, a pick rings it in the picker's colour. Order: you ban, Kez bans, you pick game 1, Kez picks game 2, the decider is drawn from the three left.",
                   "The TV shows the same board across the room, the turn huge in the middle."))
PAGES.update(build("B", b_phone, B_CSS, b_tv, B_TV_CSS, "The sequence strip",
                   "<i>The sequence strip.</i> Five slots across the top (your ban, Kez's ban, your pick, Kez's pick, the decider) fill in order; below, a list of the games with your rating, Kez's and the edge, so the choice reads as a scouting decision.",
                   "The TV shows only the strip, five big slots filling in, readable from the sofa."))
PAGES.update(build("C", c_phone, C_CSS, c_tv, C_TV_CSS, "Split sides",
                   "<i>Split sides.</i> Your lane left in your colour, Kez's right in theirs; bans and picks leave the pool in the middle and land on the side of whoever took them, so the draft reads as two players building their line-up.",
                   "The TV: the two lanes at the edges, the pool and then the line-up in the middle."))
