"""python pads.py <out dir>: the four surfaces the cave deals, each one long stretch (11 units), for bake3d.ts. pad1 crystal, pad2 rough, pad3 crumbling, pad4 and pad5 gold."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import cave as K
import lava as L
bpy.ops.wm.read_factory_settings(use_empty=True)
K.export(os.path.join(sys.argv[1], "pads.glb"), [L.stretch(1, 11.0, "pad1"), L.stretch(2, 11.0, "pad2"), L.stretch(3, 11.0, "pad3"), L.stretch(1, 11.0, "pad4", True), L.stretch(1, 11.0, "pad5", True)])
