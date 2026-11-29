# ======================================================================  Rekord-Velo (lokal: +x vorne, +y links, +z hoch), Rad-Radius .34
VELO = leer("velo"); VELO.rotation_mode = "QUATERNION"
KOHLE = mat("kohle", "17181b", .22, Coat_Weight=1.0)
ROT_V = mat("velo_rot", "c8141a", .2, Coat_Weight=1.0)
WEISS_V = mat("velo_weiss", "eeeeee", .25, Coat_Weight=.8)
GUMMI = mat("gummi", "111111", .7)
R_RAD = .34; X_V = .56; X_H = -.52
RAEDER = []
for xr in (X_V, X_H):
    rad = leer("rad"); rad.parent = VELO; rad.location = (xr, 0, R_RAD)
    bpy.ops.mesh.primitive_torus_add(major_radius=R_RAD - .026, minor_radius=.026, major_segments=64, minor_segments=12, rotation=(P / 2, 0, 0))
    o = bpy.context.object; o.data.materials.append(GUMMI); o.parent = rad
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=R_RAD - .03, radius2=R_RAD - .03, depth=.035,
                          matrix=Matrix.Rotation(P / 2, 4, "X"))
    for v in bm.verts:                          # Scheibenrad leicht gewoelbt
        r = math.hypot(v.co.x, v.co.z)
        v.co.y *= 1 + 1.6 * (1 - r / (R_RAD - .03))
    me_ = bpy.data.meshes.new("scheibe"); bm.to_mesh(me_); bm.free(); me_.materials.append(KOHLE)
    sch = bpy.data.objects.new("scheibe", me_); sc.collection.objects.link(sch); sch.parent = rad
    for p_ in me_.polygons:
        p_.use_smooth = True
    # Markierung auf der Scheibe (damit man das Drehen sieht)
    bpy.ops.mesh.primitive_cylinder_add(radius=.045, depth=.075, location=(0, 0, .2), rotation=(P / 2, 0, 0))
    mk = bpy.context.object; mk.data.materials.append(WEISS_V); mk.parent = rad
    for p_ in mk.data.polygons:
        p_.use_smooth = True
    RAEDER.append(rad)
VS = Sammler()
# Gabel, Rahmen, Lenker (Aero-Lenker vorne tief)
for sy in (-1, 1):
    VS.rohr((X_V, sy * .05, R_RAD), (X_V - .08, sy * .04, .86), .018, KOHLE)
    VS.rohr((X_H, sy * .05, R_RAD), (-.18, sy * .03, .9), .016, KOHLE)
    VS.rohr((X_H, sy * .05, R_RAD), (0, sy * .03, .34), .016, KOHLE)
VS.rohr((X_V - .08, 0, .86), (X_V + .12, 0, .86), .02, KOHLE)
for sy in (-1, 1):
    VS.rohr((X_V + .02, sy * .04, .86), (X_V + .12, sy * .2, .88), .016, KOHLE)
    VS.rohr((X_V + .12, sy * .2, .88), (X_V + .26, sy * .2, .86), .017, GUMMI)
VS.rohr((-.18, 0, .9), (-.2, 0, 1.0), .02, KOHLE)
VS.box((.26, .11, .04), (-.2, 0, 1.0), KOHLE)
# Kurbel (steht still, waagrecht) und Pedale
VS.zyl(.09, .012, (0, .06, .34), mat("kb", "b7b9bd", .3, metal=1), rot=(P / 2, 0, 0), v=40)
for sx, sy in ((1, 1), (-1, -1)):
    VS.box((.17, .02, .028), (sx * .085, sy * .09, .34), KOHLE)
    VS.box((.09, .1, .02), (sx * .17, sy * .15, .34), KOHLE)
for o in VS.fertig("velo_teile"):
    o.parent = VELO
# Verkleidung: schmaler Kohle-Rumpf zwischen den Beinen (Tropfenform), rot-weisser Streifen
verk = dreh_koerper("verkleidung", [(-.72, .01), (-.6, .1), (-.3, .19), (.1, .22), (.45, .19), (.7, .11), (.82, .01)], KOHLE)
verk.parent = VELO; verk.rotation_euler = (0, 0, -P / 2); verk.location = (0, 0, .6); verk.scale = (.42, 1, 1.15)
streif = dreh_koerper("streifen", [(-.06, .2235), (.06, .2235)], ROT_V, nv=48)
streif.parent = VELO; streif.rotation_euler = (0, 0, -P / 2); streif.location = (-.02, 0, .6); streif.scale = (.43, 1, 1.16)
for o in (verk, streif):
    for p_ in o.data.polygons:
        p_.use_smooth = True
print("ok velo")
