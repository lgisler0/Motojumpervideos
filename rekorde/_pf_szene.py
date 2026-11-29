# ======================================================================  Szene: Platz am Meer (Xiamen-artig), Turm 11,56 m, Planschbecken
import numpy as np
w = bpy.data.worlds.new("welt"); sc.world = w; w.use_nodes = True
nt = w.node_tree; sky = nt.nodes.new("ShaderNodeTexSky"); sky.sky_type = "MULTIPLE_SCATTERING"
sky.sun_elevation = math.radians(28); sky.sun_rotation = math.radians(230); sky.air_density = 1.0; sky.aerosol_density = 1.6
sky.sun_disc = False
nt.links.new(sky.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = .3
bpy.ops.object.light_add(type="SUN"); sonne = bpy.context.object; sonne.data.energy = 4.2; sonne.data.angle = math.radians(1.0)
sonne.rotation_euler = Euler((math.radians(90 - 28), 0, math.radians(230 + 90))); sonne.data.color = (1.0, .95, .88)

H_TURM = 11.56
POOL = Vector((2.3, 0, 0)); R_POOL = 1.55; WASSER_Z = .30
# Platz: helle Steinplatten (Fugen), dahinter Rasen und Meer
bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, 0)); platz = bpy.context.object; platz.name = "platz"
mp = bpy.data.materials.new("platten"); mp.use_nodes = True; n = mp.node_tree.nodes; l = mp.node_tree.links; b = n["Principled BSDF"]
tc = n.new("ShaderNodeTexCoord"); br = n.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = .8; br.inputs["Mortar Size"].default_value = .012
br.inputs["Color1"].default_value = (*hexf("c9c2b5"), 1); br.inputs["Color2"].default_value = (*hexf("b5ad9f"), 1); br.inputs["Mortar"].default_value = (*hexf("7d776d"), 1)
l.new(tc.outputs["Object"], br.inputs["Vector"]); l.new(br.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .75
bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .3; l.new(br.outputs["Fac"], bu.inputs["Height"]); l.new(bu.outputs[0], b.inputs["Normal"])
platz.data.materials.append(mp)
bpy.ops.mesh.primitive_plane_add(size=4000, location=(0, 0, -.02)); rasen = bpy.context.object; rasen.name = "rasen"
rasen.data.materials.append(mat("rasen", "4f6b2a", .9))
bpy.ops.mesh.primitive_plane_add(size=60000, location=(30300, 0, -.5)); meer = bpy.context.object
mm_ = bpy.data.materials.new("meer"); mm_.use_nodes = True; n = mm_.node_tree.nodes; l = mm_.node_tree.links; b = n["Principled BSDF"]
b.inputs["Base Color"].default_value = (*hexf("19506e"), 1); b.inputs["Roughness"].default_value = .08
tc = n.new("ShaderNodeTexCoord"); wv = n.new("ShaderNodeTexWave"); wv.inputs["Scale"].default_value = .08; wv.inputs["Distortion"].default_value = 8; l.new(tc.outputs["Object"], wv.inputs["Vector"])
bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .25; l.new(wv.outputs["Fac"], bu.inputs["Height"]); l.new(bu.outputs[0], b.inputs["Normal"])
meer.data.materials.append(mm_)
# Baeume (rund) und Promenade-Laternen
SB = Sammler(); rs = random.Random(12)
BAUM = [mat("baum%d" % i, f, .85) for i, f in enumerate(("2f4a1f", "3b5726", "28401b"))]; STAMM = mat("stamm", "4a3526", .9)
for _ in range(70):
    x = rs.uniform(-120, 280); y = rs.choice((-1, 1)) * rs.uniform(45, 130)
    h_ = rs.uniform(6, 11)
    SB.zyl(.22, h_ * .5, (x, y, h_ * .25), STAMM, v=8)
    for k in range(3):
        SB.kugel(h_ * rs.uniform(.2, .28), (x + rs.uniform(-.8, .8), y + rs.uniform(-.8, .8), h_ * (.55 + .13 * k)), rs.choice(BAUM), sub=2)
LAMPE = mat("laterne", "2a2c30", .4, metal=.6)
for x in range(-50, 60, 14):
    for y in (-28, 28):
        SB.zyl(.08, 5, (x, y, 2.5), LAMPE, v=8); SB.kugel(.25, (x, y, 5.1), mat("glas_l", "f2efe6", .2), sub=2)
for o in SB.fertig("umgebung"):
    pass

# Turm: Alu-Leiter mit Plattform (Gitterturm), Abspannseile
ALU = mat("alu", "c9ccd2", .3, metal=1.0)
ST = Sammler()
B_T = .55
for sx in (-1, 1):
    for sy in (-1, 1):
        ST.rohr((sx * B_T, sy * B_T, 0), (sx * B_T * .7, sy * B_T * .7, H_TURM), .045, ALU)
for k in range(1, 40):
    z = k * H_TURM / 40; f_ = 1 - .3 * z / H_TURM
    for sy in (-1, 1):
        ST.rohr((-B_T * f_, sy * B_T * f_, z), (B_T * f_, sy * B_T * f_, z), .018, ALU)
    if k % 4 == 0:
        ST.rohr((-B_T * f_, -B_T * f_, z), (-B_T * f_, B_T * f_, z), .018, ALU)
        ST.rohr((B_T * f_, -B_T * f_, z - H_TURM / 10), (B_T * f_, B_T * f_, z), .015, ALU)
ST.box((.95, .95, .06), (0, 0, H_TURM - .03), mat("plattform", "3a3d42", .6))
for sy in (-1, 1):
    ST.rohr((-.38, sy * .38, H_TURM), (-.38, sy * .38, H_TURM + 1.0), .022, ALU)
    ST.rohr((-.38, sy * .38, H_TURM + 1.0), (.1, sy * .38, H_TURM + 1.0), .022, ALU)
ST.rohr((-.38, -.38, H_TURM + 1.0), (-.38, .38, H_TURM + 1.0), .022, ALU)
for a_ in range(4):
    ang = a_ * P / 2 + P / 4
    ST.rohr((math.cos(ang) * B_T * .7, math.sin(ang) * B_T * .7, H_TURM - .5), (math.cos(ang) * 9, math.sin(ang) * 9, 0), .008, mat("seil", "222222", .6))
    ST.box((.4, .4, .2), (math.cos(ang) * 9, math.sin(ang) * 9, .1), mat("gewicht", "8d8a84", .9))
for o in ST.fertig("turm"):
    pass

# Planschbecken: aufblasbarer Ring (blau/weiss), Boden, 30 cm Wasser
bpy.ops.mesh.primitive_torus_add(major_radius=R_POOL, minor_radius=.2, major_segments=64, minor_segments=16, location=POOL + Vector((0, 0, .2)))
ring = bpy.context.object; ring.scale = (1, 1, 1.0)
rm = bpy.data.materials.new("ring"); rm.use_nodes = True; n = rm.node_tree.nodes; l = rm.node_tree.links; b = n["Principled BSDF"]
tc = n.new("ShaderNodeTexCoord"); gr = n.new("ShaderNodeTexGradient"); gr.gradient_type = "RADIAL"; l.new(tc.outputs["Object"], gr.inputs["Vector"])
mm2 = n.new("ShaderNodeMath"); mm2.operation = "PINGPONG"; mm2.inputs[1].default_value = .0625; l.new(gr.outputs["Fac"], mm2.inputs[0])
gt = n.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = .031; l.new(mm2.outputs[0], gt.inputs[0])
mc = n.new("ShaderNodeMix"); mc.data_type = "RGBA"; l.new(gt.outputs[0], mc.inputs[0])
mc.inputs[6].default_value = (*hexf("1f6fd8"), 1); mc.inputs[7].default_value = (*hexf("f4f6f8"), 1); l.new(mc.outputs[2], b.inputs["Base Color"])
b.inputs["Roughness"].default_value = .3; b.inputs["Coat Weight"].default_value = .5
ring.data.materials.append(rm)
for p_ in ring.data.polygons:
    p_.use_smooth = True
bpy.ops.mesh.primitive_cylinder_add(radius=R_POOL + .05, depth=.02, location=POOL + Vector((0, 0, .01)), vertices=64)
boden_p = bpy.context.object; boden_p.data.materials.append(mat("poolboden", "5aa7e0", .5))
bpy.ops.mesh.primitive_grid_add(x_subdivisions=60, y_subdivisions=60, size=2 * R_POOL, location=POOL + Vector((0, 0, WASSER_Z)))
WASSER = bpy.context.object; WASSER.name = "wasser"
WASSER_CO = [v.co.copy() for v in WASSER.data.vertices]
WM = bpy.data.materials.new("wasser"); WM.use_nodes = True; n = WM.node_tree.nodes; b = n["Principled BSDF"]
b.inputs["Base Color"].default_value = (.75, .9, 1.0, 1); b.inputs["Roughness"].default_value = .03; b.inputs["IOR"].default_value = 1.33
b.inputs["Transmission Weight"].default_value = .92
WASSER.data.materials.append(WM)
# Wasser nur innerhalb des Rings: Rand per Maske (Kreis)
md = WASSER.modifiers.new("kreis", "MASK"); vg = WASSER.vertex_groups.new(name="innen")
vg.add([v.index for v in WASSER.data.vertices if v.co.length <= R_POOL - .02], 1.0, "REPLACE")
md.vertex_group = "innen"
for p_ in WASSER.data.polygons:
    p_.use_smooth = True


def wasser_form(t, mitte):
    """Wellen nach dem Aufprall (Ringwelle) und Mulde unter dem Koerper"""
    for v, c in zip(WASSER.data.vertices, WASSER_CO):
        d = math.hypot(c.x - mitte.x, c.y - mitte.y)
        z = 0.0
        if t > 0:
            front = 2.2 * t
            z += .09 * math.exp(-((d - front) ** 2) / .08) * math.exp(-.8 * t)
            z += .03 * math.sin(9 * d - 14 * t) * math.exp(-1.5 * t) * math.exp(-d * .4)
        v.co.z = c.z + z
    WASSER.data.update()


# Spritzer: Tropfen (fliegen ballistisch) und Kronen-Ring
TM = mat("tropfen", "f2f8ff", .05, Transmission_Weight=.55)
TROPFEN = []; rt = random.Random(5)
for i in range(70):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1, location=(0, 0, -900)); o = bpy.context.object; o.data.materials.append(TM)
    for p_ in o.data.polygons:
        p_.use_smooth = True
    a_ = rt.uniform(0, 2 * P); v_h = rt.uniform(1.5, 5.5); v_z = rt.uniform(2.0, 6.5); r_ = rt.uniform(.025, .09)
    TROPFEN.append((o, Vector((math.cos(a_) * v_h, math.sin(a_) * v_h * .8, v_z)), r_, Vector((rt.uniform(-.7, .7), rt.uniform(-.4, .4), 0))))
print("ok szene")
