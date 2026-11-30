"""Stills for the blog figures (src/components/BlogFigures.tsx): a before and an after picture per figure, Night and
Morning, in public/3d/<name>-<before|after>-<theme>.webp. Shown when 3D is off or still loading.

Layout comes from src/lib/figures.json (metres, Z up), which the browser scenes read too. Where the browser computes
something live (which keys move, where each spark is), these stills draw a fixed example of the same result.
Run: blender -b -P blender/figures.py [-- name ...]   (about two minutes for all)
"""
import json, math, random, sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kit import *  # noqa: E402,F403

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "3d"
F = json.loads((ROOT / "src" / "lib" / "figures.json").read_text())
CAM, S = F["camera"], F["server"]
TAU = math.tau
FACE = (rad(90), 0, 0)  # turns a flat ring or disc to face the camera


def box(m, at, size, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot)
    o = bpy.context.object
    o.scale = size
    o.data.materials.append(MATS[m])
    return o


def facing(o):
    o.rotation_euler = FACE
    return o


def drum(d, rim="gold"):
    top = d["top"]
    for i in range(d["discs"]):
        z = top[2] - d["height"] / 2 - i * (d["height"] + d["gap"])
        cyl("body", (top[0], top[1], z), d["radius"], d["height"], bevel=0.03)
        if i:
            torus("gold", (top[0], top[1], z + d["height"] / 2), d["radius"], 0.01)
    torus(rim, top, d["radius"], 0.014)


def ring(after, rnd):
    R = F["ring"]
    c, n = R["center"], R["servers"]
    facing(torus("gold", c, R["radius"], 0.012))
    slot = lambda k: math.pi / 2 - k * TAU / (n + 1)
    at = lambda a, r, y=0: (c[0] + r * math.cos(a), y, c[2] + r * math.sin(a))
    for k in range(n + 1 if after else n):
        p = at(slot(k), R["radius"])
        facing(cyl("body", p, 0.12, 0.08, verts=32))
        facing(torus("gold", (p[0], -0.045, p[2]), 0.12, 0.012))
    stay, moved = [], []
    for _ in range(R["keys"]):
        owner, da, r = rnd.randrange(n), (rnd.random() - 0.5) * 0.42, R["radius"] * (0.5 + rnd.random() * 0.36)
        if after and rnd.random() < 0.9:  # hash % N, the figure's default: about nine keys in ten change server
            moved.append((at(slot(rnd.randrange(n + 1)) + da, r), 0.02))
        else:
            stay.append((at(slot(owner) + da, r), 0.02))
    dots(stay, "glow")
    if moved:
        dots(moved, "teal")


def kafka(after, rnd):
    K = F["kafka"]
    bottom = S["top"][2]
    tube([(0, 0, K["top"]), (0, 0, bottom)], 0.012, "gold")
    torus("gold", (0, 0, K["consumer"]), 0.42, 0.03)
    if after:
        torus("teal", (0, 0, K["gate"]), 0.3, 0.02)
    drum(S, rim="gold" if after else "teal")
    for i in range(K["messages"]):
        z = K["top"] + (bottom - K["top"]) * (i + 0.5) / K["messages"]
        repeat = i % K["repeatEvery"] == K["repeatEvery"] - 1
        if repeat and after and z < K["gate"]:
            gone = min(1, (K["gate"] - z) / 0.3)
            if gone < 1:
                ball("teal", (gone * 0.6, 0, z), 0.07 * (1 - gone))
            continue
        ball("teal" if repeat else "glow", (0, 0, z), 0.07)


def polling(after, rnd):
    P = F["polling"]
    drum(S)
    w = P["width"]
    for k in range(P["clients"]):
        x = -w / 2 + w * k / (P["clients"] - 1)
        page = (x, 0, P["z"] + P["arch"] * (1 - (x / (w / 2)) ** 2))
        door = Vector((x * 0.25, 0, S["top"][2] + 0.02))
        box("body", page, (0.26, 0.05, 0.18))
        box("gold", (x, 0.035, page[2]), (0.3, 0.02, 0.22))
        top = Vector((x, 0, page[2] - 0.1))
        if after:
            tube([top, door], 0.006, "gold")
            if k % 4 == 1:
                ball("teal", top.lerp(door, rnd.random()), 0.035)
        else:
            dots([(top.lerp(door, (k * 0.37 + j / P["pings"]) % 1), 0.03) for j in range(P["pings"])], "glow")


def lost(after, rnd):
    L = F["lost"]
    row, (w, d, h) = L["row"], L["size"]
    box("body", row, (w, d, h))
    box("gold", (row[0], row[1] + 0.06, row[2]), (w + 0.04, 0.03, h + 0.04))
    ball("glow", L["a"], 0.07)
    ball("teal", L["b"], 0.07)
    left, right = (row[0] - 0.42, row[1] - 0.09, row[2]), (row[0] + 0.42, row[1] - 0.09, row[2])
    tile = (0.6, 0.04, 0.34)
    if after:
        box("glow", left, tile)
        box("teal", right, tile)
        ball("glow", (row[0] + 0.3, row[1] - 0.06, row[2] + h / 2 + 0.07), 0.045)
    else:
        box("teal", (left[0], left[1] - 0.03, left[2]), tile)
        box("glow", (left[0] - 0.25, left[1] - 0.35, left[2] - 0.9), (0.36, 0.024, 0.2), rot=(0, rad(60), 0))


def retry(after, rnd):
    R = F["retry"]
    drum(S, rim="teal" if after else "glow")
    w, n = R["width"], R["clients"]
    sources, asks = [], []
    for i in range(n):
        x = -w / 2 + w * i / (n - 1)
        start = Vector((x, 0, R["z"] + 0.2 * (1 - (x / (w / 2)) ** 2)))
        end = Vector((x * 0.2, 0, S["top"][2] + 0.02))
        sources.append((start, 0.025))
        if not after or rnd.random() < 0.4:  # in a wave every request is in flight together
            asks.append((start.lerp(end, rnd.random() if after else 0.55), 0.03))
    dots(sources, "gold")
    dots(asks, "glow")


def crash(after, rnd):
    C = F["crash"]
    pages = C["pages"]
    for i, (x, z, w, h, keys) in enumerate(pages):
        off, rot = (0, 0, 0), (0, 0, 0)
        if not after:  # mid-fall: memory is gone, only the log is left
            off = (rnd.random() - 0.5, -rnd.random() * 0.8, -1.0 - rnd.random() * 1.1)
            rot = tuple(rad(rnd.uniform(-60, 60)) for _ in range(3))
        at = (x + off[0], off[1], z + off[2])
        box("body", at, (w, 0.05, h), rot)
        box("gold", (at[0], at[1] + 0.03, at[2]), (w + 0.035, 0.02, h + 0.035), rot)
        if after:
            for k in range(keys):
                box("teal", (x - w / 2 + w * (k + 1) / (keys + 1), -0.04, z), (0.06, 0.01, 0.022))
            p = C["parent"][i]
            if p >= 0:
                px, pz, _, ph, _ = pages[p]
                tube([(px, 0.02, pz - ph / 2), (x, 0.02, z + h / 2)], 0.006, "gold")
    n = C["log"]["entries"]
    for i in range(n):
        box("teal", (-1.8 + 3.6 * i / (n - 1), -0.15 * math.cos(i / 3), C["log"]["z"] + 0.08 * math.sin(i / 2.2)), (0.09, 0.02, 0.05))


ONLY = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
for name, draw in (("ring", ring), ("kafka", kafka), ("polling", polling), ("lost", lost), ("retry", retry), ("crash", crash)):
    if ONLY and name not in ONLY:
        continue
    for theme in ("night", "morning"):
        for after in (False, True):
            setup(theme, 1000, 1000)
            draw(after, random.Random(F["seed"]))
            rig(tuple(CAM["look"]))
            camera(CAM["at"], CAM["look"], fov=CAM["fov"])
            render(OUT / f"{name}-{'after' if after else 'before'}-{theme}.webp")
