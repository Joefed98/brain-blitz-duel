"""The performance box: a stadium scoreboard with five windows, rendered on clear film. The words and marks go on in HTML."""
from props5 import *
def plate():
    reset(); st, g = STEEL(), GUN(); W, H = 3.56, 5.10
    obj(box(W - .10, H - .30, .16, .10), g, (0, -.12, 0)); obj(box(W - .22, H - .42, .05, .08), st, (0, -.12, .09)); obj(box(W - .30, H - .50, .04, .06), mat("#070c1e", .35, spec=.4), (0, -.12, .115))
    obj(box(W - .46, 1.12, .03, .04), mat("#03060f", .12, coat=1), (0, 1.55, .145)); [obj(box(W - .46, .014, .02, .003), glow(CYAN, 5), (0, 1.55 + s * .565, .16)) for s in (-1, 1)]
    for i in range(5):  # the windows
        y = 2.55 - 1.785 - i * .50; obj(box(W - .56, .43, .03, .03), st, (0, y, .125)); obj(box(W - .60, .39, .03, .02), mat("#0a1434", .10, coat=1, emit="#10246c", ek=.35), (0, y, .138))
    for i in range(5):  # the lamp crown
        x = (i - 2) * .56; obj(box(.44, .15, .10, .02), g, (x, 2.43, .04)); [obj(blob(1, 1, 12, 8), glow("#ffffff", 16 if i != 9 else 0), (x + (j - 1.5) * .10, 2.43, .10), s=.033) for j in range(4)]
    for x in (-1, 1):
        for y in (-2.45, 2.15): obj(cyl(.045, .03, .006, 20), st, (x * (W / 2 - .17), y, .11))
    light("AREA", (-2, 3.5, 4), (0, 0, 0), 190, "#dbe8ff", 2.4); light("AREA", (2.5, -3, 3.5), (0, -.5, 0), 60, "#ffd79a", 2.0); light("AREA", (0, 2.6, .9), (0, .9, .1), 22, "#ffffff", 1.6)
    cam = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", cam); C.scene.collection.objects.link(o); cam.type = "ORTHO"; cam.ortho_scale = 5.10; o.location = (0, 0, 8); C.scene.camera = o; r = C.scene.render; r.resolution_x, r.resolution_y, r.resolution_percentage = 1068, 1530, 100
plate(); go("board", 64, clear=True)
