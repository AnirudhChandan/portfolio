"""404 art in public/3d/: the gold line ends and the request light has dropped off it into the dark.

Run: blender -b -P blender/notfound.py   (a few seconds)
"""
import sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "3d"


def halo(loc, r, amount):
    """A see-through sphere that tints toward gold at its centre: the soft glow round the light."""
    m = bpy.data.materials.new("halo")
    t, n = m.node_tree, m.node_tree.nodes
    n.remove(n["Principled BSDF"])
    face, mix = n.new("ShaderNodeLayerWeight"), n.new("ShaderNodeMixShader")
    inv, fall, amt = (n.new("ShaderNodeMath") for _ in range(3))
    inv.operation, inv.inputs[0].default_value = "SUBTRACT", 1
    fall.operation, fall.inputs[1].default_value = "POWER", 24
    amt.operation, amt.inputs[1].default_value = "MULTIPLY", amount
    glow = n.new("ShaderNodeEmission")
    glow.inputs["Color"].default_value = (*linear(T["gold"]), 1)
    glow.inputs["Strength"].default_value = T["glow"] / 4
    t.links.new(face.outputs["Facing"], inv.inputs[1])
    t.links.new(inv.outputs[0], fall.inputs[0])
    t.links.new(fall.outputs[0], amt.inputs[0])
    t.links.new(amt.outputs[0], mix.inputs[0])
    t.links.new(n.new("ShaderNodeBsdfTransparent").outputs[0], mix.inputs[1])
    t.links.new(glow.outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], n["Material Output"].inputs[0])
    MATS["halo"] = m
    ball("halo", loc, r)


for theme in ("night", "morning"):
    setup(theme, 400, 800)
    mat("dim", T["gold"], 0.4, 0, emit=T["glow"] * 0.15)
    mat("line", T["gold"], 0.26, 1.0, emit=T["glow"] * 0.08)
    end = (0, 0, 0.45)
    tube([(0, 0, 3), end], 0.014, "line")
    ball("line", end, 0.024)
    fall = lambda s: Vector((0.3 * s, 0, end[2] - 0.1 * s - 1.2 * s * s))  # noqa: E731
    dots([(fall(s), 0.006 + 0.014 * s) for s in (0.22, 0.38, 0.52, 0.64, 0.75, 0.85)], "dim")
    ball("glow", fall(1), 0.05)
    if theme == "night":  # on Morning's pale ground a glow reads as a smudge
        halo(fall(1), 0.26, 0.4)
    rig((0, 0, 0))
    camera((0.28, -7, 0.3), (0.28, 0, -0.15), fov=19.5)
    render(OUT / f"404-{theme}.webp")
