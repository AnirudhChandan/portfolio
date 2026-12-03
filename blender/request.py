"""One Request assets in public/3d/: matcaps for every browser scene and the N+1 stills, Night and Morning.
n1-* is the home page (the real 175 -> 12 calls); n1b-* is the N+1 post's 100-row example (101 -> 1).

Layout comes from src/lib/request-scene.json (Blender coordinates: metres, Z up), which the browser reads too.
Run: npm run model   (about a minute)
"""
import json, math, random, sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kit import *  # noqa: E402,F403

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "3d"
OUT.mkdir(parents=True, exist_ok=True)
S = json.loads((ROOT / "src" / "lib" / "request-scene.json").read_text())
TAU = math.tau


def ring(c, r, a):
    return Vector((c[0] + r * math.cos(a), c[1] + r * math.sin(a), c[2]))


def matcap(theme, name):
    """A lit sphere seen straight on: the browser maps it onto every surface, so no lights run on the phone."""
    setup(theme, 256, 256)
    ball(name, (0, 0, 0), 1)
    rig((0, 0, 0))
    camera((0, -5, 0), (0, 0, 0), ortho_scale=2)
    render(OUT / f"matcap-{name}-{theme}.webp")


def still(theme, fixed, name, before, after):
    setup(theme, 1000, 1000)
    server, db = S["server"], S["database"]
    top = Vector(db["top"])
    tube([(server["at"][0], server["at"][1], server["at"][2] + 3), server["at"]], 0.012, "gold")
    torus("gold", server["at"], server["radius"], 0.03)
    for i in range(db["discs"]):
        z = top.z - db["height"] / 2 - i * (db["height"] + db["gap"])
        cyl("body", (top.x, top.y, z), db["radius"], db["height"], bevel=0.03)
        if i:
            torus("gold", (top.x, top.y, z + db["height"] / 2), db["radius"], 0.01)
    torus("teal" if fixed else "gold", top, db["radius"], 0.014)
    bottom = top.z - db["discs"] * (db["height"] + db["gap"])
    tube([(top.x, top.y, bottom), (top.x, top.y, bottom - 3)], 0.012, "gold")

    rnd = random.Random(S["seed"])
    items = []
    if fixed:  # each batched query is a straight stream of sparks
        per = math.ceil(before / after)
        r = 1 if after > 1 else 0  # a single batched call runs straight down the middle
        for k in range(after):
            a = TAU * k / after
            start, end = ring(server["at"], 0.22 * r, a), ring(top, 0.45 * r, a)
            items += [(start.lerp(end, (j + 0.5) / per), 0.022) for j in range(per)]
    else:  # one query per row, each on its own wandering path
        for _ in range(before):
            start, end = ring(server["at"], 0.3, rnd.uniform(0, TAU)), ring(top, 0.65, rnd.uniform(0, TAU))
            c = rnd.uniform(0, TAU)
            bulge = Vector((math.cos(c) * (0.5 + rnd.random()), 0.6 * math.sin(c) * (0.5 + rnd.random()), 0))
            u = rnd.random()
            items.append((start.lerp(end, u) + bulge * math.sin(math.pi * u), 0.022))
    dots(items, "glow")
    rig(tuple(S["camera"]["look"]))
    camera(S["camera"]["at"], S["camera"]["look"], fov=S["camera"]["fov"])
    render(OUT / f"{name}-{'after' if fixed else 'before'}-{theme}.webp")


for theme in ("night", "morning"):
    for name in ("gold", "body"):
        matcap(theme, name)
    for fixed in (False, True):
        still(theme, fixed, "n1", S["calls"]["before"], S["calls"]["after"])
        still(theme, fixed, "n1b", 101, 1)
