import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 26.3;

export const CAPTIONS = [
  [0.00, 'If you lifted the front wheel'], [1.08, 'of a scooter'], [2.22, 'how long could you keep it up?'], [3.72, 'A few seconds?'],
  [4.80, 'In 2017'], [5.92, 'Masaru Abe'], [6.52, 'started riding around a track'], [7.92, 'in Japan'], [8.82, 'on one wheel'],
  [10.26, 'One hour'], [11.24, 'Five hours'], [12.42, 'After eight hours'], [13.76, 'he broke a record'], [14.34, 'that had stood for 26 years'],
  [16.94, "But he didn't stop"], [18.20, 'After more than 13 hours'], [20.02, 'he finally put the wheel down'], [21.60, '500 kilometers'],
  [23.62, 'Nobody has ever done'], [24.94, 'a longer wheelie', 25.9],
];
export const FADES = [[16.78, 16.90, 16.96, 17.08]];

let S = 1; const rnd = () => (S = (S * 16807) % 2147483647) / 2147483647;
function himmel(scene, top = 0x3f86d6, mid = 0x86bdea, hor = 0xe6eef0) {
  const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(0x6a7a5a);
}
const AX = 30, BZ = 14; // Oval-Halbachsen
function bahn(scene) {
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const gras = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshStandardMaterial({ color: 0x5f8a3c, roughness: 1 })); gras.rotation.x = -Math.PI / 2; scene.add(gras);
  const shape = new THREE.Shape(); shape.absellipse(0, 0, AX + 3, BZ + 3, 0, Math.PI * 2);
  const loch = new THREE.Path(); loch.absellipse(0, 0, AX - 3, BZ - 3, 0, Math.PI * 2, true); shape.holes.push(loch);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#55585e'; x.fillRect(0, 0, 256, 256); S = 3; for (let i = 0; i < 3000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(30,30,34,0.4)' : 'rgba(120,120,126,0.4)'; x.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.3, 0.3); t.colorSpace = THREE.SRGBColorSpace;
  const asph = new THREE.Mesh(new THREE.ShapeGeometry(shape, 96), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); asph.rotation.x = -Math.PI / 2; asph.position.y = 0.01; asph.receiveShadow = true; scene.add(asph);
  for (const [a, b] of [[AX + 3, BZ + 3], [AX - 3, BZ - 3]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 160), new THREE.MeshStandardMaterial({ color: 0xf2f2ee })); r.rotation.x = Math.PI / 2; r.scale.set(a, b, 1); r.position.y = 0.05; scene.add(r); }
  const tribuene = new THREE.Mesh(new THREE.BoxGeometry(24, 4, 5), new THREE.MeshStandardMaterial({ color: 0xb8bcc4, roughness: 0.8 })); tribuene.position.set(0, 2, -BZ - 9); scene.add(tribuene);
  const dach = new THREE.Mesh(new THREE.BoxGeometry(25, 0.3, 6), new THREE.MeshStandardMaterial({ color: 0x2a4a7a })); dach.position.set(0, 5.5, -BZ - 9); scene.add(dach);
}
function ovalPunkt(u) { return V(Math.cos(u) * AX, 0, Math.sin(u) * BZ); }
function roller() {
  const g = new THREE.Group(); // Ursprung = Kontaktpunkt Hinterrad, Fahrtrichtung +x
  const kipp = new THREE.Group(); g.add(kipp);
  const lack = new THREE.MeshPhysicalMaterial({ color: 0xd8342c, roughness: 0.3, clearcoat: 0.8 }), sw = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.7 }), chrom = new THREE.MeshStandardMaterial({ color: 0xcfd2d6, metalness: 0.9, roughness: 0.2 });
  const rad = (x) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.07, 10, 24), sw); r.position.set(x, 0.24, 0); kipp.add(r); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 12), chrom); n.rotation.x = Math.PI / 2; n.position.set(x, 0.24, 0); kipp.add(n); return r; };
  const hinten = rad(0), vorn = rad(1.25);
  const heck = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.45, 8, 16), lack); heck.rotation.z = Math.PI / 2; heck.position.set(0.15, 0.5, 0); kipp.add(heck);
  const boden = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.3), sw); boden.position.set(0.65, 0.33, 0); kipp.add(boden);
  const schild = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.36), lack); schild.position.set(1.0, 0.65, 0); schild.rotation.z = 0.25; kipp.add(schild);
  const gabel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), chrom); gabel.position.set(1.15, 0.65, 0); gabel.rotation.z = 0.28; kipp.add(gabel);
  const lenker = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), sw); lenker.rotation.x = Math.PI / 2; lenker.position.set(1.0, 1.08, 0); kipp.add(lenker);
  const sitz = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.28), sw); sitz.position.set(0.15, 0.74, 0); kipp.add(sitz);
  const licht = glowSprite(0xfff2c0, 0.4); licht.position.set(1.1, 1.0, 0); licht.material.opacity = 0; kipp.add(licht);
  kipp.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { kipp, hinten, vorn, licht };
  return g;
}
function fahrer(r) {
  const h = makeHuman('pilot');
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14, 0, Math.PI * 2, 0, 1.75), new THREE.MeshPhysicalMaterial({ color: 0xf4f4f0, roughness: 0.3, clearcoat: 1 })); helm.position.y = 0.04; h.j.head.add(helm);
  h.root.rotation.y = Math.PI / 2; h.root.position.set(0.15, -0.18, 0); r.userData.kipp.add(h.root);
  return h;
}
function fahrPose(h, t, arm = 0) {
  h.setPose({ lHip: [-1.45, 0, 0.12], rHip: [-1.45, 0, -0.12], lKn: [1.55, 0, 0], rKn: [1.55, 0, 0], lAn: [0.1, 0, 0], rAn: [0.1, 0, 0],
    lSh: [-1.15 - 1.5 * arm, 0, 0.2 + 0.3 * arm], rSh: [-1.15, 0, -0.2], lEl: [-0.4 + 0.3 * arm, 0, 0], rEl: [-0.4, 0, 0], chest: [0.1 + 0.02 * Math.sin(t * 7), 0, 0], spine: [0.0, 0, 0], neck: [-0.05, 0, 0] });
}
// Roller faehrt auf dem Oval: u = Winkel, wheelie = Neigung
function aufOval(r, u, wheelie, w) {
  const p = ovalPunkt(u), q = ovalPunkt(u + 0.01);
  r.position.copy(p); r.lookAt(q); r.rotateY(-Math.PI / 2);
  r.userData.kipp.rotation.z = wheelie;
  r.userData.hinten.rotation.z = -w; r.userData.vorn.rotation.z = -w;
}
function uhrHUD(scene, camera) {
  scene.add(camera);
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.19), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false }));
  m.position.set(0, 0.62, -3); m.renderOrder = 999; camera.add(m);
  let letzt = '';
  m.set = (txt) => { if (txt === letzt) return; letzt = txt; x.clearRect(0, 0, 512, 160); x.font = 'bold 110px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = 'rgba(0,0,0,0.6)'; x.strokeText(txt, 256, 84); x.fillStyle = '#ffd34a'; x.fillText(txt, 256, 84); t.needsUpdate = true; };
  return m;
}
const zeit = (stunden) => { const h = Math.floor(stunden), m = Math.floor((stunden - h) * 60); return `${h}:${String(m).padStart(2, '0')}`; };

// ============ 1: jemand versucht es: zwei Sekunden, dann runter ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene); bahn(scene);
  const r = roller(); scene.add(r); const h = fahrer(r);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      const auf = smooth(range(t, 1.0, 1.4)), ab = easeIn(range(t, 3.75, 4.05));
      const wh = 0.45 * auf * (1 - ab) + 0.05 * Math.sin(t * 7) * auf * (1 - ab);
      const x = -6 + t * 2.4;
      r.position.set(x, 0, AX * 0 + BZ); r.rotation.set(0, 0, 0); r.userData.kipp.rotation.z = wh;
      r.userData.hinten.rotation.z = -t * 12; r.userData.vorn.rotation.z = -t * 12;
      fahrPose(h, t);
      h.setMouth(0.1 + 0.5 * ab);
      const s = ab > 0 && ab < 1 ? shake(t * 6, 3) : [0, 0, 0];
      place(c, [x + 1.2 + s[0] * 0.04, 1.0 + s[1] * 0.04, BZ + 4.2], [x + 0.4, 0.9, BZ]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 2: Start auf der Bahn, Vorderrad hoch ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene, 0x5a8ad0, 0xc8d8e8, 0xf6e6c8); bahn(scene);
  const r = roller(); scene.add(r); const h = fahrer(r);
  const team = []; for (let i = 0; i < 3; i++) { const m = makeHuman('pilot'); m.root.position.set(-3 + i * 1.1, 0, BZ + 4.5); m.root.rotation.y = Math.PI; scene.add(m.root); team.push(m); }
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      const u = Math.PI / 2 - 0.2 + Math.max(0, t - 0.8) * 0.06;
      const wh = 0.45 * smooth(range(t, 3.6, 4.0));
      aufOval(r, u, wh, t * 12);
      fahrPose(h, t);
      team.forEach((m, i) => m.setPose({ rSh: [-0.2, 0, -2.4 - 0.2 * Math.sin(t * 6 + i)], rEl: [-0.3, 0, 0], lSh: [0.05, 0, 0.2] }));
      const p = r.position;
      place(c, [p.x + 3.5, 1.4, p.z + 3.5], [p.x, 0.9, p.z]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 3: Stunden vergehen (1 h, 5 h) ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene); bahn(scene);
  const r = roller(); scene.add(r); const h = fahrer(r);
  const key = scene.userData.key;
  const c = cam(40); const hud = uhrHUD(scene, c);
  return {
    scene, camera: c,
    update(t) {
      hud.set(zeit(lerp(0.3, 5.6, t / 3.6)));
      key.position.set(Math.cos(t * 0.6) * -8, 8, 4);
      const u = t * 0.35;
      aufOval(r, u, 0.45 + 0.04 * Math.sin(t * 6), t * 12);
      fahrPose(h, t);
      const p = r.position;
      place(c, [p.x * 1.3 + 2, 2.2, p.z * 1.3 + 4], [p.x, 0.9, p.z]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 4: Rekord gebrochen: linker Arm hoch, Team jubelt ============
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-6, 5, 6], sun: 2.4 });
  himmel(scene, 0x4a7ac8, 0xd8b890, 0xffd8a8); bahn(scene);
  const r = roller(); scene.add(r); const h = fahrer(r);
  const team = []; for (let i = 0; i < 4; i++) { const m = makeHuman('pilot'); m.root.position.set(-2 + i * 1.1, 0, BZ + 4.6); m.root.rotation.y = Math.PI; scene.add(m.root); team.push(m); }
  const c = cam(38); const hud = uhrHUD(scene, c);
  return {
    scene, camera: c,
    update(t) {
      const st = lerp(8.1, 8.45, t / 4.52);
      hud.set(zeit(st));
      const u = Math.PI / 2 - 0.25 + t * 0.06;
      aufOval(r, u, 0.45 + 0.04 * Math.sin(t * 6), t * 12);
      const arm = smooth(range(t, 1.3, 1.8)) * (1 - smooth(range(t, 3.6, 4.2)));
      fahrPose(h, t, arm);
      const jubel = smooth(range(t, 1.35, 1.7));
      team.forEach((m, i) => { const j = Math.sin(t * 9 + i) * 0.3; m.setPose({ rSh: [-0.2, 0, -0.3 - 2.4 * jubel + j * jubel], lSh: [-0.2, 0, 0.3 + 2.4 * jubel - j * jubel], rEl: [-0.3, 0, 0], lEl: [-0.3, 0, 0] }); m.root.position.y = 0.12 * jubel * Math.max(0, Math.sin(t * 9 + i)); m.setMouth(0.5 * jubel); });
      const p = r.position;
      place(c, [p.x - 1.0, 1.5, p.z - 5.5], [p.x - 0.3, 1.1, p.z + 2]);
      return { bloom: 0.4 };
    },
  };
}

// ============ 5: Abend, er faehrt weiter (13 h) ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-8, 2, 4], sun: 1.6 });
  himmel(scene, 0x1a2550, 0xc8784a, 0xffb070); bahn(scene);
  const r = roller(); scene.add(r); const h = fahrer(r); r.userData.licht.material.opacity = 0.9;
  const c = cam(40); const hud = uhrHUD(scene, c);
  return {
    scene, camera: c,
    update(t) {
      hud.set(zeit(lerp(10.5, 13.2, t / 3.08)));
      const u = Math.PI + t * 0.3;
      aufOval(r, u, 0.42 + 0.05 * Math.sin(t * 5), t * 12);
      fahrPose(h, t); h.j.chest.rotation.x = 0.35;
      const p = r.position;
      place(c, [p.x - 3.5, 1.2, p.z - 3], [p.x, 0.9, p.z]);
      return { bloom: 0.6 };
    },
  };
}

// ============ 6: Rad runter, erschoepft; 500 km ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-8, 2, 4], sun: 1.2 });
  himmel(scene, 0x101a40, 0x804a5a, 0xd07a5a); bahn(scene);
  const r = roller(); scene.add(r); const h = fahrer(r); r.userData.licht.material.opacity = 0.9;
  const c = cam(38); const hud = uhrHUD(scene, c);
  return {
    scene, camera: c,
    update(t) {
      hud.set(t < 1.6 ? zeit(13.2 + t * 0.02) : '500 km');
      const ab = easeIn(range(t, 0.4, 0.75));
      const halt = easeOut(range(t, 0.6, 2.0));
      const u = Math.PI / 2 + lerp(t * 0.06, 0.6 * 0.06 + 0.04, halt);
      aufOval(r, u, 0.45 * (1 - ab), t * 12 * (1 - halt));
      fahrPose(h, t);
      const sack = smooth(range(t, 1.6, 2.4));
      h.j.chest.rotation.x = 0.1 + 0.7 * sack; h.j.neck.rotation.x = 0.4 * sack;
      h.setMouth(0.3 * sack);
      const s = ab > 0 && ab < 1 ? shake(t * 6, 3) : [0, 0, 0];
      const p = r.position;
      place(c, [p.x + 2.5 + s[0] * 0.05, 1.3 + s[1] * 0.05, p.z + 3.2], [p.x + 0.4, 0.9, p.z]);
      return { bloom: 0.5 };
    },
  };
}

// ============ 7: Kamera hoch ueber die Bahn (Loop) ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-8, 2, 4], sun: 1.2 });
  himmel(scene, 0x101a40, 0x804a5a, 0xd07a5a); bahn(scene);
  const r = roller(); scene.add(r); const h = fahrer(r);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      aufOval(r, Math.PI / 2 + 0.076, 0, 0); fahrPose(h, t); h.j.chest.rotation.x = 0.8; h.j.neck.rotation.x = 0.4;
      const k = easeInOut(range(t, 0, 2.7));
      const p = r.position;
      place(c, [p.x + lerp(2.5, 4, k), lerp(1.3, 30, k), p.z + lerp(3.2, 25, k)], [lerp(p.x, 0, k), 0.5, lerp(p.z, 0, k)]);
      return { bloom: 0.5 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 4.8, build: shot1 },
  { start: 4.8, end: 8.82, build: shot2 },
  { start: 8.82, end: 12.42, build: shot3 },
  { start: 12.42, end: 16.94, build: shot4 },
  { start: 16.94, end: 20.02, build: shot5 },
  { start: 20.02, end: 23.62, build: shot6 },
  { start: 23.62, end: DURATION + 1, build: shot7 },
];
