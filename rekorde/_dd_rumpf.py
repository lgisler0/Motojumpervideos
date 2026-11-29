# ======================================================================  Pilot (zuerst): Radtrikot, Radhose
import mensch_echt as ME
LOGO = ME.logo_bild(os.path.join(HIER, "_logo_norda.png"), "NORDA", farbe=(1, 1, 1))
PC = ME.mensch("kanellos", 64, 1.0, .5, .9, .2, haut="caucasian", haare="short04", braue="eyebrow001", haarfarbe="2a1d15")
ME.trikot(PC, "lang", "tights", "f4f6f8", "16181c", bein=LOGO, rau=.4)
for o in PC.huellen:
    if "versatz" in o.modifiers:
        o.modifiers["versatz"].strength = .012 if o.name.endswith("_hemd") else .008
    for md in o.modifiers:
        if md.type == "SUBSURF":
            md.render_levels = 2
hoehe = max(v.z for v in PC.EV); PC.SK = 1.78 / hoehe; PC.rig.scale = (PC.SK,) * 3
PC.PEL = PC.rig.data.bones["upperleg01.L"].head_local.copy(); PC.PEL.x = 0
bpy.context.view_layer.update()
print("ok mensch")
