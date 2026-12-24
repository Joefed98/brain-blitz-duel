"""The line-up: all sixteen on a studio stage, so the hats, shirts, frames and colours can be compared."""
from props import *
ROW1 = ["sam", "priya", "jo", "nkechi", "ali", "kit", "bart", "freya"]; ROW2 = ["rowan", "hana", "bilal", "oskar", "dev", "tamsin", "lu", "marcus"]
PO = ["cheer", "stand", "brace", "fist", "stand", "run", "stand", "star", "fist", "cheer", "stomp", "run2", "stand", "brace", "cheer", "stand"]; EX = ["happy", "grin", "roar", "fierce", "calm", "fierce", "smug", "happy", "grin", "happy", "roar", "worry", "smug", "fierce", "happy", "grin"]
def lineup():
    world([(-1, "#26324E"), (0, "#4a5f96"), (.3, "#2f3d66"), (1, "#1F2A43")], k=.9); obj(grid(1, 1, lambda u, v: ((u - .5) * 80, (v - .5) * 60, 0)), mat("#2b3a60", .28, coat=.5)); obj(box(19.5, 3.4, 1.55, .1), mat("#33415F", .4, coat=.4), (0, 3.6, .77)); obj(box(19.5, .06, .10, .02), glow("#52E0FF", 5), (0, 1.88, 1.45))
    light("AREA", (-7, -14, 11), (0, 0, 1), 2900, "#fff4e4", 7); light("AREA", (10, -8, 8), (0, 0, 1), 1100, "#cfe0ff", 6); light("AREA", (0, 10, 9), (0, 0, 2), 1900, "#8fb0ff", 10)
    ms = [mascot(id, ((i - 3.5) * 2.28, 0, 0), .05 * (3.5 - i), PO[i], EX[i], 1.18) for i, id in enumerate(ROW1)] + [mascot(id, ((i - 3.5) * 2.28, 3.5, 1.55), .05 * (3.5 - i), PO[i + 8], EX[i + 8], 1.18) for i, id in enumerate(ROW2)]
    camera((0, -20.5, 5.6), (0, 1.2, 2.45), 48); return ms
FRAMES = {"lineup": lineup}
