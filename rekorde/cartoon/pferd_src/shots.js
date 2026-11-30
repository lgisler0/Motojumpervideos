import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 27.6;

export const CAPTIONS = [
  [0.00, 'If you stood under this bar'], [1.12, 'and reached up'], [1.86, 'as high as you can'], [3.46, "you still wouldn't touch it"],
  [5.06, 'Now imagine'], [5.98, 'a horse jumping over it'], [7.56, 'In 1949'], [8.82, 'in Chile'], [9.54, 'Captain Alberto Larraguibel'],
  [10.88, 'rode a 16-year-old horse'], [12.36, 'named Huaso'], [13.58, 'First try?'], [14.52, 'No.'], [15.60, 'Second try'],
  [16.40, 'they hit the top bar'], [17.28, 'and fell'], [18.42, 'But on the third try'], [19.75, 'Huaso flew'],
  [21.20, '2.47 meters'], [23.48, 'More than 75 years later'], [25.52, 'no horse has ever'], [26.50, 'jumped higher', 27.3],
];
export const FADES = [[18.26, 18.38, 18.44, 18.56]];

const HOCH = 2.47;
let S = 1; const rnd = () => (S = (S * 16807) % 2147483647) / 2147483647;

function himmel(scene) {
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(0x3f86d6); u.mid.value.set(0x86bdea); u.horizon.value.set(0xe6eef0); u.floorC.value.set(0xcdb98a);
}
function arena(scene) {
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#d2bd8c'; x.fillRect(0, 0, 512, 512); S = 9;
  for (let i = 0; i < 6000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(170,140,90,0.4)' : 'rgba(235,220,180,0.4)'; x.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); b.rotation.x = -Math.PI / 2; b.receiveShadow = true; scene.add(b);
  const weiss = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.7 });
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), weiss); p.position.set(Math.cos(a) * 30, 0.55, Math.sin(a) * 22); scene.add(p); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 6, 120), weiss); ring.rotation.x = Math.PI / 2; ring.scale.set(30, 22, 1); ring.position.y = 0.95; scene.add(ring);
  const ring2 = ring.clone(); ring2.position.y = 0.5; scene.add(ring2);
  S = 17; const lb = [0x3f7a35, 0x4f8a3c].map(cc => new THREE.MeshStandardMaterial({ color: cc, roughness: 1 }));
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28; const k = new THREE.Mesh(new THREE.SphereGeometry(2 + rnd() * 2, 10, 8), lb[i % 2]); k.position.set(Math.cos(a) * (40 + rnd() * 15), 3 + rnd() * 2, Math.sin(a) * (32 + rnd() * 15)); scene.add(k); }
}
// Hindernis: Staender bei z = +-1.6, Stangen entlang z, x = 0
function hindernis(scene) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f4f2ec' : '#c0392b'; x.fillRect(i * 32, 0, 32, 16); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  const pm = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.6 });
  for (const z of [-1.7, 1.7]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.9, 0.16), pm); p.position.set(0, 1.45, z); g.add(p); const f = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.5), pm); f.position.set(0, 0.04, z); g.add(f); }
  const stangen = [];
  for (const h of [0.5, 1.0, 1.5, 2.0, HOCH]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.3, 16), sm); s.rotation.x = Math.PI / 2; s.position.set(0, h, 0); g.add(s); stangen.push(s); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(g); g.oben = stangen[4];
  return g;
}

// ---------- Pferd (Blick +x) ----------
function pferd() {
  const g = new THREE.Group();
  const fell = new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.7 });
  const dunkel = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.8 });
  const koerper = new THREE.Group(); koerper.position.y = 1.35; g.add(koerper);
  const rumpf = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 1.0, 8, 20), fell); rumpf.rotation.z = Math.PI / 2; koerper.add(rumpf);
  const brust = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 16), fell); brust.position.set(0.55, 0.02, 0); koerper.add(brust);
  const po = new THREE.Mesh(new THREE.SphereGeometry(0.41, 20, 16), fell); po.position.set(-0.6, 0.05, 0); koerper.add(po);
  const halsG = new THREE.Group(); halsG.position.set(0.7, 0.15, 0); halsG.rotation.z = -0.75; koerper.add(halsG);
  const hals = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.27, 0.8, 16), fell); hals.position.y = 0.38; halsG.add(hals);
  const maehne = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.1), dunkel); maehne.position.set(-0.18, 0.4, 0); halsG.add(maehne);
  const kopfG = new THREE.Group(); kopfG.position.y = 0.78; kopfG.rotation.z = -1.3; halsG.add(kopfG);
  const kopf = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.42, 8, 16), fell); kopf.position.y = 0.25; kopfG.add(kopf);
  const nase = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), dunkel); nase.position.y = 0.5; nase.scale.set(1, 0.8, 0.95); kopfG.add(nase);
  for (const z of [-0.08, 0.08]) { const o = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 8), fell); o.position.set(-0.1, 0.0, z); o.rotation.z = 0.9; kopfG.add(o); const a = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), dunkel); a.position.set(0.06, 0.12, z * 1.45); kopfG.add(a); }
  const schweif = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.8, 10), dunkel); schweif.position.set(-0.95, -0.25, 0); schweif.rotation.z = -0.35; koerper.add(schweif);
  const sattel = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.1, 20, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.6 })); sattel.rotation.set(Math.PI / 2, 0, Math.PI / 2); sattel.position.set(0.0, 0.3, 0); sattel.scale.set(1, 1.6, 1); koerper.add(sattel);
  const beine = {};
  for (const [k, x, z] of [['vl', 0.55, 0.17], ['vr', 0.55, -0.17], ['hl', -0.6, 0.17], ['hr', -0.6, -0.17]]) {
    const o = new THREE.Group(); o.position.set(x, -0.2, z); koerper.add(o);
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.5, 12), fell); ob.position.y = -0.25; o.add(ob);
    const knie = new THREE.Group(); knie.position.y = -0.5; o.add(knie);
    const un = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.48, 10), fell); un.position.y = -0.24; knie.add(un);
    const huf = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.1, 12), dunkel); huf.position.y = -0.5; knie.add(huf);
    beine[k] = { o, knie };
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { koerper, halsG, kopfG, schweif, beine };
  // Haltung: phase p (Galopp), sprung s (0..1, Beine anziehen/strecken)
  g.galopp = (p, staerke = 1, s = 0) => {
    const B = g.userData.beine;
    const ph = { vl: 0, vr: 0.4, hl: 2.6, hr: 3.0 };
    for (const k of ['vl', 'vr', 'hl', 'hr']) {
      const a = Math.sin(p + ph[k]) * 0.55 * staerke, kn = Math.max(0, Math.sin(p + ph[k] + 1.2)) * 1.0 * staerke;
      const vorn = k[0] === 'v';
      const sx = vorn ? -1.2 : 0.9, skn = vorn ? 2.0 : -0.4;
      B[k].o.rotation.z = lerp(a, sx, s); B[k].knie.rotation.z = lerp(vorn ? kn : -kn, skn, s);
    }
    g.userData.halsG.rotation.z = -0.75 + 0.08 * Math.sin(p * 2) * staerke - 0.2 * s;
    g.userData.schweif.rotation.z = -0.35 - 0.3 * Math.sin(p) * staerke - 0.6 * s;
  };
  g.galopp(0, 0);
  return g;
}
// Reiter auf dem Pferd (als Kind des Koerpers)
function reiter(p) {
  const h = makeHuman('pilot');
  const kappe = new THREE.Group(); const km = new THREE.MeshStandardMaterial({ color: 0x4d5236, roughness: 0.7 });
  const kr = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 12, 0, Math.PI * 2, 0, 1.6), km); kappe.add(kr);
  const sch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 20, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x1d1d1d })); sch.position.set(0, 0.0, 0.07); sch.rotation.y = -Math.PI / 2; kappe.add(sch);
  kappe.position.set(0, 0.05, 0); h.j.head.add(kappe);
  h.root.rotation.y = Math.PI / 2; h.root.position.set(-0.05, -0.62, 0);
  p.userData.koerper.add(h.root);
  return h;
}
function reitPose(h, t, vor = 0, extra = {}) {
  h.setPose({
    lHip: [-1.1, 0, 0.55], rHip: [-1.1, 0, -0.55], lKn: [1.5, 0, 0], rKn: [1.5, 0, 0], lAn: [0.2, 0, 0], rAn: [0.2, 0, 0],
    lSh: [-0.7 - 0.3 * vor, 0, 0.15], rSh: [-0.7 - 0.3 * vor, 0, -0.15], lEl: [-0.9, 0, 0], rEl: [-0.9, 0, 0],
    chest: [0.15 + 0.6 * vor + 0.02 * Math.sin(t * 8), 0, 0], spine: [0.1 + 0.3 * vor, 0, 0], neck: [-0.2 - 0.4 * vor, 0, 0], ...extra,
  });
}
function stehend(h, t, extra = {}) {
  const p = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], ...extra };
  p.chest = [Math.sin(t * 1.6) * 0.012, 0, 0]; h.setPose(p);
}
// Sprungbahn: Pferd laeuft entlang x, ueber das Hindernis bei x = 0
function sprungY(x, x0 = -1.6, x1 = 1.8, hoehe = 1.75) { if (x < x0 || x > x1) return 0; const u = (x - x0) / (x1 - x0); return 4 * hoehe * u * (1 - u); }

// ============ 1: Mensch unter der Stange, streckt sich ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene); arena(scene); const hd = hindernis(scene);
  const man = makeHuman('pilot'); man.root.position.set(0.35, 0, 0.2); man.root.rotation.y = 0.5; scene.add(man.root);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const hoch = smooth(range(t, 0.9, 2.2));
      const zehen = smooth(range(t, 2.0, 2.8));
      const w = 0.04 * Math.sin(t * 9) * zehen;
      stehend(man, t, { lSh: [-3.05 * hoch + w, 0, 0.15], rSh: [-3.05 * hoch - w, 0, -0.15], lEl: [0, 0, 0], rEl: [0, 0, 0], lAn: [-0.6 * zehen, 0, 0], rAn: [-0.6 * zehen, 0, 0] });
      man.root.position.y = 0.08 * zehen;
      man.setMouth(0.1 + 0.3 * zehen);
      const k = easeInOut(range(t, 0, 5.06));
      place(c, [lerp(1.2, 2.6, k), lerp(0.9, 1.3, k), lerp(3.0, 4.6, k)], [0, lerp(1.6, 1.4, k), 0]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 2: Pferd galoppiert auf die Kamera zu ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene); arena(scene); const hd = hindernis(scene);
  const p = pferd(); scene.add(p); const r = reiter(p);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const x = -14 + t * 4.2;
      p.position.set(x, 0.05 * Math.abs(Math.sin(t * 9)), 0.2); p.galopp(t * 9);
      reitPose(r, t, 0.3);
      place(c, [3, 1.2, 6.5], [x * 0.85, 1.4, 0]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 3: 1949, Chile: Reiter auf Huaso, Schritt ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene); arena(scene); const hd = hindernis(scene); hd.position.x = 6;
  const p = pferd(); scene.add(p); const r = reiter(p);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      const x = -1 + t * 0.35;
      p.position.set(x, 0, 0); p.galopp(t * 3.2, 0.35);
      p.userData.kopfG.rotation.z = -1.3 + 0.1 * Math.sin(t * 3.2);
      reitPose(r, t, 0, { lSh: [-0.5, 0, 0.1], lEl: [-1.2, 0, 0] });
      r.setMouth(0.05);
      const a = lerp(0.9, -0.2, easeInOut(range(t, 0, 6.02)));
      place(c, [x + Math.sin(a) * 4.5, 1.9, Math.cos(a) * 4.5], [x + 0.2, 1.6, 0]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 4: erster Versuch: Pferd stoppt ============
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene); arena(scene); const hd = hindernis(scene);
  const p = pferd(); scene.add(p); const r = reiter(p);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const stopp = easeOut(range(t, 0.7, 1.4));
      const x = lerp(-9 + t * 4.2, -9 + 0.7 * 4.2 + 1.6, stopp) ;
      const xx = t < 0.7 ? -9 + t * 4.2 : lerp(-9 + 0.7 * 4.2, -9 + 0.7 * 4.2 + 2.8, stopp);
      p.position.set(Math.min(xx, -1.9), 0, 0.2);
      p.galopp(t * 9, 1 - stopp);
      p.userData.koerper.rotation.z = -0.15 * stopp * (1 - smooth(range(t, 1.5, 2.0)));
      p.userData.halsG.rotation.z = -0.75 + 0.5 * stopp;
      reitPose(r, t, 0.6 * stopp);
      place(c, [-1, 1.4, 7], [-2.5, 1.4, 0]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 5: zweiter Versuch: Stange faellt, Sturz ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene); arena(scene); const hd = hindernis(scene);
  const p = pferd(); scene.add(p); const r = reiter(p);
  const staub = []; for (let i = 0; i < 16; i++) { const s = glowSprite(0xd9c79a, 0.8); s.material.opacity = 0; scene.add(s); staub.push(s); }
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const x = -7 + t * 4.0;
      const y = sprungY(x, -1.6, 1.8, 1.45);
      p.position.set(x, y, 0.2);
      const s = smooth(range(x, -1.8, -0.6)) * (1 - smooth(range(x, 1.0, 2.0)));
      p.galopp(t * 9, 1 - s, s);
      const stolper = smooth(range(t, 2.25, 2.6));
      p.userData.koerper.rotation.z = lerp(0.45, -0.45, smooth(range(x, -1.6, 1.8))) * s + 0.25 * stolper;
      p.position.y = y - 0.25 * stolper;
      reitPose(r, t, s);
      // Reiter rutscht ab
      const ab = smooth(range(t, 2.3, 2.8));
      r.root.position.set(-0.05 - 0.2 * ab, -0.62 + 0.3 * ab, 0.5 * ab); r.root.rotation.x = -1.2 * ab;
      // Stange
      const fall = range(t, 1.62, 2.2);
      hd.oben.position.set(0.25 * fall, HOCH - 2.4 * fall * fall, 0); hd.oben.rotation.set(Math.PI / 2 + 0.6 * fall, 0, 0.3 * fall);
      if (fall >= 1) hd.oben.position.y = 0.06;
      const st = range(t, 2.3, 2.8);
      staub.forEach((d, i) => { d.position.set(2.6 + Math.cos(i) * st * 1.5, 0.2 + st * 0.6, Math.sin(i * 1.7) * st); d.material.opacity = st > 0 && st < 1 ? 0.6 * (1 - st) : 0; });
      place(c, [lerp(-2, 1.5, t / 2.82), 1.6, 8], [lerp(-3, 1.6, t / 2.82), 1.6, 0]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 6: dritter Versuch: Huaso fliegt (Zeitlupe) ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene); arena(scene); const hd = hindernis(scene);
  const p = pferd(); scene.add(p); const r = reiter(p);
  const mass = new THREE.Group(); scene.add(mass);
  const mm = new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0 });
  const ml = new THREE.Mesh(new THREE.BoxGeometry(0.04, HOCH, 0.04), mm); ml.position.set(0, HOCH / 2, 2.1); mass.add(ml);
  for (const yy of [0, HOCH]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 0.04), mm); q.position.set(0, yy, 2.1); mass.add(q); }
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      // Anlauf schnell, dann Zeitlupe ueber dem Hindernis
      const tt = t < 1.3 ? t : 1.3 + (t - 1.3) * 0.32;
      const x = -6.5 + tt * 4.0;
      const y = sprungY(x, -1.6, 1.8, 1.8);
      p.position.set(x, y, 0.2);
      const s = smooth(range(x, -1.8, -0.6)) * (1 - smooth(range(x, 1.2, 2.2)));
      p.galopp(tt * 9, 1 - s, s);
      p.userData.koerper.rotation.z = lerp(0.5, -0.5, smooth(range(x, -1.6, 1.8))) * s;
      reitPose(r, t, s);
      mm.opacity = smooth(range(t, 2.7, 3.0));
      const k = smooth(range(t, 0, 5.06));
      place(c, [lerp(-3, 1.0, k), lerp(1.0, 1.5, k), lerp(11.5, 10.5, k)], [lerp(x, 0.3, smooth(range(t, 3.6, 5.0))) * 0.8, 1.4 + 0.6 * y, 0]);
      return { bloom: 0.4 };
    },
  };
}

// ============ 7: Reiter klopft den Hals, Kamera steigt ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene); arena(scene); const hd = hindernis(scene);
  const p = pferd(); scene.add(p); const r = reiter(p);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      const x = 4 + t * 0.4;
      p.position.set(x, 0, 0.2); p.galopp(t * 3.2, 0.35);
      const klopf = Math.sin(t * 8) * 0.15;
      reitPose(r, t, 0.2, { rSh: [-1.0 + klopf, 0, -0.1], rEl: [-0.4, 0, 0], lSh: [-2.6, 0, 0.3], lEl: [-0.2, 0, 0] });
      r.setMouth(0.25);
      const hoch = easeIn(range(t, 1.2, 4.1));
      place(c, [x + lerp(2.6, 1, hoch), lerp(1.8, 9, hoch), lerp(4, 9, hoch)], [x - lerp(0, 4, hoch), lerp(1.6, 1.4, hoch), 0]);
      return { bloom: 0.3 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 5.06, build: shot1 },
  { start: 5.06, end: 7.56, build: shot2 },
  { start: 7.56, end: 13.58, build: shot3 },
  { start: 13.58, end: 15.6, build: shot4 },
  { start: 15.6, end: 18.42, build: shot5 },
  { start: 18.42, end: 23.48, build: shot6 },
  { start: 23.48, end: DURATION + 1, build: shot7 },
];
