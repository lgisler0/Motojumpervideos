# ======================================================================  IK (Arme pole -P/2)
KF = PC
KF.Z = {nm: leer("kf_ik_" + nm) for nm in ("hand_L", "hand_R", "fuss_L", "fuss_R", "knie_L", "knie_R", "ell_L", "ell_R")}
KF.IK = {}
for bone, ziel, pol, pw in (("lowerarm02.L", "hand_L", "ell_L", -P / 2), ("lowerarm02.R", "hand_R", "ell_R", -P / 2),
                            ("lowerleg02.L", "fuss_L", "knie_L", -P / 2), ("lowerleg02.R", "fuss_R", "knie_R", -P / 2)):
    c = KF.rig.pose.bones[bone].constraints.new("IK"); c.target = KF.Z[ziel]; c.chain_count = 4
    c.pole_target = KF.Z[pol]; c.pole_angle = pw; KF.IK[ziel] = c
SKm = PC.SK
SITZ = Vector((0, -.1, .1)); RUECK = -.35
STICK = Vector((0, .2, .3))
TRITT = 1.4                    # Umdrehungen pro Sekunde
V_FLUG = 8.0                   # ca. 29 km/h


def flug_mat(ts):
    pos = Vector((0, V_FLUG * ts, 4.2 + .18 * math.sin(ts * .7) + .05 * math.sin(ts * 2.3)))
    R = (Matrix.Rotation(.025 * math.sin(ts * .5), 4, "Y") @ Matrix.Rotation(.015 * math.sin(ts * .9) + .02, 4, "X"))
    return Matrix.Translation(pos) @ R


def figur(ts):
    M = flug_mat(ts); FZ.matrix_world = M
    KUR.rotation_euler = (ts * 2 * P * TRITT, 0, 0)
    PROP.rotation_euler = (0, ts * 2 * P * 1.8, 0)
    Mp = M @ Matrix.Translation(SITZ) @ Matrix.Rotation(P, 4, "Z") @ Matrix.Rotation(RUECK, 4, "X")
    # Atmung: Oberkoerper hebt sich leicht im Trittrhythmus
    PC.rig.matrix_world = Mp @ Matrix.Translation(-PC.PEL * SKm) @ Matrix.Diagonal((SKm, SKm, SKm, 1))
    bpy.context.view_layer.update()
    Mk = KUR.matrix_world
    for s, sx in (("L", 1), ("R", -1)):
        pedal = Mk @ Vector((sx * .12, 0, sx * .17))
        KF.Z["fuss_" + s].location = pedal + M.to_3x3() @ Vector((0, -.09, .07))
        KF.Z["knie_" + s].location = M @ Vector((sx * .2, .7, 1.0))
        KF.Z["hand_" + s].location = M @ (STICK + Vector((sx * .17, -.03, .01)))
        KF.Z["ell_" + s].location = M @ Vector((sx * .7, -.1, -.3))
    KF.dreh("neck01", x=.28 + .03 * math.sin(ts * 2 * P * TRITT))
    for sd in ("L", "R"):
        for ff in range(2, 6):
            for g in (1, 2, 3):
                KF.dreh(f"finger{ff}-{g}.{sd}", x=1.3)
        for g in (2, 3):
            KF.dreh(f"finger1-{g}.{sd}", x=.6)
    bpy.context.view_layer.update()
    return M


# ======================================================================  Kamera
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.clip_start = .03; cam.data.clip_end = 90000; cam.data.sensor_fit = "VERTICAL"; cam.data.sensor_height = 24
cam.data.dof.use_dof = True
A_ = "A"
HOOK_P = (A_, (1.6, .75, .05)); HOOK_Z = (A_, (0, .35, .0))
SZ = [
    # t0, t1, ts0, ts1, pos0, pos1, ziel0, ziel1, brennweite   (("A", v) = im Flugzeug-System)
    (0.00, 1.50, 10.0, 10.5, HOOK_P, HOOK_P, HOOK_Z, HOOK_Z, 26),                                                 # Aufhaenger: Beine treten
    (1.50, 2.40, 12, 13, (A_, (14, 12, -1.5)), (A_, (13, 10, -1.4)), (A_, (0, 0, .6)), (A_, (0, 0, .6)), 24),       # ganzes Flugzeug
    (2.40, 5.20, 15, 18, (A_, (-14, 20, 7)), (A_, (-7, 23, 6)), (A_, (0, 0, .8)), (A_, (0, 0, .8)), 22),        # riesige Spannweite, kein Motor
    (5.20, 7.00, 19, 21, (A_, (1.3, 3.0, .45)), (A_, (1.1, 2.7, .45)), (A_, (0, -.15, .55)), (A_, (0, -.15, .6)), 32),  # er ist der Motor
    (7.00, 8.40, 22, 24, (A_, (2.2, -9, 2.2)), (A_, (2.0, -8, 2.1)), (A_, (0, 60, 1)), (A_, (0, 60, 1)), 26),       # Richtung Santorini
    (8.40, 11.20, 25, 28, (A_, (60, -40, 90)), (A_, (55, -30, 80)), (A_, (0, 0, 0)), (A_, (0, 0, 0)), 28),          # offenes Meer
    (11.20, 13.80, 29, 31, (A_, (16.4, -1.2, 2.8)), (A_, (15.8, -1.4, 2.7)), (A_, (0, .1, .3)), (A_, (0, .1, .3)), 26),  # vom Fluegelende
    (13.80, 15.90, 32, 34, "WASSER", "WASSER", (A_, (0, 0, .3)), (A_, (0, 0, .3)), 20),                            # knapp ueber dem Wasser
    (15.90, 18.00, 35, 37, (A_, (.5, 4.6, .15)), (A_, (.4, 4.3, .2)), (A_, (0, .1, .5)), (A_, (0, .1, .5)), 30),     # durch den Propeller
    (18.00, 19.60, 9.5, 10.0, HOOK_P, HOOK_P, HOOK_Z, HOOK_Z, 26),                                                 # Loop -> Anfang
]


def punkt(p, M, ts):
    if p == "WASSER":
        return Vector((3.5, V_FLUG * 33 + 6, .6))
    if isinstance(p, tuple) and p and p[0] == A_:
        return M @ Vector(p[1])
    return Vector(p)


def zustand(t):
    for s in SZ:
        if s[0] <= t < s[1]:
            break
    k = (t - s[0]) / (s[1] - s[0])
    ts = s[2] + (s[3] - s[2]) * k
    k = ease(k) * .7 + k * .3
    M = figur(ts)
    pos = punkt(s[4], M, ts).lerp(punkt(s[5], M, ts), k)
    ziel = punkt(s[6], M, ts).lerp(punkt(s[7], M, ts), k)
    cam.location = pos; d = ziel - pos; cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = s[8]
    fd = d.length
    cam.data.dof.focus_distance = fd; cam.data.dof.aperture_fstop = 2.8 if fd < 4 else 11
    zit = .005
    cam.location += Vector((zit * math.sin(t * 7.3), zit * math.cos(t * 5.1), zit * math.sin(t * 9.7)))


os.makedirs(A.ordner, exist_ok=True)
N = int(round(D * A.fps))
liste = [int(round(float(x) * A.fps)) for x in A.nur.split(",")] if A.nur else list(range(A.start, N))
for f in liste:
    pfad = os.path.join(A.ordner, f"daedalus_{f:04d}.png")
    if os.path.exists(pfad) and not A.nur:
        continue
    zustand(f / A.fps); bpy.context.view_layer.update(); zustand(f / A.fps)
    sc.render.filepath = pfad
    bpy.ops.render.render(write_still=True); print("FERTIG", pfad, flush=True)
