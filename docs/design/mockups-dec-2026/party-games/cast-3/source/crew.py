"""The figure in Blender. Round two's own assembler, given this round's people, poses and materials."""
import moves, sys, types
import cloths as _c
sys.modules["stances"], sys.modules["finishes"] = moves, _c
from figure import *
