"""Blender helpers for the site's 3D: the Neelam palette, Cycles setup and simple solids."""
import bpy, bmesh, math
from mathutils import Vector, Matrix

rad = math.radians

# The site's own tokens (src/app/globals.css): Night is indigo with gold and teal, Morning is lavender-grey with bronze.
THEMES = {
    "night": dict(bg="#0D0B1E", body="#26243F", gold="#E2B65C", teal="#3CC4B4", glow=7.0,
                  key=(1.0, 0.84, 0.62), rim=(0.42, 0.78, 0.95), key_w=900, rim_w=500, fill_w=60),
    "morning": dict(bg="#F3F2F7", body="#DCDAE6", gold="#A27428", teal="#0B6B66", glow=1.6,
                    key=(1.0, 0.93, 0.84), rim=(0.75, 0.8, 1.0), key_w=500, rim_w=200, fill_w=40),
}
T = {}
MATS = {}


def linear(h):
    return tuple(((c / 255 + 0.055) / 1.055) ** 2.4 if c > 10 else c / 255 / 12.92 for c in bytes.fromhex(h[1:]))


def mat(name, color, rough=0.5, metal=0.0, emit=0.0):
    m = MATS[name] = bpy.data.materials.new(name)
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*linear(color), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*linear(color), 1)
        b.inputs["Emission Strength"].default_value = emit
    return m


def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def aim(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()


def setup(theme, width, height, samples=64):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    T.clear()
    T.update(THEMES[theme])
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    s.cycles.device = "GPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y = width, height
    s.view_settings.view_transform = "Standard"  # so the background is exactly the page colour
    s.render.image_settings.file_format = "WEBP"
    s.render.image_settings.quality = 82
    w = s.world = bpy.data.worlds.new("w")
    w.node_tree.nodes["Background"].inputs[0].default_value = (*linear(T["bg"]), 1)
    mat("gold", T["gold"], 0.26, 1.0)
    mat("glow", T["gold"], 0.4, 0, emit=T["glow"])
    mat("teal", T["teal"], 0.4, 0, emit=T["glow"] * 0.7)
    mat("body", T["body"], 0.5)


def area(name, loc, energy, size, color, target):
    d = bpy.data.lights.new(name, "AREA")
    d.energy, d.size, d.color = energy, size, color
    o = link(bpy.data.objects.new(name, d))
    o.location = loc
    aim(o, target)


def rig(target):
    """Key from the top right, cool rim from behind, soft fill from below; all aimed at target."""
    x, y, z = target
    area("key", (x + 6, y - 7, z + 6), T["key_w"], 5, T["key"], target)
    area("rim", (x - 4, y + 6, z + 3), T["rim_w"], 4, T["rim"], target)
    area("fill", (x, y - 9, z - 4), T["fill_w"], 10, (1, 1, 1), target)


def camera(loc, target, fov=None, ortho_scale=None):
    c = bpy.data.cameras.new("cam")
    if fov:
        c.angle = rad(fov)
    if ortho_scale:
        c.type, c.ortho_scale = "ORTHO", ortho_scale
    o = link(bpy.data.objects.new("cam", c))
    o.location = loc
    aim(o, target)
    bpy.context.scene.camera = o


def render(path):
    bpy.context.scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    print("rendered", path)


def cyl(m, loc, r, depth, verts=64, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc)
    o = bpy.context.object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(MATS[m])
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL")
        b.width, b.segments = bevel, 3
    return o


def torus(m, loc, R, r, segments=96, sides=16):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, major_segments=segments, minor_segments=sides)
    o = bpy.context.object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(MATS[m])
    return o


def ball(m, loc, r):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=64, ring_count=32)
    o = bpy.context.object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(MATS[m])
    return o


def tube(pts, r, m, resolution=4):
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, co in zip(sp.points, pts):
        p.co = (*co, 1)
    cu.bevel_depth, cu.bevel_resolution = r, resolution
    cu.materials.append(MATS[m])
    return link(bpy.data.objects.new("tube", cu))


def dots(items, m, subdivisions=2):
    """Many small spheres as one mesh: items are (position, radius)."""
    bm = bmesh.new()
    for p, r in items:
        bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=r, matrix=Matrix.Translation(p))
    me = bpy.data.meshes.new("dots")
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    me.materials.append(MATS[m])
    return link(bpy.data.objects.new("dots", me))
