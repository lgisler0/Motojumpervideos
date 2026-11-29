# ======================================================================  IK (Arme pole -P/2)
from mathutils import Quaternion
KF = PC
KF.Z = {nm: leer("kf_ik_" + nm) for nm in ("hand_L", "hand_R", "fuss_L", "fuss_R", "knie_L", "knie_R", "ell_L", "ell_R")}
KF.IK = {}
for bone, ziel, pol, pw in (("lowerarm02.L", "hand_L", "ell_L", -P / 2), ("lowerarm02.R", "hand_R", "ell_R", -P / 2),
                            ("lowerleg02.L", "fuss_L", "knie_L", -P / 2), ("lowerleg02.R", "fuss_R", "knie_R", -P / 2)):
    c = KF.rig.pose.bones[bone].constraints.new("IK"); c.target = KF.Z[ziel]; c.chain_count = 4
    c.pole_target = KF.Z[pol]; c.pole_angle = pw; KF.IK[ziel] = c

SKm = PC.SK
def ruhe(bone):
    return PC.rig.data.bones[bone].head_local * SKm
SCH = {s: ruhe("upperarm01." + s) for s in "LR"}
HUE = {s: ruhe("upperleg01." + s) for s in "LR"}
CM = PC.PEL * SKm + Vector((0, 0, .12))          # Drehpunkt: Koerpermitte


def seg(t, a, b):
    return min(1.0, max(0.0, (t - a) / (b - a)))


V_FALL = 53.0                 # ca. 190 km/h
T_ROLL0, T_ROLL1 = -1.3, -.45  # dreht sich kurz vor dem Netz auf den Ruecken
W1 = 5.3; T_TIEF = P / 2 / W1


def tiefe(ts):
    if ts <= 0:
        return 0.0
    if ts < T_TIEF:
        return 10.0 * math.sin(W1 * ts)
    u = ts - T_TIEF
    return 6.0 + 4.0 * math.cos(6.0 * u) * math.exp(-1.5 * u)


def koerper_pos(ts):
    if ts <= 0:
        return Vector((0, 0, NZ + .35 + V_FALL * (-ts)))
    return Vector((0, 0, NZ + .25 - .95 * tiefe(ts)))


def figur(ts):
    rl = ease(seg(ts, T_ROLL0, T_ROLL1))
    wob = 1 - rl
    gier = .35 * math.sin(ts * .21) + .05 * math.sin(ts * 1.7)
    R = (Matrix.Rotation(gier, 4, "Z") @ Matrix.Rotation(P / 2 + .06 * wob * math.sin(ts * 2.3), 4, "X")
         @ Matrix.Rotation(rl * P + .05 * wob * math.sin(ts * 1.9), 4, "Z"))
    pos = koerper_pos(ts)
    PC.rig.matrix_world = Matrix.Translation(pos) @ R @ Matrix.Translation(-CM) @ Matrix.Diagonal((SKm, SKm, SKm, 1))
    Mb = Matrix.Translation(pos) @ R @ Matrix.Translation(-CM)
    # Box-Position: Arme seitlich, Unterarme Richtung Kopf; Knie gebeugt; im Bogen nach hinten (+y)
    yb = .12 * (1 - rl) - .28 * rl              # auf dem Ruecken: Glieder nach oben (-y)
    imp = seg(ts, 0, .25)                       # beim Aufprall: Arme und Beine schwingen nach vorn
    fl = .03 * math.sin(ts * 6.1)               # leichtes Flattern
    for s, sx in (("L", 1), ("R", -1)):
        S = SCH[s]; H = HUE[s]
        hand = S + Vector((sx * (.30 - .08 * imp), yb - .25 * imp + fl, .24 - .1 * imp))
        ell = S + Vector((sx * 1.0, .1 * (1 - rl) - .2 * rl, -.35))
        fuss = H + Vector((sx * (.22 + .03 * math.sin(ts * 3.1 + sx)), yb * 2.4 - .3 * imp, -.62 + .12 * imp))
        knie = H + Vector((sx * .35, -1.0 * (1 - 2 * rl), -.45))
        KF.Z["hand_" + s].location = Mb @ hand; KF.Z["ell_" + s].location = Mb @ ell
        KF.Z["fuss_" + s].location = Mb @ fuss; KF.Z["knie_" + s].location = Mb @ knie
    # Kopf: im Bauchflug leicht angehoben (Blick nach vorn), auf dem Ruecken Kinn zur Brust
    nb = PC.rig.pose.bones["neck01"]; nb.rotation_mode = "XYZ"; nb.rotation_euler = (-.35 * (1 - rl) + .3 * rl, 0, 0)
    # Netz und Flugzeug
    netz_form(.95 * tiefe(ts))
    FL.location = Vector((0, -55.0 * (ts + 143.0) - 4, NZ + .35 + V_FALL * 143.0 + 30))
    bpy.context.view_layer.update()
    return pos


# ======================================================================  Kamera
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.clip_start = .03; cam.data.clip_end = 150000; cam.data.sensor_fit = "VERTICAL"; cam.data.sensor_height = 24
cam.data.dof.use_dof = True
HOOK_P = Vector((1.5, -27, NZ + 1.6)); HOOK_Z = Vector((0, 0, NZ - 3.4))
K = "K"
SZ = [
    # t0, t1, ts0, ts1, pos0, pos1, ziel0, ziel1, brennweite   (pos/ziel als ("K", offset) = relativ zum Koerper)
    (0.00, 1.50, -.12, .26, HOOK_P, HOOK_P, HOOK_Z, HOOK_Z, 38),                                                  # Aufhaenger: ins Netz
    (1.50, 2.75, -1.75, -1.3, Vector((2, -17.3, NZ + .5)), Vector((2.3, -17.3, NZ + .5)), (K, (0, 0, -6)), (K, (0, 0, -6)), 50),  # Netz von unten, er kommt
    (2.75, 4.30, -142.9, -142.1, (K, (9, 14, -10)), (K, (9.3, 14.4, -10.2)), "FL", "FL", 24),                        # Flugzeug fliegt weg
    (4.30, 6.60, -130, -128, (K, (.3, .4, 5.5)), (K, (.3, .4, 6.5)), (K, (0, -.3, -100)), (K, (0, -.3, -100)), 20),  # 7600 m tief
    (6.60, 7.60, -100, -99.5, (K, (1.2, .9, 1.7)), (K, (1.0, .7, 1.7)), (K, (0, 0, .1)), (K, (0, 0, .1)), 30),      # kein Fallschirm
    (7.60, 8.80, -80, -79.4, (K, (.7, -2.5, -.35)), (K, (.5, -2.4, -.3)), (K, (0, -.75, 0)), (K, (0, -.75, 0)), 30),  # kein Wingsuit
    (8.80, 11.50, -40, -37, (K, (.2, 1.3, 3.2)), (K, (.15, 1.2, 3.0)), Vector((0, 0, NZ)), Vector((0, 0, NZ)), 20),  # Ziel: das Netz
    (11.50, 13.10, -8, -7, Vector((.5, 9, NZ + 55)), Vector((.5, 7, NZ + 50)), Vector((0, 0, NZ)), Vector((0, 0, NZ)), 22),  # 30 m breit
    (13.10, 15.00, -2.9, -1.75, (K, (.4, 1.6, 7)), (K, (.4, 1.6, 7)), Vector((0, 0, NZ)), Vector((0, 0, NZ)), 24),  # verfehlen = vorbei
    (15.00, 16.60, -1.4, -.55, (K, (3.2, -1.0, .5)), (K, (3.0, -1.4, .7)), (K, (0, 0, -.1)), (K, (0, 0, -.1)), 28),  # dreht sich auf den Ruecken
    (16.60, 18.00, -.55, -.12, HOOK_P, HOOK_P, HOOK_Z, HOOK_Z, 38),                                              # Loop -> Anfang
]


def punkt(p, kp):
    if isinstance(p, tuple) and p and p[0] == K:
        return kp + Vector(p[1])
    if p == "FL":
        return None
    return Vector(p)


def zustand(t):
    for s in SZ:
        if s[0] <= t < s[1]:
            break
    k = (t - s[0]) / (s[1] - s[0])
    ts = s[2] + (s[3] - s[2]) * k
    k = ease(k) * .7 + k * .3
    kp = figur(ts)
    pos = punkt(s[4], kp).lerp(punkt(s[5], kp), k)
    if s[6] == "FL":
        ziel = kp.lerp(FL.location, .32)
    else:
        ziel = punkt(s[6], kp).lerp(punkt(s[7], kp), k)
    cam.location = pos; d = ziel - pos; cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = s[8]
    fd = (kp - pos).length
    cam.data.dof.focus_distance = fd; cam.data.dof.aperture_fstop = 2.8 if fd < 6 else 11
    zit = .006
    cam.location += Vector((zit * math.sin(t * 7.3), zit * math.cos(t * 5.1), zit * math.sin(t * 9.7)))


os.makedirs(A.ordner, exist_ok=True)
N = int(round(D * A.fps))
liste = [int(round(float(x) * A.fps)) for x in A.nur.split(",")] if A.nur else list(range(A.start, N))
for f in liste:
    pfad = os.path.join(A.ordner, f"netz_{f:04d}.png")
    if os.path.exists(pfad) and not A.nur:
        continue
    zustand(f / A.fps); bpy.context.view_layer.update(); zustand(f / A.fps)
    sc.render.filepath = pfad
    bpy.ops.render.render(write_still=True); print("FERTIG", pfad, flush=True)
