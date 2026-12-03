"""Blueprints: an exploded line drawing of each case study's architecture, in public/blueprints/.

Each system is a stack of plates, one per step of its `architecture` line in src/lib/work.ts, with a simple
solid on each. Visible edges are projected through an orthographic camera (hidden lines removed by ray casting):
<slug>.svg has one <g class="layer"> per plate and takes its colours from the page CSS (.blueprint in globals.css);
<slug>-thumb.svg is the same drawing with heavy lines and no labels, for the small mask on the home Work list.
Run: blender -b -P blender/blueprint.py   (a few seconds)
"""
import bpy, math, pathlib, re
from xml.sax.saxutils import escape
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view

# Plates top to bottom: (label, shape) or (label, shape, shape) for two things side by side.
# Words come only from that case study's `architecture` line; "\n" breaks a label so it stays readable on a phone.
SYSTEMS = {
    "max-estates": [
        ("AI box", "aibox"),
        ("HTTP callback", "arrow"),
        ("Node.js on the\nguard-room PC", "pc"),
        ("SQLite", "drum"),
        ("Guard screen\nand reports", "screen"),
    ],
    "document-workflow": [
        ("Ingest", "sheets"),
        ("Classify", "piles"),
        ("Extract", "extract"),
        ("Validate", "tick"),
        ("Review, only\nwhen needed", "screen"),
        ("Deliver", "parcel"),
    ],
    "construction-erp": [
        ("React and a React\nNative field app", "screen", "phone"),
        ("Spring Boot 3", "server"),
        ("One system shared\nby many companies", "stack"),
        ("Guarded production\ndeploys", "gate"),
    ],
    "pydb": [
        ("Insert", "arrow"),
        ("Log start", "rows"),
        ("Change pages\nin memory", "pages"),
        ("Log commit", "rows"),
        ("On restart, redo\ncommitted inserts", "drum"),
    ],
    "gate-pass": [
        ("Parent app", "phone"),
        ("Request", "arrow"),
        ("Staff approval", "tick"),
        ("QR pass on\nthe phone", "qr_phone"),
        ("Gate reader", "reader"),
        ("Barrier opens,\nlogged", "barrier"),
    ],
    "nexus-chat": [
        ("Socket.IO gateway", "gateway"),
        ("BullMQ, and Redis\nfor receipts", "queue", "small_drum"),
        ("Worker, and a\nbatched flush", "server", "rows"),
        ("Postgres, split\nby range", "split_drum"),
    ],
}

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "blueprints"
W, H = 720, 760
GAP = 1.4  # metres between plates when the drawing is open
SHUT = 0.8  # gap when closed: the page CSS slides plates up to it and back on scroll; wide enough that labels never touch
FONT = 26  # .blueprint .label; used to leave room for the labels
TILT = math.pi / 4  # symbols stand in the upright plane that faces the camera
PW, PD = 1.9, 1.4  # plate size; things on a plate stay under 0.6 m tall so the plate above doesn't hide them
COL = max(len(t) for plates in SYSTEMS.values() for p in plates for t in p[0].split("\n")) * FONT * 0.55  # label column
objs = []  # (object, layer)


def box(layer, loc, size, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    objs.append((o, layer))


def cyl(layer, loc, r, depth, verts=40):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc)
    objs.append((bpy.context.object, layer))


def strut(i, x, z, a, b, t=0.1):
    """A square bar from a to b, given as (across, up) in the upright plane facing the camera."""
    du, dw = b[0] - a[0], b[1] - a[1]
    u = (a[0] + b[0]) / 2 * math.cos(TILT)
    box(i, (x + u, u, z + (a[1] + b[1]) / 2), (math.hypot(du, dw) + t, t, t), (0, -math.atan2(dw, du), TILT))


def aibox(i, z, x):  # a box with cooling fins
    box(i, (x, 0, z + 0.12), (0.9, 0.6, 0.24))
    for k in range(4):
        box(i, (x - 0.3 + 0.2 * k, -0.31, z + 0.12), (0.1, 0.02, 0.14))


def arrow(i, z, x):  # a message on its way
    for a in ((-0.55, 0.3), (0.2, 0.55), (0.2, 0.05)):
        strut(i, x, z, a, (0.5, 0.3), 0.12)


def pc(i, z, x):  # a tower PC and its keyboard
    box(i, (x + 0.1, 0, z + 0.3), (0.4, 0.7, 0.6))
    box(i, (x - 0.55, -0.2, z + 0.04), (0.5, 0.25, 0.08))


def server(i, z, x):
    box(i, (x, 0, z + 0.28), (0.8, 0.6, 0.56))
    for k in range(3):
        box(i, (x, -0.31, z + 0.14 + 0.14 * k), (0.6, 0.02, 0.04))


def drum(i, z, x, r=0.42, n=3, h=0.17, gap=0.03):  # a database
    for k in range(n):
        cyl(i, (x, 0, z + h / 2 + k * (h + gap)), r, h)


def small_drum(i, z, x):
    drum(i, z, x, r=0.3)


def split_drum(i, z, x):  # one database in separate parts
    drum(i, z, x, n=4, h=0.1, gap=0.06)


def screen(i, z, x):
    box(i, (x, 0.1, z + 0.35), (1.0, 0.06, 0.5))
    box(i, (x, 0.1, z + 0.08), (0.08, 0.05, 0.06))
    box(i, (x, 0.1, z + 0.03), (0.4, 0.3, 0.06))


def phone(i, z, x):
    box(i, (x, 0.1, z + 0.3), (0.34, 0.05, 0.6))
    box(i, (x, 0.07, z + 0.1), (0.14, 0.01, 0.03))


def qr_phone(i, z, x):
    phone(i, z, x)
    for u, w in ((0, 0), (1, 0), (0, 1), (2, 1), (1, 2), (2, 2)):
        box(i, (x - 0.08 + 0.08 * u, 0.07, z + 0.3 + 0.08 * w), (0.065, 0.02, 0.065))


def tick(i, z, x):  # approved
    strut(i, x, z, (-0.3, 0.32), (-0.08, 0.1), 0.12)
    strut(i, x, z, (-0.08, 0.1), (0.35, 0.58), 0.12)


def gate(i, z, x):  # a closed barrier
    for u in (-0.55, 0.55):
        strut(i, x, z, (u, 0), (u, 0.45), 0.12)
    strut(i, x, z, (-0.55, 0.35), (0.55, 0.35), 0.08)


def barrier(i, z, x):  # the barrier lifted
    strut(i, x, z, (-0.45, 0), (-0.45, 0.4), 0.16)
    strut(i, x, z, (-0.45, 0.35), (0.25, 0.65), 0.08)


def reader(i, z, x):  # a post with a reader on its face
    box(i, (x, 0, z + 0.3), (0.3, 0.3, 0.6))
    box(i, (x, -0.16, z + 0.45), (0.18, 0.02, 0.18))


def sheets(i, z, x, n=4, w=0.6, d=0.8):  # a stack of papers
    for k in range(n):
        box(i, (x + 0.03 * k, -0.02 * k, z + 0.02 + 0.05 * k), (w, d, 0.03))


def piles(i, z, x):  # papers sorted into piles
    for k, n in enumerate((3, 1, 2)):
        sheets(i, z, x + (k - 1) * 0.6, n, 0.45, 0.6)


def extract(i, z, x):  # lines lifted off a page
    box(i, (x, 0, z + 0.015), (0.8, 1.0, 0.03))
    for k in range(3):
        box(i, (x, -0.25 + 0.25 * k, z + 0.25 + 0.12 * k), (0.5, 0.1, 0.04))


def parcel(i, z, x):  # a closed box, sent on
    box(i, (x, 0, z + 0.25), (0.6, 0.6, 0.5))
    box(i, (x, 0, z + 0.53), (0.66, 0.66, 0.08))


def rows(i, z, x):  # entries written one after another, the newest standing up
    for k in range(4):
        new = k == 3
        box(i, (x - 0.36 + 0.24 * k, 0, z + (0.12 if new else 0.05)), (0.18, 0.5, 0.24 if new else 0.1))


def pages(i, z, x):  # pages in memory, one changed
    for k in range(6):
        box(i, (x - 0.45 + 0.45 * (k % 3), -0.25 + 0.5 * (k // 3), z + (0.2 if k == 4 else 0.02)), (0.36, 0.4, 0.04))


def stack(i, z, x):  # shelves of one system
    for k in range(4):
        box(i, (x, 0, z + 0.05 + 0.14 * k), (1.0, 0.7, 0.08))


def queue(i, z, x):  # jobs waiting in line
    for k in range(4):
        box(i, (x - 0.3 + 0.2 * k, 0, z + 0.22), (0.08, 0.5, 0.44))


def gateway(i, z, x):  # a box holding open connections
    box(i, (x, 0, z + 0.1), (0.9, 0.6, 0.2))
    for k in range(3):
        cyl(i, (x - 0.25 + 0.25 * k, 0, z + 0.32), 0.05, 0.24, 16)


def draw(slug, plates):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = W, H
    objs.clear()
    for i, (_, *shapes) in enumerate(plates):
        z = -i * GAP
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, z))  # one face, so one clean outline
        bpy.context.object.scale = (PW, PD, 1)
        objs.append((bpy.context.object, i))
        for shape, x in zip(shapes, [0] if len(shapes) == 1 else [-0.48, 0.48]):
            globals()[shape](i, z, x)

    cam_data = bpy.data.cameras.new("cam")
    cam_data.type, cam_data.ortho_scale = "ORTHO", 7.6
    cam = bpy.data.objects.new("cam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.location = (6.5, -6.5, 3.2)
    cam.rotation_euler = (Vector((0.4, 0, -2.5)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.view_layer.update()

    toward = (cam.matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()  # from the scene toward the camera
    dg = bpy.context.evaluated_depsgraph_get()
    verts, polys, meshes = [], [], []
    for o, layer in objs:
        me = o.evaluated_get(dg).to_mesh()
        mw = o.matrix_world
        base = len(verts)
        wv = [mw @ v.co for v in me.vertices]
        verts += wv
        polys += [[base + i for i in p.vertices] for p in me.polygons]
        normals = [(mw.to_3x3() @ p.normal).normalized() for p in me.polygons]
        faces_of = {}
        for pi, p in enumerate(me.polygons):
            for e in p.edge_keys:
                faces_of.setdefault(e, []).append(pi)
        meshes.append((layer, wv, faces_of, normals, [list(p.vertices) for p in me.polygons]))
    bvh = BVHTree.FromPolygons(verts, polys)

    def svg_xy(co):
        v = world_to_camera_view(scene, cam, co)
        return v.x * W, (1 - v.y) * H

    def segments(a, b, n=14):
        """Visible stretches of the straight edge a-b, as point lists in SVG units."""
        runs, run = [], None
        for k in range(n):
            if bvh.ray_cast(a.lerp(b, (k + 0.5) / n) + toward * 0.01, toward)[0] is None:
                run = run or [a.lerp(b, k / n)]
                run[1:] = [a.lerp(b, (k + 1) / n)]
            elif run:
                runs.append(run)
                run = None
        if run:
            runs.append(run)
        return [[svg_xy(p) for p in r] for r in runs]

    groups = {i: [] for i in range(len(plates))}
    tops = {}
    xs, ys = [], []
    for layer, wv, faces_of, normals, faces in meshes:
        for (i, j), fs in faces_of.items():
            front = [normals[f].dot(toward) > 1e-4 for f in fs]
            crease = len(fs) == 2 and all(front) and normals[fs[0]].dot(normals[fs[1]]) < 0.94
            silhouette = len(fs) == 1 and front[0] or len(fs) == 2 and front[0] != front[1]
            if crease or silhouette:
                for run in segments(wv[i], wv[j]):
                    groups[layer].append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in run))
                    xs += [x for x, _ in run]
                    ys += [y for _, y in run]
        if layer not in tops:  # the first mesh of each layer is its plate: keep its top face for a faint fill
            top = max(range(len(faces)), key=lambda f: normals[f].z)
            tops[layer] = "M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in (svg_xy(wv[v]) for v in faces[top])) + "Z"

    pad = 12
    box_of = lambda x0, y0, x1, y1: f"{x0 - pad:.0f} {y0 - pad:.0f} {x1 - x0 + 2 * pad:.0f} {y1 - y0 + 2 * pad:.0f}"
    thumb = box_of(min(xs), min(ys), max(xs), max(ys))
    dy = svg_xy(Vector((0, 0, 0)))[1] - svg_xy(Vector((0, 0, 1)))[1]  # SVG units per metre of height
    labels = [p[0].split("\n") for p in plates]
    chunks = []
    for i, lines in enumerate(labels):
        lx, ly = max((svg_xy(Vector((sx * PW / 2, sy * PD / 2, -i * GAP))) for sx in (-1, 1) for sy in (-1, 1)), key=lambda c: c[0])
        lx += 16
        xs.append(lx + COL)
        c = [f'<g class="layer" style="--shut:{-i * (GAP - SHUT) * dy:.1f}px">']
        if i:  # data flows down from the plate above
            a, b = svg_xy(Vector((0, -0.6, -(i - 1) * GAP - 0.1))), svg_xy(Vector((0, -0.6, -i * GAP + 0.2)))
            c.append(f'<path class="flow" d="M{a[0]:.1f},{a[1]:.1f}L{b[0]:.1f},{b[1]:.1f}"/>')
        c.append(f'<path class="plate" d="{tops[i]}"/>')
        c.append(f'<path class="edge" d="{"".join(groups[i])}"/>')
        y = ly + FONT * 0.35 - (len(lines) - 1) * FONT * 0.6
        spans = "".join(f'<tspan x="{lx:.0f}" dy="{FONT * 1.2 if k else 0:.0f}">{escape(t)}</tspan>' for k, t in enumerate(lines))
        c.append(f'<text class="label" y="{y:.0f}">{spans}</text>')
        c.append("</g>")
        chunks.append("\n".join(c))

    title = f"Drawing of how it works, top to bottom: {', '.join(' '.join(l) for l in labels)}."
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" class="blueprint" viewBox="{box_of(min(xs), min(ys), max(xs), max(ys))}" '
           f'fill="none" stroke="currentColor" role="img" aria-labelledby="bp-{slug}">',
           f'<title id="bp-{slug}">{escape(title)}</title>']
    out += reversed(chunks)  # lowest plate first, so higher plates paint over it
    out.append("</svg>")
    (OUT / f"{slug}.svg").write_text("\n".join(out) + "\n")
    edges = "".join(d for g in groups.values() for d in g)
    (OUT / f"{slug}-thumb.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{thumb}" fill="none" stroke="#000" stroke-width="10" '
        f'stroke-linecap="round" stroke-linejoin="round"><path d="{edges}"/></svg>\n')
    print("wrote", slug, sum(map(len, groups.values())), "paths")


slugs = re.findall(r'slug: "([^"]+)"', (ROOT / "src" / "lib" / "work.ts").read_text())
assert set(slugs) == set(SYSTEMS), f"blueprint.py needs one entry per case study: {sorted(set(slugs) ^ set(SYSTEMS))}"
OUT.mkdir(parents=True, exist_ok=True)
for slug, plates in SYSTEMS.items():
    draw(slug, plates)
