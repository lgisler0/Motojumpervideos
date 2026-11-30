# ======================================================================  Bumerangwerfer (zuerst): Langarm-Shirt, Trainerhose
import mensch_echt as ME
LOGO = ME.logo_bild(os.path.join(HIER, "_logo_norda.png"), "NORDA", farbe=(1, 1, 1))
PC = ME.mensch("manu", 41, 1.0, .4, 1.0, .15, haut="caucasian", haare="short02", braue="eyebrow001", haarfarbe="4a3626")
ME.trikot(PC, "lang", "lang", "c8141a", "23262c", bein=LOGO, rau=.5)
for o in PC.huellen:
    if "versatz" in o.modifiers:
        o.modifiers["versatz"].strength = .016 if o.name.endswith("_hemd") else .012
    for md in o.modifiers:
        if md.type == "SUBSURF":
            md.render_levels = 2
hoehe = max(v.z for v in PC.EV); PC.SK = 1.80 / hoehe; PC.rig.scale = (PC.SK,) * 3
PC.PEL = PC.rig.data.bones["upperleg01.L"].head_local.copy(); PC.PEL.x = 0
bpy.context.view_layer.update()
print("ok mensch")
