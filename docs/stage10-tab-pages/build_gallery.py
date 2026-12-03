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
IMG["jigsaw"] = b64(os.path.join(HERE, "assets", "jigsaw.webp"), "image/webp")
import json as _json
GAMES = _json.load(open(os.path.join(HERE, "assets", "games.json")))  # [id, name, family] for the 83 live games, from main
for _id, _n, _f in GAMES:
    if f"t-{_id}" not in IMG:
        IMG[f"t-{_id}"] = b64(os.path.join(REPO, "public", "tiles", f"{_id}.webp"), "image/webp")
SHOP_ITEMS = [  # the 44 items on sale today: shop items, not withdrawn (or restored), not a retired game's (catalogue.json, migrations)
    ("card-art.aurora", "Aurora", "Card art", "Legendary", 2800), ("card-art.neon-city", "Neon City", "Card art", "Elite", 1600),
    ("card-art.gold-circuit", "Gold Circuit", "Card art", "Elite", 1600), ("card-art.galaxy", "Galaxy", "Card art", "Epic", 1000),
    ("card-art.sunset", "Sunset", "Card art", "Epic", 1000), ("card-art.lava", "Lava", "Card art", "Epic", 1000),
    ("card-art.crimson", "Crimson", "Card art", "Epic", 1000), ("card-art.emerald", "Emerald", "Card art", "Epic", 1000),
    ("frame.diamond", "Diamond", "Frame", "Legendary", 2800), ("frame.obsidian", "Obsidian", "Frame", "Elite", 1600),
    ("frame.gold", "Gold", "Frame", "Epic", 1000),
    ("name-colour.prism", "Prism", "Name colour", "Legendary", 2800), ("name-colour.amethyst", "Amethyst", "Name colour", "Elite", 1600),
    ("name-colour.emerald-glow", "Emerald Glow", "Name colour", "Elite", 1600), ("name-colour.gold-leaf", "Gold Leaf", "Name colour", "Epic", 1000),
    ("name-colour.chrome", "Chrome", "Name colour", "Epic", 1000), ("name-colour.sapphire", "Sapphire", "Name colour", "Epic", 1000),
    ("card-back.holo-foil", "Holo Foil", "Card back", "Elite", 1600), ("card-back.royal-damask", "Royal Damask", "Card back", "Epic", 1000),
    ("tile-style.obsidian-glass", "Obsidian Glass", "Tile style", "Elite", 1600), ("tile-style.brushed-gold", "Brushed Gold", "Tile style", "Epic", 1000),
    ("tile-style.blueprint", "Blueprint", "Tile style", "Epic", 1000),
    ("avatar-finish.lightning-core", "Lightning Core", "Avatar finish", "Legendary", 2800), ("avatar-finish.holographic", "Holographic", "Avatar finish", "Elite", 1600),
    ("avatar-finish.wireframe", "Wireframe", "Avatar finish", "Elite", 1600), ("avatar-finish.chrome", "Chrome", "Avatar finish", "Epic", 1000),
    ("avatar-finish.carbon", "Carbon", "Avatar finish", "Epic", 1000), ("avatar-finish.comic-ink", "Comic Ink", "Avatar finish", "Epic", 1000),
    ("celebration.gold-rush", "Gold Rush", "Celebration", "Legendary", 2800), ("celebration.fireworks", "Fireworks", "Celebration", "Elite", 1600),
    ("celebration.confetti-pop", "Confetti Pop", "Celebration", "Epic", 1000),
    ("reaction.holo-stickers", "Holo Stickers", "Reactions", "Elite", 1600), ("reaction.banter", "Banter", "Reactions", "Epic", 1000),
    ("reaction.captains-calls", "Captain’s Calls", "Reactions", "Epic", 1000),
    ("game-skin.apex.molten-gold", "Molten Gold", "Apex skin", "Legendary", 2800), ("game-skin.apex.racing-stripes", "Racing Stripes", "Apex skin", "Epic", 1000),
    ("game-skin.cue-ball.galaxy-set", "Galaxy Set", "Cue Ball skin", "Elite", 1600), ("game-skin.cue-ball.pixel-pool", "Pixel Pool", "Cue Ball skin", "Epic", 1000),
    ("game-skin.curl-champ.aurora", "Aurora", "Curl Champ skin", "Elite", 1600), ("game-skin.curl-champ.glacier", "Glacier", "Curl Champ skin", "Epic", 1000),
    ("game-skin.crazy-golf.watermelon", "Watermelon", "Crazy Golf skin", "Epic", 1000), ("game-skin.crazy-golf.disco", "Disco", "Crazy Golf skin", "Epic", 1000),
    ("game-skin.top-bins.comet", "Comet", "Top Bins skin", "Epic", 1000), ("game-skin.top-bins.retro-leather", "Retro Leather", "Top Bins skin", "Epic", 1000),
]
SHOP = {i[0]: i for i in SHOP_ITEMS}
for _i in SHOP_ITEMS:
    IMG["s-" + _i[0].replace(".", "_")] = b64(os.path.join(REPO, "public", "shop", f"{_i[0]}.webp"), "image/webp")
for n in ("dailyPuzzle", "dailyArcade"):
    IMG[f"home-{n}"] = b64(os.path.join(REPO, "public", "home", f"{n}-2x.webp"), "image/webp")
for n in ("emblem-volt", "emblem-surge", "emblem-storm", "trophy-gold", "trophy-silver", "trophy-championship", "trophy-bronze",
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
for _id, _n, _f in GAMES:
    G.setdefault(_id, (_n, _f, None))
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
    def card(title, sub, key, d, cls="", hl="#4D8CFF"):
        tick = f'<span class="tick">{CHECK}</span>' if d else ""
        return (f'<div class="t3 {cls}" style="--hl:{hl}">{tick}<span class="t3a">{art(key, "t3i")}</span>'
                f'<b>{esc(title)}</b><span class="t3s">{sub}</span></div>')
    return (sec("Today", f'{streak(4, done[0] or done[1])}<span class="cap">day streak</span>') +
            '<div class="tthree">' +
            card("Daily Puzzle", "742" if done[0] else "6 rounds", "jigsaw", done[0], "dp", CAT["word"]) +
            card("Daily Arcade", "512" if done[1] else "3 rounds", "home-dailyArcade", done[1], "da", "#22E4FF") +
            card("Cue Ball", "Best 168" if not done[2] else "Played", "v5-pool", done[2], "ft", CAT["sports"]) + '</div>')


def home_page(hstate="back", rk="daily", done=(True, False, False)):
    lead = '<span class="hn">Valkyrie</span>'
    return (header(lead=lead, right=coins()) + '<div class="pgc">' + hero(hstate) + rival(rk) + today3(done) +
            f'<div class="panel pf glowf"><div><b>Play friends</b><span class="cap">Rooms for up to 16</span></div>'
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


PUZZLE_FAMS = ["word", "number", "speed", "attention", "pattern", "logic"]
ARCADE_FAMS = ["retro", "action", "strategy", "sports", "cards"]
ALL_STARS = {"sudoku": 2, "unblock": 3, "breaker": 2, "freecell": 1, "skyline": 1, "pool": 1, "wordsmith": 1, "kakuro": 1}


def games_all_page(side="puzzles"):
    fams = PUZZLE_FAMS if side == "puzzles" else ARCADE_FAMS
    count = sum(1 for g in GAMES if g[2] in fams)
    right = f'<span class="pill">{stars(1, cls="one")}<b>37 / 249</b></span><span class="ib">{SEARCH}</span>'
    out = (header("Games", right=right) + '<div class="pgc">' +
           '<div class="seg"><span>Shelves</span><span class="on">All</span></div>' +
           f'<div class="seg sm side"><span class="{"on" if side == "puzzles" else ""}">Puzzles 51</span>'
           f'<span class="{"on" if side == "arcade" else ""}">Arcade 32</span></div>')
    for f in fams:
        ids = [g[0] for g in GAMES if g[2] == f]
        out += (f'<div class="sh"><h4><i class="dia" style="--c:{CAT[f]}"></i>{esc(FAMILY_NAME[f])}</h4>'
                f'<span class="sr"><span class="cap">{len(ids)} games</span></span></div>'
                f'<div class="allgrid">' + "".join(tile(g, 110, 137, ALL_STARS.get(g, 0)) for g in ids) + '</div>')
    return out + '</div>'


def game_page(level=2, w=390):
    names = ["Easy", "Normal", "Hard", "Expert"]
    got = [True, True, False, False]
    pips = "".join(
        f'<span class="pip lv{k}{" on" if k == level else ""}"><i></i><b>{names[k]}</b>'
        f'<em>{(CROWN if k == 3 else STAR) if got[k] else ""}</em></span>' for k in range(4))
    return (f'<div class="gp" style="--c:{CAT["logic"]}"><div class="poster" style="height:{232 if w == 375 else 300}px">{art("v5-sudoku", "part")}<span class="pfade"></span>'
            f'<span class="pbar"><span class="ib">{BACK}</span><span class="ib">{HELP}</span></span>'
            f'<span class="mo big" style="--c:{CAT["logic"]}"><svg viewBox="0 0 24 24">{MOTIF["sudoku"]}</svg></span>'
            f'<div class="pcopy"><span class="fam"><i class="dia" style="--c:{CAT["logic"]}"></i>Logic, 90 seconds</span>'
            f'<b class="pname">Box Six</b></div></div>'
            f'<div class="pgc wash"><p class="goal">Fill the grid so every row, column and box holds 1 to 6.</p>'
            f'<div class="pstats"><div><span class="cap">Best</span><b class="sc">168</b><span class="cap">on Normal</span></div>'
            f'<div><span class="cap">Stars</span>{stars(2, cls="pst")}<span class="cap">Easy and Normal</span></div></div>'
            f'<div class="pips" role="radiogroup">{pips}</div><p class="lvl">Hard: four fewer givens, 75 seconds.</p>'
            f'<div class="two">{btn("How to play", "sec", 44)}{btn("Challenges 3 / 5", "sec", 44)}</div></div></div>')


GP_PIN = btn("Play Hard", "gold", 56, "blk")


# ---------------------------------------------------------------- Compete
TIERS = {"volt": ("Volt II", "1,278", "122 to Volt I", "#E2C07A", "emblem-volt", 62),
         "storm": ("Storm I", "1,914", "86 to Lightning", "#C79BFF", "emblem-storm", 78)}


def standing(state="placed", tier="volt"):
    if state == "off":
        return (f'<div class="std cut plain"><span class="kick">Ranked play</span><b class="hname s">Opens after the beta’s first week</b>'
                f'<span class="hsub">Your best Daily place this week: <b class="w">214th</b></span>'
                f'<div class="hact">{btn("Play today’s Daily", "gold", 48)}</div></div>')
    name, score, to, _c, emb, pc = TIERS[tier]
    return (f'<div class="std cut plain"><div class="hrow"><div><span class="kick tier">{name}</span>'
            f'<b class="hscore big">{score}</b></div><i class="emb lg i-{emb}"></i></div>'
            f'<div class="bar"><i style="width:{pc}%"></i></div><div class="hmeta"><span>{to}</span>'
            f'<span class="up">▲ 22 this week</span></div><div class="hmeta s"><span>Season 1 ends in 12 days</span><span>Peak {"Volt I" if tier == "volt" else "Storm I"}</span></div>'
            f'<div class="hact">{btn("Find a match", "gold", 48)}</div></div>')


def tonight(with_t=True):
    if not with_t:
        return (sec("Tournaments") +
                f'<div class="tcalm"><i class="tro i-trophy-gold"></i><div><b>Tournaments open soon</b>'
                f'<span class="cap">The Arena, Score Attack and the Category Cup, each with prizes. A public game shows here when one is scheduled.</span></div></div>')
    items = [("live", "Live", "The Arena", "Ends 8:45 pm"), ("t", "8:00 pm", "Score Attack", "Strategy, 50 coins"),
             ("t", "Saturday", "Category Cup", "Logic, 150 coins")]
    cards = ""
    for kind, when, what, sub in items:
        w = f'<span class="lt">{when}</span>' if kind == "live" else f'<b class="when">{when}</b>'
        cards += f'<div class="tn-c{" live" if kind == "live" else ""}">{w}<b>{what}</b><span class="cap">{sub}</span></div>'
    return sec("Tournaments", '<span class="link">All</span>') + f'<div class="tnight">{cards}</div>'


def boards():
    rows = [("1", "discn", "NovaStrike", "2,046", "p1"), ("2", "discn", "Sam_Speed", "1,988", "p2"), ("3", "discn", "Quill", "1,951", "p3")]
    top = "".join(f'<div class="brow"><span class="pl {c}">{p}</span>{disc(d, 28)}<span class="bn">{n}</span><b class="sc">{s}</b></div>' for p, d, n, s, c in rows)
    near = [("7", "Ali", "1,291"), ("8", "Priya", "1,287")]
    nr = "".join(f'<div class="brow"><span class="pl">{p}</span>{disc("discn", 28)}<span class="bn">{n}</span><b class="sc">{s}</b></div>' for p, n, s in near)
    me = f'<div class="brow me"><span class="pl">9</span>{disc("discv", 28)}<span class="bn">Valkyrie</span><b class="sc">1,278</b></div>'
    return (sec("Leaderboards", '<span class="link">Joulz Rating</span>') +
            '<div class="seg sm"><span class="on">Friends</span><span>Country</span><span>Global</span></div>' +
            f'<div class="panel bd">{top}<div class="gap">9 to pass 8th</div>{nr}{me}</div>')


def compete_page(with_t=True, state="placed", tier="volt"):
    wash = f' style="--tc:{TIERS[tier][3]}"' if state != "off" else ""
    return (f'<div class="cwash{" none" if state == "off" else ""}"{wash}>' + header("Compete", right=btn("Tiers", "sec", 36, "sm")) +
            '<div class="pgc">' + standing(state, tier) + tonight(with_t) + boards() + '</div></div>')


# ---------------------------------------------------------------- Shop
RARITY = {"Epic": "epic", "Elite": "elite", "Legendary": "legendary"}


def prev(item_id, cls="iprev"):
    return f'<span class="{cls} i-s-{item_id.replace(".", "_")}" aria-hidden="true"></span>'


def price(n):
    return f'<span class="pr">{COIN}{n:,}</span>'


def shop_card(item_id, size="m", note=""):
    """One item: its real picture on the dark well, name, kind and rarity, price. The picture is always the item."""
    _id, name, kind, rar, p = SHOP[item_id]
    n = f'<span class="inote">{esc(note)}</span>' if note else ""
    return (f'<div class="item {size} r-{RARITY[rar]}">{prev(item_id)}{n}<b>{esc(name)}</b>'
            f'<span class="ik"><i class="rd"></i>{esc(kind)}</span>{price(p)}</div>')


SET = ("City Lights", ["card-art.neon-city", "name-colour.emerald-glow", "card-art.sunset", "card-art.galaxy", "card-art.lava",
                       "avatar-finish.chrome"], 5500)


def set_card():
    name, ids, p = SET
    full = sum(SHOP[i][4] for i in ids)
    thumbs = "".join(f'<div class="st"><span class="stw">{prev(i, "iprev")}</span><b>{esc(SHOP[i][1])}</b><span class="cap">{esc(SHOP[i][2])}</span></div>' for i in ids)
    return (f'<div class="set cut"><div class="shead"><span class="kick">This week’s set · ends Monday</span><b class="hname s">{name}</b>'
            f'<span class="cap">6 items, every one shown. Bought together or one at a time.</span></div><div class="sgrid">{thumbs}</div>'
            f'<div class="sfoot"><span><span class="cap">Bought one by one <s>{full:,}</s></span><b class="pr big">{COIN}{p:,}</b></span>'
            f'{btn("Try the set on", "gold", 44, "sm")}</div></div>')


TODAY4 = ["frame.obsidian", "card-back.holo-foil", "name-colour.gold-leaf", "game-skin.cue-ball.galaxy-set"]
LEGEND = ["card-art.aurora", "frame.diamond", "name-colour.prism", "avatar-finish.lightning-core", "celebration.gold-rush", "game-skin.apex.molten-gold"]
SHELF_KINDS = [("Card art", ("Card art",)), ("Frames and name colours", ("Frame", "Name colour")), ("Avatar finishes", ("Avatar finish",)),
               ("Celebrations and reactions", ("Celebration", "Reactions")), ("Card backs and tile styles", ("Card back", "Tile style")),
               ("Game skins", ("Apex skin", "Cue Ball skin", "Curl Champ skin", "Crazy Golf skin", "Top Bins skin"))]
SHELVES = []
for _t, _ks in SHELF_KINDS:
    _ids = [i[0] for i in SHOP_ITEMS if i[2] in _ks]
    SHELVES.append((_t, f"{len(_ids)} items", _ids))
assert sum(len(x[2]) for x in SHELVES) == len(SHOP_ITEMS) == 44
SETS = [("Card Table", 5, 5500, ["card-back.holo-foil", "card-art.aurora", "card-art.crimson"]),
        ("Hologram", 8, 10000, ["frame.diamond", "name-colour.prism", "avatar-finish.holographic"]),
        ("Sports Day", 7, 5500, ["game-skin.cue-ball.galaxy-set", "game-skin.top-bins.comet", "game-skin.apex.racing-stripes"])]


def shop_page():
    today = "".join(shop_card(i, "m") for i in TODAY4)
    legend = "".join(shop_card(i, "l") for i in LEGEND)
    shelves = "".join(sec(t, f'<span class="cap">{c}</span>') + '<div class="ishelf">' + "".join(shop_card(i, "s") for i in ids) + '</div>' for t, c, ids in SHELVES)
    sets = "".join(f'<div class="setc2"><div class="sct">' + "".join(prev(i, "iprev") for i in ids) + f'</div><b>{n}</b><span class="cap">{k} items · {COIN}{p:,}</span></div>' for n, k, p, ids in SETS)
    return (header("Shop", right=coins()) + '<div class="pgc"><div class="seg"><span class="on">Shop</span><span>Pass</span><span>Plus</span></div>' +
            set_card() + sec("Today", '<span class="cap">New at midnight</span>') + f'<div class="items">{today}</div>' +
            sec("Legendary", '<span class="cap">6 items</span>') + f'<div class="ishelf">{legend}</div>' + shelves +
            sec("Themed sets", '<span class="cap">Each in its own week</span>') + f'<div class="ishelf">{sets}</div>' +
            '<p class="cap ctr">44 items. Every item and every set shows exactly what you get before you buy. No random boxes.</p></div>')


def tryon_page(mode="card"):
    seg = f'<div class="seg"><span class="{"on" if mode == "card" else ""}">On your card</span><span class="{"on" if mode == "podium" else ""}">On the podium</span></div>'
    if mode == "card":
        body = f'<div class="ton"><span class="cardimg i-card framed"></span></div>'
    else:
        body = (f'<div class="podium"><div class="ps p2"><span class="mini i-cardn"></span><i class="med i-medal-silver"></i><span class="blk">2</span></div>'
                f'<div class="ps p1"><span class="mini i-card framed sm"></span><i class="med i-medal-gold"></i><span class="blk">1</span></div>'
                f'<div class="ps p3"><span class="mini i-cardn"></span><i class="med i-medal-bronze"></i><span class="blk">3</span></div></div>'
                f'<p class="cap ctr">Your card wins the room, wearing the Diamond frame. A still from stage 8’s podium.</p>')
    return (f'<div class="sheet"><span class="grab"></span><div class="shd"><b>Diamond frame</b><span class="cap">Legendary frame, also in the Hologram set</span></div>'
            f'{seg}{body}<div class="sfoot2">{btn("Buy for 2,800", "gold", 52, "blk")}<span class="cap ctr">Coins only. Your balance: 3,240</span></div></div>')


# ---------------------------------------------------------------- You
BRAIN = [("Logic", "logic", 168, 131, "Pattern"), ("Pattern", "pattern", 161, 126, ""), ("Word", "word", 142, 128, ""),
         ("Retro", "retro", 139, 117, ""), ("Number", "number", 121, 124, ""), ("Speed", "speed", 108, 119, ""),
         ("Cards & Board", "cards", 117, 122, ""), ("Strategy", "strategy", 0, 120, "Play 2 to show"),
         ("Attention", "attention", 133, 125, ""), ("Action", "action", 98, 112, ""), ("Sports", "sports", 0, 115, "Play 2 to show")]


def brain_bars(n=11):
    rows = ""
    for name, fam, you, med, empty in sorted(BRAIN, key=lambda b: -b[2])[:n]:
        if not you:
            rows += (f'<div class="bb" style="--c:{CAT[fam]}"><span class="bl"><i class="dia"></i>{name}</span>'
                     f'<span class="bt"><span class="md" style="left:{med / 2}%"></span></span><span class="bv cap">{empty}</span></div>')
            continue
        rows += (f'<div class="bb" style="--c:{CAT[fam]}"><span class="bl"><i class="dia"></i>{name}</span>'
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
            sec("Brain profile", '<span class="cap">You and the UK median</span>') + f'<div class="panel brain">{radar()}<p class="rkey cap">Shape: you. Dashed: the UK median.</p></div>' +
            f'<div class="panel brain">{brain_bars(11)}</div>' + sec("Stars by game", '<span class="link">37 of 249</span>') +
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
    main = (f'<div class="dkgp gp" style="--c:{CAT["logic"]}"><div class="poster dkp">{art("v5-sudoku", "part")}<span class="pfade"></span>'
            f'<span class="mo big" style="--c:{CAT["logic"]}"><svg viewBox="0 0 24 24">{MOTIF["sudoku"]}</svg></span>'
            f'<div class="pcopy"><span class="fam"><i class="dia" style="--c:{CAT["logic"]}"></i>Logic, 90 seconds</span><b class="pname">Box Six</b></div></div>'
            f'<div class="dkgr wash"><p class="goal">Fill the grid so every row, column and box holds 1 to 6.</p>'
            f'<div class="pstats"><div><span class="cap">Best</span><b class="sc">168</b><span class="cap">on Normal</span></div>'
            f'<div><span class="cap">Stars</span>{stars(2, cls="pst")}<span class="cap">Easy and Normal</span></div></div>'
            f'<div class="pips">{pips}</div><p class="lvl">Hard: four fewer givens, 75 seconds.</p>{btn("Play Hard", "gold", 60, "blk")}'
            f'<div class="two">{btn("How to play", "sec", 44)}{btn("Challenges 3 / 5", "sec", 44)}</div></div></div>')
    aside = sec("Challenges") + '<div class="panel">' + "".join(f'<div class="brow"><span class="bn">{t}</span><span class="cap">{s}</span></div>' for t, s in (("Clean solve on Hard", "New"), ("Under 40 s on Normal", "Done"), ("Three in a row", "1 / 3"))) + '</div>'
    return desktop(main, aside, "games", label="A game’s page on a computer: the poster left, the facts and Play right (no per-game board until after the beta)")


def dk_compete():
    main = compete_page(True)
    aside = sec("Your season") + '<div class="panel"><div class="brow"><span class="bn">Season 1 peak</span><b class="sc">Volt I</b></div><div class="brow"><span class="bn">Rated matches</span><b class="sc">71</b></div><div class="brow"><span class="bn">Ends in</span><b class="sc">12 days</b></div></div>'
    return desktop(main, aside, "tournaments", label="Compete on a computer: the standing (with the tier’s wash), Tournaments and the boards in one column; the season beside it")


def dk_shop():
    today = "".join(shop_card(i, "m") for i in TODAY4)
    legend = "".join(shop_card(i, "s") for i in LEGEND[:5])
    main = (header("Shop", right=coins()) + '<div class="pgc"><div class="dkshop"><div>' + set_card() + '</div><div class="dkton"><span class="cardimg i-card framed"></span><span class="cap ctr">Try-on: your card in the Diamond frame</span></div></div>' +
            sec("Today", '<span class="cap">New at midnight</span>') + f'<div class="items four">{today}</div>' +
            sec("Legendary", '<span class="cap">6 items</span>') + f'<div class="items five">{legend}</div></div>')
    aside = sec("Browse") + '<div class="panel">' + "".join(f'<div class="brow"><span class="bn">{t}</span><span class="cap">{c}</span></div>' for t, c, _ in SHELVES) + '</div>' + sec("Themed sets") + '<div class="panel">' + "".join(f'<div class="brow"><span class="bn">{n}</span><span class="cap">{k} items</span></div>' for n, k, _p, _ids in SETS) + '</div>'
    return desktop(main, aside, "shop", label="Shop on a computer: the week’s set beside its try-on, Today four across, Legendary, the shelves listed beside")


def dk_you():
    main = (header("You", right=f'<span class="ib">{GEAR}</span>') + '<div class="pgc dkyou"><div><div class="ycard"><span class="cardimg i-card"></span></div><div class="ctr">' +
            btn("Customise", "quiet", 40) + '</div></div><div>' + sec("Brain profile", '<span class="cap">You and the UK median</span>') +
            f'<div class="panel brain dkbr"><div>{radar()}</div><div>{brain_bars(11)}</div></div></div></div>')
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
    dots = "".join(f'<circle cx="{pt(i, b[2])[0]:.1f}" cy="{pt(i, b[2])[1]:.1f}" r="5.5" fill="{CAT[b[1]]}" class="rdot"/>' for i, b in enumerate(BRAIN) if b[2])
    gaps = "".join(f'<circle cx="{pt(i, 0)[0]:.1f}" cy="{pt(i, 0)[1]:.1f}" r="0" />' for i, b in enumerate(BRAIN) if not b[2])
    med = " ".join(f"{x:.1f},{y:.1f}" for x, y in (pt(i, b[3]) for i, b in enumerate(BRAIN)))
    labels = ""
    for i, b in enumerate(BRAIN):
        x, y = pt(i, 232)
        anchor = "middle" if abs(x - cx) < 20 else ("start" if x > cx else "end")
        labels += f'<text x="{x:.1f}" y="{y + 4:.1f}" text-anchor="{anchor}"><tspan fill="{CAT[b[1]]}">◆</tspan> {b[0].replace(" & Board", "")}</text>'
    return (f'<svg viewBox="-58 -14 416 328" class="radar" role="img" aria-label="Brain profile radar: your score in each family against the UK median">{rings}{spokes}'
            f'<polygon points="{med}" class="rmed"/><polygon points="{you}" class="ryou"/>{dots}{labels}</svg>')


# ---------------------------------------------------------------- the plan's tables
PRS = [
    ("10.1", "Home: today’s three", "The two Daily cards become three equal cards (Daily Puzzle, Daily Arcade, Featured: the game of the day), each keeping today’s soft gradient and glow (Featured in its game’s category colour), a cyan tick on each done today, and the streak flame on the Today line. Daily Puzzle’s art becomes a finished jigsaw of the Joulz logo (a Blender render).",
     "src/components/home/HomeSections.tsx (DailyHero renders the three), src/lib/home/todayThree.ts (pure), src/lib/data/practice.server.ts and src/lib/home/featuredToday.functions.ts (one read: a counted play of a game today, UK day), src/routes/index.tsx, src/polish-layout/home-play.css, scripts/home-jigsaw/jigsaw.py, docs/design/style-guide/art/key-jigsaw.png, scripts/home-art.ts, public/home/dailyPuzzle-*.webp",
     "home-today-check (new); home-art-check; play-tab-shift-check; daily-check; server-functions-check (a new section); theme-check and no-wrap-check through scripts/screens/home-s10.ts", "Yes (server read)"),
    ("10.2", "Home: the adaptive hero", "PlayerBanner gains a priority order, one height and one gold button: a room you’re in that’s playing, a challenge waiting for you, a live event you’ve entered (only where tournaments are open), ranked play (placed or placement), a new player’s first game, else pick up where you left off.",
     "src/components/home/PlayerBanner.tsx, src/lib/home/heroPriority.ts (pure), src/lib/playCards.ts (`hero` record carries the state), Home CSS",
     "home-hero-check (new, pure + happy-dom); play-tab-shift-check; screens", "Quick side (merge captain)"),
    ("10.3", "Games: moods, Game of the week, All by category", "Eight curated moods holding every active game once, two personal shelves (Close to a star; Not tried yet) and Game of the week as the hero. All gains the Puzzles | Arcade switch and lists every game under its category or group heading.",
     "src/lib/games/moods.ts (data), src/lib/games/gameOfTheWeek.ts, src/lib/duel/gameOfTheDay.ts (skip rule), src/components/games/GamesCatalogue.tsx, GamesAll.tsx",
     "games-moods-check (new, pure: every active game in exactly one mood, none retired, the week pick deterministic and never the day’s; All lists every live game once under its family); transitions-check; practice-switch-check; screens", "Quick side (merge captain)"),
    ("10.4", "Compete: standing, Tournaments, boards", "The standing panel (emblem, tier, rating, bar, the week’s change, the season’s end, Find a match; placement pips; a calm panel where ranked play isn’t open), a soft wash in the tier’s colour, the Tournaments section (events where open; a calm card and public games otherwise), then stage 7’s boards as they are.",
     "src/routes/tournaments.tsx, src/components/compete/StandingPanel.tsx, TournamentsStrip.tsx, src/lib/compete/strip.ts (pure), Compete CSS",
     "compete-strip-check (new, pure: items with and without tournaments, UK times, order, the calm card); leaderboards-ui-check and leaderboards-around-ui-check unchanged; screens", "Quick side (merge captain)"),
    ("10.5", "You: card, cabinet, badges, stars", "The full card at the page’s width (343 px on a 375 phone), Customise under it, the trophy cabinet as a lit shelf, badges earned first, and stars by game (object tiles, three stars and the crown) per family.",
     "src/routes/profile.tsx, src/components/you/YouCard.tsx, TrophyShelf.tsx, BadgeGrid.tsx, StarsByGame.tsx",
     "you-page-check (new, happy-dom); player-card-check and identity-screens-check unchanged; screens", "Quick side (merge captain)"),
    ("10.6", "You: the brain profile", "The radar and the compare bars for the 11 families, each in its family’s colour: your score (the mean of your best Normal scores over the family’s games you’ve played, 2 at least) against the UK median, from an hourly snapshot.",
     "supabase/migrations/2026120xxxxxxx_brain_profile.sql (snapshot table and refresh, service role only, pg_cron and the Worker cron), src/lib/data/brainProfile.server.ts, src/lib/you/brainProfile.functions.ts, src/components/you/BrainProfile.tsx, BrainRadar.tsx, vite.config.ts (cron task)",
     "brain-profile-check (new, PostgreSQL shard e); migrations-check; server-input-check; screens", "Yes (migration)"),
    ("10.7", "Home: the rival line", "One line from real results, accounts only: a challenge someone beat, a friend ahead of you on today’s Daily, or your record with the player you’ve met most in 14 days. Under the list rules; public ids only.",
     "supabase/migrations/2026120xxxxxxx_rival_candidates.sql (read-only, service role), src/lib/data/rivals.server.ts, src/lib/home/rival.functions.ts, src/components/home/RivalLine.tsx, src/lib/playCards.ts",
     "rival-line-check (new, PostgreSQL shard e); server-functions-check flow; play-tab-shift-check; screens", "Yes (migration, accounts and privacy)"),
    ("10.8", "Shop: the bulked-out front and try-on", "The week’s set first, Today’s four, a Legendary shelf, a shelf per kind holding every item on sale, the themed sets; every card the item’s real picture, name, kind, rarity and price. Every item opens a try-on sheet: on your own card or on the podium. No random boxes.",
     "src/components/shop/ShopFront.tsx, ShopShelf.tsx, TryOn.tsx, src/lib/shop/shelves.ts (data over kept items), LookPreview reuse",
     "shop-tryon-check (new, happy-dom: every buy button sits under a full contents list, shelves hold exactly the items on sale); shop-check (an added section); cosmetics-screens-check unchanged; screens", "Quick side (merge captain); Yes if question 21’s answer makes every item buyable any day (the purchase rule)"),
    ("10.9", "Games: the game page as a poster", "The poster: big art (stage 12’s render), name over the fade, motif chip, best, stars, four difficulty pips with their star or crown, one gold Play, and a light wash of the game’s category colour under the art. The UK top 3 slot is left out until per-game boards.",
     "src/components/games/GamePage.tsx, gamePage CSS, src/lib/gameFrame/motif.ts, src/components/transitions/sharedElement.ts",
     "game-page-poster-check (new, happy-dom); transitions-check; screens", "Quick side (merge captain)"),
    ("10.10", "Docs", "CLAUDE.md’s stage 10 entry and DESIGN.md section 8’s tab-page patterns, with Joe’s colour exceptions (the brain profile’s family colours, Featured’s glow, the poster’s wash, the tier wash).", "CLAUDE.md, DESIGN.md", "none", "Quick side (merge captain)"),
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
    ("What goes in the strip without tournaments? (v2: now the Tournaments section; see 22)", "Approved, then superseded by Joe’s rename: see question 22."),
    ("Who owns the Tournaments section, stage 10 or stage 9?", "Stage 10 builds it with a tournament slot; stage 9’s PR 7 fills that slot and adds the week guide."),
    ("The Shop’s podium try-on before stage 8’s PR 3 lands.", "Ship the card try-on first; the podium tab shows a still from stage 8’s podium once PR 3 is on main."),
    ("Themed sets: sold whole, item by item, or both?", "Both: each item at its own price on its day, and the whole set at the bundle price only in its bundle week (today’s rule). Every item shown first, always."),
    ("Brain profile: compare bars or a radar? (v2: Joe kept both)", "Both: the radar first (the filled shape with its faint gold outline, each point in its family colour), then the bars, each in its family colour."),
    ("What do the bars compare against?", "The UK median of players who’ve played that family in the last 30 days, from an hourly snapshot, shown only when 20 or more have. No friend comparison in the beta."),
    ("The brain profile’s measure for players without ranked play.", "The mean of your best Normal scores across the family’s games you’ve played, 2 games at least; ranked players also see the family rating as a figure."),
    ("Stars by game: every game, or only families you’ve started?", "Families you’ve started, one at a time on a chip row, each game an object tile with three stars and the crown."),
    ("New (v2). The Shop’s shelves show all 44 items on sale. Make every one buyable any day, or only Today’s four (today’s daily shop)?", "Every item buyable any day from its shelf, at its listed price; Today stays as the day’s featured four and the set keeps its week. Nothing scarce or timed for anything sold for coins. This changes the purchase rule, so PR 10.8 would then need the full suite (payments). If you’d rather keep the daily rotation, the shelves show the rest with “In the shop on …” and no buy button."),
    ("New (v2). The Tournaments section while tournaments are off (everyone but testers today).", "One calm card, “Tournaments open soon”, naming the Arena, Score Attack and the Category Cup, plus any scheduled public game. The season’s end moves into the standing panel and the Daily’s close stays on Home, so nothing shows twice."),
    ("New (v2). The colours Joe asked for go beyond DESIGN.md’s three places for category colour (the brain profile, Featured’s glow, the poster’s wash) and add a tier wash. Record them?", "Yes: PR 10.10 adds them to DESIGN.md as named exceptions, each with its strength (washes 5–22 %, glows as today’s .hp-daily), so later screens don’t copy them as a general rule."),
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
.radar .rmed{fill:none;stroke:var(--t3);stroke-width:1.5;stroke-dasharray:4 3}.radar text{fill:var(--t2);font-size:14px;font-weight:600}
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
.gsub{font-size:14px;color:#B5C6DD;font-weight:600;display:flex;gap:6px;align-items:center}.st{display:inline-flex;gap:1px;vertical-align:-1px}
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
/* v2: today's glow kept (home-play.css: .hp-daily and .hp-friends-play) */
.t3{background:radial-gradient(90% 70% at 100% 100%,color-mix(in srgb,var(--hl) 22%,transparent),transparent 70%),var(--a-s1);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--hl) 35%,var(--a-line))}
.light .t3{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--hl) 35%,var(--a-line))}
.dp .t3i{background-size:cover;background-position:center 46%}
.glowf{background:radial-gradient(70% 120% at 0% 50%,color-mix(in srgb,#16C35B 16%,transparent),transparent 70%),var(--a-s1);box-shadow:inset 0 0 0 1px color-mix(in srgb,#16C35B 30%,var(--a-line))}
.light .glowf{box-shadow:inset 0 0 0 1px color-mix(in srgb,#0B6F33 30%,var(--a-line))}
/* v2: Games, All by category */
.seg.side{margin-top:-6px}
.sh h4 .dia{margin-right:9px;vertical-align:3px}
.allgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:-4px}
.allgrid .gt{width:auto!important;height:auto!important;aspect-ratio:132/164}
.allgrid .tn{font-size:12px;line-height:14px;bottom:8px}.allgrid .tst{bottom:23px}.allgrid .tst i{width:11px;height:11px}
.allgrid .mo{width:22px;height:22px;top:6px;right:6px}.allgrid .mo svg{width:13px;height:13px}
/* v2: the poster's category wash under the art */
.wash{background:linear-gradient(180deg,color-mix(in srgb,var(--c) 16%,transparent) 0,color-mix(in srgb,var(--c) 5%,transparent) 260px,transparent 420px)}
.light .wash{background:linear-gradient(180deg,color-mix(in srgb,var(--c) 14%,transparent) 0,transparent 380px)}
.gp .pgc.wash{padding-top:14px}.dkgr.wash{padding:16px;border-radius:16px}
/* v2: Compete, the tier's wash */
.cwash{min-height:100%;background:radial-gradient(150% 460px at 100% 0,color-mix(in srgb,var(--tc) 24%,transparent),transparent 75%)}.cwash .kick.tier{color:var(--tc)}.light .cwash .kick.tier{color:var(--a-gink)}
.light .cwash{background:radial-gradient(120% 340px at 100% 0,color-mix(in srgb,var(--tc) 22%,transparent),transparent 72%)}
.light .cwash[style*="E2C07A"]{--tc:#B48A2E}
.std{background:color-mix(in srgb,var(--tc,transparent) 6%,var(--a-s1))}
.hmeta.s{font-size:13px;color:var(--a-t3);margin-top:2px}
.tcalm{display:flex;gap:12px;align-items:center;background:var(--a-s1);border-radius:16px;padding:12px 14px}.tcalm>div{display:flex;flex-direction:column;gap:2px}.tcalm b{font-size:16px}
.tcalm .tro{width:40px;height:50px;flex:none}
.light .tcalm{box-shadow:0 0 0 1px var(--a-line)}
/* v2: the Shop */
.iprev{display:block;height:auto;aspect-ratio:4/3;border-radius:10px;background:#0B1124 center/contain no-repeat;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)}
.item{position:relative;background:var(--a-s1);border-radius:14px;padding:7px 7px 9px;display:flex;flex-direction:column;gap:2px;flex:none}
.item b{font-size:14px;line-height:18px;font-weight:700;min-height:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:5px}
.ik{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--a-t3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rd{width:7px;height:7px;transform:rotate(45deg);flex:none;background:var(--rc)}
.r-epic{--rc:#E2C07A}.r-elite{--rc:#A99BFF}.r-legendary{--rc:#AEEAF7}
.light .r-epic{--rc:#7A5C1C}.light .r-elite{--rc:#5B4BC4}.light .r-legendary{--rc:#0D6478}
.item.l{width:150px;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--rc) 40%,transparent)}.item.l .iprev{aspect-ratio:1}
.light .item.l{box-shadow:0 0 0 1px color-mix(in srgb,var(--rc) 45%,var(--a-line))}
.item.s{width:124px}.item.s b{font-size:13px}
.item .pr{font-size:14px;margin-top:2px}
.inote{position:absolute;left:12px;top:12px;font-size:11px;font-weight:700;color:#EEF2FF;background:rgba(6,8,15,.75);padding:1px 6px;border-radius:6px}
.items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.items.four{grid-template-columns:repeat(4,minmax(0,1fr))}.items.five{grid-template-columns:repeat(5,minmax(0,1fr))}
.items .item.m .iprev{aspect-ratio:16/10}
.ishelf{display:flex;gap:8px;overflow:hidden;margin-right:-20px}
.sgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:4px 0 10px}
.st{display:flex;flex-direction:column;gap:1px}.st b{font-size:13px;line-height:17px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.st .cap{font-size:12px;line-height:15px}
.st .iprev{aspect-ratio:4/3}
.sfoot s{color:var(--a-t3);text-decoration-thickness:1.5px}
.setc2{flex:none;width:176px;background:var(--a-s1);border-radius:14px;padding:7px;display:flex;flex-direction:column;gap:2px}
.sct{display:grid;grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr;gap:4px;height:92px;margin-bottom:5px}.sct .iprev{aspect-ratio:auto;height:100%}.sct .iprev:first-child{grid-row:span 2}
.setc2 b{font-size:15px}
.light .item,.light .setc2{box-shadow:0 0 0 1px var(--a-line)}
.cardimg.framed{box-shadow:0 0 0 4px #EAF6FF,0 0 0 6px #9CC7F5,0 0 18px 2px rgba(174,234,247,.55)}
.ps .mini.framed{box-shadow:0 0 0 3px #EAF6FF,0 0 0 4px #9CC7F5}
/* v2: brain profile in family colours */
.bb .dia{background:var(--c)}.bt i{background:var(--c)}
.radar .ryou{fill:rgba(226,192,122,.18);stroke:rgba(226,192,122,.55);stroke-width:1.5}
.light .radar .ryou{fill:rgba(122,92,28,.14);stroke:rgba(122,92,28,.5)}
.light .radar .rg{stroke:#D6DBE8}.light .radar text{fill:#39425F}.light .radar .rmed{stroke:#59617F}
.radar .rdot{stroke:var(--a-s1,#0F1424);stroke-width:2}
.rkey{margin:2px 0 4px;text-align:center}
.dkbr{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:center}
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
         ("Today’s three (v2: Joe’s changes)", ul(["Daily Puzzle, Daily Arcade and Featured (the game of the day), always in that order.", "Each keeps today’s soft gradient and glow: Daily Puzzle in Word blue, Daily Arcade in cyan, Featured in its game’s category colour (Cue Ball: Sports green). Play friends keeps its green glow.", "Daily Puzzle’s art is a finished jigsaw of the Joulz logo (a Blender render, scripts/home-jigsaw/jigsaw.py, in PR 10.1).", "A cyan tick on each one done today; the flame and count on the section line, lit once today counts."])),
         ("Kept from today", ul(["Play friends (Create, Join) and Jump back in, under the three.", "The top line keeps the avatar, name and coins (where the Shop is on); the streak moves from it to the Today line, so nothing shows twice."]))],
        "<div class=rowph>" + hero_states + "</div>" + dk_home()))
    # Games
    mood_rows = "".join(f"<tr><td><b>{esc(m)}</b></td><td>{esc(s)}</td><td>{c}</td></tr>" for (m, s, _), c in zip(MOODS, MOOD_COUNTS))
    bands.append(page_band("games", "Games",
        "Mood shelves in place of family shelves: the same 83 games, grouped by how you feel like playing. Game of the week leads. The two personal shelves sit above the moods. Tiles use the approved v5 frame (name bottom left, wide and heavy; stars above it; the motif chip top right); the six v5 renders are real, the rest show today’s art in the new frame, marked “old art”, until stage 12 draws them.",
        quad(games_page, "games") + [phone(games_page(), 390, "dark", "games", 520, label="390 × 844, dark, scrolled: the moods"),
                                     phone(games_all_page("puzzles"), 375, "dark", "games", label="All: Puzzles, by category, 375 dark"),
                                     phone(games_all_page("puzzles"), 390, "light", "games", 860, label="All: Puzzles scrolled to Logic, 390 light"),
                                     phone(games_all_page("arcade"), 390, "dark", "games", label="All: Arcade, by group, 390 dark"),
                                     phone(games_all_page("arcade"), 375, "light", "games", 420, label="All: Arcade scrolled, 375 light")],
        [("Moods (each active game once)", f'<div class="scroll"><table><thead><tr><th>Mood</th><th>What’s in it</th><th>Games</th></tr></thead><tbody>{mood_rows}<tr><td><b>Total</b></td><td></td><td>83</td></tr></tbody></table></div>'),
         ("Personal shelves", ul(["Close to a star: your best on a level is 150 to 174 (from the server’s practice progress).", "Not tried yet: games with no counted play. Both hide when empty."])),
         ("Game of the week", ul(["One game a UK week (Monday 00:00), worked out on the phone, the same for everyone.", "The day’s Featured game skips it, so Home and Games never show the same game.", "Its own art at full width, the name in the tile’s type, best and stars, gold Play."])),
         ("All (v2: Joe’s change)", ul(["Shelves · All stays; All now has the Puzzles | Arcade switch (counts from the registry: 51 and 32) and lists every game under its category or group heading, three across, in the v5 frame.", "Puzzles: Word, Number, Speed, Attention, Pattern, Logic. Arcade: Retro, Action, Strategy, Sports, Cards & Board.", "The side is remembered as today’s (duelz-practice-side:v1)."])),
         ("Kept", ul(["The search and the star total in the header.", "The tile still flies to its page (stage 11)."]))],
        dk_games()))
    # Game page
    bands.append(page_band("gamepage", "A game’s page: the poster",
        "A poster for each game: its own art large, the name over the fade, the motif chip, best and stars, four difficulty pips and one gold Play. Per-game leaderboards come after the beta, so the UK top 3 is left out and the stats close up with no gap.",
        [phone(game_page(2, 375), 375, "dark", "games", pin=GP_PIN), phone(game_page(), 390, "dark", "games", pin=GP_PIN), phone(game_page(2, 375), 375, "light", "games", pin=GP_PIN), phone(game_page(), 390, "light", "games", pin=GP_PIN),
         phone(game_page(2, 375), 375, "dark", "games", 250, pin=GP_PIN, label="375 × 667, dark, scrolled: the pips and the two small buttons")],
        [("The poster", ul(["v2: under the art, a light wash of the game’s category colour fades down behind the goal, stats and pips (Logic teal for Box Six), in both themes.", "Gold Play is pinned above the tab bar, so it is on the first screen at every size.", "Stage 12’s render, 232 px tall on a 375 × 667 phone and 300 px from 390 × 844 (a 720 px source for sharp 2× and 3× screens).", "The poster stays dark in the light theme: it is game art.", "The tile’s flight from Games lands on the poster’s art."])),
         ("Difficulty pips", ul(["Easy, Normal, Hard, Expert as a radio group in the level colours, each carrying its star (or Expert’s crown) when earned.", "The chosen level names its lever in one line; the gold button says it: “Play Hard”.", "The lever pictures move into How to play."])),
         ("Left out for now", ul(["UK top 3 (per-game boards, stage 7 PR 5, after the beta).", "This week’s hill deal (stage 7 PR 6), see question 9."]))],
        dk_gamepage()))
    # Compete
    bands.append(page_band("compete", "Compete",
        "Your standing (emblem, tier, rating, the bar to the next division, the season’s end, Find a match), Tournaments, then the boards. The page carries a soft wash in your tier’s colour. The dark mock-ups show it with tournaments, the light ones without; the boards are stage 7’s, unchanged.",
        [phone(compete_page(True), 375, "dark", "tournaments"), phone(compete_page(True), 390, "dark", "tournaments"),
         phone(compete_page(False), 375, "light", "tournaments"), phone(compete_page(False), 390, "light", "tournaments"),
         phone(compete_page(True, "placed", "storm"), 390, "dark", "tournaments", label="390 × 844, dark: a Storm player’s wash"),
         phone(compete_page(False, "off"), 390, "dark", "tournaments", label="390 × 844, dark: ranked play not open yet (no tier, no wash)")],
        [("Standing", ul(["Placed: the tier’s emblem art, the tier word from tiers.ts, the rating at score size, the gold bar, “122 to Volt I” and the week’s change (cyan, with its arrow).", "Placement: five pips; stage 7’s sealed emblem drops in when its PR 3 lands.", "Ranked play not open: a calm panel, your best Daily place this week, gold “Play today’s Daily”."])),
         ("Tournaments (v2: renamed from Tonight)", ul(["So Compete reads as ranked matches and tournaments together.", "With tournaments: live and coming events, soonest first, UK times; stage 9’s PR 7 owns their content.", "Without: one calm card, “Tournaments open soon”, naming the three, plus any scheduled public game (question 22). The season’s end moved into the standing panel; the Daily’s close stays on Home."])),
         ("The tier’s wash (v2)", ul(["A soft radial wash from the top right in the tier’s own token (--jz-tier-*), about 24 % at its brightest in dark and 22 % in light; the standing panel takes a 6 % tint and the tier word its tier colour.", "No tier yet (placement or ranked play not open): no wash."])),
         ("Boards", ul(["Stage 7’s boards as they are: Friends, Country, Global, opening on you with the gap.", "Stage 10 edits no leaderboard file."]))],
        dk_compete()))
    # Shop
    scrim = '<span class="scrim"></span>'
    bands.append(page_band("shop", "Shop",
        "v2, bulked out: the week’s set at the top with all six items shown, Today’s four as large cards, a Legendary shelf, then one shelf per kind holding every item on sale (44: shop items not withdrawn and not for a retired game), then the themed sets. Every card shows the item’s real picture (public/shop), its name, kind, a rarity diamond and the price. Try-on for anything, on your card or on the podium. No random boxes anywhere.",
        quad(shop_page, "shop") + [phone(shop_page(), 390, "dark", "shop", 600, label="390 × 844, dark, scrolled: Today and Legendary"),
                                   phone(shop_page(), 390, "dark", "shop", 1240, label="390 × 844, dark, scrolled: the shelves"),
                                   phone(shop_page(), 375, "light", "shop", 1760, label="375 × 667, light, scrolled: game skins and themed sets"),
                                   phone(shop_page(), 390, "dark", "shop", 0, overlay=scrim + tryon_page("card"), label="Try-on: on your card"),
                                   phone(shop_page(), 375, "light", "shop", 0, overlay=scrim + tryon_page("card"), label="Try-on: on your card, 375 light"),
                                   phone(shop_page(), 390, "dark", "shop", 0, overlay=scrim + tryon_page("podium"), label="Try-on: on the podium")],
        [("Layout and counts (v2)", ul(["First screen: the week’s set (6 items in a 3 × 2 grid, the struck-through total beside the set price, one gold button).", "Today: 4 large cards, 2 × 2 (today’s daily shop).", "Legendary: 6, larger, a fine rim in the Legendary colour.", "Shelves, sideways, about 2.7 cards visible so the next one shows: Card art 8, Frames and name colours 9, Avatar finishes 6, Celebrations and reactions 6, Card backs and tile styles 5, Game skins 10.", "Themed sets: the bundles whose every item is on sale (Card Table, Hologram, Sports Day, City Lights).", "Rarity is a small diamond and a word, never a coloured card: the pictures carry the colour."])),
         ("Try-on", ul(["Your own card (stage 6’s FullCard) wearing the item, at the sheet’s full height.", "On the podium: a still from stage 8’s podium with your card on top; until stage 8’s PR 3, the card try-on ships alone.", "Game skins keep today’s in-game previews."])),
         ("Themed sets", ul(["Sets are data over kept items (withdrawn items never appear; a bundle holding one isn’t offered, today’s rule).", "Each set lists every item with its picture and price before any buy button.", "Whether the shelves’ items are buyable every day is question 21."])),
         ("Contents first", ul(["A check proves no purchasable thing exists without its full contents list.", "No mystery, chance or random reward of any kind."]))],
        dk_shop()))
    # You
    bands.append(page_band("you", "You",
        "Your card, huge, then the cabinet, badges, the brain profile and stars by game. The card is stage 6’s FullCard at the page’s width (343 px on a 375 phone): the whole first screen is you. The card stays dark in the light theme, as every card does.",
        [phone(you_page(), 375, "dark", "profile"), phone(you_page(), 390, "dark", "profile"), phone(you_page(), 375, "light", "profile"), phone(you_page(), 390, "light", "profile"),
         phone(you_page(), 390, "dark", "profile", 560, label="390 × 844, dark, scrolled: cabinet, badges, the radar"),
         phone(you_page(), 390, "dark", "profile", 1120, label="390 × 844, dark, scrolled: the radar and the bars"),
         phone(you_page(), 375, "light", "profile", 1640, label="375 × 667, light, scrolled: the bars and stars by game")],
        [("Card and cabinet", ul(["The card at the width less 40 px, Customise under it (quiet: the page’s gold is left for nothing).", "The cabinet: real trophies and room medals on one lit shelf, never placeholders; hidden without any."])),
         ("Badges and stars", ul(["Earned badges first, four across; the count opens the collection.", "Stars by game: one family at a time on a chip row, each game an object tile (no name in the art, below 100 px) with three stars and Expert’s crown."])),
         ("Brain profile (v2: both)", ul(["The radar first (your filled shape with its faint gold outline, each point in its family’s colour, the UK median dashed), then the compare bars.", "Each bar in its family’s colour, the median a fine white tick, the score at the end.", "A new use of category colour beyond DESIGN.md’s three places: PR 10.10 records it there as Joe’s exception.", "“Play 2 to show” for a family with fewer than two games played; on the radar it sits at the centre with no dot."]))],
        dk_you()))

    brain_cmp = (f'<section class="band" id="brain"><div class="wrap"><h2>Brain profile: both, in family colours</h2>'
                 f'<p>Joe kept both. The radar gives the shape at a glance; the bars give the exact numbers. Both draw each family in its own colour, and the median stays neutral.</p><div class="cmp">'
                 f'<div class="panel" style="background:#0F1424;--a-s1:#0F1424"><h3>Radar</h3>{radar()}<p class="meta">Filled shape: you (faint gold outline). Dots: each family’s colour. Dashed: the UK median.</p></div>'
                 f'<div class="panel" style="--a-s1:#0F1424;--a-s2:#1E2640;--a-t1:#EEF2FF;--a-t2:#B5C6DD;--a-t3:#8F9BBF;--a-line:#1E2640;background:#0F1424"><h3>Compare bars</h3>{brain_bars(11)}</div>'
                 f'<div class="note"><h3>Reading it</h3>{ul(["You and the median differ by shape (filled shape against dashed line; bar against tick), never by colour alone.", "Bars sort by strength, so the top row is your best family.", "Screen readers get the bars as a list (“Logic 168, median 131”); the radar is one labelled picture.", "Families you have not played twice show as an empty row and sit at the radar’s centre."])}</div></div></div></section>')

    pr_rows = "".join(f'<tr><td><b>{n}</b></td><td><b>{esc(t)}</b><br>{esc(w)}</td><td>{esc(f)}</td><td>{esc(c)}</td><td class="{"yes" if v.startswith("Yes") else "no"}">{esc(v)}</td></tr>' for n, t, w, f, c, v in PRS)
    dep_rows = "".join(f"<tr><td><b>{esc(a)}</b></td><td>{esc(b)}</td></tr>" for a, b in DEPS)
    qs = "".join(f'<div class="q"><span class="n">{i}</span><div><b>{esc(q)}</b><div class="rec">{esc(r)}</div></div></div>' for i, (q, r) in enumerate(QUESTIONS, 1))
    plan = (f'<section class="band" id="prs"><div class="wrap"><h2>The PRs, in order</h2>'
            f'<p>Ten PRs. Each is a draft from main with a status note at its top, its own review shots (375 × 667 and 390 × 844, dark and light, plus a computer view) and its screens in theme-check and no-wrap-check through its own <code>scripts/screens/&lt;area&gt;.ts</code> (never THEME_SCREENS). Under the current process only PRs that change migrations, or the logic of accounts, ratings or payments, need the full suite: 10.1 (its server read), 10.6 and 10.7. Every other PR goes through the merge captain’s quick side. 10.1 has started; 10.2–10.6 can start now; 10.7 waits for privacy sign-off in review; 10.8’s podium tab waits for stage 8 PR 3; 10.9 waits for stage 12.</p>'
            f'<div class="scroll"><table><thead><tr><th>PR</th><th>What it includes</th><th>Files</th><th>Checks</th><th>Full suite</th></tr></thead><tbody>{pr_rows}</tbody></table></div></div></section>'
            f'<section class="band" id="deps"><div class="wrap"><h2>Where pages depend on other stages</h2><p>Stage 10 keeps clear of stages 3, 4, 7 and 8’s open work: it edits none of their files and waits where it needs them.</p>'
            f'<div class="scroll"><table><tbody>{dep_rows}</tbody></table></div></div></section>'
            f'<section class="band" id="questions"><div class="wrap"><h2>Questions for Joe</h2><p>1–20 approved as written on 3 Dec 2026 (some may change in tuning week); 13 and 17 changed by Joe. 21–23 are new in version 2, each with one recommendation.</p>{qs}</div></section>')

    head = f"""<header class="band top"><div class="wrap topgrid"><div>
<p class="meta">Stage 10 plan, version 2, 3 Dec 2026. From main fa2117ba. Approved by Joe with seven changes, drawn here; PR 10.1 has started.</p>
<h1>The tab pages</h1>
<p class="lede">Home that changes with your day, Games as moods and posters, Compete as your standing and tonight, a Shop you can try on, and You as your card, your cabinet and how your brain plays.</p>
<p>Every phone is drawn at true pixel size with the real tokens, the approved v5 tiles, stage 6’s player card and the reward art. Tabs are today’s: Home, Games, Compete, Shop, You. Nothing here touches a game screen, so no board gets smaller.</p>
<nav class="toc"><a href="#home">Home</a><a href="#games">Games</a><a href="#gamepage">Game page</a><a href="#compete">Compete</a><a href="#shop">Shop</a><a href="#you">You</a><a href="#brain">Brain profile</a><a href="#prs">The PRs</a><a href="#deps">Dependencies</a><a href="#questions">Questions</a></nav>
</div><div class="facts"><div><b>10</b><span>PRs, 3 needing the full suite</span></div><div><b>6</b><span>pages, each in 4 phone views and a computer view</span></div><div><b>0</b><span>boards made smaller</span></div><div><b>{len(QUESTIONS)}</b><span>questions, each with a recommendation</span></div></div></div></header>"""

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
