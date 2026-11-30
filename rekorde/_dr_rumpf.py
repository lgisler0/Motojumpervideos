# ======================================================================  Drachenflieger (zuerst): Fliegerkombi, Helm
import mensch_echt as ME
LOGO = ME.logo_bild(os.path.join(HIER, "_logo_norda.png"), "NORDA", farbe=(1, 1, 1))
PC = ME.mensch("dustin", 91, 1.0, .45, .8, .25, haut="caucasian", haare="short02", braue="eyebrow001", haarfarbe="5a4630")
ME.trikot(PC, "lang", "lang", "2b3440", "2b3440", bein=LOGO, rau=.5)
for o in PC.huellen:
    if "versatz" in o.modifiers:
        o.modifiers["versatz"].strength = .014 if o.name.endswith("_hemd") else .012
    for md in o.modifiers:
        if md.type == "SUBSURF":
            md.render_levels = 2
hoehe = max(v.z for v in PC.EV); PC.SK = 1.80 / hoehe; PC.rig.scale = (PC.SK,) * 3
PC.PEL = PC.rig.data.bones["upperleg01.L"].head_local.copy(); PC.PEL.x = 0
bpy.context.view_layer.update()
kopf_b = PC.rig.data.bones["head"]
kh = PC.rig.matrix_world @ kopf_b.head_local; kt = PC.rig.matrix_world @ kopf_b.tail_local
kz = kh + (kt - kh) * .55
# Helm mit Visier (silbern-rot)
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=1)
weg = [v for v in bm.verts if v.co.z < -.3 or (v.co.y < -.35 and v.co.z < .35)]
bmesh.ops.delete(bm, geom=weg, context="VERTS")
me_h = bpy.data.meshes.new("helm"); bm.to_mesh(me_h); bm.free()
helm = bpy.data.objects.new("helm", me_h); sc.collection.objects.link(helm)
helm.location = kz + Vector((0, .012, .03)); helm.scale = (.12, .132, .132)
helm.data.materials.append(mat("helm", "f2f2f2", .2, Coat_Weight=1.0))
sf = helm.modifiers.new("dicke", "SOLIDIFY"); sf.thickness = .08; sf.offset = 1
for p in me_h.polygons:
    p.use_smooth = True
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1, location=kz + Vector((0, -.075, .012)))
visier = bpy.context.object; visier.name = "visier"; visier.scale = (.1, .045, .045)
visier.data.materials.append(mat("visier", "1d232c", .03, metal=.7, Coat_Weight=1))
for p in visier.data.polygons:
    p.use_smooth = True
bpy.context.view_layer.update()
PI = (PC.rig.matrix_world @ kopf_b.matrix_local @ Matrix.Translation((0, kopf_b.length, 0))).inverted()
for o in (helm, visier):
    o.parent = PC.rig; o.parent_type = "BONE"; o.parent_bone = "head"; o.matrix_parent_inverse = PI
print("ok mensch")
