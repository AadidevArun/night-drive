"""Builds every model and exports it as GLB.
Run: blender --background --python tools/build_models.py
Blender: +Y is forward for cars, +X is the road-facing side for scenery. 1 unit = 1 m."""
import bpy, bmesh, math, os
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "models")
mats = {}
SEGMENTS, SIDES = 2, 24   # turned down for the models that are copied hundreds of times

def mat(name, rgb, rough=0.45, metal=0.0, glow=0.0):
    if name not in mats:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        p = m.node_tree.nodes["Principled BSDF"].inputs
        lin = [((c / 255) / 12.92 if c / 255 < 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4) for c in rgb] + [1]
        p["Base Color"].default_value = lin
        p["Roughness"].default_value = rough
        p["Metallic"].default_value = metal
        if glow:
            p["Emission Color"].default_value = lin
            p["Emission Strength"].default_value = glow
        mats[name] = m
    return mats[name]

def finish(obj, m, bevel):
    obj.data.materials.append(m)
    bpy.context.view_layer.objects.active = obj
    if bevel:
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments, mod.limit_method = bevel, SEGMENTS, "ANGLE"
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj

def mesh(name, verts, faces, m, bevel=0.0):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return finish(o, m, bevel)

def block(size, at, m, bevel=0.04):
    x, y, z = [s / 2 for s in size]
    v = [(at[0] + i * x, at[1] + j * y, at[2] + k * z) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    f = [(0,1,3,2), (4,6,7,5), (0,4,5,1), (2,3,7,6), (0,2,6,4), (1,5,7,3)]
    return mesh("part", v, f, m, bevel)

def profile(points, width, m, bevel, taper=1.0):
    """Extrudes a side outline [(y, z)] across the car; taper narrows the top."""
    low, high = min(p[1] for p in points), max(p[1] for p in points)
    n, verts = len(points), []
    for side in (-1, 1):
        for y, z in points:
            t = 1 - (1 - taper) * (z - low) / (high - low)
            verts.append((side * width / 2 * t, y, z))
    faces = [tuple(range(n)), tuple(range(n, 2 * n))]
    faces += [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    return mesh("shell", verts, faces, m, bevel)

def cylinder(r, depth, at, m, bevel=0.02, axis="Z", sides=None):
    sides = sides or SIDES
    rot = (0, math.pi / 2, 0) if axis == "X" else (0, 0, 0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=r, depth=depth, location=at, rotation=rot)
    o = bpy.context.object
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    return finish(o, m, bevel)

def join(parts, name, origin=(0, 0, 0)):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = name
    bpy.context.scene.cursor.location = origin
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return o

def export(name):
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + ".glb"), export_format="GLB", export_yup=True)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()

def car(name, paint, body, cabin, width, radius, axle, extras=()):
    glass = mat("glass", (20, 30, 55), 0.1, 0.4)
    nose, tail = max(p[0] for p in body), min(p[0] for p in body)
    parts = [profile(body, width, paint, 0.12),
             profile(cabin, width - 0.18, glass, 0.06, 0.72)]
    roof = sorted(cabin, key=lambda p: -p[1])[:2]
    y0, y1 = sorted(p[0] for p in roof)
    parts.append(block((width * 0.66, y1 - y0, 0.07), (0, (y0 + y1) / 2, roof[0][1]), paint, 0.03))
    for x in (-width * 0.32, width * 0.32):
        parts.append(block((0.46, 0.06, 0.13), (x, tail - 0.01, 0.72), mat("tail", (255, 30, 40), glow=1), 0.02))
        parts.append(block((0.4, 0.06, 0.11), (x, nose + 0.01, 0.56), mat("head", (255, 244, 200), glow=1), 0.02))
    parts.append(block((0.55, 0.05, 0.16), (0, tail - 0.02, 0.5), mat("plate", (244, 224, 77), glow=0.5), 0.01))
    parts += [block(*e) for e in extras]
    join(parts, "body")
    tyre, rim = mat("tyre", (12, 12, 16), 0.8), mat("rim", (200, 205, 220), 0.25, 0.6)
    for tag, x, y in (("FL", -1, 1), ("FR", 1, 1), ("RL", -1, -1), ("RR", 1, -1)):
        at = Vector((x * width / 2, y * axle, radius))
        wheel = [cylinder(radius, 0.3, at, tyre, 0.06, "X")]
        out = at + Vector((x * 0.16, 0, 0))
        wheel.append(cylinder(radius * 0.22, 0.05, out, rim, 0.01, "X"))
        for i in range(5):
            a = i * math.tau / 5
            s = block((0.03, 0.07, radius * 0.66), out + Vector((0, 0, radius * 0.33)), rim, 0.008)
            s.data.transform(__import__("mathutils").Matrix.Translation(out) @ __import__("mathutils").Matrix.Rotation(a, 4, "X") @ __import__("mathutils").Matrix.Translation(-out))
            wheel.append(s)
        join(wheel, "wheel_" + tag, at)
    export(name)

def hotel(name, wall, neon, w, floors, d):
    wm, trim = mat(name + "_wall", wall, 0.7), mat(name + "_neon", neon, glow=1)
    h = floors * 3
    parts = [block((d, w, h), (0, 0, h / 2), wm, 0.3),
             block((d * 0.75, w * 0.66, 1.4), (0, 0, h + 0.7), wm, 0.2),
             block((d * 0.55, w * 0.36, 1.4), (0, 0, h + 2.1), wm, 0.2),
             block((0.8, w * 0.16, h + 2), (d / 2 + 0.2, 0, h / 2 + 2), wm, 0.15),
             block((0.1, 0.18, h + 1), (d / 2 + 0.65, 0, h / 2 + 2.5), trim),
             block((1.8, w * 0.7, 0.3), (d / 2 + 0.8, 0, 3), wm, 0.1),
             block((0.1, w * 0.7, 0.1), (d / 2 + 1.72, 0, 3), trim),
             block((d + 0.15, w + 0.15, 0.15), (0, 0, h), trim)]
    for f in range(1, floors):   # ledges only: the windows are instanced in the game
        for side in (-1, 1):
            parts.append(block((0.5, w * 0.4, 0.14), (d / 2 + 0.2, side * w * 0.28, f * 3 + 2.65), wm))
    join(parts, name)
    export(name)

def palm():
    bark, leaf = mat("bark", (140, 95, 62), 0.9), mat("leaf", (32, 165, 108), 0.6)
    parts = [cylinder(0.24 - i * 0.015, 0.75, (0.012 * i * i, 0, 0.36 + i * 0.7), bark, 0.05, sides=10) for i in range(8)]
    top = Vector((0.6, 0, 5.6))
    for i in range(9):
        a = i * math.tau / 9
        fwd, side = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
        verts = []
        for r, z, half in ((0, 0, 0.1), (0.9, 0.5, 0.45), (1.8, 0.3, 0.36), (2.6, -0.5, 0.04)):
            p = top + fwd * r + Vector((0, 0, z))
            verts += [p + side * half, p + Vector((0, 0, 0.1)), p - side * half]
        faces = [(j + k, j + k + 1, j + k + 4, j + k + 3) for j in (0, 3, 6) for k in (0, 1)]
        parts.append(mesh("frond", verts, faces, leaf))
    mats["leaf"].use_backface_culling = False
    join(parts, "palm")
    export("palm")

def street_light():
    pole = mat("pole", (110, 118, 145), 0.3, 0.7)
    join([cylinder(0.14, 6.6, (0, 0, 3.3), pole), block((2, 0.14, 0.14), (1, 0, 6.55), pole),
          block((0.8, 0.4, 0.2), (2, 0, 6.5), pole),
          block((0.6, 0.3, 0.07), (2, 0, 6.38), mat("lamp", (255, 205, 130), glow=1), 0.02)], "street_light")
    export("street_light")

bpy.ops.wm.read_factory_settings(use_empty=True)
black = mat("black", (15, 15, 20), 0.5)
red = mat("paint_red", (235, 35, 80), 0.22, 0.35)
car("sports_car", red,
    [(-2.2, .35), (2.25, .35), (2.3, .55), (1.9, .72), (.8, .9), (-1.6, 1.0), (-2.2, .95)],
    [(-1.35, .9), (.85, .86), (.05, 1.3), (-.6, 1.3)], 1.95, 0.37, 1.45,
    [((1.85, .4, .07), (0, -2.0, 1.17), red), ((.1, .2, .22), (-.6, -2.0, 1.05), black),
     ((.1, .2, .22), (.6, -2.0, 1.05), black)])
sedan = [(-2.2, .4), (2.2, .4), (2.22, .8), (1.3, .98), (-1.5, 1.05), (-2.22, .98)]
sedan_top = [(-1.4, .98), (1.15, .94), (.45, 1.55), (-.8, 1.55)]
car("sedan", mat("paint_blue", (40, 120, 220), .25, .35), sedan, sedan_top, 1.85, 0.35, 1.4)
car("hatchback", mat("paint_teal", (30, 190, 170), .25, .35),
    [(-1.8, .4), (1.9, .4), (1.92, .78), (1.1, 1.0), (-1.8, 1.05)],
    [(-1.75, 1.0), (1.0, .96), (.4, 1.62), (-1.55, 1.62)], 1.8, 0.34, 1.2)
white = mat("paint_white", (235, 238, 245), .25, .2)
car("police_car", black, sedan, sedan_top, 1.87, 0.35, 1.4,
    [((1.9, 1.5, .42), (0, -.15, .73), white), ((.5, .3, .15), (-.3, -.2, 1.66), mat("police_red", (255, 25, 35), glow=1)),
     ((.5, .3, .15), (.3, -.2, 1.66), mat("police_blue", (30, 90, 255), glow=1))])
hotel("hotel_coral", (225, 120, 130), (90, 240, 255), 10, 4, 8)
hotel("hotel_mint", (110, 190, 170), (255, 80, 190), 11, 6, 8)
hotel("hotel_lilac", (140, 115, 200), (255, 190, 70), 9, 8, 8)
SEGMENTS, SIDES = 1, 10
car("sedan_parked", mats["paint_blue"], sedan, sedan_top, 1.85, 0.35, 1.4)
car("hatchback_parked", mats["paint_teal"],
    [(-1.8, .4), (1.9, .4), (1.92, .78), (1.1, 1.0), (-1.8, 1.05)],
    [(-1.75, 1.0), (1.0, .96), (.4, 1.62), (-1.55, 1.62)], 1.8, 0.34, 1.2)
palm()
street_light()
