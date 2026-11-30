import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 27.6;

export const CAPTIONS = [
  [0.00, 'If you were stuck'], [0.80, 'on a tiny raft'], [1.48, 'in the middle of the ocean'], [3.28, 'how long could you last?'],
  [4.70, 'In 1942'], [6.02, "Poon Lim's ship"], [6.78, 'sank in the Atlantic'], [8.20, 'He climbed onto a raft'],
  [9.48, 'barely 2.5 meters long'], [11.58, 'He caught rainwater'], [12.80, 'He fished'], [13.22, 'with a bent nail'],
  [14.60, 'He tied a knot'], [15.18, 'for every day'], [16.52, 'A ship came close'], [17.34, 'and sailed away'],
  [18.94, 'But he never gave up'], [20.38, 'After 133 days'], [22.50, 'fishermen found him'], [23.26, 'near Brazil'],
  [24.28, 'Nobody has ever'], [25.20, 'survived longer'], [25.86, 'alone on a raft', 27.2],
];
export const FADES = [[18.78, 18.90, 18.96, 19.08]];

let S = 1; const rnd = () => (S = (S * 16807) % 2147483647) / 2147483647;

function himmel(scene, top, mid, hor) {
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(0x1d5f8e);
}
const TAG = [0x3f86d6, 0x86bdea, 0xdfeef6];
function meer(scene) {
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#1f6496'; x.fillRect(0, 0, 512, 512); S = 41;
  for (let i = 0; i < 1300; i++) { x.strokeStyle = rnd() < 0.5 ? 'rgba(140,200,235,0.35)' : 'rgba(15,55,95,0.4)'; x.lineWidth = 1 + 2 * rnd(); const px = rnd() * 512, py = rnd() * 512; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 8, py - 5, px + 16 + 22 * rnd(), py); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(36, 36);
  const geo = new THREE.PlaneGeometry(150, 150, 80, 80); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0.15 }));
  m.receiveShadow = true; scene.add(m);
  const p = geo.attributes.position, basis = Float32Array.from(p.array);
  m.welle = (tt, amp = 0.15) => {
    for (let i = 0; i < p.count; i++) { const X = basis[i * 3], Z = basis[i * 3 + 2]; p.setY(i, amp * (Math.sin(X * 0.35 + tt * 1.3) + Math.cos(Z * 0.28 + tt * 1.1))); }
    p.needsUpdate = true; geo.computeVertexNormals(); t.offset.set(tt * 0.01, tt * 0.006);
  };
  return m;
}
const wellenY = (x, z, tt, amp = 0.15) => amp * (Math.sin(x * 0.35 + tt * 1.3) + Math.cos(z * 0.28 + tt * 1.1));
function floss() {
  const g = new THREE.Group();
  const holz = [0x8a6a42, 0x7a5c38, 0x95744a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
  for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.28), holz[i % 3]); b.position.set(0, 0.16, -1.05 + i * 0.3); g.add(b); }
  for (const z of [-1.0, 1.0]) for (const x of [-1.0, 1.0]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0x6b6f73, roughness: 0.6, metalness: 0.5 })); f.rotation.z = Math.PI / 2; f.position.set(x * 0.7, 0.0, z); g.add(f); }
  const pf = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8), holz[0]); pf.position.set(1.05, 0.75, -1.0); g.add(pf);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
const SITZ = { lHip: [-1.45, 0, 0.2], rHip: [-1.45, 0, -0.2], lKn: [0.9, 0, 0], rKn: [0.9, 0, 0], lAn: [0.2, 0, 0], rAn: [0.2, 0, 0], lSh: [0.05, 0, 0.2], rSh: [0.05, 0, -0.2], lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0], drop: -0.72 };
function pose(h, t, base, extra = {}) {
  const p = { ...base, ...extra };
  p.chest = [Math.sin(t * 1.6) * 0.015 + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0];
  h.setPose(p);
}
function lim() { return makeHuman('pilot'); }
// Floss + Mann auf dem Meer, schaukelnd
function aufFloss(scene, man) {
  const g = new THREE.Group(); const f = floss(); g.add(f);
  if (man) { man.root.position.set(0, 0.2, 0.15); g.add(man.root); }
  scene.add(g);
  g.schaukel = (tt, x = 0, z = 0) => { g.position.set(x, wellenY(x, z, tt) + 0.02, z); g.rotation.set(0.06 * Math.sin(tt * 1.1), 0, 0.07 * Math.cos(tt * 1.3)); };
  return g;
}
function schiff(farbeRumpf = 0x2a2c30) {
  const g = new THREE.Group();
  const rumpfM = new THREE.MeshStandardMaterial({ color: farbeRumpf, roughness: 0.6 });
  const shape = new THREE.Shape(); shape.moveTo(-15, 0); shape.lineTo(12, 0); shape.lineTo(16, 2.2); shape.lineTo(-15, 2.2); shape.lineTo(-15, 0);
  const rumpf = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 4.4, bevelEnabled: false }), rumpfM); rumpf.position.set(0, -1.5, -2.2); g.add(rumpf);
  const unten = new THREE.Mesh(new THREE.BoxGeometry(27, 0.6, 4.3), new THREE.MeshStandardMaterial({ color: 0x9a2a22, roughness: 0.7 })); unten.position.set(-1.5, -1.6, 0); g.add(unten);
  const weiss = new THREE.MeshStandardMaterial({ color: 0xeeeae0, roughness: 0.6 });
  const aufbau = new THREE.Mesh(new THREE.BoxGeometry(6, 2.8, 3.6), weiss); aufbau.position.set(-6, 2.1, 0); g.add(aufbau);
  const bruecke = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.2, 4.2), weiss); bruecke.position.set(-6, 4.1, 0); g.add(bruecke);
  const kamin = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 3, 20), new THREE.MeshStandardMaterial({ color: 0x1d1d1d, roughness: 0.5 })); kamin.position.set(-9.5, 4.4, 0); g.add(kamin);
  for (const x of [3, 9]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6, 8), new THREE.MeshStandardMaterial({ color: 0x5a4a3a })); m.position.set(x, 3.5, 0); g.add(m); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// ============ 1: von hoch oben zum winzigen Floss ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-4, 8, 4], sun: 2.6 });
  himmel(scene, ...TAG); const m = meer(scene);
  const man = lim(); const fl = aufFloss(scene, man);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      m.welle(t); fl.schaukel(t);
      pose(man, t, SITZ, { neck: [0.1, 0.4 * Math.sin(t * 0.7), 0], lSh: [-0.4, 0, 0.3], rSh: [-0.4, 0, -0.3], lEl: [-1.2, 0, 0], rEl: [-1.2, 0, 0] });
      const k = easeOut(range(t, 0, 4.7));
      place(c, [lerp(10, 2.6, k), lerp(40, 2.0, k), lerp(25, 4.4, k)], [0, 0.4, 0]);
      return { bloom: 0.35 };
    },
  };
}

// ============ 2: das Schiff sinkt ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 30, sunDir: [-20, 10, 15], sun: 2.0 });
  himmel(scene, 0x2c3e6a, 0x8a7aa0, 0xf0b088); const m = meer(scene);
  const s = schiff(); scene.add(s);
  const blasen = []; for (let i = 0; i < 20; i++) { const b = glowSprite(0xffffff, 0.8); scene.add(b); blasen.push({ b, x: -10 + i * 1.2, ph: i * 0.37 }); }
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      m.welle(t);
      const k = easeIn(range(t, 0.2, 3.5));
      s.position.set(0, lerp(1.3, -7, k), -14); s.rotation.set(0, 0.9, lerp(0, 0.35, k));
      blasen.forEach(o => { const u = (t * 1.5 + o.ph) % 1; o.b.position.set(o.x, 0.2 + u * 1.2, -10 + Math.sin(o.ph * 7) * 2); o.b.material.opacity = k * (1 - u) * 0.8; });
      place(c, [lerp(10, 6, t / 3.5), 5, 34], [-2, lerp(2, -1, k), -14]);
      return { bloom: 0.4 };
    },
  };
}

// ============ 3: zieht sich aufs Floss ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-4, 8, 4], sun: 2.4 });
  himmel(scene, 0x2c3e6a, 0x8a7aa0, 0xf0b088); const m = meer(scene);
  const fl = aufFloss(scene, null);
  const man = lim(); scene.add(man.root);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      m.welle(t); fl.schaukel(t);
      const hoch = easeInOut(range(t, 0.3, 2.4));
      const knie = easeInOut(range(t, 2.0, 3.0));
      man.root.rotation.set(0, Math.PI, 0);
      man.root.position.set(0, lerp(-1.0, 0.22, hoch) + fl.position.y, lerp(1.7, 0.3, hoch));
      pose(man, t, {}, {
        lSh: [lerp(-2.4, 0.2, knie), 0, 0.3], rSh: [lerp(-2.4, 0.2, knie), 0, -0.3], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0],
        chest: [lerp(0.9, 0.2, knie), 0, 0], lHip: [lerp(0.3, -1.4, knie), 0, 0.1], rHip: [lerp(0.2, -1.4, knie), 0, -0.1],
        lKn: [lerp(0.3, 2.1, knie), 0, 0], rKn: [lerp(0.4, 2.1, knie), 0, 0], lAn: [lerp(0.6, 0.5, knie), 0, 0], rAn: [lerp(0.6, 0.5, knie), 0, 0], drop: lerp(0, -0.55, knie), neck: [-0.2, 0, 0],
      });
      man.setMouth(0.3 * (1 - knie));
      place(c, [2.6, 1.4, -3.4], [0, 0.4, 0.4]);
      return { bloom: 0.35 };
    },
  };
}

// ============ 4: Regenwasser auffangen ============
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-4, 8, 4], sun: 0.8 });
  himmel(scene, 0x2a3240, 0x4a5464, 0x6a7482); const m = meer(scene);
  const man = lim(); const fl = aufFloss(scene, man);
  const tuch = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd8c59a, roughness: 0.9, side: THREE.DoubleSide })); scene.add(tuch);
  const n = 700, pos = new Float32Array(n * 6); S = 5; const data = []; for (let i = 0; i < n; i++) data.push([(rnd() - 0.5) * 12, rnd() * 8, (rnd() - 0.5) * 12]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const regen = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc6d2e0, transparent: true, opacity: 0.55 })); regen.frustumCulled = false; scene.add(regen);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      m.welle(t, 0.2); fl.schaukel(t);
      data.forEach(([x, y0, z], i) => { const y = 8 - ((8 - y0 + t * 12) % 8); pos.set([x + 0.08, y, z, x, y - 0.4, z], i * 6); }); geo.attributes.position.needsUpdate = true;
      pose(man, t, SITZ, { lSh: [-2.2, 0, 0.35], rSh: [-2.2, 0, -0.35], lEl: [-0.9, 0, 0], rEl: [-0.9, 0, 0], neck: [-0.35, 0, 0] });
      man.setMouth(0.3);
      man.root.updateMatrixWorld(true);
      const a = man.j.lWr.getWorldPosition(V(0, 0, 0)), b = man.j.rWr.getWorldPosition(V(0, 0, 0));
      tuch.position.copy(a).add(b).multiplyScalar(0.5).add(V(0, 0.12, 0));
      place(c, [1.8, 1.4, 2.6], [0, 1.1, 0]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 5: angeln mit Nagel, Fisch springt ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-4, 8, 4], sun: 2.6 });
  himmel(scene, ...TAG); const m = meer(scene);
  const man = lim(); const fl = aufFloss(scene, man);
  const leine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineBasicMaterial({ color: 0x333333 })); scene.add(leine);
  const fisch = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), new THREE.MeshStandardMaterial({ color: 0x9fb4c4, roughness: 0.3, metalness: 0.6 })); fisch.scale.set(1.8, 0.8, 0.5); scene.add(fisch);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      m.welle(t); fl.schaukel(t);
      const zug = smooth(range(t, 0.9, 1.3));
      pose(man, t, SITZ, { rSh: [-1.3 - 0.9 * zug, 0, -0.3], rEl: [-0.5 - 0.6 * zug, 0, 0], neck: [0.25, -0.3, 0] });
      man.setMouth(0.1 + 0.4 * zug);
      man.root.updateMatrixWorld(true);
      const hand = man.j.rWr.getWorldPosition(V(0, 0, 0));
      const spr = range(t, 0.9, 1.8);
      const fp = V(lerp(-1.2, -0.4, spr), (spr > 0 ? Math.sin(Math.PI * spr) * 1.0 : -0.3) + 0.0, lerp(1.8, 1.1, spr));
      fisch.position.copy(fp); fisch.rotation.set(0, 0.6, Math.cos(Math.PI * spr) * 0.8 + 0.3 * Math.sin(t * 20));
      leine.geometry.setFromPoints([hand, fp]);
      place(c, [-2.6, 1.3, 3.2], [-0.4, 0.6, 0.6]);
      return { bloom: 0.35 };
    },
  };
}

// ============ 6: Knoten fuer jeden Tag ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 2, sunDir: [-3, 6, 4], sun: 2.6 });
  himmel(scene, ...TAG); const m = meer(scene);
  const fl = aufFloss(scene, null);
  const seilM = new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.9 });
  const seil = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.0, 8), seilM); seil.rotation.z = Math.PI / 2; scene.add(seil);
  const knoten = []; for (let i = 0; i < 28; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), seilM); scene.add(k); knoten.push(k); }
  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      m.welle(t); fl.schaukel(t);
      const y = fl.position.y + 0.24;
      seil.position.set(0, y, 0.3);
      const anzahl = Math.floor(2 + t * 13);
      knoten.forEach((k, i) => { k.visible = i < anzahl; k.position.set(-0.95 + i * 0.068, y, 0.3); const neu = i === anzahl - 1; k.scale.setScalar(neu ? 1.4 : 1); });
      const kk = easeInOut(range(t, 0, 1.92));
      place(c, [lerp(-0.6, 0.6, kk), y + 0.9, 2.6], [lerp(-0.5, 0.5, kk), y, 0.3]);
      return { bloom: 0.3, dof: { focus: 1.5, aperture: 0.02, maxblur: 0.012 } };
    },
  };
}

// ============ 7: ein Schiff faehrt vorbei, er winkt ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-4, 8, 4], sun: 2.6 });
  himmel(scene, ...TAG); const m = meer(scene);
  const man = lim(); const fl = aufFloss(scene, man);
  const s = schiff(0x3a3f46); s.scale.setScalar(0.8); scene.add(s);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      m.welle(t); fl.schaukel(t);
      s.position.set(lerp(-22, 26, t / 2.42), 0, -40); s.rotation.y = 0.05;
      const w = Math.sin(t * 9);
      man.root.rotation.y = Math.PI;
      pose(man, t, { ...SITZ, lKn: [1.6, 0, 0], rKn: [1.6, 0, 0], drop: -0.5 }, { rSh: [-0.2, 0, -2.6 - 0.25 * w], rEl: [-0.3, 0, 0], lSh: [-0.2, 0, 2.6 + 0.25 * w], lEl: [-0.3, 0, 0], neck: [-0.1, 0, 0] });
      man.setMouth(0.5 + 0.2 * Math.sin(t * 7));
      place(c, [0.9, 1.5, 3.0], [-0.4, 1.1, -10]);
      return { bloom: 0.35 };
    },
  };
}

// ============ 8: er gibt nicht auf: Sonnenaufgang ============
function shot8({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [0, 3, -10], sun: 2.2 });
  himmel(scene, 0x2c4a8a, 0xe09a6a, 0xffd08a); const m = meer(scene);
  const man = lim(); const fl = aufFloss(scene, man);
  const sonne = glowSprite(0xffe2a0, 12); sonne.position.set(0, 2, -60); scene.add(sonne);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      m.welle(t); fl.schaukel(t);
      man.root.rotation.y = Math.PI;
      const auf = smooth(range(t, 0.1, 0.9));
      pose(man, t, SITZ, { chest: [lerp(0.5, -0.05, auf), 0, 0], neck: [lerp(0.4, -0.1, auf), 0, 0], lSh: [-0.2, 0, 0.3], rSh: [-0.2, 0, -0.3] });
      sonne.position.y = lerp(0.5, 3.5, t / 1.44);
      place(c, [lerp(1.0, 0.6, t / 1.44), 1.0, 2.8], [-0.3, 0.9, -8]);
      return { bloom: 0.9, exposure: 1.05 };
    },
  };
}

// ============ 9: Fischerboot kommt, Kueste ============
function shot9({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 8, 4], sun: 2.6 });
  himmel(scene, ...TAG); const m = meer(scene);
  const man = lim(); const fl = aufFloss(scene, man);
  const kueste = new THREE.Group(); S = 71;
  const sand = new THREE.MeshStandardMaterial({ color: 0xe6d29a, roughness: 1 }), gruen = new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: 1 });
  for (let i = 0; i < 18; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(4 + rnd() * 5, 16, 10), i % 3 ? gruen : sand); h.position.set(-50 + i * 6, -1.5, -62 - rnd() * 6); h.scale.y = 0.45; kueste.add(h); }
  scene.add(kueste);
  const boot = new THREE.Group();
  const rumpf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 4), new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.8 })); rumpf.position.y = 0.15; boot.add(rumpf);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 8), new THREE.MeshStandardMaterial({ color: 0x5a4030 })); mast.position.y = 2.2; boot.add(mast);
  const segelShape = new THREE.Shape([V(0, 0), V(1.8, 0), V(0, 3.4)].map(v => new THREE.Vector2(v.x, v.y)));
  const segel = new THREE.Mesh(new THREE.ShapeGeometry(segelShape), new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.9, side: THREE.DoubleSide })); segel.position.set(0, 0.5, 0.05); segel.rotation.y = Math.PI / 2; boot.add(segel);
  const fischer = makeHuman('pilot'); fischer.root.scale.setScalar(0.95); fischer.root.position.set(0, 0.3, 1.2); fischer.root.rotation.y = Math.PI; boot.add(fischer.root);
  boot.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(boot);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      m.welle(t); fl.schaukel(t);
      const k = easeOut(range(t, 0, 3.4));
      const bz = lerp(-24, -3.2, k);
      boot.position.set(lerp(3, 1.6, k), wellenY(1.6, bz, t), bz); boot.rotation.set(0.05 * Math.sin(t), 0.1, 0.05 * Math.cos(t * 1.2));
      fischer.setPose({ rSh: [-0.2, 0, -2.5 - 0.2 * Math.sin(t * 8)], rEl: [-0.3, 0, 0], lSh: [0.05, 0, 0.2] });
      man.root.rotation.y = Math.PI;
      const winkt = smooth(range(t, 1.5, 2.0));
      pose(man, t, SITZ, { rSh: [-0.2, 0, -2.6 * winkt], rEl: [-0.3, 0, 0], neck: [-0.05, 0, 0] });
      man.setMouth(0.15 + 0.35 * winkt);
      place(c, [2.4, 2.0, 4.6], [0.6, 0.8, -8]);
      return { bloom: 0.35 };
    },
  };
}

// ============ 10: Kamera steigt hoch (Loop) ============
function shot10({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-4, 8, 4], sun: 2.6 });
  himmel(scene, ...TAG); const m = meer(scene);
  const man = lim(); const fl = aufFloss(scene, man);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      m.welle(t); fl.schaukel(t);
      pose(man, t, SITZ, { neck: [0.1, 0.4 * Math.sin(t * 0.7), 0], lSh: [-0.4, 0, 0.3], rSh: [-0.4, 0, -0.3], lEl: [-1.2, 0, 0], rEl: [-1.2, 0, 0] });
      const k = easeIn(range(t, 0, 3.32));
      place(c, [lerp(2.6, 10, k), lerp(2.0, 40, k), lerp(4.4, 25, k)], [0, 0.4, 0]);
      return { bloom: 0.35 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 4.7, build: shot1 },
  { start: 4.7, end: 8.2, build: shot2 },
  { start: 8.2, end: 11.58, build: shot3 },
  { start: 11.58, end: 12.8, build: shot4 },
  { start: 12.8, end: 14.6, build: shot5 },
  { start: 14.6, end: 16.52, build: shot6 },
  { start: 16.52, end: 18.94, build: shot7 },
  { start: 18.94, end: 20.38, build: shot8 },
  { start: 20.38, end: 24.28, build: shot9 },
  { start: 24.28, end: DURATION + 1, build: shot10 },
];
