"""Footer peacock in public/3d/: its train fans open once. An MP4 per theme, plus the open still for reduced motion.

The shapes are FooterPeacock.tsx's (keep the two in step), rebuilt flat (one colour per shape, no lighting) so the
first frame is the SVG and the clip can play over it; the train is seven copies of the one train that swing out from
under the bird. Colours come from globals.css. Rendered on the page colour; the page also blends it (lighten on Night,
darken on Morning), so a browser that decodes the background a shade off still shows the true page colour.
Run: blender -b -P blender/peacock.py   (about a minute; needs ffmpeg on PATH for the final remux)
"""
import math, re, subprocess, sys, pathlib, tempfile

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kit import *  # noqa: E402,F403

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "3d"
CSS = (ROOT / "src" / "app" / "globals.css").read_text()
X0, Y0, W, H = 730, 95, 485, 430  # FooterPeacock's viewBox, 30 units taller for the open fan
PX = 2  # pixels per unit
FPS, FRAMES = 30, 46  # 1.5 s
FAN = [0, 13, 26, 39, 52, 66, 80]  # degrees each train copy swings, front copy first
PIVOT = (904, 214)


def tokens(selector):
    block = CSS.split(selector + " {", 1)[1].split("}", 1)[0]
    return {k: tuple(map(int, v.split())) for k, v in re.findall(r"--([\w-]+):\s*(\d+ \d+ \d+);", block)}


# --- FooterPeacock.tsx geometry, in SVG units (y down) ---
B = [[904, 214], [878, 282], [826, 372], [796, 478]]


def at(t):
    u = 1 - t
    return [u * u * u * B[0][j] + 3 * u * u * t * B[1][j] + 3 * u * t * t * B[2][j] + t * t * t * B[3][j] for j in (0, 1)]


def dir_(t):
    a, b = at(max(0, t - 0.01)), at(min(1, t + 0.01))
    l = math.hypot(b[0] - a[0], b[1] - a[1])
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]


width = lambda t: 10 + 95 * t ** 1.1  # noqa: E731
seed = 5


def rand():
    global seed
    seed = seed * 16807 % 2147483647
    return seed / 2147483647


def bez(p0, p1, p2, p3, n=16):
    return [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d
                  for a, b, c, d in zip(p0, p1, p2, p3)) for t in (i / n for i in range(1, n + 1))]


def path(d):
    """Points of an absolute M/L/C/Z path."""
    pts, tok = [], re.findall(r"[MLCZ]|-?[\d.]+", d)
    i = 0
    while i < len(tok):
        c = tok[i]
        k = {"M": 2, "L": 2, "C": 6, "Z": 0}[c]
        v = [float(x) for x in tok[i + 1:i + 1 + k]]
        q = [tuple(v[j:j + 2]) for j in range(0, k, 2)]
        if c in "ML":
            pts.append(q[0])
        elif c == "C":
            pts += bez(pts[-1], *q)
        i += 1 + k
    return pts[:-1] if pts[-1] == pts[0] else pts


def ellipse(cx, cy, rx, ry, n=40):
    return [(cx + rx * math.cos(a), cy + ry * math.sin(a)) for a in (math.tau * i / n for i in range(n))]


def stroke(a, b, w):
    dx, dy = b[0] - a[0], b[1] - a[1]
    l = math.hypot(dx, dy)
    nx, ny = -dy / l * w / 2, dx / l * w / 2
    return [(a[0] + nx, a[1] + ny), (b[0] + nx, b[1] + ny), (b[0] - nx, b[1] - ny), (a[0] - nx, a[1] - ny)]


def place(pts, x, y, deg, s):
    c, si = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return [(x + s * (px * c - py * si), y + s * (px * si + py * c)) for px, py in pts]


def outline(grow=0):
    left, right = [], []
    for i in range(31):
        c, d, w = at(i / 30), dir_(i / 30), width(i / 30) / 2 + grow
        left.append((c[0] - d[1] * w, c[1] + d[0] * w))
        right.append((c[0] + d[1] * w, c[1] - d[0] * w))
    tip, td = at(1), dir_(1)
    q = (tip[0] + td[0] * (30 + 2 * grow), tip[1] + td[1] * (30 + 2 * grow))
    return left + bez(left[-1], *[tuple(a + 2 / 3 * (b - a) for a, b in zip(e, q)) for e in (left[-1], right[-1])],
                      right[-1])[:-1] + right[::-1]


strands = []
t = 0.06
while t < 0.98:
    c, d, w, e = at(t), dir_(t), width(t) / 2, at(min(1, t + 0.05))
    for s in (-1, 1):
        strands.append(stroke(c, (e[0] - d[1] * w * 0.9 * s, e[1] + d[0] * w * 0.9 * s), 0.7))
    t += 0.022

spots = []  # (x, y, angle, scale)
t = 0.12
while t <= 0.97:
    c, d, w = at(t), dir_(t), width(t) / 2
    cols = max(1, round(width(t) / 24))
    angle = math.degrees(math.atan2(d[1], d[0])) - 90
    for j in range(cols):
        off = 0 if cols == 1 else (j / (cols - 1) - 0.5) * w * 1.5 + (rand() - 0.5) * 5
        along = (rand() - 0.5) * 8
        scale = 0.5 + t * 0.45 + rand() * 0.12
        spots.append((c[0] - d[1] * off + d[0] * along, c[1] + d[0] * off + d[1] * along, angle, scale))
    t += 0.052

LEAF = path("M0,0 C7,-10 24,-11 34,0 C24,11 7,10 0,0Z")
leaves = [
    [1150, 178, -35, 1.2], [1170, 196, 15, 1.25], [1140, 205, 70, 1.05], [1125, 176, -80, 1], [1185, 168, -15, 1.1],
    [1105, 208, 110, 0.9], [1195, 210, 40, 1.1], [1062, 176, -100, 0.8], [1066, 182, -140, 0.7],
    [852, 236, 195, 0.8], [860, 233, 150, 0.65],
]
bark = [path("M1062,203 C1066,192 1068,184 1064,176 L1067,175 C1072,184 1070,193 1066,203Z"),
        path("M1215,168 C1150,176 1080,196 1010,206 C960,213 905,220 850,232 C842,234 838,240 846,242 "
             "C905,234 965,229 1015,224 C1090,216 1150,204 1215,200Z")]
bird = [path("M904,212 C909,190 934,178 957,182 C972,185 979,196 975,206 C969,216 950,220 930,219 C917,218 907,217 904,212Z"),
        path("M957,192 C966,177 962,160 966,146 C968,138 975,133 980,135 C985,138 983,147 978,157 C973,170 976,182 972,195Z"),
        ellipse(979, 134, 7.5, 7.5), path("M985,132 L996,135.5 L985,139Z")]
for x, y in [[968, 109], [972, 106], [977.5, 105], [983, 106], [987, 109]]:
    bird += [stroke((978, 127), (x, y), 1.1), ellipse(x, y, 2.2, 2.2, 16)]


# --- Blender ---
def flat(name, rgb):
    """Emission only, so each shape renders as exactly its CSS colour."""
    m = MATS[name] = bpy.data.materials.new(name)
    n = m.node_tree.nodes
    n.remove(n["Principled BSDF"])
    e = n.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*linear("#%02x%02x%02x" % rgb), 1)
    m.node_tree.links.new(e.outputs[0], n["Material Output"].inputs[0])


def shapes(name, layers, origin=(0, 0)):
    """One flat mesh from [(material, z, [polygon, ...]), ...]; SVG points are moved to Blender's y-up."""
    verts, faces, mats, names = [], [], [], []
    for m, z, polys in layers:
        names.append(m)
        for poly in polys:
            faces.append(list(range(len(verts), len(verts) + len(poly))))
            verts += [(x - origin[0], origin[1] - y, z) for x, y in poly]
            mats.append(len(names) - 1)
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for m in names:
        me.materials.append(MATS[m])
    me.polygons.foreach_set("material_index", mats)
    o = link(bpy.data.objects.new(name, me))
    o.location = (origin[0], -origin[1], 0)
    return o


def build(theme):
    tok = tokens(":root" if theme == "night" else ':root[data-theme="light"]')
    setup(theme, W * PX, H * PX, samples=48)
    s = bpy.context.scene
    s.cycles.use_denoising = False
    s.cycles.pixel_filter_type, s.cycles.filter_width = "BOX", 1.0
    barb, lo = tok["feather-barb"], tok["feather-barb-lo"]
    for name, rgb in dict(gap=tok["slate-950"], bark=tok["bark"], leaf=tok["leaf"], bird=tok["peacock"],
                          eye=tok["gold-300"], train=lo, strand=tuple(round((a + b) / 2) for a, b in zip(barb, lo)),
                          r1=tok["feather-r1"], r3=tok["feather-r3"], core=tok["feather-core"]).items():  # strand: barb at 0.5
        flat(name, rgb)

    shapes("bark", [("bark", 0, bark)])
    eyes = lambda rx, ry, cy: [place(ellipse(0, cy, rx, ry, 24), *sp) for sp in spots]  # noqa: E731
    # A page-coloured edge, invisible on the page, parts each feather from the one behind it in the open fan.
    one = shapes("train", [("gap", -0.01, [outline(1)]), ("train", 0, [outline()]), ("strand", 0.01, strands),
                           ("r1", 0.02, eyes(5, 7, 0)), ("r3", 0.03, eyes(3.5, 5, 0.8)), ("core", 0.04, eyes(1.9, 2.8, 1.4))],
                 PIVOT)
    copies = [one] + [link(one.copy()) for _ in FAN[1:]]  # copied before keyframing, so each gets its own action
    for k, (o, deg) in enumerate(zip(copies, FAN)):
        o.location.z = 1 - k * 0.1
        o.keyframe_insert("rotation_euler", index=2, frame=1)
        o.rotation_euler.z = rad(deg)
        o.keyframe_insert("rotation_euler", index=2, frame=FRAMES)
    shapes("bird", [("bird", 2, bird), ("eye", 2.01, [ellipse(981.5, 132.5, 1.4, 1.4, 16)])])
    shapes("leaves", [("leaf", 3, [place(LEAF, *l) for l in leaves])])

    camera((X0 + W / 2, -(Y0 + H / 2), 50), (X0 + W / 2, -(Y0 + H / 2), 0), ortho_scale=W)
    s.frame_start, s.frame_end, s.render.fps = 1, FRAMES, FPS


for theme in ("night", "morning"):
    build(theme)
    s = bpy.context.scene
    s.frame_set(FRAMES)
    render(OUT / f"peacock-{theme}-open.webp")
    s.render.image_settings.media_type = "VIDEO"
    s.render.ffmpeg.format, s.render.ffmpeg.codec = "MPEG4", "H264"
    s.render.ffmpeg.constant_rate_factor, s.render.ffmpeg.custom_constant_rate_factor = "CUSTOM", 26
    s.render.ffmpeg.ffmpeg_preset, s.render.ffmpeg.gopsize = "BEST", FRAMES
    s.render.ffmpeg.use_max_b_frames, s.render.ffmpeg.max_b_frames = True, 3
    raw = pathlib.Path(tempfile.gettempdir()) / f"peacock-{theme}.mp4"
    s.render.filepath = str(raw)
    bpy.ops.render.render(animation=True)
    # Blender tags the pixels BT.709, so browsers "convert" them to sRGB and every colour comes out lighter.
    # They already are sRGB: say so (transfer 13), and put the index first so playback can start early.
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-c", "copy", "-bsf:v", "h264_metadata=transfer_characteristics=13",
                    "-color_trc", "iec61966-2-1", "-movflags", "+faststart", OUT / f"peacock-{theme}.mp4"], check=True)
