"""Link-preview backgrounds in public/og/<key>.jpg (1200x630, Night) for every blog post, case study and the home page.

The subject sits on the right; the left 55% stays page indigo for the title src/components/blogOg.tsx draws on top.
Run: blender -b -P blender/og.py                        (all of them)
     blender -b -P blender/og.py -- n-plus-one gate-pass  (just these)
"""
import math, random, sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kit import *  # noqa: E402,F403

# key (blog slug, case-study slug or "home") → (scene below, its options)
SCENES = {
    "home": ("request", {}),  # one request: server ring, calm streams, database drum
    "consistent-hashing": ("hash_ring", {}),  # keys on a ring, server markers, one new
    "exactly-once-kafka": ("lanes", {}),  # three partition lanes, a repeated bead set aside
    "n-plus-one": ("storm", {}),  # one drum, many sparks
    "building-pydb": ("btree", {"levels": 3}),  # B-tree pages over a teal log
    "pydb-crash-test": ("replay", {}),  # pages replayed from the log; the uncommitted tail dropped
    "killing-polling": ("funnel", {}),  # many pings fold into one push line
    "lost-update": ("collide", {}),  # two sparks hit one row
    "retry-storms": ("wave", {}),  # waves of retries rolling at one service
    "row-level-security": ("floors", {}),  # stacked glass floors, one tenant per floor
    "absence-timers": ("timer", {}),  # an empty timer ring
    "max-estates": ("cctv", {}),  # AI box → callback → SQLite → guard screen
    "document-workflow": ("gates", {}),  # papers through checking stages, the doubtful one lifted out
    "construction-erp": ("tenants", {}),  # one system shared by many companies
    "pydb": ("btree", {"levels": 2}),  # pages and the write-ahead log
    "gate-pass": ("gate", {}),  # pass on a phone → reader → barrier
    "nexus-chat": ("chat", {}),  # gateway → queue → worker → partitioned Postgres; receipts batched
}

OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "og"
TAU = math.tau
rnd = random.Random()


def ring(c, r, a):
    return Vector((c[0] + r * math.cos(a), c[1] + r * math.sin(a), c[2]))


def dial(c, r, a):
    return Vector((c[0] + r * math.cos(a), c[1], c[2] + r * math.sin(a)))


def bez(a, b, c, n):
    a, b, c = Vector(a), Vector(b), Vector(c)
    return [a.lerp(b, t).lerp(b.lerp(c, t), t) for t in (i / (n - 1) for i in range(n))]


def slab(m, loc, size, bevel=0.015):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, scale=size)
    o = bpy.context.object
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new("bevel", "BEVEL")
    b.width, b.segments = bevel, 3
    o.data.materials.append(MATS[m])
    return o


def drum(top, r, discs, h=0.26, gap=0.04, cap="gold"):
    for i in range(discs):
        z = top[2] - h / 2 - i * (h + gap)
        cyl("body", (top[0], top[1], z), r, h, bevel=0.025)
        if i:
            torus("gold", (top[0], top[1], z + h / 2 + gap / 2), r, 0.008)
    torus(cap, top, r, 0.012)


def server_and_drum(cap):
    srv, top = Vector((0, 0, 1.0)), Vector((0, 0, -0.3))
    tube([srv + Vector((0, 0, 3)), srv], 0.01, "gold")
    torus("gold", srv, 0.34, 0.025)
    drum(top, 0.7, 3, cap=cap)
    tube([(0, 0, -1.2), (0, 0, -4)], 0.01, "gold")
    return srv, top


def request():
    srv, top = server_and_drum("teal")
    items = []
    for k in range(12):
        a = TAU * k / 12
        s, e = ring(srv, 0.18, a), ring(top, 0.38, a)
        items += [(s.lerp(e, (j + 0.5) / 15), 0.018) for j in range(15)]
    dots(items, "glow")


def storm():
    srv, top = server_and_drum("gold")
    items = []
    for _ in range(175):
        s, e = ring(srv, 0.25, rnd.uniform(0, TAU)), ring(top, 0.55, rnd.uniform(0, TAU))
        c = rnd.uniform(0, TAU)
        bulge = Vector((math.cos(c), 0.6 * math.sin(c), 0)) * (0.3 + 0.5 * rnd.random())
        u = rnd.random()
        items.append((s.lerp(e, u) + bulge * math.sin(math.pi * u), 0.018))
    dots(items, "glow")


def hash_ring():
    c = (0, 0, 0)
    torus("gold", c, 1.0, 0.018)
    dots([(ring(c, 1.0 + rnd.gauss(0, 0.03), rnd.uniform(0, TAU)) + Vector((0, 0, 0.04)), 0.022) for _ in range(70)], "glow")
    for i, a in enumerate((0.5, 1.7, 2.6, 3.9, 5.2)):
        p = ring(c, 1.0, a)
        cyl("body", p + Vector((0, 0, 0.13)), 0.09, 0.26, bevel=0.02)
        torus("teal" if i == 0 else "gold", p + Vector((0, 0, 0.26)), 0.09, 0.012)
    return dict(at=(0, -9.2, 5.4))


def lanes():
    for x in (-0.75, -0.25, 0.25):
        tube([(x, -1.5, 0), (x, 2.2, 0)], 0.01, "gold")
        dots([((x, y, 0.06), 0.05) for y in (-1.2 + 0.3 * i for i in range(11)) if rnd.random() > 0.2 or x == -0.25], "glow")
    dup = Vector((-0.25, -0.3, 0.06))
    aside = Vector((0.75, -0.55, 0.06))
    cyl("body", aside - Vector((0, 0, 0.08)), 0.15, 0.04, bevel=0.01)
    ball("teal", aside, 0.05)
    dots([(p, 0.012) for p in bez(dup, (0.25, -0.4, 0.7), aside, 14)[2:-2]], "dim")
    return dict(at=(0, -8.5, 5.5), look=(0, 0.2, 0))


def btree(levels):
    rows = [[0], [-0.6, 0.6], [-0.9, -0.3, 0.3, 0.9]][:levels]
    zs = [0.75, 0.15, -0.45]
    for i, xs in enumerate(rows):
        for j, x in enumerate(xs):
            slab("body", (x, 0, zs[i]), (0.5, 0.36, 0.07))
            dots([((x + dx, 0, zs[i] + 0.055), 0.02) for dx in (-0.15, -0.05, 0.05, 0.15)], "glow")
            if i:
                tube([(rows[i - 1][j // 2], 0, zs[i - 1] - 0.035), (x, 0, zs[i] + 0.035)], 0.008, "gold")
    z, half = zs[levels - 1] - 0.4, rows[-1][-1] + 0.3
    tube([(x, 0, z + 0.05 * math.sin(4 * x)) for x in (-half + half / 20 * i for i in range(41))], 0.02, "teal")
    return dict(at=(0, -9.4, 2.9)) if levels == 3 else dict(at=(0, -8, 3.6), look=(0, 0, -0.05))


def replay():
    for i in range(4):
        slab("body", (0, 0, -0.5 + 0.22 * i), (0.75, 0.55, 0.1))
    pts = [Vector((0.72 * math.cos(t), 0.6 * math.sin(t), -0.95 + 0.16 * t)) for t in (0.1 * i for i in range(126))]
    tube(pts, 0.016, "teal")
    dots([(p + Vector((0, 0, 0.045)), 0.032) for p in pts[4:84:6]], "glow")
    dots([(p + Vector((0, 0, 0.045)), 0.032) for p in pts[90::6]], "dim")
    return dict(at=(0, -10, 5))


def funnel():
    hub = Vector((0.05, 0, 0))
    items = []
    for _ in range(18):
        s = Vector((rnd.uniform(-1.15, -0.85), rnd.gauss(0, 0.3), rnd.uniform(-0.9, 0.9)))
        items += [(p, 0.016) for p in bez(s, (-0.45, s.y * 0.4, s.z * 0.5), hub, 11)[:-1]]
    dots(items, "glow")
    torus("gold", hub, 0.11, 0.016).rotation_euler = (0, rad(90), 0)
    tube([hub, (2, 0, 0)], 0.018, "teal")


def collide():
    for i in range(5):
        slab("gold" if i == 2 else "body", (0, 0.32 * (i - 2), -0.35), (1.7, 0.24, 0.06))
    hit = Vector((0.1, 0, -0.29))
    for m, s in (("glow", (-0.9, -0.5, 1.0)), ("teal", (0.85, -0.7, 1.05))):
        pts = bez(s, (s[0] * 0.5, -0.3, 0.9), hit, 14)
        dots([(p, 0.01 + 0.045 * (k / 13) ** 2) for k, p in enumerate(pts)], m)
    return dict(at=(0, -8, 5))


def wave():
    drum(Vector((0.8, 0, 0.36)), 0.3, 3, h=0.2)
    items = []
    for k, x0 in enumerate((-1.1, -0.75, -0.4, -0.05)):
        for _ in range(25 + 25 * k):
            t = rnd.uniform(-1.2, 1.2)
            items.append(((x0 + 0.25 * math.cos(t) + rnd.gauss(0, 0.03), rnd.gauss(0, 0.12), 0.75 * math.sin(t)), 0.016))
    dots(items, "glow")


def floors():
    for i, z in enumerate((-0.6, 0, 0.6)):
        slab("glass", (0, 0, z), (1.7, 1.2, 0.03), bevel=0.01)
        tube([(x, y, z) for x, y in ((-0.85, -0.6), (0.85, -0.6), (0.85, 0.6), (-0.85, 0.6), (-0.85, -0.6))], 0.007, "gold")
        dots([((rnd.uniform(-0.7, 0.7), rnd.uniform(-0.45, 0.45), z + 0.04), 0.025) for _ in range(9)], "teal" if i == 1 else "glow")
    return dict(at=(0, -8, 4.5))


def timer():
    c = (0, 0, 0)
    torus("gold", c, 0.95, 0.03).rotation_euler = (rad(90), 0, 0)
    dots([(dial(c, 0.8, TAU * k / 12), 0.022) for k in range(12)], "dim")
    tube([dial(c, 1.12, math.pi / 2 - TAU * k / 100) for k in range(71)], 0.012, "teal")
    tube([c, dial(c, 0.6, math.pi / 2 - TAU * 0.7)], 0.014, "gold")
    ball("gold", c, 0.05)
    return dict(at=(0, -10, 1.2))


def cctv():
    box = Vector((-0.75, 0, 0.7))
    slab("body", box, (0.42, 0.32, 0.26))
    ball("teal", box - Vector((0, 0.17, 0)), 0.045)
    db = Vector((-0.05, 0, -0.2))
    drum(db, 0.3, 2, h=0.18)
    slab("body", (0.72, 0.15, 0.35), (0.66, 0.04, 0.46))
    slab("glass", (0.72, 0.12, 0.35), (0.58, 0.01, 0.38), bevel=0.005)
    alert = bez(box - Vector((0, 0, 0.13)), (-0.75, 0, -0.1), db + Vector((-0.3, 0, -0.1)), 20)
    tube(alert, 0.007, "gold")
    tube(bez(db + Vector((0.3, 0, -0.1)), (0.72, 0, -0.2), (0.72, 0.15, 0.12), 20), 0.007, "gold")
    dots([(p, 0.028) for p in alert[3:18:5]], "glow")


def gates():
    tube([(-1.2, 0, 0), (1.35, 0, 0)], 0.01, "gold")
    for x in (-0.65, -0.1, 0.45, 1.0):
        torus("gold", (x, 0, 0), 0.26, 0.016).rotation_euler = (0, rad(90), 0)
    for x in (-0.95, -0.38, 0.17, 0.72):
        slab("body", (x, 0, 0), (0.02, 0.24, 0.32), bevel=0.005)
    lifted = Vector((0.45, 0, 0.75))
    slab("body", lifted, (0.02, 0.24, 0.32), bevel=0.005)
    ball("teal", lifted + Vector((-0.03, 0, 0.24)), 0.035)
    dots([(p, 0.01) for p in bez((0.17, 0, 0.18), (0.3, 0, 0.7), lifted - Vector((0, 0, 0.18)), 10)[1:-1]], "dim")
    return dict(at=(-7, -7.5, 3.2), look=(0.05, 0, 0.15))


def tenants():
    c = Vector((0, 0, -0.1))
    drum(c + Vector((0, 0, 0.35)), 0.42, 3, h=0.2, cap="teal")
    for k in range(8):
        a = TAU * k / 8 + 0.2
        slab("body", ring(c, 1.0, a), (0.2, 0.2, 0.2), bevel=0.02)
        tube([ring(c, 0.46, a), ring(c, 0.88, a)], 0.007, "gold")
        ball("glow", ring(c, 1.0, a) + Vector((0, 0, 0.13)), 0.025)
    return dict(at=(0, -8.5, 4.5))


def gate():
    phone = Vector((-0.65, 0, 0.15))
    slab("body", phone, (0.42, 0.05, 0.82), bevel=0.04)
    slab("teal", phone + Vector((0, -0.03, 0.05)), (0.2, 0.01, 0.2), bevel=0.005)
    cyl("body", (0.5, 0, -0.2), 0.1, 0.8, bevel=0.02)
    tube([(0.5, 0, 0.17), (0.5 + 0.95 * math.cos(rad(58)), 0, 0.17 + 0.95 * math.sin(rad(58)))], 0.04, "gold")
    reader = Vector((0.15, 0, -0.15))
    slab("body", reader, (0.14, 0.12, 0.32))
    ball("teal", reader + Vector((0, -0.065, 0.08)), 0.022)
    dots([(p, 0.016) for p in bez(phone + Vector((0.12, -0.04, 0.05)), (-0.15, -0.3, 0.6), reader + Vector((0, -0.07, 0.08)), 12)[1:-1]], "glow")


def chat():
    g, w = Vector((-0.85, 0, 0.5)), Vector((0.3, 0, 0.5))
    torus("gold", g, 0.24, 0.022).rotation_euler = (rad(90), 0, 0)
    tube([g + Vector((0.24, 0, 0)), w], 0.008, "gold")
    dots([((x, 0, 0.5), 0.045) for x in (-0.45, -0.28, -0.11, 0.06)], "glow")
    ball("gold", w, 0.09)
    top = Vector((0.65, 0, -0.05))
    drum(top, 0.36, 4, h=0.14)
    tube(bez(w, (0.65, 0, 0.5), top + Vector((0, 0, 0.02)), 16), 0.008, "gold")
    receipts = Vector((-0.55, 0, -0.45))
    dots([(receipts + Vector((rnd.gauss(0, 0.09), rnd.gauss(0, 0.05), rnd.gauss(0, 0.09))), 0.018) for _ in range(30)], "teal")
    tube(bez(receipts + Vector((0.15, 0, 0)), (0.1, 0, -0.45), top + Vector((-0.36, 0, -0.35)), 16), 0.008, "teal")


def shoot(key, at=(0, -10.5, 3.3), look=(0, 0, 0), fov=30):
    rig(look)
    camera(at, look, fov=fov)
    s = bpy.context.scene
    s.camera.data.shift_x = -0.27  # puts the subject in the right 45%
    s.render.image_settings.file_format = "JPEG"  # next/og can't read WebP
    s.render.image_settings.quality = 82
    render(OUT / f"{key}.jpg")


OUT.mkdir(parents=True, exist_ok=True)
for key in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else SCENES:
    scene, opts = SCENES[key]
    setup("night", 1200, 630)
    mat("dim", T["gold"], 0.5, 0, emit=1.2)
    mat("glass", T["teal"], 0.1).node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.07
    rnd.seed(key)
    shoot(key, **(globals()[scene](**opts) or {}))
