# ======================================================================  Szene: offenes Meer, Santorini, Daedalus
import numpy as np
w = bpy.data.worlds.new("welt"); sc.world = w; w.use_nodes = True
nt = w.node_tree; sky = nt.nodes.new("ShaderNodeTexSky"); sky.sky_type = "MULTIPLE_SCATTERING"
sky.sun_elevation = math.radians(34); sky.sun_rotation = math.radians(115); sky.air_density = 1.0; sky.aerosol_density = 1.6
sky.sun_disc = False
nt.links.new(sky.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = .24
bpy.ops.object.light_add(type="SUN"); sonne = bpy.context.object; sonne.data.energy = 4.0; sonne.data.angle = math.radians(1.0)
sonne.rotation_euler = Euler((math.radians(90 - 34), 0, math.radians(115 + 90)))
sonne.data.color = (1.0, .96, .9)

# Meer: grosse Flaeche, Wellen nur als Relief (Bump), tiefblau, glaenzend; Dunst in der Ferne
bpy.ops.mesh.primitive_plane_add(size=80000); meer = bpy.context.object; meer.name = "meer"
mm_ = bpy.data.materials.new("meer"); mm_.use_nodes = True; n = mm_.node_tree.nodes; l = mm_.node_tree.links; b = n["Principled BSDF"]
b.inputs["Base Color"].default_value = (*hexf("0b3150"), 1); b.inputs["Roughness"].default_value = .06; b.inputs["IOR"].default_value = 1.33
tc = n.new("ShaderNodeTexCoord")
def welle(skala, verz, st):
    wv = n.new("ShaderNodeTexWave"); wv.inputs["Scale"].default_value = skala; wv.inputs["Distortion"].default_value = verz
    wv.inputs["Detail"].default_value = 4; l.new(tc.outputs["Object"], wv.inputs["Vector"]); return wv
w1 = welle(.05, 6, 1); w2 = welle(.31, 9, 1)
nz_ = n.new("ShaderNodeTexNoise"); nz_.inputs["Scale"].default_value = 1.7; nz_.inputs["Detail"].default_value = 8; l.new(tc.outputs["Object"], nz_.inputs["Vector"])
a1 = n.new("ShaderNodeMath"); a1.operation = "MULTIPLY_ADD"; a1.inputs[1].default_value = .6; l.new(w2.outputs["Fac"], a1.inputs[0]); l.new(w1.outputs["Fac"], a1.inputs[2])
a2 = n.new("ShaderNodeMath"); a2.operation = "MULTIPLY_ADD"; a2.inputs[1].default_value = .5; l.new(nz_.outputs["Fac"], a2.inputs[0]); l.new(a1.outputs[0], a2.inputs[2])
bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .35; bu.inputs["Distance"].default_value = .15
l.new(a2.outputs[0], bu.inputs["Height"]); l.new(bu.outputs[0], b.inputs["Normal"])
lp = n.new("ShaderNodeLightPath"); dm = n.new("ShaderNodeMapRange"); l.new(lp.outputs["Ray Length"], dm.inputs[0])
dm.inputs[1].default_value = 800; dm.inputs[2].default_value = 22000; dm.inputs[3].default_value = 0; dm.inputs[4].default_value = .8
l.new(dm.outputs[0], b.inputs["Emission Strength"]); b.inputs["Emission Color"].default_value = (*hexf("9fb6cf"), 1)
meer.data.materials.append(mm_)

# Santorini voraus: steile Kraterwand (Schichten rot/braun/grau), weisse Haeuser oben
bpy.ops.mesh.primitive_grid_add(x_subdivisions=240, y_subdivisions=90, size=1); ins = bpy.context.object; ins.name = "santorini"
co_ = np.zeros(len(ins.data.vertices) * 3); ins.data.vertices.foreach_get("co", co_); co_ = co_.reshape(-1, 3)
X = co_[:, 0] * 7000; Y = (co_[:, 1] + .5) * 2400                      # Y: 0 = Klippenfuss, nach hinten ansteigend
rng = np.random.default_rng(4)
kante = 230 + 90 * np.sin(X / 700) + 50 * np.sin(X / 230 + 1) + 25 * np.sin(X / 90)
form = np.clip(1 - (np.abs(X) / 3500) ** 2.5, 0, 1)
Z = np.where(Y < 60, kante * (Y / 60) ** .7, kante * np.exp(-(Y - 60) / 1600)) * form
Z += 6 * np.sin(X / 37) * np.sin(Y / 23) * (Y < 60)
co_[:, 0] = X; co_[:, 1] = Y; co_[:, 2] = Z - 5
ins.data.vertices.foreach_set("co", co_.ravel()); ins.data.update()
ins.location = (1500, 2600, 0)
for p in ins.data.polygons:
    p.use_smooth = True
mi = bpy.data.materials.new("fels"); mi.use_nodes = True; n = mi.node_tree.nodes; l = mi.node_tree.links; b = n["Principled BSDF"]
tc = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Object"], sp.inputs[0])
nz_ = n.new("ShaderNodeTexNoise"); nz_.inputs["Scale"].default_value = .02; nz_.inputs["Detail"].default_value = 6; l.new(tc.outputs["Object"], nz_.inputs["Vector"])
ad = n.new("ShaderNodeMath"); ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = 40; l.new(nz_.outputs["Fac"], ad.inputs[0]); l.new(sp.outputs["Z"], ad.inputs[2])
sk = n.new("ShaderNodeMath"); sk.operation = "MULTIPLY"; sk.inputs[1].default_value = 1 / 300; l.new(ad.outputs[0], sk.inputs[0])
cr = n.new("ShaderNodeValToRGB"); el = cr.color_ramp.elements
el[0].position = .05; el[0].color = (*hexf("3b2a24"), 1); el[1].position = .95; el[1].color = (*hexf("8a7a6a"), 1)
for pos_, f_ in ((.25, "7a3b2a"), (.42, "5a4a42"), (.6, "a0603e"), (.78, "4a3a34")):
    e_ = el.new(pos_); e_.color = (*hexf(f_), 1)
l.new(sk.outputs[0], cr.inputs[0]); l.new(cr.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .9
lp = n.new("ShaderNodeLightPath"); dm = n.new("ShaderNodeMapRange"); l.new(lp.outputs["Ray Length"], dm.inputs[0])
dm.inputs[1].default_value = 500; dm.inputs[2].default_value = 9000; dm.inputs[3].default_value = 0; dm.inputs[4].default_value = .55
l.new(dm.outputs[0], b.inputs["Emission Strength"]); b.inputs["Emission Color"].default_value = (*hexf("a9bdd6"), 1)
ins.data.materials.append(mi)
SH = Sammler(); rh = random.Random(9); HAUS = mat("haus", "f4f2ec", .6); KUPPEL = mat("kuppel", "2a5db0", .4)
for _ in range(700):
    x = rh.gauss(0, 1100)
    if abs(x) > 3000:
        continue
    k = 230 + 90 * math.sin(x / 700) + 50 * math.sin(x / 230 + 1) + 25 * math.sin(x / 90)
    k *= max(0.0, 1 - (abs(x) / 3500) ** 2.5)
    y = 60 + rh.uniform(0, 40) ** 1.3
    zt = k * math.exp(-(y - 60) / 1600) - 5 + rh.uniform(-12, 0)
    g = rh.uniform(6, 14)
    SH.box((g, g * rh.uniform(.7, 1.2), g * .7), (1500 + x, 2600 + y, zt + g * .3), HAUS)
    if rh.random() < .05:
        SH.kugel(g * .35, (1500 + x, 2600 + y, zt + g * .65), KUPPEL, sub=2)
for o in SH.fertig("doerfer"):
    pass

# ---------------------------------------------------------------- Daedalus (lokal: Flugrichtung +y, Sitz = Ursprung)
FZ = leer("daedalus")
FOLIE = bpy.data.materials.new("folie"); FOLIE.use_nodes = True; FOLIE.blend_method = "HASHED"
n = FOLIE.node_tree.nodes; l = FOLIE.node_tree.links; b = n["Principled BSDF"]; out = n["Material Output"]
b.inputs["Base Color"].default_value = (.95, .96, .97, 1); b.inputs["Roughness"].default_value = .08; b.inputs["Coat Weight"].default_value = .6
lw = n.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = .35
mf = n.new("ShaderNodeMath"); mf.operation = "MULTIPLY_ADD"; mf.inputs[1].default_value = .45; mf.inputs[2].default_value = .05; l.new(lw.outputs["Facing"], mf.inputs[0])
tr = n.new("ShaderNodeBsdfTransparent"); ms = n.new("ShaderNodeMixShader"); l.new(mf.outputs[0], ms.inputs[0]); l.new(tr.outputs[0], ms.inputs[1]); l.new(b.outputs[0], ms.inputs[2])
l.new(ms.outputs[0], out.inputs["Surface"])
FLUEGEL = bpy.data.materials.new("fluegel"); FLUEGEL.use_nodes = True; FLUEGEL.blend_method = "HASHED"
n = FLUEGEL.node_tree.nodes; l = FLUEGEL.node_tree.links; b = n["Principled BSDF"]; out = n["Material Output"]
b.inputs["Base Color"].default_value = (.93, .94, .95, 1); b.inputs["Roughness"].default_value = .15
tr = n.new("ShaderNodeBsdfTransparent"); ms = n.new("ShaderNodeMixShader"); ms.inputs[0].default_value = .62
l.new(tr.outputs[0], ms.inputs[1]); l.new(b.outputs[0], ms.inputs[2]); l.new(ms.outputs[0], out.inputs["Surface"])
KOHLE = mat("kohle", "1b1c1f", .35, Coat_Weight=.5)
ROT = mat("rot", "c4261e", .4)
SPAN = 34.0; WZ = 1.55; WY = .15
def hoch(x):
    return WZ + .0024 * x * x                        # Fluegel biegt sich nach oben


def tiefe(x):
    return .95 - .45 * abs(x) / (SPAN / 2)


# Fluegel: Folie (Ober- und Unterseite als duennes Profil), Rippen, Holm
bm = bmesh.new(); NS = 120
reihen = []
for i in range(NS + 1):
    x = -SPAN / 2 + SPAN * i / NS; c = tiefe(x); z0 = hoch(x)
    pr = [(-.3, 0), (-.25, .045), (-.1, .075), (.15, .07), (.45, .04), (.7, 0), (.45, -.01), (.15, -.02), (-.1, -.02), (-.25, -.008)]
    reihen.append([bm.verts.new((x, WY - c * (u + .3) + c * .3, z0 + c * v)) for u, v in pr])
for a_, b_ in zip(reihen, reihen[1:]):
    m_ = len(a_)
    for k in range(m_):
        bm.faces.new((a_[k], a_[(k + 1) % m_], b_[(k + 1) % m_], b_[k]))
me_w = bpy.data.meshes.new("fluegel"); bm.to_mesh(me_w); bm.free()
fl = bpy.data.objects.new("fluegel", me_w); sc.collection.objects.link(fl); fl.parent = FZ; me_w.materials.append(FLUEGEL)
for p in me_w.polygons:
    p.use_smooth = True
SR = Sammler()
for i in range(69):
    x = -SPAN / 2 + SPAN * i / 68; c = tiefe(x); z0 = hoch(x)
    SR.box((.012, c * .98, .06 * c), (x, WY + c * .1 - c * .1, z0 + .025 * c), KOHLE)
for i in range(40):
    x0 = -SPAN / 2 + SPAN * i / 40; x1 = x0 + SPAN / 40
    SR.rohr((x0, WY + .02, hoch(x0) + .03), (x1, WY + .02, hoch(x1) + .03), .028, KOHLE)
# Rumpf-Gondel (Folie) mit Rohrrahmen, Sitz, Kurbel, Steuerknueppel
gond = dreh_koerper("gondel", [(-1.5, .02), (-1.3, .3), (-.8, .5), (.2, .58), (.9, .55), (1.4, .42), (1.75, .2), (1.85, .02)], FOLIE)
gond.parent = FZ; gond.location = (0, .05, -.05); gond.scale = (.78, 1, 1.18)
SR.rohr((0, .1, -.6), (0, .15, WZ - .02), .03, KOHLE)
SR.rohr((0, -1.0, -.62), (0, 1.5, -.55), .025, KOHLE)
SR.rohr((0, -1.2, -.45), (0, -.3, WZ), .025, KOHLE)
SR.rohr((0, 1.75, 0), (0, .3, WZ), .02, KOHLE)
SR.box((.42, .42, .05), (0, -.08, -.04), mat("sitz", "2c2f36", .6))
SR.box((.4, .06, .55), (0, -.32, .25), mat("sitz", "2c2f36", .6), rot=(-.35, 0, 0))
KURBEL_C = Vector((0, .78, -.2))
SR.rohr((0, .1, -.05), KURBEL_C, .025, KOHLE)
SR.rohr(KURBEL_C, (0, 1.75, 0), .02, KOHLE)
STICK = Vector((0, .2, .3))
SR.rohr((0, .2, -.3), STICK, .015, KOHLE)
SR.rohr(STICK + Vector((-.2, 0, 0)), STICK + Vector((.2, 0, 0)), .016, KOHLE)
# Leitwerk: Rohr nach hinten, Hoehen- und Seitenruder
HECK = Vector((0, -7.2, .9))
SR.rohr((0, -1.4, .2), HECK, .045, KOHLE)
SR.rohr((0, -.2, WZ - .05), HECK + Vector((0, .3, .1)), .012, KOHLE)
for o in SR.fertig("gerippe", bevel=0.0):
    o.parent = FZ
bm = bmesh.new()
for sx_, sy_, sz_, ort_ in ((4.4, .75, .05, HECK + Vector((0, -.1, .1))), (.05, .9, 1.7, HECK + Vector((0, -.2, .75)))):
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(ort_) @ Matrix.Diagonal((sx_, sy_, sz_, 1)))
me_l = bpy.data.meshes.new("leitwerk"); bm.to_mesh(me_l); bm.free()
lw_ = bpy.data.objects.new("leitwerk", me_l); sc.collection.objects.link(lw_); lw_.parent = FZ; me_l.materials.append(FLUEGEL)
bv = lw_.modifiers.new("b", "BEVEL"); bv.width = .02; bv.segments = 2
# Propeller vorne (gross, langsam), dreht sich um y
PROP = leer("prop"); PROP.parent = FZ; PROP.location = (0, 1.95, 0)
SP = Sammler()
SP.zyl(.07, .25, (0, 0, 0), ROT, rot=(P / 2, 0, 0))
bm = bmesh.new()
for s_ in (-1, 1):
    vs = []
    for k in range(25):
        r = .08 + 1.62 * k / 24; br = .17 * (1 - .6 * k / 24) * (min(1, k / 3 + .4)); tw = (.75 - .45 * k / 24)
        for u in (-1, 1):
            x = u * br / 2 * math.cos(tw); y = u * br / 2 * math.sin(tw)
            vs.append(bm.verts.new((s_ * x, y, s_ * r)))
    for k in range(24):
        a_, b_, c_, d_ = vs[2 * k], vs[2 * k + 1], vs[2 * k + 3], vs[2 * k + 2]
        bm.faces.new((a_, b_, c_, d_))
me_p = bpy.data.meshes.new("blaetter"); bm.to_mesh(me_p); bm.free()
bl_ = bpy.data.objects.new("blaetter", me_p); sc.collection.objects.link(bl_); bl_.parent = PROP; me_p.materials.append(KOHLE)
sf_ = bl_.modifiers.new("d", "SOLIDIFY"); sf_.thickness = .015
for p in me_p.polygons:
    p.use_smooth = True
for o in SP.fertig("propeller"):
    o.parent = PROP
# Pedale + Kurbelarme (drehen sich)
KUR = leer("kurbel"); KUR.parent = FZ; KUR.location = KURBEL_C
SK_ = Sammler()
SK_.zyl(.11, .012, (0, 0, 0), mat("kettenblatt", "b7b9bd", .3, metal=1), rot=(0, P / 2, 0), v=40)
for sx in (1, -1):
    SK_.box((.02, .025, .17), (sx * .07, 0, sx * .085), KOHLE)
    SK_.box((.09, .1, .02), (sx * .12, 0, sx * .17), KOHLE)
for o in SK_.fertig("kurbelteile"):
    o.parent = KUR
print("ok szene")
