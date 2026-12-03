"""One Request World: the whole site as one gold line a request travels down, authored here and exported for the browser.

Writes public/3d/world.glb (shapes plus the camera's keyframed journey, which the site scrubs with scroll and page
changes) and a still per stop, public/3d/world-<stop>-<theme>.webp (pictures, and the backup when 3D is off).
Layout and the timeline's frame numbers live in src/lib/world.json, which the browser reads too.
The line runs down the screen, the way the page scrolls; the camera travels beside it, so the line stays at the
right of the view and the text column stays clear. Stops: home (a browser window), work (a small building per
case study), blog (a log entry per post), lab (the database core), contact (the camera pulls back while the light
returns to the browser).
Run: blender -b -P blender/world.py   (about a minute)
"""
import json, sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kit import *  # noqa: E402,F403

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "3d"
W = json.loads((ROOT / "src" / "lib" / "world.json").read_text())
LINE = [Vector(p) for p in W["line"]]
OFFSET = Vector(W["camera"]["offset"])
LOW = dict(segments=48, sides=8)  # the browser downloads this model, so keep it light


def box(m, at, size, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot)
    o = bpy.context.object
    o.scale = size
    o.data.materials.append(MATS[m])
    return o


def along(a, b, n):
    """n evenly spaced points on the line between LINE[a] and LINE[b]."""
    return [LINE[a].lerp(LINE[b], (i + 0.5) / n) for i in range(n)]


def building(shape, at):
    x, y, z = at
    cyl("gold", (x, y, z - 0.32), 0.42, 0.04, verts=32)
    if shape == "screen":
        box("body", (x, y, z), (0.8, 0.05, 0.5))
        box("gold", (x, y + 0.03, z), (0.84, 0.02, 0.54))
    elif shape == "sheets":
        for k in range(3):
            box("body" if k < 2 else "gold", (x + 0.04 * k, y, z - 0.22 + 0.09 * k), (0.5, 0.36, 0.03))
    elif shape == "drum":
        for k in range(3):
            cyl("body", (x, y, z - 0.2 + 0.17 * k), 0.32, 0.14, verts=32)
        torus("gold", (x, y, z + 0.07), 0.32, 0.01, **LOW)
    elif shape == "tree":
        box("body", (x, y, z + 0.1), (0.36, 0.04, 0.2))
        for dx in (-0.25, 0.25):
            box("body", (x + dx, y, z - 0.2), (0.3, 0.04, 0.18))
            tube([(x, y, z), (x + dx, y, z - 0.11)], 0.008, "gold", resolution=2)
    elif shape == "barrier":
        box("body", (x - 0.3, y, z - 0.08), (0.12, 0.12, 0.45))
        box("gold", (x + 0.05, y, z + 0.18), (0.8, 0.04, 0.04), rot=(0, rad(-25), 0))
    else:  # ring: a gateway with messages queued through it
        torus("gold", (x, y, z), 0.3, 0.025, **LOW).rotation_euler = (rad(90), 0, 0)
        dots([((x - 0.45 + 0.18 * k, y, z), 0.05) for k in range(6)], "glow", subdivisions=1)


def build():
    tube([tuple(p) for p in LINE], 0.014, "gold", resolution=2)
    # home: a browser window; the request is born at its bottom edge
    x, y, z = LINE[0]
    box("body", (x, y, z + 0.6), (1.6, 0.05, 1.0))
    box("gold", (x, y + 0.03, z + 0.6), (1.64, 0.02, 1.04))
    dots([((x - 0.7 + 0.1 * k, y - 0.04, z + 1.02), 0.025) for k in range(3)], "glow", subdivisions=1)
    # work: a building per case study, alternating sides of the line, staggered in depth
    stops = along(2, 3, W["counts"]["works"])
    for i, p in enumerate(stops):
        side = Vector((0.95 if i % 2 else -0.95, (i % 3 - 1) * 0.5, 0))
        building(W["shapes"][i], p + side)
        tube([tuple(p), tuple(p + side * 0.55)], 0.006, "gold", resolution=2)
    # blog: a log entry per post, a teal ribbon beside the line
    entries = along(4, 5, W["counts"]["posts"])
    for p in entries:
        box("teal", tuple(p + Vector((0.6, 0, 0))), (0.3, 0.04, 0.2))
        tube([tuple(p), tuple(p + Vector((0.45, 0, 0)))], 0.005, "gold", resolution=2)
    # lab: the line ends in the database core; PyDB's pages float behind it and the rate-limit jar stands beside it
    core = LINE[6] - Vector((0, 0, 0.3))
    for k in range(3):
        cyl("body", (core.x, core.y, core.z - 0.25 - 0.47 * k), 0.9, 0.42, verts=48)
        torus("gold", (core.x, core.y, core.z - 0.04 - 0.47 * k), 0.9, 0.014, **LOW)
    for dx, dz in ((-1.5, 0.5), (-1.85, -0.05), (-1.15, -0.05)):
        box("body", (core.x + dx, core.y + 1.6, core.z + dz), (0.42, 0.04, 0.24))
    for dz in (-0.95, 0.15):
        torus("gold", (core.x + 1.35, core.y - 0.4, core.z + dz), 0.26, 0.012, **LOW)
    dots([((core.x + 1.35 + (0.07 if k % 2 else -0.07), core.y - 0.4, core.z - 0.85 + 0.19 * k), 0.08) for k in range(5)],
         "glow", subdivisions=1)
    return stops, entries, core


def pose(look):
    """Beside the line, looking straight at it, so the line holds its place on screen as the camera moves."""
    at = look + OFFSET
    return at, Vector((at.x, look.y, look.z))


def keyframes(stops, entries, core):
    """The camera's journey. Frame numbers come from world.json, so the page knows where each stop is."""
    F = W["frames"]
    keys = [(F["home"][0], LINE[0] + Vector((0, 0, 0.6))), (F["home"][1], LINE[1])]
    for (a, b), pts in ((F["work"], stops), (F["blog"], entries)):
        keys += [(a + (b - a) * i / (len(pts) - 1), p) for i, p in enumerate(pts)]
    keys += [(F["lab"][0], core), (F["lab"][1], core - Vector((0, 0, 0.7)))]
    poses = [(f, *pose(look)) for f, look in keys]
    # contact: pull back from the core, then frame the top of the line so the response is seen arriving home
    # (looking left of the line keeps it on the right of the screen, clear of the text, as at every other stop)
    home = LINE[0].lerp(LINE[6], 0.13)
    back, far = core - Vector((2.6, 0, 0)), home - Vector((4.3, 0, 0))
    poses += [(F["contact"][0], back + Vector((0, -11, 3)), back), (F["contact"][1], far + Vector((0, -18, 1)), far)]
    c = bpy.data.cameras.new("journey")
    c.lens = W["camera"]["lens"]
    cam = link(bpy.data.objects.new("journey", c))
    cam.rotation_mode = "QUATERNION"
    for f, at, look in poses:
        cam.location = at
        cam.rotation_quaternion = (look - at).to_track_quat("-Z", "Y")
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_quaternion", frame=f)
    bpy.context.scene.camera = cam
    bpy.context.scene.frame_end = int(F["contact"][1])
    return poses


def shoot(poses, frame, name, theme):
    bpy.context.scene.frame_set(frame)
    look = min(poses, key=lambda p: abs(p[0] - frame))[2]
    for o in [o for o in bpy.data.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(o)
    rig(tuple(look))
    render(OUT / f"world-{name}-{theme}.webp")


STILLS = {"home": 0, "work": 105, "blog": 220, "lab": 300, "contact": 400}

for theme in ("night", "morning"):
    setup(theme, 1600, 1000)
    bpy.context.scene.render.fps = W["fps"]
    poses = keyframes(*build())
    for name, frame in STILLS.items():
        shoot(poses, frame, name, theme)
    if theme == "night":
        for o in [o for o in bpy.data.objects if o.type == "CURVE"]:
            bpy.ops.object.select_all(action="DESELECT")
            bpy.context.view_layer.objects.active = o
            o.select_set(True)
            bpy.ops.object.convert(target="MESH")
        bpy.ops.object.select_all(action="SELECT")
        for o in bpy.data.objects:
            o.select_set(o.type in ("MESH", "CAMERA"))
        bpy.ops.export_scene.gltf(
            filepath=str(OUT / "world.glb"), export_format="GLB", use_selection=True, export_cameras=True,
            export_lights=False, export_animations=True, export_apply=True, export_texcoords=False, export_yup=True,
        )
        print("exported world.glb")
