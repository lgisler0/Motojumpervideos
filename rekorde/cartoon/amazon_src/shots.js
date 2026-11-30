import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 26.6;

export const CAPTIONS = [
  [0.00, 'If you swam'], [0.50, '10 hours a day'], [1.88, 'every day'], [2.68, 'for two months'], [3.90, 'where would you end up?'],
  [5.08, 'In 2007'], [6.24, 'Martin Strel'], [6.86, 'jumped into'], [7.48, 'the Amazon River'], [8.28, 'in Peru'],
  [9.30, 'He was 52'], [10.66, 'Piranhas'], [11.64, 'Storms'], [12.30, 'Burning sun'], [13.68, 'Day after day'],
  [14.62, 'he kept swimming'], [15.92, 'But the river'], [16.40, 'just would not end'], [18.08, '66 days later'],
  [19.36, 'he finally reached'], [20.24, 'the ocean'], [21.10, '5,268'], [22.96, 'kilometers'], [24.16, 'Nobody has ever'],
  [25.26, 'swum farther', 26.2],
];
export const FADES = [[15.76, 15.88, 15.94, 16.06]];

let S = 1; const rnd = () => (S = (S * 16807) % 2147483647) / 2147483647;

function himmel(scene, top, mid, hor, floor) {
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor);
}
function tagHimmel(scene) { himmel(scene, 0x3f86d6, 0x86bdea, 0xe2eef2, 0x5a6b3a); }
function keinSchatten(scene) { scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; }); }

function wasserTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#8a6a3e'; x.fillRect(0, 0, 512, 512); S = 4;
  for (let i = 0; i < 1400; i++) { x.strokeStyle = rnd() < 0.5 ? 'rgba(190,160,110,0.35)' : 'rgba(80,60,35,0.35)'; x.lineWidth = 1 + 2 * rnd(); const px = rnd() * 512, py = rnd() * 512; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 10, py - 4, px + 20 + 20 * rnd(), py); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function fluss(scene, groesse = 120, rep = 30) {
  const t = wasserTex(); t.repeat.set(rep, rep);
  const w = new THREE.Mesh(new THREE.PlaneGeometry(groesse, groesse), new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0.15, transparent: true, opacity: 0.93 }));
  w.rotation.x = -Math.PI / 2; w.receiveShadow = true; scene.add(w);
  w.fliess = (tt) => { t.offset.set(0, tt * 0.05); };
  return w;
}
function ufer(scene, x0 = 9, laenge = 120, seite = [1, -1]) {
  const g = new THREE.Group();
  const boden = new THREE.MeshStandardMaterial({ color: 0x5b4428, roughness: 1 });
  const laub = [0x2c6a2a, 0x3d7f2e, 0x245a23, 0x4f8a34].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
  const stamm = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 1 });
  S = 21;
  for (const s of seite) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(30, 1.2, laenge), boden); b.position.set(s * (x0 + 15), 0.3, 0); g.add(b);
    for (let i = 0; i < 160; i++) {
      const z = (rnd() - 0.5) * laenge, x = s * (x0 + 0.5 + rnd() * 25), h = 3 + rnd() * 6;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, h, 6), stamm); st.position.set(x, 0.9 + h / 2, z); g.add(st);
      const k = new THREE.Mesh(new THREE.SphereGeometry(1.2 + rnd() * 1.6, 10, 8), laub[i % 4]); k.position.set(x, 0.9 + h + 0.4, z); k.scale.y = 0.7; g.add(k);
    }
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(g); return g;
}
// Kraulen: Figur liegt (Kopf Richtung +z), p = Phase
function kraul(h, p, atmen = true) {
  const a = p % (Math.PI * 2);
  const kick = Math.sin(p * 3);
  h.setPose({
    lSh: [-a, 0, 0.15], rSh: [-((a + Math.PI) % (Math.PI * 2)), 0, -0.15],
    lEl: [-0.4 * Math.max(0, Math.sin(a)), 0, 0], rEl: [-0.4 * Math.max(0, Math.sin(a + Math.PI)), 0, 0],
    lHip: [0.15 * kick, 0, 0.05], rHip: [-0.15 * kick, 0, -0.05], lKn: [0.25 + 0.15 * kick, 0, 0], rKn: [0.25 - 0.15 * kick, 0, 0],
    lAn: [0.9, 0, 0], rAn: [0.9, 0, 0],
    chest: [0, 0.18 * Math.sin(p), 0], neck: [-0.35, atmen ? 0.9 * Math.max(0, Math.sin(p - 0.6)) ** 3 : 0, 0],
  });
}
function schwimmer() {
  const h = makeHuman('pilot');
  const kappe = new THREE.Mesh(new THREE.SphereGeometry(0.118, 32, 16, 0, Math.PI * 2, 0, 1.6), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.35 }));
  kappe.position.set(0, 0.05, -0.01); kappe.castShadow = true; h.j.head.add(kappe);
  return h;
}
function liegend(h, x, z, y = 0.0, richtung = 0) { h.root.position.set(x, y, z); h.root.rotation.set(Math.PI / 2, 0, 0); h.root.rotation.order = 'YXZ'; h.root.rotation.y = richtung; }
function gischt(scene, n = 10) {
  const sp = []; for (let i = 0; i < n; i++) { const s = glowSprite(0xffffff, 0.25); s.material.opacity = 0; scene.add(s); sp.push(s); }
  sp.update = (h, t) => {
    h.root.updateMatrixWorld(true);
    const l = h.j.lWr.getWorldPosition(V(0, 0, 0)), r = h.j.rWr.getWorldPosition(V(0, 0, 0)), f = h.j.lAn.getWorldPosition(V(0, 0, 0));
    sp.forEach((s, i) => { const q = [l, r, f][i % 3]; const u = (t * 2 + i * 0.13) % 1; s.position.set(q.x + (i % 2 - 0.5) * 0.2 * u, 0.05 + 0.3 * u, q.z + 0.1 * Math.sin(i)); s.material.opacity = q.y < 0.15 ? 0.7 * (1 - u) : 0.15 * (1 - u); s.scale.setScalar(0.15 + 0.3 * u); });
  };
  return sp;
}

// ============ 1: Draufsicht, endloses Wasser, Sonne zieht ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-4, 8, 3], sun: 2.6 });
  tagHimmel(scene); keinSchatten(scene);
  const w = fluss(scene); const man = schwimmer(); scene.add(man.root);
  const g = gischt(scene, 12);
  const key = scene.userData.key;
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const z = t * 0.9; w.fliess(t);
      liegend(man, 0, z); kraul(man, t * 3.2); g.update(man, t);
      key.position.set(Math.cos(t * 0.8) * 8, 6 + 2 * Math.sin(t * 0.8), 3);
      const k = easeInOut(range(t, 0, 5.08));
      place(c, [lerp(1.2, 0.4, k), lerp(2.6, 4.2, k), z + lerp(-2.0, -0.8, k)], [0, 0, z + 0.9]);
      return { bloom: 0.35 };
    },
  };
}

// ============ 2: Sprung ins Wasser in Peru ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-5, 8, 6], sun: 2.6 });
  tagHimmel(scene); keinSchatten(scene);
  const w = fluss(scene); ufer(scene, 7, 120, [-1]); ufer(scene, 16, 120, [1]);
  const steg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.15, 4), new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 })); steg.position.set(-6.3, 0.95, 0); steg.castShadow = true; scene.add(steg);
  const man = schwimmer(); scene.add(man.root);
  const sp = []; for (let i = 0; i < 26; i++) { const s = glowSprite(0xffffff, 0.3); s.material.opacity = 0; scene.add(s); sp.push({ s, a: i * 0.9, v: 1 + (i % 5) * 0.4 }); }
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      w.fliess(t);
      const sp1 = smooth(range(t, 0.5, 1.1)); // in die Hocke
      const flug = range(t, 1.1, 1.75);
      const sx = -6.3 + 3.2 * flug, sy = 1.02 + 1.2 * Math.sin(Math.PI * flug) - 1.4 * flug * flug;
      if (t < 1.1) {
        man.root.position.set(-6.3, 1.02, 0); man.root.rotation.set(0, Math.PI / 2, 0);
        man.setPose({ lSh: [-0.3 - 2.4 * sp1, 0, 0.15], rSh: [-0.3 - 2.4 * sp1, 0, -0.15], lHip: [-0.6 * sp1, 0, 0.05], rHip: [-0.6 * sp1, 0, -0.05], lKn: [0.9 * sp1, 0, 0], rKn: [0.9 * sp1, 0, 0], lAn: [-0.3 * sp1, 0, 0], rAn: [-0.3 * sp1, 0, 0], chest: [0.3 * sp1, 0, 0], drop: -0.15 * sp1 });
      } else if (t < 1.75) {
        man.root.position.set(sx, Math.max(-0.1, sy), 0); man.root.rotation.order = 'YXZ'; man.root.rotation.set(lerp(0.3, 2.1, flug), Math.PI / 2, 0);
        man.setPose({ lSh: [-3.0, 0, 0.1], rSh: [-3.0, 0, -0.1], lAn: [0.9, 0, 0], rAn: [0.9, 0, 0] });
      } else {
        const tt = t - 1.75; man.root.rotation.order = 'YXZ'; man.root.rotation.set(Math.PI / 2, Math.PI / 2, 0); man.root.position.set(-3.1 + Math.min(tt, 0.5) * 1.0 + tt * 0.7, -0.4 * Math.max(0, 0.4 - tt), 0);
        kraul(man, tt * 3.2);
      }
      const spK = range(t, 1.7, 2.5);
      sp.forEach(o => { const u = spK; o.s.position.set(-3.1 + Math.cos(o.a) * u * o.v * 0.8, Math.max(0, 1.6 * u * o.v - 2.5 * u * u * o.v), Math.sin(o.a) * u * o.v * 0.8); o.s.material.opacity = spK > 0 && spK < 1 ? 0.9 * (1 - u) : 0; });
      const k = easeInOut(range(t, 0, 4.22));
      place(c, [lerp(-1, 1, k), lerp(2.2, 1.8, k), lerp(8, 6.5, k)], [lerp(-5, -2, k), 0.8, 0]);
      return { bloom: 0.35 };
    },
  };
}

// ============ 3: Gesicht beim Atmen, 52 ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 7, 5], sun: 2.6 });
  tagHimmel(scene); keinSchatten(scene);
  const w = fluss(scene); ufer(scene, 12, 120, [-1, 1]);
  const man = schwimmer(); scene.add(man.root);
  const g = gischt(scene, 10);
  const c = cam(32);
  return {
    scene, camera: c,
    update(t) {
      w.fliess(t);
      const z = t * 0.7; liegend(man, 0, z);
      kraul(man, 1.9 + t * 1.2, false);
      const ph = smooth(range(t, 0.1, 0.5)) * (1 - smooth(range(t, 1.0, 1.36)));
      man.j.neck.rotation.set(-0.35, 1.2 * ph, 0, 'YXZ');
      man.setMouth(0.15 + 0.4 * ph);
      g.update(man, t);
      man.root.updateMatrixWorld(true);
      const kopf = man.j.head.getWorldPosition(V(0, 0, 0));
      place(c, [kopf.x + 1.4, 0.35, kopf.z + 0.6], [kopf.x, kopf.y + 0.05, kopf.z]);
      return { bloom: 0.3, dof: { focus: 1.5, aperture: 0.02, maxblur: 0.01 } };
    },
  };
}

// ============ 4: Piranhas unter Wasser ============
function fisch() {
  const g = new THREE.Group();
  const koerper = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshStandardMaterial({ color: 0x8b9096, roughness: 0.4, metalness: 0.4 })); koerper.scale.set(1.3, 1.0, 0.45); g.add(koerper);
  const bauch = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd2452e, roughness: 0.5 })); bauch.scale.set(1.0, 0.6, 0.42); bauch.position.set(0.02, -0.05, 0); g.add(bauch);
  const schwanz = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 4), koerper.material); schwanz.rotation.z = Math.PI / 2; schwanz.position.x = -0.19; schwanz.scale.z = 0.3; g.add(schwanz);
  const auge = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshStandardMaterial({ color: 0x111111 })); auge.position.set(0.1, 0.03, 0.045); g.add(auge);
  const auge2 = auge.clone(); auge2.position.z = -0.045; g.add(auge2);
  return g;
}
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [0, 10, 1], sun: 1.4 });
  himmel(scene, 0x9a8a5a, 0x5e5532, 0x3e3a22, 0x2a2616); keinSchatten(scene);
  const ober = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: 0xd9c98e, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); ober.rotation.x = -Math.PI / 2; ober.position.y = 2.2; scene.add(ober);
  const man = schwimmer(); scene.add(man.root);
  const fische = []; S = 33; for (let i = 0; i < 14; i++) { const f = fisch(); scene.add(f); fische.push({ f, r: 0.9 + rnd() * 1.4, y: 0.6 + rnd() * 1.1, ph: rnd() * 6.28, sp: (0.8 + rnd() * 0.8) * (i % 2 ? 1 : -1) }); }
  const strahlen = []; for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 5), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); s.position.set(-2 + i, 0, -2 - i * 0.4); s.rotation.z = 0.25; scene.add(s); strahlen.push(s); }
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      liegend(man, 0, t * 0.6, 2.05); kraul(man, t * 3.2, false);
      fische.forEach(o => { const a = o.ph + t * o.sp; o.f.position.set(Math.cos(a) * o.r, o.y + 0.08 * Math.sin(t * 3 + o.ph), t * 0.6 + 0.8 + Math.sin(a) * o.r); o.f.rotation.y = -a - Math.sign(o.sp) * Math.PI / 2; });
      strahlen.forEach((s, i) => { s.material.opacity = 0.08 + 0.06 * Math.sin(t * 2 + i); });
      place(c, [1.8, 0.2, t * 0.6 - 1.6], [0, 1.4, t * 0.6 + 0.9]);
      return { bloom: 0.5 };
    },
  };
}

// ============ 5: Sturm ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 7, 5], sun: 0.6 });
  himmel(scene, 0x1e242e, 0x3a4250, 0x5a6270, 0x2a2a20); keinSchatten(scene);
  const w = fluss(scene); w.material.color.set(0x8a8a8a); ufer(scene, 12, 120, [-1, 1]);
  const man = schwimmer(); scene.add(man.root);
  const n = 900, pos = new Float32Array(n * 6); S = 5; const data = []; for (let i = 0; i < n; i++) data.push([(rnd() - 0.5) * 16, rnd() * 10, (rnd() - 0.5) * 16]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const regen = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xb0bccc, transparent: true, opacity: 0.5 })); regen.frustumCulled = false; scene.add(regen);
  const blitzL = new THREE.PointLight(0xdfe8ff, 0, 60); blitzL.position.set(-10, 15, -20); scene.add(blitzL);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      w.fliess(t * 3);
      liegend(man, 0, t * 0.6, 0.08 * Math.sin(t * 4)); man.root.rotation.z = 0.15 * Math.sin(t * 3); kraul(man, t * 3.4);
      data.forEach(([x, y0, z], i) => { const y = 10 - ((10 - y0 + t * 14) % 10); pos.set([x + 0.2, y, z + t * 0.6, x, y - 0.5, z + t * 0.6], i * 6); }); geo.attributes.position.needsUpdate = true;
      const f = (t > 0.35 && t < 0.42) || (t > 0.5 && t < 0.56) ? 1 : 0; blitzL.intensity = 4000 * f;
      const s = shake(t * 3, 1.2);
      place(c, [2.2 + s[0] * 0.06, 1.0 + s[1] * 0.06, t * 0.6 - 1.8], [0, 0.1, t * 0.6 + 0.6]);
      return { bloom: 0.4 + f, exposure: 1 + 0.5 * f };
    },
  };
}

// ============ 6: brennende Sonne ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 9, 3], sun: 3.4 });
  himmel(scene, 0x4a8ad6, 0xa8c8e0, 0xfff0c8, 0x5a6b3a); keinSchatten(scene);
  const w = fluss(scene); ufer(scene, 12, 120, [-1, 1]);
  const man = schwimmer(); scene.add(man.root);
  const sonne = glowSprite(0xfff1b0, 10); sonne.position.set(-4, 8, 18); scene.add(sonne);
  const sonne2 = glowSprite(0xffb050, 22); sonne2.position.copy(sonne.position); sonne2.material.opacity = 0.5; scene.add(sonne2);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      w.fliess(t);
      liegend(man, 0, t * 0.6); kraul(man, t * 3.0);
      sonne.scale.setScalar(10 + 0.6 * Math.sin(t * 5)); sonne2.scale.setScalar(22 + 2 * Math.sin(t * 3));
      place(c, [1.2, 0.9, t * 0.6 - 2.2], [-0.3, lerp(0.6, 1.4, t / 1.38), t * 0.6 + 6]);
      return { bloom: 1.0, exposure: 1.1 };
    },
  };
}

// ============ 7: Tag fuer Tag (Zeitraffer) ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-4, 8, 3], sun: 2.6 });
  keinSchatten(scene);
  const w = fluss(scene); ufer(scene, 10, 120, [-1, 1]);
  const man = schwimmer(); scene.add(man.root);
  const key = scene.userData.key;
  const tag = [new THREE.Color(0x3f86d6), new THREE.Color(0x86bdea), new THREE.Color(0xe2eef2)];
  const abend = [new THREE.Color(0x2a3a7a), new THREE.Color(0xd8774a), new THREE.Color(0xffc27a)];
  const nacht = [new THREE.Color(0x05081a), new THREE.Color(0x0d1636), new THREE.Color(0x1d2a4a)];
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      w.fliess(t * 4);
      const p = (t * 0.9) % 1; // ein Tag pro 1.1 s
      const u = scene.userData.sky.material.uniforms;
      let farbe;
      if (p < 0.5) farbe = tag; else if (p < 0.65) farbe = tag.map((cc, i) => cc.clone().lerp(abend[i], (p - 0.5) / 0.15)); else if (p < 0.8) farbe = abend.map((cc, i) => cc.clone().lerp(nacht[i], (p - 0.65) / 0.15)); else farbe = nacht.map((cc, i) => cc.clone().lerp(tag[i], (p - 0.8) / 0.2));
      u.top.value.copy(farbe[0]); u.mid.value.copy(farbe[1]); u.horizon.value.copy(farbe[2]);
      key.intensity = p < 0.65 ? 2.6 : (p < 0.8 ? lerp(2.6, 0.3, (p - 0.65) / 0.15) : lerp(0.3, 2.6, (p - 0.8) / 0.2));
      liegend(man, 0, t * 0.8); kraul(man, t * 3.2);
      place(c, [3.5, 1.6, t * 0.8 + 1], [0, 0.2, t * 0.8 + 0.8]);
      return { bloom: 0.35 };
    },
  };
}

// ============ 8: Luftbild: Fluss ohne Ende, dann Ozean, Linie 5268 km ============
function shot8({ makeStage }) {
  const scene = makeStage({ shadowSize: 30, sunDir: [-20, 30, 15], sun: 2.6 });
  tagHimmel(scene); keinSchatten(scene);
  const c2 = document.createElement('canvas'); c2.width = c2.height = 512; const x = c2.getContext('2d');
  x.fillStyle = '#2f6a2c'; x.fillRect(0, 0, 512, 512); S = 61;
  for (let i = 0; i < 2500; i++) { x.fillStyle = ['rgba(30,80,30,0.7)', 'rgba(70,120,50,0.6)', 'rgba(25,60,25,0.6)'][i % 3]; x.beginPath(); x.arc(rnd() * 512, rnd() * 512, 3 + 6 * rnd(), 0, 6.28); x.fill(); }
  const jt = new THREE.CanvasTexture(c2); jt.colorSpace = THREE.SRGBColorSpace; jt.wrapS = jt.wrapT = THREE.RepeatWrapping; jt.repeat.set(14, 14);
  const dschungel = new THREE.Mesh(new THREE.PlaneGeometry(150, 125), new THREE.MeshStandardMaterial({ map: jt, roughness: 1 })); dschungel.rotation.x = -Math.PI / 2; dschungel.position.z = 12.5; scene.add(dschungel);
  const meer = new THREE.Mesh(new THREE.PlaneGeometry(150, 80), new THREE.MeshStandardMaterial({ color: 0x2a6fa8, roughness: 0.3, metalness: 0.2 })); meer.rotation.x = -Math.PI / 2; meer.position.set(0, 0.05, -80); meer.scale.y = 0.75; scene.add(meer);
  const kp = []; for (let i = 0; i <= 14; i++) { const z = 50 - i * 7.1; kp.push(V(Math.sin(i * 1.3) * 8 + Math.cos(i * 0.7) * 4, 0.08, z)); }
  const kurve = new THREE.CatmullRomCurve3(kp);
  const N = 300, breit = [], pts = kurve.getPoints(N);
  const pos = []; const idx = [];
  for (let i = 0; i <= N; i++) { const p = pts[i], q = pts[Math.min(N, i + 1)], d = q.clone().sub(p).normalize(); const n = V(-d.z, 0, d.x); const b = 0.8 + 3.5 * (i / N) ** 3; pos.push(p.x + n.x * b, 0.08, p.z + n.z * b, p.x - n.x * b, 0.08, p.z - n.z * b); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg.computeVertexNormals();
  const flussM = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0x9a7444, roughness: 0.3, metalness: 0.1, side: THREE.DoubleSide })); scene.add(flussM);
  const linie = new THREE.Mesh(new THREE.TubeGeometry(kurve, 400, 0.22, 6, false), new THREE.MeshBasicMaterial({ color: 0xffd34a })); linie.position.y = 0.15; scene.add(linie);
  const ic = linie.geometry.index.count;
  const punkt = glowSprite(0xffffff, 1.6); scene.add(punkt);
  const c = cam(44);
  return {
    scene, camera: c,
    update(t) {
      // t: 0 = 15.92
      const flug = easeInOut(range(t, 0, 7.2));
      const u = lerp(0.05, 0.98, flug);
      const p = kurve.getPoint(u);
      punkt.position.copy(p).add(V(0, 0.4, 0)); punkt.material.opacity = 0.8 + 0.2 * Math.sin(t * 8);
      const l = smooth(range(t, 2.16, 2.9)) * u;
      linie.geometry.setDrawRange(0, Math.floor(ic * l / 6) * 6);
      const weg = smooth(range(t, 4.2, 8.0));
      place(c, [p.x + lerp(6, 10, weg), lerp(14, 48, weg), p.z + lerp(16, 40, weg)], [p.x, 0, p.z - lerp(10, 2, weg)]);
      return { bloom: 0.4 };
    },
  };
}

// ============ 9: am Meer: steht auf, Arm hoch, Kamera nach oben (Loop) ============
function shot9({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-4, 8, 6], sun: 2.6 });
  tagHimmel(scene); keinSchatten(scene);
  const w = fluss(scene); w.material.color.set(0x9fb8c8);
  const man = schwimmer(); scene.add(man.root);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      w.fliess(t);
      const auf = smooth(range(t, 0.2, 0.9));
      man.root.rotation.order = 'YXZ'; man.root.rotation.set(lerp(Math.PI / 2, 0, auf), 0, 0); man.root.position.set(0, lerp(0.0, -0.9, auf), lerp(0, 0.4, auf));
      if (auf < 0.99) kraul(man, t * 3, false);
      else man.setPose({ rSh: [-0.3, 0, -2.7 + 0.1 * Math.sin(t * 6)], rEl: [-0.3, 0, 0], lSh: [0.05, 0, 0.3], neck: [-0.1, 0, 0] });
      man.setMouth(0.1 + 0.35 * smooth(range(t, 1.0, 1.3)));
      const hoch = easeIn(range(t, 1.2, 2.44));
      place(c, [lerp(1.6, 0.3, hoch), lerp(1.2, 9, hoch), lerp(3.4, 0.6, hoch)], [0, lerp(0.8, 0, hoch), lerp(0.3, 0.9, hoch)]);
      return { bloom: 0.35 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 5.08, build: shot1 },
  { start: 5.08, end: 9.3, build: shot2 },
  { start: 9.3, end: 10.66, build: shot3 },
  { start: 10.66, end: 11.64, build: shot4 },
  { start: 11.64, end: 12.3, build: shot5 },
  { start: 12.3, end: 13.68, build: shot6 },
  { start: 13.68, end: 15.92, build: shot7 },
  { start: 15.92, end: 24.16, build: shot8 },
  { start: 24.16, end: DURATION + 1, build: shot9 },
];
