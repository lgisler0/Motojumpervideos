# ======================================================================  Turmspringer (zuerst): Badehose, nackter Oberkoerper
import mensch_echt as ME
LOGO = ME.logo_bild(os.path.join(HIER, "_logo_norda.png"), "NORDA", farbe=(1, 1, 1))
PC = ME.mensch("splash", 53, 1.0, .7, .7, .4, haut="caucasian", haare="short04", braue="eyebrow001", haarfarbe="8a8580", schuhe=None)
for o in PC.stiefel:
    o.hide_render = True          # barfuss
ME.trikot(PC, None, "shorts", "ffffff", "a3141c", bein=LOGO, rau=.45)
for o in PC.huellen:
    if "versatz" in o.modifiers:
        o.modifiers["versatz"].strength = .014 if o.name.endswith("_hemd") else .012
    for md in o.modifiers:
        if md.type == "SUBSURF":
            md.render_levels = 2
hoehe = max(v.z for v in PC.EV); PC.SK = 1.80 / hoehe; PC.rig.scale = (PC.SK,) * 3
PC.PEL = PC.rig.data.bones["upperleg01.L"].head_local.copy(); PC.PEL.x = 0
bpy.context.view_layer.update()
print("ok mensch")
