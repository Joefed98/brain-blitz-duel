"""Stage 10 plan gallery: the tab pages drawn with the real Joulz tokens and art.

Run from the repo root:  python3 -I docs/stage10-tab-pages/build_gallery.py
Writes docs/stage10-tab-pages/gallery.html (one self-contained page). Plan only: no app code.
"""
import base64, os, html

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", ".."))


def b64(path, mime):
    with open(path, "rb") as f:
        return f"data:{mime};base64," + base64.b64encode(f.read()).decode()


# ---------------------------------------------------------------- images (each embedded once, as a CSS class)
IMG = {}
for g in ("sudoku", "unblock", "breaker", "pool", "freecell", "skyline"):
    IMG[f"v5-{g}"] = b64(os.path.join(HERE, "assets", f"v5-{g}.webp"), "image/webp")
for n in ("card", "cardn", "discv", "discn"):
    IMG[n] = b64(os.path.join(HERE, "assets", f"{n}.webp"), "image/webp")
TODAY_TILES = ["wordsmith", "codeword", "reaction", "numhunt", "symscan", "whack", "tendrop", "nonogram", "tents",
               "kakuro", "lightup", "snake", "orbit", "swing", "flip", "matchup", "tilt", "racing", "homerun",
               "mahjong", "tripeaks", "laser", "flow", "target", "beat", "wavefront", "spotdiff", "minigolf"]
for t in TODAY_TILES:
    IMG[f"t-{t}"] = b64(os.path.join(REPO, "public", "tiles", f"{t}.webp"), "image/webp")
for n in ("home", "games", "tournaments", "shop", "profile"):
    IMG[f"nav-{n}"] = b64(os.path.join(REPO, "public", "nav", f"{n}-2x.webp"), "image/webp")
for n in ("dailyPuzzle", "dailyArcade"):
    IMG[f"home-{n}"] = b64(os.path.join(REPO, "public", "home", f"{n}-2x.webp"), "image/webp")
for n in ("emblem-volt", "emblem-surge", "trophy-gold", "trophy-silver", "trophy-championship", "trophy-bronze",
          "medal-gold", "medal-silver", "medal-bronze", "captain-joulz-win"):
    IMG[n] = b64(os.path.join(REPO, "docs", "art", "svg", f"{n}.svg"), "image/svg+xml")
for n in ("first-star", "daily-habit", "friendly", "first-win", "hot-streak", "founding-player", "century", "challenger"):
    IMG[f"b-{n}"] = b64(os.path.join(REPO, "public", "art", "badges", f"{n}.svg"), "image/svg+xml")

IMG_CSS = "".join(f".i-{k}{{background-image:url({v})}}" for k, v in IMG.items())

# ---------------------------------------------------------------- games (names, families and colours from main)
CAT = {"word": "#4D8CFF", "number": "#3DDC84", "speed": "#FF8A3D", "attention": "#FF6BD6", "pattern": "#B26BFF",
       "logic": "#2ED3B7", "retro": "#36E2F5", "sports": "#4CC24A", "cards": "#FF5C93", "action": "#FF4D4D",
       "strategy": "#8E80FF"}
FAMILY_NAME = {"word": "Word", "number": "Number", "speed": "Speed", "attention": "Attention", "pattern": "Pattern",
               "logic": "Logic", "retro": "Retro", "sports": "Sports", "cards": "Cards & Board", "action": "Action",
               "strategy": "Strategy"}
G = {  # id: (name, family, art key)
    "sudoku": ("Box Six", "logic", "v5-sudoku"), "unblock": ("Gridlock", "pattern", "v5-unblock"),
    "breaker": ("Breaker", "retro", "v5-breaker"), "pool": ("Cue Ball", "sports", "v5-pool"),
    "freecell": ("Free Cell", "cards", "v5-freecell"), "skyline": ("High Rise", "action", "v5-skyline"),
    "wordsmith": ("Nucleus", "word", None), "codeword": ("Cryptogrid", "word", None), "reaction": ("Flash", "speed", None),
    "numhunt": ("Ascend", "speed", None), "symscan": ("Eagle Eye", "attention", None), "whack": ("Bonk", "speed", None),
    "tendrop": ("Tenfall", "speed", None), "nonogram": ("Mosaic", "logic", None), "tents": ("Tents and Trees", "logic", None),
    "kakuro": ("Kakuro", "number", None), "lightup": ("Lamplighter", "logic", None), "snake": ("Meteor", "retro", None),
    "orbit": ("Orbit", "action", None), "swing": ("Grappler", "action", None), "flip": ("Roofbound", "action", None),
    "matchup": ("Gemstone", "strategy", None), "tilt": ("Tilt", "strategy", None), "racing": ("Apex", "sports", None),
    "homerun": ("Home Run", "sports", None), "mahjong": ("Mahjong Solitaire", "cards", None),
    "tripeaks": ("Summit", "cards", None), "laser": ("Lightbender", "pattern", None), "flow": ("Chroma Lines", "pattern", None),
    "target": ("Exact", "number", None), "beat": ("Tempo", "retro", None), "wavefront": ("Wavefront", "retro", None),
    "spotdiff": ("Double Take", "attention", None), "minigolf": ("Crazy Golf", "sports", None),
}
MOTIF = {  # the v5 brief's motifs; other games show their family diamond until stage 12 draws theirs
    "sudoku": '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M15 4v16M3 12h18"/>',
    "unblock": '<rect x="3" y="3" width="18" height="18" rx="3"/><rect x="6" y="10" width="8" height="4" rx="1.5"/><path d="M21 10v4"/>',
    "breaker": '<rect x="3" y="4" width="8" height="4.5" rx="1"/><rect x="13" y="4" width="8" height="4.5" rx="1"/><circle cx="12" cy="14" r="2"/><path d="M7.5 20h9"/>',
    "pool": '<circle cx="9.5" cy="14.5" r="5.5"/><circle cx="17" cy="7" r="3.5"/>',
    "freecell": '<rect x="3" y="9" width="10" height="12" rx="1.5"/><path d="M7 9V7.5A1.5 1.5 0 0 1 8.5 6H16a1.5 1.5 0 0 1 1.5 1.5V17M11 6V4.5A1.5 1.5 0 0 1 12.5 3H19a1.5 1.5 0 0 1 1.5 1.5V13"/>',
    "skyline": '<rect x="7" y="13" width="10" height="8" rx="1"/><rect x="8" y="5" width="10" height="5" rx="1"/><path d="M13 2v3"/>',
}
DIAMOND = '<path d="M12 4l7 8-7 8-7-8z"/>'
STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.3 6.8.7-5.1 4.6 1.5 6.8L12 17.3 6 20.9l1.5-6.8L2.4 9.5l6.8-.7Z"/></svg>'
CROWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>'
FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.4 2.5c.4 3.4 5.6 5.7 5.6 11.3A6 6 0 0 1 12 20a6 6 0 0 1-6-6.1c0-2.7 1.3-4.6 3-5.9.1 2 .9 3.3 2.2 3.8-.4-3.6.1-6.4 1.2-9.3z" fill="currentColor"/><path d="M12 20a2.6 2.6 0 0 1-2.6-2.6c0-1.6 1.4-2.4 2.3-3.9.4 1.3 2.9 2.2 2.9 4A2.6 2.6 0 0 1 12 20z" fill="var(--a-bg,#06080F)" opacity=".55"/></svg>'
CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
SEARCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3v2.6M12 18.4V21M3 12h2.6M18.4 12H21M5.6 5.6l1.9 1.9M16.5 16.5l1.9 1.9M5.6 18.4l1.9-1.9M16.5 7.5l1.9-1.9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
HELP = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.2" fill="currentColor"/></svg>'
COIN = '<span class="coin" aria-hidden="true"></span>'


def esc(s):
    return html.escape(s, quote=True)


def stars(n, crown=False, cls="st"):
    out = "".join(f'<i class="{"on" if k < n else ""}">{STAR}</i>' for k in range(3))
    if crown:
        out += f'<i class="on cr">{CROWN}</i>'
    return f'<span class="{cls}" aria-label="{n} of 3 stars">{out}</span>'


def art(key, cls="art"):
    return f'<i class="{cls} i-{key}" aria-hidden="true"></i>'


def tile_art_key(g):
    return G[g][2] or f"t-{g}"


def tile(g, w=132, h=164, n_stars=0, note=None):
    """The v5 tile frame: art, soft fade, name bottom left (wide, heavy), stars above it, motif chip top right."""
    name, fam, _ = G[g]
    motif = MOTIF.get(g, DIAMOND)
    redrawn = "" if G[g][2] else " old"
    extra = f'<span class="tnote">{esc(note)}</span>' if note else ""
    return (f'<div class="gt{redrawn}" style="--c:{CAT[fam]};width:{w}px;height:{h}px">{art(tile_art_key(g))}'
            f'<span class="fade"></span><span class="mo"><svg viewBox="0 0 24 24">{motif}</svg></span>'
            f'{stars(n_stars, cls="tst")}<b class="tn">{esc(name)}</b>{extra}</div>')


def obj(g, s=44):
    """Below 100 px: the art only, drawn larger, no name, stars or chip (the v5 brief)."""
    return f'<span class="obj" style="width:{s}px;height:{s}px;--c:{CAT[G[g][1]]}">{art(tile_art_key(g))}</span>'


def disc(k, s=32):
    return f'<span class="disc i-{k}" style="width:{s}px;height:{s}px" aria-hidden="true"></span>'


def btn(label, kind="gold", size=48, cls=""):
    return f'<span class="b {kind} {cls}" style="height:{size}px">{esc(label)}</span>'


def sec(title, right=""):
    r = f'<span class="sr">{right}</span>' if right else ""
    return f'<div class="sh"><h4>{esc(title)}</h4>{r}</div>'


def header(title=None, lead=None, right=""):
    who = disc("discv", 36)
    t = f'<span class="ht">{esc(title)}</span>' if title else ""
    return f'<div class="hdr">{who}{t}{lead or ""}<span class="hr">{right}</span></div>'


def coins(n="1,240"):
    return f'<span class="pill">{COIN}<b>{n}</b></span>'


def streak(n=4, lit=True):
    return f'<span class="pill flame{"" if lit else " dim"}">{FLAME}<b>{n}</b></span>'


# ---------------------------------------------------------------- Home
def hero(state="back"):
    if state == "back":
        return (f'<div class="hero cut">{art("v5-unblock", "hart")}<span class="hfade"></span>'
                f'<div class="hcopy"><span class="kick">Pick up where you left off</span>'
                f'<b class="hname">Gridlock</b><span class="hsub">12 off your best on Hard</span></div>'
                f'<div class="hact">{btn("Play Hard", "gold", 48)}</div></div>')
    if state == "rated":
        return (f'<div class="hero cut plain"><div class="hrow"><div><span class="kick tier">Volt II</span>'
                f'<b class="hscore">1,278</b></div><i class="emb i-emblem-volt"></i></div>'
                f'<div class="bar"><i style="width:62%"></i></div><div class="hmeta"><span>122 to Volt I</span>'
                f'<span class="up">▲ 22 this week</span></div><div class="hact">{btn("Find a match", "gold", 48)}</div></div>')
    if state == "room":
        return (f'<div class="hero cut plain"><span class="kick live"><span class="lt">Live</span> Round 3 of 6</span>'
                f'<b class="hname s">Your room ZK4P is playing</b><span class="hsub">Sam, Ali and 3 others are in Tempo</span>'
                f'<div class="hact">{btn("Rejoin", "gold", 48)}</div></div>')
    if state == "challenge":
        return (f'<div class="hero cut plain"><span class="kick">Your turn</span>'
                f'<b class="hname s">Nova challenged you</b><span class="hsub">6 rounds, 612 to beat. Closes in 2 days.</span>'
                f'<div class="hact">{btn("Play the challenge", "gold", 48)}</div></div>')
    if state == "placement":
        pips = "".join(f'<i class="{"on" if k < 2 else ""}"></i>' for k in range(5))
        return (f'<div class="hero cut plain"><span class="kick">Ranked play</span><b class="hname s">2 of 5 placement matches</b>'
                f'<span class="pips">{pips}</span><span class="hsub">Three more and your rating appears.</span>'
                f'<div class="hact">{btn("Find a match", "gold", 48)}</div></div>')
    if state == "event":
        return (f'<div class="hero cut plain"><span class="kick live"><span class="lt">Live</span> The Arena</span>'
                f'<b class="hname s">You’re 12th of 148</b><span class="hsub">31 min left. 2 wins in a row.</span>'
                f'<div class="hact">{btn("Next duel", "gold", 48)}</div></div>')
    return (f'<div class="hero cut">{art("v5-pool", "hart")}<span class="hfade"></span><div class="hcopy">'
            f'<span class="kick">New here</span><b class="hname">Start with Cue Ball</b><span class="hsub">90 seconds, one table</span></div>'
            f'<div class="hact">{btn("Play", "gold", 48)}</div></div>')


def rival(kind="daily"):
    lines = {
        "daily": ("discn", "Nova is <b>14 ahead</b> of you on today’s Daily Puzzle"),
        "record": ("discn", "You and Nova: <b>3–2</b> to Nova this fortnight"),
        "challenge": ("discn", "Nova beat your challenge, <b>612–580</b>"),
    }
    d, t = lines[kind]
    return f'<div class="rival">{disc(d, 32)}<span class="rt">{t}</span><span class="chev">{CHEV}</span></div>'


def today3(done=(True, False, False)):
    def card(title, sub, key, d, cls=""):
        tick = f'<span class="tick">{CHECK}</span>' if d else ""
        return (f'<div class="t3 {cls}">{tick}<span class="t3a">{art(key, "t3i")}</span>'
                f'<b>{esc(title)}</b><span class="t3s">{sub}</span></div>')
    return (sec("Today", f'{streak(4, done[0] or done[1])}<span class="cap">day streak</span>') +
            '<div class="tthree">' +
            card("Daily Puzzle", "742" if done[0] else "6 rounds", "home-dailyPuzzle", done[0], "dp") +
            card("Daily Arcade", "512" if done[1] else "3 rounds", "home-dailyArcade", done[1], "da") +
            card("Cue Ball", "Best 168" if not done[2] else "Played", "v5-pool", done[2], "ft") + '</div>')


def home_page(hstate="back", rk="daily", done=(True, False, False)):
    lead = '<span class="hn">Valkyrie</span>'
    return (header(lead=lead, right=coins()) + '<div class="pgc">' + hero(hstate) + rival(rk) + today3(done) +
            f'<div class="panel pf"><div><b>Play friends</b><span class="cap">Rooms for up to 16</span></div>'
            f'{btn("Create", "sec", 44)}{btn("Join", "sec", 44)}</div>' +
            sec("Jump back in", '<span class="link">All games</span>') +
            '<div class="row4">' + "".join(obj(g, 76) for g in ("sudoku", "breaker", "freecell", "skyline")) + '</div></div>')


# ---------------------------------------------------------------- Games
MOODS = [
    ("Two-minute warm-up", "Quick and sharp: Speed and Attention", ["reaction", "numhunt", "symscan", "whack", "tendrop", "spotdiff"]),
    ("Think it through", "Logic at your own pace", ["sudoku", "nonogram", "tents", "lightup"]),
    ("Numbers on your mind", "Number puzzles", ["kakuro", "target"]),
    ("Shapes and spaces", "Pattern puzzles", ["unblock", "laser", "flow"]),
    ("Wordplay", "Every word game", ["wordsmith", "codeword"]),
    ("Pure reflex", "Retro and Action", ["breaker", "skyline", "snake", "orbit", "swing", "beat", "wavefront", "flip"]),
    ("Slow and steady", "Cards, tiles and Strategy", ["freecell", "matchup", "mahjong", "tilt", "tripeaks"]),
    ("Game night", "Sports", ["pool", "racing", "homerun", "minigolf"]),
]
MOOD_COUNTS = [12, 14, 8, 8, 9, 16, 10, 6]


def gow():
    return (f'<div class="gow cut">{art("v5-skyline", "gart")}<span class="gfade"></span>'
            f'<span class="mo big" style="--c:{CAT["action"]}"><svg viewBox="0 0 24 24">{MOTIF["skyline"]}</svg></span>'
            f'<div class="gcopy"><span class="kick">Game of the week</span><b class="gname">High Rise</b>'
            f'<span class="gsub">Best 154 {stars(1)}</span></div><div class="gact">{btn("Play", "gold", 44, "sm")}</div></div>')


def shelf(title, sub, games, stars_of=None):
    stars_of = stars_of or {}
    return (sec(title, '<span class="link">All</span>') + f'<p class="shsub">{esc(sub)}</p>' +
            '<div class="shelf">' + "".join(tile(g, 132, 164, stars_of.get(g, 0)) for g in games) + '</div>')


def games_page():
    right = f'<span class="pill">{stars(1, cls="one")}<b>37 / 249</b></span><span class="ib">{SEARCH}</span>'
    return (header("Games", right=right) + '<div class="pgc">' +
            '<div class="seg"><span class="on">Shelves</span><span>All</span></div>' + gow() +
            shelf("Close to a star", "Your best is 150 to 174", ["sudoku", "freecell", "pool"], {"sudoku": 1, "freecell": 2, "pool": 1}) +
            shelf(MOODS[0][0], MOODS[0][1], MOODS[0][2][:4]) + shelf(MOODS[5][0], MOODS[5][1], MOODS[5][2][:4], {"breaker": 2, "skyline": 1}) +
            '</div>')


def game_page(level=2, w=390):
    names = ["Easy", "Normal", "Hard", "Expert"]
    got = [True, True, False, False]
    pips = "".join(
        f'<span class="pip lv{k}{" on" if k == level else ""}"><i></i><b>{names[k]}</b>'
        f'<em>{(CROWN if k == 3 else STAR) if got[k] else ""}</em></span>' for k in range(4))
    return (f'<div class="gp"><div class="poster" style="height:{232 if w == 375 else 300}px">{art("v5-sudoku", "part")}<span class="pfade"></span>'
            f'<span class="pbar"><span class="ib">{BACK}</span><span class="ib">{HELP}</span></span>'
            f'<span class="mo big" style="--c:{CAT["logic"]}"><svg viewBox="0 0 24 24">{MOTIF["sudoku"]}</svg></span>'
            f'<div class="pcopy"><span class="fam"><i class="dia" style="--c:{CAT["logic"]}"></i>Logic, 90 seconds</span>'
            f'<b class="pname">Box Six</b></div></div>'
            f'<div class="pgc"><p class="goal">Fill the grid so every row, column and box holds 1 to 6.</p>'
            f'<div class="pstats"><div><span class="cap">Best</span><b class="sc">168</b><span class="cap">on Normal</span></div>'
            f'<div><span class="cap">Stars</span>{stars(2, cls="pst")}<span class="cap">Easy and Normal</span></div></div>'
            f'<div class="pips" role="radiogroup">{pips}</div><p class="lvl">Hard: four fewer givens, 75 seconds.</p>'
            f'<div class="two">{btn("How to play", "sec", 44)}{btn("Challenges 3 / 5", "sec", 44)}</div></div></div>')


GP_PIN = btn("Play Hard", "gold", 56, "blk")


# ---------------------------------------------------------------- Compete
def standing(state="placed"):
    if state == "off":
        return (f'<div class="std cut plain"><span class="kick">Ranked play</span><b class="hname s">Opens after the beta’s first week</b>'
                f'<span class="hsub">Your best Daily place this week: <b class="w">214th</b></span>'
                f'<div class="hact">{btn("Play today’s Daily", "gold", 48)}</div></div>')
    return (f'<div class="std cut plain"><div class="hrow"><div><span class="kick tier">Volt II</span>'
            f'<b class="hscore big">1,278</b></div><i class="emb lg i-emblem-volt"></i></div>'
            f'<div class="bar"><i style="width:62%"></i></div><div class="hmeta"><span>122 to Volt I</span>'
            f'<span class="up">▲ 22 this week</span></div><div class="hact">{btn("Find a match", "gold", 48)}</div></div>')


def tonight(with_t=True):
    items = ([("live", "Live", "The Arena", "Ends 8:45 pm"), ("t", "8:00 pm", "Score Attack", "Strategy, 50 coins"),
              ("t", "Midnight", "Daily closes", f'<span class="ok">{CHECK}Done</span>')] if with_t else
             [("t", "Midnight", "Daily closes", "Daily Arcade to play"), ("t", "Sunday", "Weekly challenges", "Reset 23:59"),
              ("t", "12 days", "Season 1 ends", "Rewards by tier")])
    cards = ""
    for kind, when, what, sub in items:
        w = f'<span class="lt">{when}</span>' if kind == "live" else f'<b class="when">{when}</b>'
        cards += f'<div class="tn-c{" live" if kind == "live" else ""}">{w}<b>{what}</b><span class="cap">{sub}</span></div>'
    return sec("Tonight", '<span class="link">Schedule</span>' if with_t else "") + f'<div class="tnight">{cards}</div>'


def boards():
    rows = [("1", "discn", "NovaStrike", "2,046", "p1"), ("2", "discn", "Sam_Speed", "1,988", "p2"), ("3", "discn", "Quill", "1,951", "p3")]
    top = "".join(f'<div class="brow"><span class="pl {c}">{p}</span>{disc(d, 28)}<span class="bn">{n}</span><b class="sc">{s}</b></div>' for p, d, n, s, c in rows)
    near = [("7", "Ali", "1,291"), ("8", "Priya", "1,287")]
    nr = "".join(f'<div class="brow"><span class="pl">{p}</span>{disc("discn", 28)}<span class="bn">{n}</span><b class="sc">{s}</b></div>' for p, n, s in near)
    me = f'<div class="brow me"><span class="pl">9</span>{disc("discv", 28)}<span class="bn">Valkyrie</span><b class="sc">1,278</b></div>'
    return (sec("Leaderboards", '<span class="link">Joulz Rating</span>') +
            '<div class="seg sm"><span class="on">Friends</span><span>Country</span><span>Global</span></div>' +
            f'<div class="panel bd">{top}<div class="gap">9 to pass 8th</div>{nr}{me}</div>')


def compete_page(with_t=True, state="placed"):
    return header("Compete", right=btn("Tiers", "sec", 36, "sm")) + '<div class="pgc">' + standing(state) + tonight(with_t) + boards() + '</div>'


# ---------------------------------------------------------------- Shop
def set_card():
    items = [("Neon Circuit card art", "art", "900"), ("Circuit frame", "frame", "700"), ("Voltage name colour", "name", "400"),
             ("Circuit avatar finish", "fin", "500")]
    rows = "".join(f'<div class="si"><span class="sw {k}"></span><span class="sn">{n}</span><b class="pr">{COIN}{p}</b></div>' for n, k, p in items)
    return (f'<div class="set cut"><div class="shead"><span class="kick">This week’s set</span><b class="hname s">Neon Circuit</b>'
            f'<span class="cap">4 items, every one shown below</span></div>{rows}'
            f'<div class="sfoot"><span><span class="cap">Set price</span><b class="pr big">{COIN}2,000</b></span>{btn("Try it on", "gold", 44, "sm")}</div></div>')


def shop_page():
    tiles = [("Royal Damask card back", "back", "600"), ("Storm frame", "storm", "800"), ("Ember name colour", "ember", "400")]
    grid = "".join(f'<div class="item"><span class="iprev {k}"></span><b>{n}</b><span class="pr">{COIN}{p}</span></div>' for n, k, p in tiles)
    return (header("Shop", right=coins()) + '<div class="pgc"><div class="seg"><span class="on">Shop</span><span>Pass</span><span>Plus</span></div>' +
            set_card() + sec("Themed sets", '<span class="link">All 6</span>') +
            '<div class="sets"><span class="setc royal">Royal</span><span class="setc deep">Deep sea</span><span class="setc arc">Arcade night</span></div>' +
            sec("Today", '<span class="cap">New at midnight</span>') + f'<div class="items">{grid}</div></div>')


def tryon_page(mode="card"):
    seg = f'<div class="seg"><span class="{"on" if mode == "card" else ""}">On your card</span><span class="{"on" if mode == "podium" else ""}">On the podium</span></div>'
    if mode == "card":
        body = f'<div class="ton"><span class="cardimg i-card framed"></span></div>'
    else:
        body = (f'<div class="podium"><div class="ps p2"><span class="mini i-cardn"></span><i class="med i-medal-silver"></i><span class="blk">2</span></div>'
                f'<div class="ps p1"><span class="mini i-card framed sm"></span><i class="med i-medal-gold"></i><span class="blk">1</span></div>'
                f'<div class="ps p3"><span class="mini i-cardn"></span><i class="med i-medal-bronze"></i><span class="blk">3</span></div></div>'
                f'<p class="cap ctr">Your card wins the room, wearing the Circuit frame. A still from stage 8’s podium.</p>')
    return (f'<div class="sheet"><span class="grab"></span><div class="shd"><b>Circuit frame</b><span class="cap">Epic frame, from the Neon Circuit set</span></div>'
            f'{seg}{body}<div class="sfoot2">{btn("Buy for 700", "gold", 52, "blk")}<span class="cap ctr">Coins only. Your balance: 1,240</span></div></div>')


# ---------------------------------------------------------------- You
BRAIN = [("Logic", "logic", 168, 131, "Pattern"), ("Pattern", "pattern", 161, 126, ""), ("Word", "word", 142, 128, ""),
         ("Retro", "retro", 139, 117, ""), ("Number", "number", 121, 124, ""), ("Speed", "speed", 108, 119, ""),
         ("Cards & Board", "cards", 117, 122, ""), ("Strategy", "strategy", 0, 120, "Play 2 to show"),
         ("Attention", "attention", 133, 125, ""), ("Action", "action", 98, 112, ""), ("Sports", "sports", 0, 115, "Play 2 to show")]


def brain_bars(n=11):
    rows = ""
    for name, fam, you, med, empty in sorted(BRAIN, key=lambda b: -b[2])[:n]:
        if not you:
            rows += (f'<div class="bb"><span class="bl"><i class="dia" style="--c:{CAT[fam]}"></i>{name}</span>'
                     f'<span class="bt"><span class="md" style="left:{med / 2}%"></span></span><span class="bv cap">{empty}</span></div>')
            continue
        rows += (f'<div class="bb"><span class="bl"><i class="dia" style="--c:{CAT[fam]}"></i>{name}</span>'
                 f'<span class="bt"><i style="width:{you / 2}%"></i><span class="md" style="left:{med / 2}%"></span></span><b class="bv">{you}</b></div>')
    return rows


def you_page():
    cab = "".join(f'<i class="tro i-{k}"></i>' for k in ("trophy-championship", "trophy-gold", "trophy-silver", "medal-gold", "medal-silver", "medal-bronze"))
    badges = "".join(f'<i class="bdg i-b-{k}"></i>' for k in ("founding-player", "first-star", "daily-habit", "friendly", "first-win", "hot-streak", "century", "challenger"))
    sp = [("sudoku", 2, False, "Box Six"), ("unblock", 3, True, "Gridlock"), ("breaker", 2, False, "Breaker"), ("freecell", 1, False, "Free Cell")]
    srows = "".join(f'<div class="spg">{obj(g, 44)}<span class="bn">{n}</span>{stars(s, c, "pst")}</div>' for g, s, c, n in sp)
    return (header("You", right=f'<span class="ib">{GEAR}</span>') + '<div class="pgc">' +
            '<div class="ycard"><span class="cardimg i-card"></span></div><div class="ctr">' + btn("Customise", "quiet", 40) + '</div>' +
            sec("Trophy cabinet", '<span class="link">All 6</span>') + f'<div class="cab"><div class="shelfrow">{cab}</div></div>' +
            sec("Badges", '<span class="link">14 of 54</span>') + f'<div class="bgrid">{badges}</div>' +
            sec("Brain profile", '<span class="cap">You and the UK median</span>') + f'<div class="panel brain">{brain_bars(11)}</div>' +
            sec("Stars by game", '<span class="link">37 of 249</span>') +
            '<div class="seg sm"><span class="on">Logic</span><span>Pattern</span><span>Retro</span><span>More</span></div>' +
            f'<div class="panel spl">{srows}</div></div>')


# ---------------------------------------------------------------- phone and computer frames
TABS = [("home", "Home"), ("games", "Games"), ("tournaments", "Compete"), ("shop", "Shop"), ("profile", "You")]
SIZE = {375: (667, 20, 0), 390: (844, 47, 34)}


def tabbar(cur):
    t = "".join(f'<span class="tab{" on" if k == cur else ""}"><i class="i-nav-{k}"></i>{lab}</span>' for k, lab in TABS)
    return f'<nav class="tb">{t}</nav>'


def phone(content, w, theme, cur, scroll=0, overlay="", label="", crop=None, pin=""):
    h, top, bottom = SIZE[w]
    cap = label or f'{w} × {h}, {theme}'
    shown = crop or h
    pinned = f'<div class="pin">{pin}</div>' if pin else ""
    return (f'<figure class="pf-fig"><div class="ph {theme}{" crop" if crop else ""}" style="width:{w}px;height:{shown}px;--top:{top}px;--bot:{bottom}px">'
            f'<div class="sbar"><span>9:41</span></div><div class="pgv"><div class="pgin" style="transform:translateY(-{scroll}px)">{content}</div></div>'
            f'{pinned}{tabbar(cur) if cur and not crop else ""}{overlay}{"" if crop else chr(60) + "span class=homeind" + chr(62) + chr(60) + "/span" + chr(62)}</div><figcaption>{esc(cap)}</figcaption></figure>')


def rail(cur):
    t = "".join(f'<span class="rtab{" on" if k == cur else ""}"><i class="i-nav-{k}"></i>{lab}</span>' for k, lab in TABS)
    return f'<nav class="rail"><span class="wm">Joulz<i></i></span>{t}<span class="rplay">{btn("Play", "gold", 48, "blk")}</span></nav>'


def desktop(main, aside, cur, theme="dark", label=""):
    return (f'<figure class="dk-fig"><div class="dkwrap"><div class="dk {theme}">{rail(cur)}<main class="dkm">{main}</main>'
            f'<aside class="dka">{aside}</aside></div></div><figcaption>{esc(label or "Computer, 1280 × 800, " + theme)}</figcaption></figure>')


# ---------------------------------------------------------------- desktop contents
def dk_home():
    main = (header(lead='<span class="hn">Valkyrie</span>', right=coins()) + '<div class="pgc">' + hero("back") + rival() +
            today3() + sec("Jump back in", '<span class="link">All games</span>') +
            '<div class="row6">' + "".join(tile(g, 120, 148, s) for g, s in (("sudoku", 2), ("breaker", 2), ("freecell", 1), ("skyline", 1), ("pool", 1))) + '</div></div>')
    aside = (sec("Friends", '<span class="link">All</span>') + '<div class="panel">' +
             "".join(f'<div class="brow">{disc(d, 28)}<span class="bn">{n}</span><span class="cap">{s}</span></div>' for d, n, s in (("discn", "Nova", "Online"), ("discn", "Sam", "In a room"), ("discn", "Priya", "2 h ago"))) +
             '</div>' + sec("This week") + '<div class="panel"><div class="brow"><span class="bn">Weekly challenges</span><b class="sc">2 / 3</b></div><div class="bar"><i style="width:66%"></i></div></div>')
    return desktop(main, aside, "home", label="Home on a computer: hero, rival line and today’s three in the main column; friends and the week beside it")


def dk_games():
    grid = "".join(tile(g, 124, 154, s) for g, s in (("unblock", 1), ("laser", 0), ("flow", 0), ("sudoku", 2), ("nonogram", 0)))
    grid2 = "".join(tile(g, 124, 154, s) for g, s in (("breaker", 2), ("skyline", 1), ("snake", 0), ("orbit", 0), ("swing", 0)))
    main = (header("Games", right=f'<span class="pill">{stars(1, cls="one")}<b>37 / 249</b></span><span class="ib">{SEARCH}</span>') +
            '<div class="pgc">' + gow() + sec("Shapes and spaces", '<span class="link">All 8</span>') + f'<div class="wrapgrid">{grid}</div>' +
            sec("Pure reflex", '<span class="link">All 16</span>') + f'<div class="wrapgrid">{grid2}</div></div>')
    aside = sec("Close to a star") + '<div class="panel">' + "".join(
        f'<div class="brow">{obj(g, 40)}<span class="bn">{G[g][0]}</span><span class="cap">{d}</span></div>' for g, d in (("sudoku", "7 off"), ("freecell", "11 off"), ("pool", "3 off"))) + '</div>'
    return desktop(main, aside, "games", label="Games on a computer: Game of the week, then each mood wraps five across")


def dk_gamepage():
    names = ["Easy", "Normal", "Hard", "Expert"]
    pips = "".join(f'<span class="pip lv{k}{" on" if k == 2 else ""}"><i></i><b>{names[k]}</b><em>{(STAR if k < 2 else "")}</em></span>' for k in range(4))
    main = (f'<div class="dkgp"><div class="poster dkp">{art("v5-sudoku", "part")}<span class="pfade"></span>'
            f'<span class="mo big" style="--c:{CAT["logic"]}"><svg viewBox="0 0 24 24">{MOTIF["sudoku"]}</svg></span>'
            f'<div class="pcopy"><span class="fam"><i class="dia" style="--c:{CAT["logic"]}"></i>Logic, 90 seconds</span><b class="pname">Box Six</b></div></div>'
            f'<div class="dkgr"><p class="goal">Fill the grid so every row, column and box holds 1 to 6.</p>'
            f'<div class="pstats"><div><span class="cap">Best</span><b class="sc">168</b><span class="cap">on Normal</span></div>'
            f'<div><span class="cap">Stars</span>{stars(2, cls="pst")}<span class="cap">Easy and Normal</span></div></div>'
            f'<div class="pips">{pips}</div><p class="lvl">Hard: four fewer givens, 75 seconds.</p>{btn("Play Hard", "gold", 60, "blk")}'
            f'<div class="two">{btn("How to play", "sec", 44)}{btn("Challenges 3 / 5", "sec", 44)}</div></div></div>')
    aside = sec("Challenges") + '<div class="panel">' + "".join(f'<div class="brow"><span class="bn">{t}</span><span class="cap">{s}</span></div>' for t, s in (("Clean solve on Hard", "New"), ("Under 40 s on Normal", "Done"), ("Three in a row", "1 / 3"))) + '</div>'
    return desktop(main, aside, "games", label="A game’s page on a computer: the poster left, the facts and Play right (no per-game board until after the beta)")


def dk_compete():
    main = header("Compete", right=btn("Tiers", "sec", 36, "sm")) + '<div class="pgc">' + standing() + tonight(True) + boards() + '</div>'
    aside = sec("Your season") + '<div class="panel"><div class="brow"><span class="bn">Season 1 peak</span><b class="sc">Volt I</b></div><div class="brow"><span class="bn">Rated matches</span><b class="sc">71</b></div><div class="brow"><span class="bn">Ends in</span><b class="sc">12 days</b></div></div>'
    return desktop(main, aside, "tournaments", label="Compete on a computer: the standing, tonight and the boards in one column; the season beside it")


def dk_shop():
    main = header("Shop", right=coins()) + '<div class="pgc dkshop"><div>' + set_card() + '</div><div class="dkton"><span class="cardimg i-card framed"></span><span class="cap ctr">Try-on: your card in the Circuit frame</span></div></div>'
    aside = sec("Themed sets") + '<div class="panel">' + "".join(f'<div class="brow"><span class="setc {c} mini2"></span><span class="bn">{n}</span><span class="cap">{k} items</span></div>' for c, n, k in (("royal", "Royal", 5), ("deep", "Deep sea", 4), ("arc", "Arcade night", 4))) + '</div>'
    return desktop(main, aside, "shop", label="Shop on a computer: the set and its try-on side by side")


def dk_you():
    main = (header("You", right=f'<span class="ib">{GEAR}</span>') + '<div class="pgc dkyou"><div><div class="ycard"><span class="cardimg i-card"></span></div><div class="ctr">' +
            btn("Customise", "quiet", 40) + '</div></div><div>' + sec("Brain profile", '<span class="cap">You and the UK median</span>') +
            f'<div class="panel brain">{brain_bars(11)}</div></div></div>')
    cab = "".join(f'<i class="tro i-{k}"></i>' for k in ("trophy-championship", "trophy-gold", "trophy-silver"))
    badges = "".join(f'<i class="bdg i-b-{k}"></i>' for k in ("founding-player", "first-star", "daily-habit", "friendly", "first-win", "hot-streak"))
    aside = sec("Trophy cabinet") + f'<div class="cab"><div class="shelfrow">{cab}</div></div>' + sec("Badges") + f'<div class="bgrid three">{badges}</div>'
    return desktop(main, aside, "profile", label="You on a computer: the card large beside the brain profile; trophies and badges in the side column")


# ---------------------------------------------------------------- radar (the alternative, drawn for comparison only)
def radar():
    import math
    n = len(BRAIN)
    cx, cy, R = 150, 150, 112
    def pt(i, v):
        a = -math.pi / 2 + 2 * math.pi * i / n
        return cx + R * v / 200 * math.cos(a), cy + R * v / 200 * math.sin(a)
    rings = "".join(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in (pt(i, r) for i in range(n)))}" class="rg"/>' for r in (50, 100, 150, 200))
    spokes = "".join(f'<line x1="{cx}" y1="{cy}" x2="{pt(i, 200)[0]:.1f}" y2="{pt(i, 200)[1]:.1f}" class="rg"/>' for i in range(n))
    you = " ".join(f"{x:.1f},{y:.1f}" for x, y in (pt(i, b[2]) for i, b in enumerate(BRAIN)))
    med = " ".join(f"{x:.1f},{y:.1f}" for x, y in (pt(i, b[3]) for i, b in enumerate(BRAIN)))
    labels = ""
    for i, b in enumerate(BRAIN):
        x, y = pt(i, 232)
        anchor = "middle" if abs(x - cx) < 20 else ("start" if x > cx else "end")
        labels += f'<text x="{x:.1f}" y="{y + 4:.1f}" text-anchor="{anchor}">{b[0].replace(" & Board", "")}</text>'
    return (f'<svg viewBox="-40 -10 380 320" class="radar" role="img" aria-label="The radar alternative">{rings}{spokes}'
            f'<polygon points="{med}" class="rmed"/><polygon points="{you}" class="ryou"/>{labels}</svg>')


# ---------------------------------------------------------------- the plan's tables
PRS = [
    ("10.1", "Home: today’s three", "Replaces the two Daily cards with three equal cards (Daily Puzzle, Daily Arcade, Featured: the game of the day), each with a cyan tick when done today; the streak flame on the section line (lit once today counts, outlined while the streak is alive but today isn’t played).",
     "src/components/home/TodayThree.tsx, src/lib/home/todayThree.ts, src/lib/practice/featuredToday.functions.ts, src/lib/data/practice.server.ts (one read: a counted play of a game today, UK day), src/lib/playCards.ts (the row’s reserve), src/routes/index.tsx, home CSS",
     "home-today-check (new, happy-dom: ticks, flame states, fixed order, reserve); play-tab-shift-check; server-functions-check and server-input-check entries for the new read; theme-check and no-wrap-check through scripts/screens/home-s10.ts", "Yes (server read; page screens)"),
    ("10.2", "Home: the adaptive hero", "PlayerBanner gains a priority order, one height and one gold button: a room you’re in that’s playing, a challenge waiting for you, a live event you’ve entered (only where tournaments are open), ranked play (placed or placement), a new player’s first game, else pick up where you left off.",
     "src/components/home/PlayerBanner.tsx, src/lib/home/heroPriority.ts (pure), src/lib/playCards.ts (`hero` record carries the state), Home CSS",
     "home-hero-check (new, pure + happy-dom: the priority table, each state’s one gold button, no state jumps height); play-tab-shift-check; screens", "Yes (page screens, shift check)"),
    ("10.3", "Games: mood shelves and Game of the week", "Eight curated moods holding every active game once, two personal shelves (Close to a star; Not tried yet) and Game of the week as the hero (one game a UK week, the same for everyone; the day’s Featured skips it). Shelves · All stays.",
     "src/lib/games/moods.ts (data), src/lib/games/gameOfTheWeek.ts, src/lib/duel/gameOfTheDay.ts (skip rule), src/components/games/GamesCatalogue.tsx",
     "games-moods-check (new, pure: every active game in exactly one mood, none retired, the week pick is deterministic and never the day’s); transitions-check (the tile still flies to its page); practice-switch-check unchanged; screens", "Yes (page screens, transitions)"),
    ("10.4", "Compete: standing, tonight, boards", "The standing panel (emblem, tier, rating, bar, the week’s change, Find a match; placement pips; a calm panel where ranked play isn’t open), the tonight strip from whatever is on (tournaments only where open; the Daily’s close, public games, the weekly reset, the season’s end otherwise), then stage 7’s boards as they are.",
     "src/routes/tournaments.tsx, src/components/compete/StandingPanel.tsx, TonightStrip.tsx, src/lib/compete/tonight.ts (pure, one adapter a source), Compete CSS",
     "compete-tonight-check (new, pure: items with and without tournaments, UK times, order, empty strip hidden and reserved); leaderboards-ui-check and leaderboards-around-ui-check unchanged; screens", "Yes (page screens)"),
    ("10.5", "You: card, cabinet, badges, stars", "The full card at the page’s width (343 px on a 375 phone), Customise under it, the trophy cabinet as a lit shelf, badges earned first, and stars by game (object tiles, three stars and the crown) per family.",
     "src/routes/profile.tsx, src/components/you/YouCard.tsx, TrophyShelf.tsx, BadgeGrid.tsx, StarsByGame.tsx",
     "you-page-check (new, happy-dom: one card, guests unchanged, the cabinet only with real trophies, stars from the server’s progress); player-card-check and identity-screens-check unchanged; screens", "Yes (page screens)"),
    ("10.6", "You: the brain profile", "Compare bars for the 11 families: your score (the mean of your best Normal scores over the family’s games you’ve played, 2 at least) beside a fine tick for the UK median, from an hourly snapshot; ratings shown where ranked play is open.",
     "supabase/migrations/2026120xxxxxxx_brain_profile.sql (snapshot table and refresh, service role only, pg_cron and the Worker cron), src/lib/data/brainProfile.server.ts, src/lib/you/brainProfile.functions.ts, src/components/you/BrainProfile.tsx, vite.config.ts (cron task)",
     "brain-profile-check (new, PostgreSQL shard e: the measure, the 2-game rule, retired games out, medians only from 20+ players, no account ids out); migrations-check; server-input-check; screens", "Yes (migration, server)"),
    ("10.7", "Home: the rival line", "One line from real results, accounts only: a challenge someone beat, a friend ahead of you on today’s Daily, or your record with the player you’ve met most in 14 days. Under the list rules (never an under-18 outside friends, never a blocked player); public ids only.",
     "supabase/migrations/2026120xxxxxxx_rival_candidates.sql (read-only, service role), src/lib/data/rivals.server.ts, src/lib/home/rival.functions.ts, src/components/home/RivalLine.tsx, src/lib/playCards.ts",
     "rival-line-check (new, PostgreSQL shard e: priority, privacy, blocks, guests none, public ids only, a deleted account never named); server-functions-check flow; play-tab-shift-check; screens", "Yes (migration, server, privacy)"),
    ("10.8", "Shop: try-on and themed sets", "Every item opens a try-on sheet: on your own card (stage 6’s FullCard wearing it) or on the podium (stage 8’s podium still with your card on top). Themed sets group the kept items; every set and bundle lists each item with its picture and price before any buy button. No random boxes.",
     "src/components/shop/TryOn.tsx, ShopFront.tsx, src/lib/shop/sets.ts (data over kept items), LookPreview reuse",
     "shop-tryon-check (new, happy-dom: every buy button sits under a full contents list, the preview uses the player’s own card); shop-check (an added section: no purchasable thing without contents); cosmetics-screens-check unchanged; screens", "Yes (page screens)"),
    ("10.9", "Games: the game page as a poster", "The poster: big art (stage 12’s render), name over the fade, motif chip, best, stars, four difficulty pips with their star or crown, one gold Play; How to play and Challenges small. The UK top 3 slot is left out until per-game boards (after the beta).",
     "src/components/games/GamePage.tsx, gamePage CSS, src/lib/gameFrame/motif.ts (reads stage 12’s MOTIFS), src/components/transitions/sharedElement.ts (the poster is the flight’s end)",
     "game-page-poster-check (new, happy-dom: one gold button, the pips as a radio group, ellipsis rules at 320 px); transitions-check; screens", "Yes (page screens, transitions)"),
    ("10.10", "Docs", "CLAUDE.md’s stage 10 entry and DESIGN.md section 8’s tab-page patterns (hero, today row, shelves, poster, standing, strip, try-on).", "CLAUDE.md, DESIGN.md", "none", "No (docs only)"),
]

DEPS = [
    ("Stage 3 (live channels, Follow)", "Watching a live event from the tonight strip, and “Nova is live” on Home, wait for stage 3’s Follow. Neither is in stage 10."),
    ("Stage 4 (reveal sequence, #556 open)", "Stage 10 touches no reveal file. Stars use the same 175 line as the meter’s ★. StageBackdrop is not used on tab pages (the stripes stay the tab pages’ texture)."),
    ("Stage 7 (leaderboards)", "Compete hosts stage 7’s boards unchanged (PR 1 is on main). PR 3’s sealed placement emblem drops into the standing panel when it lands; placement pips until then. PR 5’s per-game boards fill the poster’s UK top 3 after the beta. PR 6’s King of the Hill and Game of the week must not show two weekly badges on one tile (question 9). Stage 10 never edits src/components/leaderboards."),
    ("Stage 8 (show kit, podium)", "The Shop’s podium try-on is a still of stage 8’s podium (PR 3). Before PR 3, a still built from the show kit’s CardSlot and medals. Tier words come from src/lib/words/tiers.ts only."),
    ("Stage 9 (tournaments pages)", "One tonight strip: stage 10 builds it with a tournament slot; stage 9’s PR 7 fills that slot and adds the week guide. Stage 9’s posters open from the strip."),
    ("Stage 12 (game tiles)", "Posters, motifs and object tiles need stage 12’s renders. Until a game is redrawn, its frame shows today’s tile art (marked “old art” in these mock-ups). PR 10.9 waits for stage 12’s first batch."),
    ("Stage 6 (player card, on main)", "FullCard, MiniPlayerCard and PlayerDisc are used as they are; the You card and the try-on wear them."),
    ("Stage 11 (tile flight, on main)", "The tile’s flight must land on the poster’s art (transitions-check)."),
]

QUESTIONS = [
    ("Home’s Featured card: the game of the day, or something else?", "The game of the day (already worked out on the phone from the UK date), never the same game as Game of the week."),
    ("What keeps the streak flame lit: one Daily (today’s rule) or all three cards?", "Today’s rule: one Daily a day. The three ticks are separate, so missing the Featured game never breaks a streak."),
    ("Who can appear in the rival line?", "Friends, and accounts you finished a room or rated match with in the last 14 days, under the list rules: never an under-18 who isn’t your friend, never a blocked player, never a guest. Guests see no rival line."),
    ("Which rival line wins when there are several?", "A challenge result about you first, then a friend ahead of you on today’s Daily, then your record with the player you’ve met most in 14 days. One line, never two."),
    ("The adaptive hero’s order: is it right?", "Room playing, challenge waiting, live event entered, ranked play, a new player’s first game, pick up where you left off. Most beta players will see the last one, because ranked play is for testers."),
    ("The eight moods and their names (in the gallery’s table).", "Keep the eight, each game in exactly one; you rename freely in one data file."),
    ("May a game appear on more than one shelf?", "Only on the two personal shelves (Close to a star, Not tried yet), which sit above the moods. Every mood holds each game once."),
    ("Difficulty pips: the four levels, or a rating of how hard the game is?", "The four levels (Easy, Normal, Hard, Expert), tapped to choose, each pip carrying its star or crown. Each level’s lever picture moves into How to play."),
    ("Game of the week and stage 7’s King of the Hill both feature a game for a week. Merge them?", "Keep them apart until King of the Hill ships; then Game of the week becomes the hill’s game, so a tile never carries two weekly marks."),
    ("The poster’s UK top 3: leave it out with no gap, or keep an empty space?", "Leave it out with no gap. The stats row closes up and the slot returns with per-game boards after the beta."),
    ("Build the poster before stage 12 has drawn every game?", "No: PR 10.9 waits for stage 12’s first batch. Games not yet redrawn show today’s tile on their family colour at its own size, never stretched."),
    ("Compete’s top panel for players ranked play isn’t open to (everyone but testers today).", "A calm panel: your best Daily place this week and one gold “Play today’s Daily”. No emblem until ranked play opens."),
    ("What goes in the tonight strip without tournaments?", "Anything in the next 12 hours or a dated end: the Daily’s close (ticked if done), scheduled public games, the weekly reset, the season’s end. Hidden when empty, reserved so it never pops in."),
    ("Who owns the tonight strip, stage 10 or stage 9?", "Stage 10 builds it with a tournament slot; stage 9’s PR 7 fills that slot and adds the week guide."),
    ("The Shop’s podium try-on before stage 8’s PR 3 lands.", "Ship the card try-on first; the podium tab shows a still from stage 8’s podium once PR 3 is on main."),
    ("Themed sets: sold whole, item by item, or both?", "Both: each item at its own price on its day, and the whole set at the bundle price only in its bundle week (today’s rule). Every item shown first, always."),
    ("Brain profile: compare bars or a radar?", "Compare bars. They read in one glance on a 375 phone, stay exact with 11 families, sort by strength, need no colour to tell you from the median, and work for screen readers as a list. A radar’s area exaggerates differences, and its labels crowd at 375 px."),
    ("What do the bars compare against?", "The UK median of players who’ve played that family in the last 30 days, from an hourly snapshot, shown only when 20 or more have. No friend comparison in the beta."),
    ("The brain profile’s measure for players without ranked play.", "The mean of your best Normal scores across the family’s games you’ve played, 2 games at least; ranked players also see the family rating as a figure."),
    ("Stars by game: every game, or only families you’ve started?", "Families you’ve started, one at a time on a chip row, each game an object tile with three stars and the crown."),
]


# ---------------------------------------------------------------- page CSS
CSS = r"""
/* VOICE  a design review for Joe: calm, exact, premium
   IDEA   a print designer's proof sheet: each tab page laid out at true pixel size, dark and light, with marks in the margin
   PICTURE the phone and computer mock-ups themselves, drawn with Joulz's tokens and its real art
   COLOUR Joulz navy-black #06080F, champagne gold for act/you/first, cyan for live; light pages #F3F4F8
   TYPE   Archivo only: wide and heavy for titles, names and scores
   LAYOUT title band, then one band per page (phones in a row, notes, the computer view), then the plan */
:root{color-scheme:dark;--bg:#06080F;--raised:#0B0F1C;--s1:#0F1424;--s2:#1E2640;--s3:#26376B;--line:#1E2640;--t1:#EEF2FF;--t2:#B5C6DD;--t3:#8F9BBF;--gold:#E2C07A;--gink:#E2C07A;--ledge:#A8843E;--cyan:#22E4FF;--cpanel:#112A3A;--red:#FF3B5C;--edge:#070709;--l2:#03050A;--metal:linear-gradient(165deg,#FBEDC4 0%,#E6C67E 34%,#D2AC5E 68%,#EED79C 100%);--easy:#2FD27A;--normal:#4C8DFF;--hard:#FF9A3D;--expert:#FF4D61;--p1:#E2C07A;--p2:#D3DCEF;--p3:#E2AB76}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--t1);font:16px/1.55 Archivo,system-ui,sans-serif;overflow-x:clip}
.band{padding-block:clamp(28px,4vw,56px);padding-left:max(4vw,16px,env(safe-area-inset-left,0px));padding-right:max(4vw,16px,env(safe-area-inset-right,0px))}
.wrap{max-width:1640px;margin:0 auto}
h1{font-size:clamp(34px,5vw,52px);line-height:1.05;font-weight:800;font-stretch:115%;margin:0 0 12px;text-wrap:balance}
h2{font-size:30px;line-height:1.1;font-weight:800;font-stretch:115%;margin:0 0 8px}
h3{font-size:19px;line-height:1.3;font-weight:800;margin:0 0 6px}
p{margin:0 0 12px;color:var(--t2);max-width:72ch}
.lede{font-size:18px}
.meta{color:var(--t3);font-size:14px}
.top{background:var(--raised);border-bottom:1px solid var(--line);margin-top:calc(-1*env(safe-area-inset-top,0px));padding-top:calc(env(safe-area-inset-top,0px) + 40px)}
.topgrid{display:grid;gap:28px;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:start}
.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;background:var(--line);border-radius:16px;overflow:hidden}
.facts div{background:var(--s1);padding:14px 16px}.facts b{display:block;font-size:30px;font-stretch:120%;font-weight:800;font-variant-numeric:tabular-nums}.facts span{font-size:13px;color:var(--t3)}
nav.toc{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
nav.toc a{color:var(--t1);text-decoration:none;background:var(--s2);border-radius:999px;padding:9px 14px;font-size:14px;font-weight:700}
nav.toc a:hover{background:var(--s3)}nav.toc a:focus-visible{outline:3px solid var(--cyan);outline-offset:3px}
section{border-top:1px solid var(--line)}
.rowph{display:flex;flex-wrap:wrap;gap:28px 24px;margin-top:22px;align-items:flex-start}
.notes{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:22px}
.note{background:var(--s1);border-radius:16px;padding:14px 16px}.note h3{font-size:16px}.note p{font-size:14px;margin:0}
.note ul{margin:0;padding-left:18px;color:var(--t2);font-size:14px}
figure{margin:0}figcaption{color:var(--t3);font-size:13px;font-weight:600;margin-top:10px;max-width:390px}
.scroll{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:14px}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--t3);font-weight:600;font-size:13px}td{color:var(--t2)}td b{color:var(--t1)}
.q{display:grid;grid-template-columns:36px minmax(0,1fr);gap:12px;padding:14px 0;border-bottom:1px solid var(--line)}
.q .n{font-weight:800;font-stretch:120%;color:var(--t3)}.q b{color:var(--t1)}
.q .rec{color:var(--t2);font-size:15px;margin-top:4px}.q .rec::before{content:"Recommend: ";color:var(--cyan);font-weight:700}
.yes{color:var(--gold);font-weight:800}.no{color:var(--t3)}
.cmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;margin-top:18px}
.cmp .panel{padding:16px}
.radar{width:100%;max-width:360px;display:block;margin:auto}
.radar .rg{fill:none;stroke:#2A3352;stroke-width:1}.radar .ryou{fill:rgba(226,192,122,.22);stroke:var(--gold);stroke-width:2}
.radar .rmed{fill:none;stroke:var(--t3);stroke-width:1.5;stroke-dasharray:4 3}.radar text{fill:var(--t2);font-size:11px;font-weight:600}
.pick{outline:2px solid var(--gold);outline-offset:4px;border-radius:16px}
.tag{display:inline-block;font-size:12px;font-weight:800;color:var(--bg);background:var(--gold);border-radius:999px;padding:2px 9px;margin-left:8px;vertical-align:2px}
@media(max-width:900px){.topgrid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){table{font-size:13px}th,td{padding:8px 6px}.ph{zoom:.86}}

/* ---------- the app inside each frame (Joulz tokens) */
.ph{position:relative;overflow:hidden;border-radius:36px;background:var(--a-bg);color:var(--a-t1);box-shadow:0 0 0 7px #11162A,0 0 0 8px #2A3352;font-size:15px;line-height:1.35;flex:none;display:flex;flex-direction:column}
.ph[style*="375px"]{border-radius:20px}
.ph,.dk{--a-bg:#06080F;--a-raised:#0B0F1C;--a-s1:#0F1424;--a-s2:#1E2640;--a-s3:#26376B;--a-line:#1E2640;--a-t1:#EEF2FF;--a-t2:#B5C6DD;--a-t3:#8F9BBF;--a-gink:#E2C07A;--a-cyan:#22E4FF;--a-cpanel:#112A3A;--a-red:#FF3B5C;--a-l2:#03050A;--a-stripe:rgba(255,255,255,.025)}
.light{--a-bg:#F3F4F8;--a-raised:#FFFFFF;--a-s1:#FFFFFF;--a-s2:#E4E7F0;--a-s3:#D6DBE8;--a-line:#DCE0EA;--a-t1:#0B1020;--a-t2:#39425F;--a-t3:#59617F;--a-gink:#7A5C1C;--a-cyan:#006A7A;--a-cpanel:#DDF1F4;--a-red:#B81C33;--a-l2:#BFC6D6;--a-stripe:rgba(11,16,32,.035);--easy:#0B7A3E;--normal:#1F56C9;--hard:#A9500A;--expert:#B81C33;--p1:#7A5C1C;--p2:#4A5470;--p3:#8A4F1C}
.light.ph{box-shadow:0 0 0 7px #C9CEDB,0 0 0 8px #A9B0C2}
.sbar{height:var(--top);flex:none;display:flex;align-items:flex-end;padding:0 26px 4px;font-size:12px;font-weight:700;color:var(--a-t1)}
.pgv{flex:1;overflow:hidden;position:relative;background:linear-gradient(180deg,var(--a-stripe),transparent 180px),repeating-linear-gradient(135deg,var(--a-stripe) 0 1px,transparent 1px 9px) top/100% 150px no-repeat}
.pgin{position:absolute;inset:0 0 auto 0}
.homeind{position:absolute;left:50%;bottom:8px;width:134px;height:5px;border-radius:3px;background:var(--a-t1);opacity:.85;transform:translateX(-50%)}
.ph[style*="375px"] .homeind{display:none}
.tb{flex:none;display:grid;grid-template-columns:repeat(5,1fr);background:var(--a-raised);border-top:1px solid var(--a-line);padding:6px 2px calc(var(--bot) + 4px)}
.tab{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:12px;font-weight:600;color:var(--a-t3)}
.tab i{display:block;width:30px;height:30px;background-position:center;background-size:contain;background-repeat:no-repeat;filter:grayscale(.85) brightness(.85);opacity:.8}
.tab.on{color:var(--a-gink);font-weight:800}.tab.on i{filter:none;opacity:1}
.hdr{display:flex;align-items:center;gap:10px;padding:8px 20px 6px;height:52px}
.ht{font-weight:800;font-stretch:115%;font-size:24px;line-height:30px}
.hn{font-weight:800;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hr{margin-left:auto;display:flex;gap:8px;align-items:center}
.disc{display:inline-block;border-radius:50%;background:center/cover;flex:none;box-shadow:0 0 0 1px var(--a-line)}
.pill{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 11px;border-radius:999px;background:var(--a-s1);border:1px solid var(--a-line);font-size:14px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.pill.flame{color:var(--a-gink)}.pill.flame svg{width:17px;height:17px}.pill.flame b{color:var(--a-t1)}
.pill.dim svg{opacity:.45}
.coin{width:16px;height:16px;border-radius:50%;background:var(--metal);box-shadow:inset 0 0 0 1.5px #A8843E;flex:none;display:inline-block;vertical-align:-3px}
.ib{width:40px;height:40px;display:inline-flex;align-items:center;justify-content:center;color:var(--a-t2)}.ib svg{width:22px;height:22px}
.pgc{padding:4px 20px 24px;display:flex;flex-direction:column;gap:14px}
.cut{clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px)}
.b{display:inline-flex;align-items:center;justify-content:center;padding:0 18px;font-weight:700;font-size:17px;white-space:nowrap;flex:none}
.b.gold{background:var(--gold);color:#06080F;box-shadow:0 4px 0 var(--ledge);clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px);margin-bottom:4px}
.b.gold.sm{clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);font-size:15px}
.b.sec{background:var(--a-s2);color:var(--a-t1);border-radius:12px;box-shadow:0 4px 0 var(--a-l2);margin-bottom:4px;font-size:15px}
.b.sec.sm{font-size:14px;padding:0 12px}
.b.quiet{color:var(--a-t2);font-size:15px}
.b.blk{width:100%}
.kick{font-size:13px;font-weight:700;color:var(--a-t3);line-height:18px}
.kick.tier{color:var(--a-gink);font-weight:800;font-size:15px}
.cap{font-size:13px;color:var(--a-t3);font-weight:600;line-height:18px}
.ctr{text-align:center;display:block}
.link{font-size:14px;font-weight:700;color:var(--a-t2)}
.sh{display:flex;align-items:center;gap:8px;margin-top:4px}.sh h4{margin:0;font-size:20px;line-height:26px;font-weight:800}.sr{margin-left:auto;display:flex;align-items:center;gap:6px}
.sh .pill{height:28px}
.panel{background:var(--a-s1);border-radius:16px;padding:10px 14px}
.light .panel,.light .hero.plain,.light .std,.light .t3,.light .rival,.light .set,.light .item{box-shadow:0 0 0 1px var(--a-line)}
.art{display:block;position:absolute;inset:0;background:center/cover no-repeat}
/* the hero */
.hero{position:relative;height:208px;background:var(--a-s1);overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;padding:16px}
.hero.plain{justify-content:flex-start;gap:4px}
.hart{position:absolute;right:0;top:0;bottom:0;width:62%;background:center/cover}
.hfade{position:absolute;inset:0;background:linear-gradient(90deg,var(--a-s1) 38%,transparent 78%)}
.light .hfade{background:linear-gradient(90deg,#0F1424 38%,transparent 78%)}
.light .hero:not(.plain){background:#0F1424;color:#EEF2FF}.light .hero:not(.plain) .kick,.light .hero:not(.plain) .hsub{color:#B5C6DD}
.hcopy{position:relative;display:flex;flex-direction:column;gap:2px;max-width:62%}
.hname{font-weight:800;font-stretch:115%;font-size:28px;line-height:32px}.hname.s{font-size:22px;line-height:28px;font-stretch:105%}
.hsub{font-size:15px;color:var(--a-t2);font-weight:600}.hsub .w{color:var(--a-t1)}
.hact{position:relative;margin-top:auto;padding-top:12px}.hero:not(.plain) .hact{margin-top:12px}
.hact .b.gold{min-width:150px}
.hrow{display:flex;justify-content:space-between;align-items:flex-start}
.hscore{display:block;font-weight:800;font-stretch:120%;font-size:44px;line-height:48px;font-variant-numeric:tabular-nums}.hscore.big{font-size:48px;line-height:52px}
.emb{width:64px;height:75px;background:center/contain no-repeat;flex:none}.emb.lg{width:76px;height:89px}
.bar{height:6px;border-radius:3px;background:var(--a-s2);overflow:hidden;margin-top:8px}.bar i{display:block;height:100%;background:var(--gold);border-radius:3px}
.hmeta{display:flex;justify-content:space-between;font-size:14px;color:var(--a-t2);font-weight:600;margin-top:6px}.up{color:var(--a-cyan);font-weight:700}
.lt{display:inline-block;background:var(--a-red);color:#06080F;font-weight:800;font-size:11px;text-transform:uppercase;letter-spacing:.04em;padding:2px 7px;margin-right:6px;clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)}
.light .lt{color:#fff}
.pips{display:flex;gap:6px;margin:6px 0 2px}.hero .pips i{width:30px;height:8px;border-radius:4px;background:var(--a-s2)}.hero .pips i.on{background:var(--gold)}
/* the rival line */
.rival{display:flex;align-items:center;gap:10px;background:var(--a-s1);border-radius:12px;padding:0 10px 0 12px;height:52px;margin-top:-4px}
.rt{flex:1;font-size:15px;color:var(--a-t2);font-weight:600;line-height:19px}.rt b{color:var(--a-t1)}
.chev{color:var(--a-t3);display:flex}.chev svg{width:18px;height:18px}
/* today's three */
.tthree{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.t3{position:relative;background:var(--a-s1);border-radius:16px;padding:6px 6px 10px;display:flex;flex-direction:column;gap:2px}
.t3a{position:relative;height:66px;border-radius:10px;overflow:hidden;margin-bottom:6px;background:#0F1424}
.t3i{position:absolute;inset:0;background:center/contain no-repeat}.ft .t3i{background-size:cover}
.t3 b{font-size:15px;line-height:19px;font-weight:700;font-stretch:90%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.t3s{font-size:13px;color:var(--a-t3);font-weight:600;font-variant-numeric:tabular-nums}
.tick{position:absolute;top:4px;right:4px;z-index:2;width:24px;height:24px;border-radius:50%;background:var(--a-cyan);color:#06080F;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px var(--a-s1)}
.light .tick{color:#fff}.tick svg{width:15px;height:15px}
.pf{display:flex;align-items:center;gap:8px}.pf>div{flex:1;display:flex;flex-direction:column}.pf b{font-size:17px}
.row4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.row4 .obj{width:100%!important;height:auto!important;aspect-ratio:1}
.row6{display:flex;gap:10px;flex-wrap:wrap}
.obj{position:relative;display:inline-block;border-radius:12px;overflow:hidden;flex:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
.obj .art{transform:scale(1.3)}
/* the v5 tile frame */
.gt{position:relative;flex:none;border-radius:16px;overflow:hidden;background:#0F1424;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 0 0 1px rgba(255,255,255,.08),0 6px 14px rgba(0,0,0,.35)}
.gt .art{background-size:cover}
.gt.old .art{background-size:86%;background-color:color-mix(in srgb,var(--c) 26%,#0F1424)}
.gt .fade{position:absolute;inset:auto 0 0 0;height:52%;background:linear-gradient(180deg,transparent,rgba(6,8,15,.88))}
.mo{position:absolute;top:8px;right:8px;width:26px;height:26px;border-radius:8px;background:rgba(6,8,15,.72);box-shadow:inset 0 0 0 1.5px var(--c);display:flex;align-items:center;justify-content:center;color:#EEF2FF}
.mo svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.mo.big{width:34px;height:34px;top:12px;right:12px;border-radius:10px}.mo.big svg{width:19px;height:19px}
.tn{position:absolute;left:8.5%;right:8.5%;bottom:9px;color:#EEF2FF;font-weight:800;font-stretch:125%;font-size:15px;line-height:17px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tst{position:absolute;left:8.5%;bottom:28px;display:flex;gap:1px}
.tst i,.st i,.pst i,.one i{display:inline-flex;width:13px;height:13px;color:rgba(238,242,255,.35)}.tst i svg,.st i svg,.pst i svg,.one i svg{width:100%;height:100%;fill:currentColor}
.tst i.on,.st i.on{color:var(--gold)}
.tnote{position:absolute;left:8px;top:9px;font-size:10px;font-weight:700;color:#EEF2FF;background:rgba(6,8,15,.7);padding:1px 6px;border-radius:6px}
.gt.old::after{content:"old art";position:absolute;left:8px;top:8px;font-size:10px;font-weight:700;color:#B5C6DD;background:rgba(6,8,15,.72);padding:1px 6px;border-radius:6px}
.shelf{display:flex;gap:10px;overflow:hidden;margin-right:-20px}
.shsub{margin:-12px 0 0;font-size:13px;color:var(--a-t3);font-weight:600}
.seg{display:flex;background:var(--a-s1);border-radius:12px;padding:3px;gap:3px;box-shadow:inset 0 2px 3px rgba(0,0,0,.25)}
.light .seg{background:var(--a-s2)}
.seg span{flex:1;text-align:center;height:38px;line-height:38px;border-radius:9px;font-size:15px;font-weight:700;color:var(--a-t3);white-space:nowrap}
.seg span.on{background:var(--a-s3);color:var(--a-t1)}.light .seg span.on{background:#fff;box-shadow:0 1px 2px rgba(11,16,32,.15)}
.seg.sm span{height:34px;line-height:34px;font-size:14px}
.one{display:inline-flex}.one i{color:var(--gold)!important}
/* Game of the week */
.gow{position:relative;height:196px;background:#0F1424;overflow:hidden;color:#EEF2FF}
.gart{position:absolute;inset:0;background:center 30%/cover}
.gfade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,8,15,0) 30%,rgba(6,8,15,.92) 88%)}
.gcopy{position:absolute;left:16px;bottom:14px;display:flex;flex-direction:column}
.gcopy .kick{color:#E2C07A}.gname{font-weight:800;font-stretch:125%;font-size:26px;line-height:30px;text-transform:uppercase}
.gsub{font-size:14px;color:#B5C6DD;font-weight:600;display:flex;gap:6px;align-items:center}
.gact{position:absolute;right:14px;bottom:12px}
/* the game page poster */
.gp{display:flex;flex-direction:column}
.poster{position:relative;height:300px;background:#0F1424;overflow:hidden;color:#EEF2FF;margin-top:calc(-1 * 0px)}
.part{position:absolute;inset:0;background:center/cover}
.pfade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,8,15,.55) 0,transparent 22%,transparent 50%,rgba(6,8,15,.95) 100%)}
.pbar{position:absolute;left:8px;right:56px;top:4px;display:flex;justify-content:space-between}.pbar .ib{color:#EEF2FF}
.poster .mo.big{top:56px}
.pcopy{position:absolute;left:20px;right:20px;bottom:14px}
.fam{display:flex;align-items:center;gap:7px;font-size:14px;font-weight:700;color:#B5C6DD}
.dia{display:inline-block;width:8px;height:8px;transform:rotate(45deg);background:var(--c);flex:none}
.pname{display:block;font-weight:800;font-stretch:125%;font-size:38px;line-height:42px;text-transform:uppercase}
.goal{margin:6px 0 0;font-size:16px;color:var(--a-t2);line-height:22px}
.pstats{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--a-line);border-radius:16px;overflow:hidden}
.pstats>div{background:var(--a-s1);padding:10px 14px;display:flex;flex-direction:column}
.sc{font-weight:800;font-stretch:120%;font-variant-numeric:tabular-nums;font-size:22px;line-height:28px}
.pst{display:flex;gap:3px;margin:5px 0 3px}.pst i{width:20px;height:20px;color:var(--a-s3)}.light .pst i{color:var(--a-s3)}.pst i.on{color:var(--gold)}.pst i.cr.on{color:var(--expert)}
.pips{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.pip{display:flex;flex-direction:column;align-items:center;gap:3px;background:var(--a-s1);border-radius:12px;padding:8px 2px 6px;font-size:13px;font-weight:700;color:var(--a-t3)}
.pip i{width:28px;height:6px;border-radius:3px;background:var(--a-s2)}
.pip.lv0 i{background:var(--easy)}.pip.lv1 i{background:var(--normal)}.pip.lv2 i{background:var(--hard)}.pip.lv3 i{background:var(--expert)}
.pip:not(.on) i{opacity:.35}.pip.on{background:var(--a-s3);color:var(--a-t1);box-shadow:inset 0 0 0 1.5px var(--hard)}
.light .pip.on{background:#fff}
.pip em{height:16px;display:flex}.pip em svg{width:16px;height:16px;fill:var(--gold)}
.lvl{margin:-6px 0 0;font-size:14px;color:var(--a-t2);font-weight:600}
.two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.two .b{width:100%}
/* Compete */
.std{background:var(--a-s1);padding:16px;display:flex;flex-direction:column;position:relative}
.tnight{display:flex;gap:8px;overflow:hidden;margin-right:-20px}
.tn-c{flex:none;width:148px;background:var(--a-s1);border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:1px}
.tn-c.live{box-shadow:inset 0 0 0 1.5px var(--a-cyan)}
.tn-c b{font-size:15px;line-height:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.when{font-weight:800;font-stretch:120%;font-size:18px!important;line-height:22px!important;font-variant-numeric:tabular-nums;color:var(--a-t1)}
.tn-c .lt{align-self:flex-start;margin:2px 0 3px}
.ok{display:inline-flex;align-items:center;gap:3px;color:var(--a-cyan);font-weight:700}.ok svg{width:14px;height:14px}
.bd{padding:4px 10px}
.brow{display:flex;align-items:center;gap:10px;height:46px;border-bottom:1px solid var(--a-line)}
.brow:last-child{border-bottom:0}
.pl{width:26px;text-align:center;font-weight:800;font-variant-numeric:tabular-nums;color:var(--a-t2)}.pl.p1{color:var(--p1)}.pl.p2{color:var(--p2)}.pl.p3{color:var(--p3)}
.bn{flex:1;font-weight:700;color:var(--a-t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px}
.brow .sc{font-size:17px}
.brow.me{box-shadow:inset 0 0 0 1.5px var(--gold);border-radius:12px;padding:0 6px;margin:0 -6px;border-bottom:0}.brow.me .bn{color:var(--a-t1)}
.gap{font-size:13px;color:var(--a-t3);font-weight:600;text-align:center;padding:6px 0;border-bottom:1px solid var(--a-line)}
/* Shop */
.set{background:var(--a-s1);padding:14px 16px;display:flex;flex-direction:column;gap:2px}
.shead{display:flex;flex-direction:column;margin-bottom:6px}
.si{display:flex;align-items:center;gap:10px;height:44px;border-top:1px solid var(--a-line)}
.sw{width:34px;height:34px;border-radius:9px;flex:none;background:#0F1424;position:relative;overflow:hidden}
.sw.art{background:linear-gradient(140deg,#1B2C6B,#0B1030 60%),#0F1424}.sw.art::after{content:"";position:absolute;inset:6px;border:2px solid #22E4FF;border-radius:4px;opacity:.75}
.sw.frame{background:#0F1424;box-shadow:inset 0 0 0 4px #22E4FF}
.sw.name{background:#0F1424}.sw.name::after{content:"Aa";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:800;color:#7FF3FF}
.sw.fin{background:radial-gradient(circle at 40% 35%,#9FF6FF,#1D6E8C 60%,#0B1030)}
.sn{flex:1;font-size:15px;font-weight:700;color:var(--a-t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pr{display:inline-flex;align-items:center;gap:5px;font-weight:800;font-variant-numeric:tabular-nums;font-size:15px}.pr.big{font-size:20px;font-stretch:115%}
.sfoot{display:flex;align-items:flex-end;justify-content:space-between;border-top:1px solid var(--a-line);padding-top:10px}.sfoot>span{display:flex;flex-direction:column}
.sets{display:flex;gap:8px;overflow:hidden;margin-right:-20px}
.setc{flex:none;width:132px;height:72px;border-radius:14px;display:flex;align-items:flex-end;padding:8px 10px;font-weight:800;color:#EEF2FF;font-size:15px}
.setc.royal{background:linear-gradient(150deg,#3A2A5C,#140F24)}.setc.deep{background:linear-gradient(150deg,#0F4058,#071A26)}.setc.arc{background:linear-gradient(150deg,#4A1530,#1A0812)}
.setc.mini2{width:34px;height:34px;padding:0}
.items{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.item{background:var(--a-s1);border-radius:14px;padding:8px;display:flex;flex-direction:column;gap:3px}.item b{font-size:13px;line-height:16px;font-weight:700;min-height:32px}
.iprev{height:74px;border-radius:10px;background:#0F1424;position:relative;overflow:hidden}
.iprev.back{background:repeating-linear-gradient(45deg,#3A2A5C 0 6px,#2A1E44 6px 12px)}.iprev.back::after{content:"";position:absolute;inset:8px;border:1.5px solid #E2C07A;border-radius:6px}
.iprev.storm{box-shadow:inset 0 0 0 5px #9AA6C6}.iprev.ember::after{content:"Valkyrie";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:800;color:#FF9A5C}
.sheet{position:absolute;inset:auto 0 0 0;top:calc(var(--top) + 26px);background:var(--a-raised);border-radius:20px 20px 0 0;padding:8px 20px calc(var(--bot) + 14px);display:flex;flex-direction:column;gap:12px;box-shadow:0 -8px 30px rgba(0,0,0,.5);z-index:5}
.scrim{position:absolute;inset:0;background:rgba(3,5,10,.6);z-index:4}
.grab{width:40px;height:5px;border-radius:3px;background:var(--a-s3);align-self:center}
.shd{display:flex;flex-direction:column}.shd b{font-size:20px;font-weight:800}
.ton{flex:1;display:flex;justify-content:center;min-height:0}
.cardimg{display:block;background:center/cover;border-radius:13px;aspect-ratio:688/1030;height:100%;max-width:100%}
.cardimg.framed{box-shadow:0 0 0 5px #22E4FF,0 0 0 7px #0B6F8A}
.sfoot2{display:flex;flex-direction:column;gap:4px}
.podium{flex:1;display:grid;grid-template-columns:1fr 1.15fr 1fr;align-items:end;gap:8px;min-height:0}
.ps{display:flex;flex-direction:column;align-items:center;gap:6px}
.ps .mini{display:block;width:100%;aspect-ratio:688/1030;background-position:center;background-size:cover;border-radius:8px}
.ps .mini.framed{box-shadow:0 0 0 3px #22E4FF}
.med{width:34px;height:42px;background:center/contain no-repeat}
.blk{width:100%;display:flex;align-items:flex-start;justify-content:center;padding-top:6px;font-weight:800;font-stretch:120%;font-size:22px;color:#06080F;background:var(--metal);clip-path:polygon(10px 0,100% 0,100% 100%,0 100%,0 10px)}
.p1 .blk{height:70px}.p2 .blk{height:48px;background:linear-gradient(165deg,#F2F5FB,#C9D3EA 50%,#9AA6C6)}.p3 .blk{height:34px;background:linear-gradient(165deg,#F3D2AE,#D9A066 50%,#9A5E30)}
/* You */
.ycard{display:flex;justify-content:center}.ycard .cardimg{width:100%;height:auto}
.cab{position:relative;background:linear-gradient(180deg,var(--a-s1),var(--a-s1) 78%,var(--a-s2) 78%,var(--a-s2) 84%,var(--a-s1) 84%);border-radius:16px;padding:14px 10px 18px}
.shelfrow{display:flex;justify-content:space-around;align-items:flex-end}
.tro{width:44px;height:56px;background:bottom/contain no-repeat;display:block}
.bgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.bgrid.three{grid-template-columns:repeat(3,minmax(0,1fr))}
.bdg{display:block;aspect-ratio:1;background:center/contain no-repeat;background-color:var(--a-s1);border-radius:14px;background-size:70%}
.brain{padding:8px 14px}
.bb{display:grid;grid-template-columns:118px minmax(0,1fr) 40px;align-items:center;gap:10px;height:34px}
.bl{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700;color:var(--a-t2);white-space:nowrap}
.bt{position:relative;height:10px;border-radius:5px;background:var(--a-s2)}.bt i{display:block;height:100%;border-radius:5px;background:var(--gold)}
.md{position:absolute;top:-4px;bottom:-4px;width:2px;margin-left:-1px;background:var(--a-t1);border-radius:1px;opacity:.75}
.bv{text-align:right;font-weight:800;font-variant-numeric:tabular-nums;font-size:15px}.bv.cap{font-size:11px;line-height:13px;font-weight:600}
.spl{padding:4px 12px}
.spg{display:flex;align-items:center;gap:12px;height:58px;border-bottom:1px solid var(--a-line)}.spg:last-child{border-bottom:0}
.spg .pst{margin:0}
/* the computer */
.dkwrap{width:704px;height:440px;overflow:hidden;border-radius:12px;box-shadow:0 0 0 1px #2A3352}
.dk{zoom:.55;width:1280px;height:800px;display:grid;grid-template-columns:240px minmax(0,1fr) 340px;background:var(--a-bg);color:var(--a-t1);font-size:15px;line-height:1.35;overflow:hidden}
.rail{background:var(--a-raised);border-right:1px solid var(--a-line);padding:20px 14px;display:flex;flex-direction:column;gap:4px}
.wm{font-weight:900;font-stretch:118%;font-size:24px;text-transform:uppercase;padding:0 10px 18px;display:flex;align-items:center;gap:6px}
.wm i{width:12px;height:22px;background:var(--gold);clip-path:polygon(60% 0,0 58%,45% 58%,35% 100%,100% 40%,55% 40%)}
.rtab{display:flex;align-items:center;gap:12px;height:48px;padding:0 10px;border-radius:12px;font-weight:700;color:var(--a-t3)}
.rtab i{display:block;width:30px;height:30px;background-position:center;background-size:contain;background-repeat:no-repeat;filter:grayscale(.85) brightness(.85)}
.rtab.on{background:var(--a-s1);color:var(--a-gink)}.rtab.on i{filter:none}
.rplay{margin-top:auto}
.dkm{overflow:hidden;max-width:720px;width:100%;justify-self:center}
.dka{border-left:1px solid var(--a-line);padding:72px 20px 20px;display:flex;flex-direction:column;gap:12px;overflow:hidden}
.wrapgrid{display:flex;flex-wrap:wrap;gap:12px}
.dkgp{display:grid;grid-template-columns:330px minmax(0,1fr);gap:24px;padding:24px}
.dkp{height:440px;border-radius:16px}.dkp .mo.big{top:12px}
.dkgr{display:flex;flex-direction:column;gap:14px}
.dkshop{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:20px;align-items:start}
.dkton{display:flex;flex-direction:column;gap:10px}.dkton .cardimg{width:100%;height:auto}
.pin{flex:none;padding:10px 20px 6px;background:var(--a-bg);border-top:1px solid var(--a-line)}
.ph.crop .pgv{background:none}
.dkyou{display:grid;grid-template-columns:280px minmax(0,1fr);gap:24px;align-items:start}.ycard.dk{flex-direction:column;gap:6px;zoom:1}
"""


# ---------------------------------------------------------------- the gallery
def page_band(id_, title, intro, phones, notes, desk=""):
    note_html = "".join(f'<div class="note"><h3>{esc(h)}</h3>{b}</div>' for h, b in notes)
    return (f'<section class="band" id="{id_}"><div class="wrap"><h2>{esc(title)}</h2><p>{intro}</p>'
            f'<div class="rowph">{"".join(phones)}</div><div class="notes">{note_html}</div>'
            f'{f"<div class=rowph>{desk}</div>" if desk else ""}</div></section>')


def ul(items):
    return "<ul>" + "".join(f"<li>{i}</li>" for i in items) + "</ul>"


def quad(content_fn, cur, scroll=(0, 0)):
    return [phone(content_fn(), 375, "dark", cur, scroll[0]), phone(content_fn(), 390, "dark", cur, scroll[1]),
            phone(content_fn(), 375, "light", cur, scroll[0]), phone(content_fn(), 390, "light", cur, scroll[1])]


def build():
    bands = []
    # Home
    hero_states = "".join(phone(header(lead='<span class="hn">Valkyrie</span>', right=coins()) + '<div class="pgc">' + hero(s) + rival(r) + '</div>', 390, "dark", None, label=lab, crop=396)
                          for s, r, lab in (("rated", "record", "Hero: ranked play (placed)"), ("placement", "daily", "Hero: placement"),
                                            ("room", "daily", "Hero: your room is playing"), ("challenge", "challenge", "Hero: a challenge waiting"),
                                            ("event", "record", "Hero: a live event you’ve entered"), ("first", "daily", "Hero: a new player")))
    bands.append(page_band("home", "Home",
        "One hero that changes with what matters now, one line about a real rival, and today’s three. Most beta players see “Pick up where you left off” because ranked play is for testers; the other states are drawn below. Light pages keep the hero dark when it carries game art, as game art stays dark in every theme.",
        quad(lambda: home_page(), "home") + [phone(home_page("back", "daily", (True, True, True)), 390, "dark", "home", 0, label="390 × 844, dark: all three done today, the flame lit")],
        [("The adaptive hero", ul(["One height (208 px) and one gold button in every state, so nothing below it moves.", "Order: your room is playing; a challenge waiting; a live event you’ve entered; ranked play; a new player’s first game; else pick up where you left off.", "Drawn from the play-cards record on the first frame, updated in place (play-tab-shift-check)."])),
         ("The rival line", ul(["One line, real results only, accounts only.", "A challenge someone beat, then a friend ahead on today’s Daily, then your 14-day record with the player you met most.", "Never an under-18 outside your friends, a blocked player or a guest; public ids only. A tap opens the challenge, the Daily board or their card."])),
         ("Today’s three", ul(["Daily Puzzle, Daily Arcade and Featured (the game of the day), always in that order.", "A cyan tick on each one done today (cyan means done; gold stays for act).", "The flame and count on the section line: lit once today counts, outlined while the streak is still alive."])),
         ("Kept from today", ul(["Play friends (Create, Join) and Jump back in, under the three.", "The top line keeps the avatar, name and coins (where the Shop is on); the streak moves from it to the Today line, so nothing shows twice."]))],
        "<div class=rowph>" + hero_states + "</div>" + dk_home()))
    # Games
    mood_rows = "".join(f"<tr><td><b>{esc(m)}</b></td><td>{esc(s)}</td><td>{c}</td></tr>" for (m, s, _), c in zip(MOODS, MOOD_COUNTS))
    bands.append(page_band("games", "Games",
        "Mood shelves in place of family shelves: the same 83 games, grouped by how you feel like playing. Game of the week leads. The two personal shelves sit above the moods. Tiles use the approved v5 frame (name bottom left, wide and heavy; stars above it; the motif chip top right); the six v5 renders are real, the rest show today’s art in the new frame, marked “old art”, until stage 12 draws them.",
        quad(games_page, "games") + [phone(games_page(), 390, "dark", "games", 520, label="390 × 844, dark, scrolled: the moods")],
        [("Moods (each active game once)", f'<div class="scroll"><table><thead><tr><th>Mood</th><th>What’s in it</th><th>Games</th></tr></thead><tbody>{mood_rows}<tr><td><b>Total</b></td><td></td><td>83</td></tr></tbody></table></div>'),
         ("Personal shelves", ul(["Close to a star: your best on a level is 150 to 174 (from the server’s practice progress).", "Not tried yet: games with no counted play. Both hide when empty."])),
         ("Game of the week", ul(["One game a UK week (Monday 00:00), worked out on the phone, the same for everyone.", "The day’s Featured game skips it, so Home and Games never show the same game.", "Its own art at full width, the name in the tile’s type, best and stars, gold Play."])),
         ("Kept", ul(["Shelves · All, the search and the star total in the header.", "The tile still flies to its page (stage 11)."]))],
        dk_games()))
    # Game page
    bands.append(page_band("gamepage", "A game’s page: the poster",
        "A poster for each game: its own art large, the name over the fade, the motif chip, best and stars, four difficulty pips and one gold Play. Per-game leaderboards come after the beta, so the UK top 3 is left out and the stats close up with no gap.",
        [phone(game_page(2, 375), 375, "dark", "games", pin=GP_PIN), phone(game_page(), 390, "dark", "games", pin=GP_PIN), phone(game_page(2, 375), 375, "light", "games", pin=GP_PIN), phone(game_page(), 390, "light", "games", pin=GP_PIN),
         phone(game_page(2, 375), 375, "dark", "games", 250, pin=GP_PIN, label="375 × 667, dark, scrolled: the pips and the two small buttons")],
        [("The poster", ul(["Gold Play is pinned above the tab bar, so it is on the first screen at every size.", "Stage 12’s render, 232 px tall on a 375 × 667 phone and 300 px from 390 × 844 (a 720 px source for sharp 2× and 3× screens).", "The poster stays dark in the light theme: it is game art.", "The tile’s flight from Games lands on the poster’s art."])),
         ("Difficulty pips", ul(["Easy, Normal, Hard, Expert as a radio group in the level colours, each carrying its star (or Expert’s crown) when earned.", "The chosen level names its lever in one line; the gold button says it: “Play Hard”.", "The lever pictures move into How to play."])),
         ("Left out for now", ul(["UK top 3 (per-game boards, stage 7 PR 5, after the beta).", "This week’s hill deal (stage 7 PR 6), see question 9."]))],
        dk_gamepage()))
    # Compete
    bands.append(page_band("compete", "Compete",
        "Your standing (emblem, tier, rating, the bar to the next division, Find a match), tonight, then the boards. The dark mock-ups show it with tournaments, the light ones without: the strip fills from whatever is on, and the boards are stage 7’s, unchanged.",
        [phone(compete_page(True), 375, "dark", "tournaments"), phone(compete_page(True), 390, "dark", "tournaments"),
         phone(compete_page(False), 375, "light", "tournaments"), phone(compete_page(False), 390, "light", "tournaments"),
         phone(compete_page(False, "off"), 390, "dark", "tournaments", label="390 × 844, dark: ranked play not open yet")],
        [("Standing", ul(["Placed: the tier’s emblem art, the tier word from tiers.ts, the rating at score size, the gold bar, “122 to Volt I” and the week’s change (cyan, with its arrow).", "Placement: five pips; stage 7’s sealed emblem drops in when its PR 3 lands.", "Ranked play not open: a calm panel, your best Daily place this week, gold “Play today’s Daily”."])),
         ("Tonight", ul(["Up to three cards, soonest first, times in UK time.", "With tournaments: live events (LIVE tag), tonight’s fixtures; stage 9’s PR 7 owns their content.", "Without: the Daily’s close (ticked when done), public games, the weekly reset, the season’s end. Hidden when empty, reserved so it never pops in."])),
         ("Boards", ul(["Stage 7’s boards as they are: Friends, Country, Global, opening on you with the gap.", "Stage 10 edits no leaderboard file."]))],
        dk_compete()))
    # Shop
    scrim = '<span class="scrim"></span>'
    bands.append(page_band("shop", "Shop",
        "Themed sets with every item shown, and a try-on for anything: on your own card or on the podium. Coins only on cards; the £ value once, on the confirmation (today’s rule). No random boxes anywhere.",
        quad(shop_page, "shop") + [phone(shop_page(), 390, "dark", "shop", 0, overlay=scrim + tryon_page("card"), label="Try-on: on your card"),
                                   phone(shop_page(), 375, "light", "shop", 0, overlay=scrim + tryon_page("card"), label="Try-on: on your card, 375 light"),
                                   phone(shop_page(), 390, "dark", "shop", 0, overlay=scrim + tryon_page("podium"), label="Try-on: on the podium")],
        [("Try-on", ul(["Your own card (stage 6’s FullCard) wearing the item, at the sheet’s full height.", "On the podium: a still from stage 8’s podium with your card on top; until stage 8’s PR 3, the card try-on ships alone.", "Game skins keep today’s in-game previews."])),
         ("Themed sets", ul(["Sets are data over kept items (withdrawn items never appear).", "Each set lists every item with its picture and price before any buy button.", "The set price only in its bundle week; items on their own days (question 16)."])),
         ("Contents first", ul(["A check proves no purchasable thing exists without its full contents list.", "No mystery, chance or random reward of any kind."]))],
        dk_shop()))
    # You
    bands.append(page_band("you", "You",
        "Your card, huge, then the cabinet, badges, the brain profile and stars by game. The card is stage 6’s FullCard at the page’s width (343 px on a 375 phone): the whole first screen is you. The card stays dark in the light theme, as every card does.",
        [phone(you_page(), 375, "dark", "profile"), phone(you_page(), 390, "dark", "profile"), phone(you_page(), 375, "light", "profile"), phone(you_page(), 390, "light", "profile"),
         phone(you_page(), 390, "dark", "profile", 560, label="390 × 844, dark, scrolled: cabinet, badges, brain profile"),
         phone(you_page(), 375, "light", "profile", 1180, label="375 × 667, light, scrolled: stars by game")],
        [("Card and cabinet", ul(["The card at the width less 40 px, Customise under it (quiet: the page’s gold is left for nothing).", "The cabinet: real trophies and room medals on one lit shelf, never placeholders; hidden without any."])),
         ("Badges and stars", ul(["Earned badges first, four across; the count opens the collection.", "Stars by game: one family at a time on a chip row, each game an object tile (no name in the art, below 100 px) with three stars and Expert’s crown."])),
         ("Brain profile", ul(["Compare bars, recommended over a radar (below): your score in gold (gold means you), the UK median as a fine tick.", "The family diamond is the only category colour (DESIGN.md: three places only).", "“Play 2 to show” for a family with fewer than two games played."]))],
        dk_you()))

    brain_cmp = (f'<section class="band" id="brain"><div class="wrap"><h2>Brain profile: bars or a radar</h2>'
                 f'<p>Both drawn from the same 11 families. Recommendation: compare bars.</p><div class="cmp">'
                 f'<div class="pick"><div class="panel" style="--a-s1:#0F1424;--a-s2:#1E2640;--a-t1:#EEF2FF;--a-t2:#B5C6DD;--a-t3:#8F9BBF;--a-line:#1E2640"><h3>Compare bars <span class="tag">Recommended</span></h3>{brain_bars(11)}</div></div>'
                 f'<div class="panel" style="background:#0F1424"><h3>Radar</h3>{radar()}<p class="meta">Gold: you. Dashed: the UK median.</p></div>'
                 f'<div class="note"><h3>Why bars</h3>{ul(["Exact to read at a glance on a 375 phone; a radar’s 11 labels crowd and its area exaggerates gaps.", "Sort by strength, so the top row is your best family.", "You and the median differ by shape (bar and tick), not colour alone.", "A list for screen readers: “Logic 168, median 131.”", "Missing families show as an empty row; a radar draws them as a misleading dent."])}</div></div></div></section>')

    pr_rows = "".join(f'<tr><td><b>{n}</b></td><td><b>{esc(t)}</b><br>{esc(w)}</td><td>{esc(f)}</td><td>{esc(c)}</td><td class="{"yes" if v.startswith("Yes") else "no"}">{esc(v)}</td></tr>' for n, t, w, f, c, v in PRS)
    dep_rows = "".join(f"<tr><td><b>{esc(a)}</b></td><td>{esc(b)}</td></tr>" for a, b in DEPS)
    qs = "".join(f'<div class="q"><span class="n">{i}</span><div><b>{esc(q)}</b><div class="rec">{esc(r)}</div></div></div>' for i, (q, r) in enumerate(QUESTIONS, 1))
    plan = (f'<section class="band" id="prs"><div class="wrap"><h2>The PRs, in order</h2>'
            f'<p>Ten PRs. Each is a draft from main with a status note at its top, its own review shots (375 × 667 and 390 × 844, dark and light, plus a computer view) and its screens in theme-check and no-wrap-check through its own <code>scripts/screens/&lt;area&gt;.ts</code> (never THEME_SCREENS). Every code PR merges only after the full suite (the merge rule); the last column marks why the browser jobs matter for it. 10.1–10.6 can start now; 10.7 waits for your answers on privacy; 10.8’s podium tab waits for stage 8 PR 3; 10.9 waits for stage 12.</p>'
            f'<div class="scroll"><table><thead><tr><th>PR</th><th>What it includes</th><th>Files</th><th>Checks</th><th>Full suite</th></tr></thead><tbody>{pr_rows}</tbody></table></div></div></section>'
            f'<section class="band" id="deps"><div class="wrap"><h2>Where pages depend on other stages</h2><p>Stage 10 keeps clear of stages 3, 4, 7 and 8’s open work: it edits none of their files and waits where it needs them.</p>'
            f'<div class="scroll"><table><tbody>{dep_rows}</tbody></table></div></div></section>'
            f'<section class="band" id="questions"><div class="wrap"><h2>Questions for Joe</h2><p>Each with one recommendation. Nothing is built until you answer.</p>{qs}</div></section>')

    head = f"""<header class="band top"><div class="wrap topgrid"><div>
<p class="meta">Stage 10 plan, version 1, 3 Dec 2026. From main fa2117ba. Plan only: nothing is built until you approve it.</p>
<h1>The tab pages</h1>
<p class="lede">Home that changes with your day, Games as moods and posters, Compete as your standing and tonight, a Shop you can try on, and You as your card, your cabinet and how your brain plays.</p>
<p>Every phone is drawn at true pixel size with the real tokens, the approved v5 tiles, stage 6’s player card and the reward art. Tabs are today’s: Home, Games, Compete, Shop, You. Nothing here touches a game screen, so no board gets smaller.</p>
<nav class="toc"><a href="#home">Home</a><a href="#games">Games</a><a href="#gamepage">Game page</a><a href="#compete">Compete</a><a href="#shop">Shop</a><a href="#you">You</a><a href="#brain">Brain profile</a><a href="#prs">The PRs</a><a href="#deps">Dependencies</a><a href="#questions">Questions</a></nav>
</div><div class="facts"><div><b>10</b><span>PRs, 3 touching server or data</span></div><div><b>6</b><span>pages, each in 4 phone views and a computer view</span></div><div><b>0</b><span>boards made smaller</span></div><div><b>{len(QUESTIONS)}</b><span>questions, each with a recommendation</span></div></div></div></header>"""

    doc = (f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
           f'<title>Stage 10 tab pages</title><link rel="preconnect" href="https://fonts.googleapis.com">'
           f'<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap" rel="stylesheet">'
           f'<style>{CSS}{IMG_CSS}.i-card,.i-cardn,.i-discv,.i-discn{{background-size:cover}}</style></head><body>{head}{"".join(bands)}{brain_cmp}{plan}</body></html>')
    out = os.path.join(HERE, "gallery.html")
    with open(out, "w") as f:
        f.write(doc)
    print(out, len(doc) // 1024, "KB")


if __name__ == "__main__":
    build()
