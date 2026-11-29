# ======================================================================  Springer (zuerst): Overall, Helm, Brille
import mensch_echt as ME
LOGO = ME.logo_bild(os.path.join(HIER, "_logo_norda.png"), "NORDA", farbe=(1, 1, 1))
PC = ME.mensch("aikins", 57, 1.0, .6, .8, .3, haut="caucasian", haare="short04", braue="eyebrow001", haarfarbe="3b2b20")
ME.trikot(PC, "lang", "lang", "2a2f38", "2a2f38", bein=LOGO, rau=.55)
for o in PC.huellen:
    if "versatz" in o.modifiers:
        o.modifiers["versatz"].strength = .02 if o.name.endswith("_hemd") else .016      # weiter Overall
    for md in o.modifiers:
        if md.type == "SUBSURF":
            md.render_levels = 2
hoehe = max(v.z for v in PC.EV); PC.SK = 1.80 / hoehe; PC.rig.scale = (PC.SK,) * 3
PC.PEL = PC.rig.data.bones["upperleg01.L"].head_local.copy(); PC.PEL.x = 0
bpy.context.view_layer.update()
kopf_b = PC.rig.data.bones["head"]
kh = PC.rig.matrix_world @ kopf_b.head_local; kt = PC.rig.matrix_world @ kopf_b.tail_local
kz = kh + (kt - kh) * .55
# Fallschirmspringer-Helm: Schale, vorne offen fuers Gesicht
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=1)
weg = [v for v in bm.verts if v.co.z < -.25 or (v.co.y < -.3 and v.co.z < .42)]
bmesh.ops.delete(bm, geom=weg, context="VERTS")
me_h = bpy.data.meshes.new("helm"); bm.to_mesh(me_h); bm.free()
helm = bpy.data.objects.new("helm", me_h); sc.collection.objects.link(helm)
helm.location = kz + Vector((0, .012, .03)); helm.scale = (.118, .13, .13)
helm.data.materials.append(mat("helm", "1a1c20", .25, Coat_Weight=1.0))
sf = helm.modifiers.new("dicke", "SOLIDIFY"); sf.thickness = .08; sf.offset = 1
for p in me_h.polygons:
    p.use_smooth = True
# Brille: gewoelbtes Glas vor den Augen + Band
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1, location=kz + Vector((0, -.078, .012)))
brille = bpy.context.object; brille.name = "brille"; brille.scale = (.085, .035, .03)
brille.data.materials.append(mat("glas", "2a3440", .03, metal=.6, Coat_Weight=1))
bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=.06, major_segments=48, minor_segments=8, location=kz + Vector((0, -.005, .012)))
band = bpy.context.object; band.name = "band"; band.scale = (.103, .112, .22); band.data.materials.append(mat("band", "111111", .7))
for o in (brille, band):
    for p in o.data.polygons:
        p.use_smooth = True
bpy.context.view_layer.update()
PI = (PC.rig.matrix_world @ kopf_b.matrix_local @ Matrix.Translation((0, kopf_b.length, 0))).inverted()
for o in (helm, brille, band):
    o.parent = PC.rig; o.parent_type = "BONE"; o.parent_bone = "head"; o.matrix_parent_inverse = PI
print("ok mensch")
