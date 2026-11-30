import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, balloonRig, boilingCup, gauge, mountain, airliner, spitBubbles } from './props.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 27.3;

// [start, text, end?]
export const CAPTIONS = [
  [0.00, 'If you flew'], [0.40, 'a hot-air balloon'], [1.08, '21 kilometers'], [2.06, 'up'],
  [3.06, 'your spit'], [3.50, 'would start'], [4.06, 'to boil'], [5.04, 'Not from heat'],
  [6.00, 'from almost'], [6.48, 'no air pressure'], [7.98, 'In 2005'], [9.10, 'Vijaypat Singhania'],
  [10.00, 'tried it anyway'], [11.30, 'He was 67'], [13.04, 'He sealed himself'], [13.78, 'inside a tiny'],
  [14.70, 'metal capsule'], [15.94, 'Ice formed'], [16.42, 'on the outside'], [17.44, 'But he kept'],
  [17.96, 'climbing'], [18.94, 'higher than'], [19.44, 'Mount Everest'], [20.32, 'higher than any'],
  [21.14, 'passenger jet'], [22.26, '21,027'], [23.62, 'meters'], [24.72, 'No hot-air balloon'],
  [25.42, 'has ever'], [25.74, 'flown higher', 27.0],
];
export const FADES = [[17.28, 17.42, 17.48, 17.62]];

const idle = (t, k = 1) => Math.sin(t * 1.6) * 0.012 * k;
const STAND = {
  lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0],
  lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07],
};
const SIT = {
  lHip: [-1.5, 0, 0.12], rHip: [-1.5, 0, -0.12], lKn: [1.45, 0, 0], rKn: [1.45, 0, 0], lAn: [0.05, 0, 0], rAn: [0.05, 0, 0],
  lSh: [-0.55, 0, 0.18], rSh: [-0.55, 0, -0.18], lEl: [-1.0, 0, 0], rEl: [-1.0, 0, 0], drop: -0.47,
};
function setPose(h, t, base, extra = {}) {
  const p = { ...base, ...extra };
  p.chest = [idle(t) + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0];
  h.setPose(p);
}
// Himmel: k = 0 Bodennaehe (hellblau) .. 1 Stratosphaere (fast schwarz)
function setSky(scene, k) {
  const u = scene.userData.sky.material.uniforms;
  const c = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), k);
  u.top.value.copy(c(0x2b78d6, 0x02040c)); u.mid.value.copy(c(0x5b9fea, 0x0a1f4a));
  u.horizon.value.copy(c(0x92c3f2, 0x6aa6e8)); u.floorC.value.copy(c(0xa9cdf1, 0x8fb3d9));
}
// Mann sitzt in der Kapsel (Kapsel-Koordinaten)
function pilotInCapsule(cap) {
  const man = makeHuman('pilot'); man.root.scale.setScalar(0.62); man.root.position.set(0, -0.6, 0.02);
  cap.add(man.root);
  return man;
}

// ============ 1: Ballon in der Stratosphaere, Kamera faehrt an der Huelle hinunter ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 40, sunDir: [-30, 40, 30], sun: 2.6 });
  setSky(scene, 0.85);
  const rig = balloonRig(); scene.add(rig);
  const man = pilotInCapsule(rig.userData.capsule);
  rig.userData.capsule.userData.frost.material.opacity = 0.35;
  const c = cam(48);
  return {
    scene, camera: c,
    update(t) {
      setPose(man, t, SIT, { neck: [-0.1, 0.2, 0] });
      rig.userData.burner.setFlame(0.6 + 0.4 * Math.sin(t * 3), t);
      const k = easeInOut(range(t, 0, 3.06));
      const s = shake(t, 1.5);
      place(c, [lerp(30, 2.6, k) + s[0], lerp(60, 1.6, k) + s[1], lerp(70, 4.6, k)], [0, lerp(30, 0.6, k), 0]);
      return { bloom: 0.8, exposure: 1.05 };
    },
  };
}

// ============ 2: "deine Spucke wuerde kochen": Gesicht, Blasen aus dem Mund ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 2 });
  setSky(scene, 0.9);
  const man = makeHuman('pilot'); scene.add(man.root);
  const bub = spitBubbles(); scene.add(bub);
  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      const schreck = smooth(range(t, 0.15, 0.6));
      setPose(man, t, STAND, { neck: [-0.08, 0, 0], head: [-0.1 * schreck, 0, 0], lSh: [-0.3 * schreck, 0, 0.5 * schreck], rSh: [-0.3 * schreck, 0, -0.5 * schreck], lEl: [-1.2 * schreck, 0, 0], rEl: [-1.2 * schreck, 0, 0] });
      man.setMouth(0.15 + 0.75 * schreck);
      man.root.updateMatrixWorld(true);
      bub.position.copy(man.j.head.localToWorld(V(0, 0.03, 0.105)));
      bub.update(smooth(range(t, 0.3, 0.9)), t);
      const k = easeOut(range(t, 0, 2));
      place(c, [lerp(0.3, 0.15, k), 1.8, lerp(1.6, 1.15, k)], [0, 1.74, 0]);
      return { dof: { focus: c.position.distanceTo(V(0, 1.8, 0.1)), aperture: 0.02, maxblur: 0.012 }, bloom: 0.4 };
    },
  };
}

// ============ 3: Wasser kocht kalt, Druckanzeige faellt ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 1.5, sunDir: [-2, 5, 3] });
  setSky(scene, 0.6);
  const tisch = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 48), new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.6, metalness: 0.4 }));
  tisch.position.y = 0.98; tisch.receiveShadow = true; scene.add(tisch);
  const bein = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.98, 16), tisch.material); bein.position.y = 0.49; scene.add(bein);
  const cup = boilingCup(); cup.position.set(-0.08, 1.0, 0.05); scene.add(cup);
  const g = gauge(); g.position.set(0.2, 1.22, -0.05); g.rotation.y = -0.35; scene.add(g);
  const eis = [];
  for (let i = 0; i < 9; i++) { const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.02, 0), new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, roughness: 0.15, transmission: 0, transparent: true, opacity: 0.8 })); e.position.set(-0.08 + Math.cos(i * 2.1) * 0.17, 1.012, 0.05 + Math.sin(i * 2.1) * 0.15); e.rotation.set(i, i * 2, 0); scene.add(e); eis.push(e); }
  const c = cam(32);
  return {
    scene, camera: c,
    update(t) {
      const druck = 1 - 0.94 * easeInOut(range(t, 0.2, 1.6));
      g.setDruck(druck + 0.01 * Math.sin(t * 30) * (1 - druck));
      cup.update(smooth(range(t, 0.9, 1.8)), t);
      const k = easeInOut(range(t, 0, 2.94));
      place(c, [lerp(0.8, 0.5, k), lerp(1.55, 1.4, k), lerp(1.35, 1.05, k)], [0.05, 1.12, 0]);
      return { dof: { focus: 0.8, aperture: 0.01, maxblur: 0.01 }, bloom: 0.45 };
    },
  };
}

// ============ 4: Start in Mumbai: Ballon am Boden, er winkt aus der Luke ============
function stadt(scene) {
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: 0x8a9a6a, roughness: 0.95 }));
  boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; scene.add(boden);
  const platz = new THREE.Mesh(new THREE.CircleGeometry(22, 48), new THREE.MeshStandardMaterial({ color: 0xb9ad94, roughness: 0.9 }));
  platz.rotation.x = -Math.PI / 2; platz.position.y = 0.01; platz.receiveShadow = true; scene.add(platz);
  let s = 21; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const farben = [0xe9e2d4, 0xd9c9a8, 0xf0ebe2, 0xc9b8a0, 0xdcd3c6];
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = 110 + r() * 120, h = 8 + r() * 40;
    const b = new THREE.Mesh(new THREE.BoxGeometry(8 + r() * 10, h, 8 + r() * 10), new THREE.MeshStandardMaterial({ color: farben[i % 5], roughness: 0.8 }));
    b.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d); b.castShadow = true; scene.add(b);
  }
  for (let i = 0; i < 30; i++) {
    const a = r() * Math.PI * 2, d = 30 + r() * 25;
    const p = new THREE.Mesh(new THREE.SphereGeometry(2 + r() * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0x3f6a2a, roughness: 0.9 }));
    p.position.set(Math.cos(a) * d, 3 + r() * 2, Math.sin(a) * d); p.castShadow = true; scene.add(p);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 3, 8), new THREE.MeshStandardMaterial({ color: 0x5a4430 })); st.position.set(p.position.x, 1.5, p.position.z); scene.add(st);
  }
}
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 40, sunDir: [-30, 25, 35] });
  setSky(scene, 0);
  stadt(scene);
  const rig = balloonRig(); rig.position.y = 0.9; scene.add(rig);
  const capd = rig.userData.capsule; capd.userData.hatchPivot.rotation.x = -1.9;
  const man = makeHuman('pilot'); man.root.scale.setScalar(0.82); man.root.position.set(0, -0.12, -0.05); capd.add(man.root);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const w = Math.sin(t * 7);
      setPose(man, t, STAND, { rSh: [-0.2, 0, -2.6 - 0.2 * w], rEl: [-0.4 - 0.3 * w, 0, 0], neck: [0, -0.15, 0] });
      man.setMouth(0.35);
      rig.userData.burner.setFlame(0.35 + 0.25 * Math.sin(t * 5), t);
      const k = easeInOut(range(t, 0, 3.32));
      place(c, [lerp(28, 12, k), lerp(4, 2.5, k), lerp(60, 24, k)], [0, lerp(24, 9, k), 0]);
      return { bloom: 0.5 };
    },
  };
}

// ============ 5: Nahaufnahme: 67 Jahre alt, laechelt ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 5, 4] });
  setSky(scene, 0.05);
  const rig = balloonRig(); scene.add(rig);
  const capd = rig.userData.capsule; capd.userData.hatchPivot.rotation.x = -1.9;
  const man = makeHuman('pilot'); man.root.scale.setScalar(0.82); man.root.position.set(0, -0.12, -0.05); capd.add(man.root);
  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      setPose(man, t, STAND, { neck: [0.05 * Math.sin(t * 3), 0.15, 0], head: [0, 0.1, 0], lSh: [-0.4, 0, 0.5], lEl: [-1.5, 0, 0] });
      man.setMouth(0.05);
      const k = easeOut(range(t, 0, 1.74));
      man.root.updateMatrixWorld(true);
      const kopf = man.j.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.06, 0));
      place(c, [kopf.x + lerp(0.35, 0.2, k), kopf.y + 0.02, kopf.z + lerp(1.1, 0.75, k)], [kopf.x, kopf.y, kopf.z]);
      return { dof: { focus: c.position.distanceTo(kopf), aperture: 0.02, maxblur: 0.015 }, bloom: 0.35 };
    },
  };
}

// ============ 6: er duckt sich in die Kapsel, Luke schliesst sich ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-3, 6, 4] });
  setSky(scene, 0.2);
  const rig = balloonRig(); scene.add(rig);
  const capd = rig.userData.capsule;
  const man = makeHuman('pilot'); man.root.scale.setScalar(0.82); capd.add(man.root);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      const ab = easeInOut(range(t, 0.2, 1.2));
      man.root.position.set(0, lerp(-0.12, -0.75, ab), -0.05);
      setPose(man, t, STAND, { lSh: [-2.2 * (1 - ab), 0, 0.3], rSh: [-2.2 * (1 - ab), 0, -0.3], lEl: [-0.5, 0, 0], rEl: [-0.5, 0, 0] });
      capd.userData.hatchPivot.rotation.x = lerp(-1.9, 0, easeIn(range(t, 1.1, 1.9)));
      const zu = range(t, 1.85, 2.0);
      capd.userData.inner.intensity = 0.5;
      const s = zu > 0 && zu < 1 ? shake(t * 6, 3) : [0, 0, 0];
      const k = easeInOut(range(t, 0, 2.9));
      place(c, [lerp(2.4, 2.0, k) + s[0], lerp(2.3, 2.0, k) + s[1], lerp(2.6, 2.3, k)], [0, 0.55, 0]);
      return { bloom: 0.4 };
    },
  };
}

// ============ 7: Eis am Fenster, Gesicht dahinter ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 5, 6] });
  setSky(scene, 0.7);
  const rig = balloonRig(); scene.add(rig);
  const man = pilotInCapsule(rig.userData.capsule);
  const frost = rig.userData.capsule.userData.frost;
  const c = cam(32);
  return {
    scene, camera: c,
    update(t) {
      setPose(man, t, SIT, { neck: [-0.05, 0, 0], head: [0, 0.15 * Math.sin(t * 1.2), 0] });
      man.setMouth(0.1);
      frost.material.opacity = 0.85 * easeOut(range(t, 0.1, 1.4));
      const k = easeInOut(range(t, 0, 1.5));
      place(c, [lerp(0.5, 0.2, k), 0.45, lerp(2.3, 1.75, k)], [0, 0.3, 0.5]);
      return { bloom: 0.5 };
    },
  };
}

// ============ 8: hoeher als Everest, hoeher als jeder Jet (Massstab 1 = 1 km) ============
function shot8({ makeStage }) {
  const scene = makeStage({ shadowSize: 30, sunDir: [-20, 30, 25] });
  const berg = mountain(); berg.scale.set(14, 8.85, 14); berg.position.set(-6, 0, -6); scene.add(berg);
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x7c8f6a, roughness: 1 }));
  boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; scene.add(boden);
  const jet = airliner(); jet.scale.setScalar(2.2); scene.add(jet);
  const rig = balloonRig(); rig.scale.setScalar(0.075); scene.add(rig);
  // Hoehenlinien
  const linien = [];
  for (const h of [8.85, 11, 21]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(40, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: h === 21 ? 0xffd34a : 0xffffff, transparent: true, opacity: 0.6 }));
    l.position.set(2, h, 0); scene.add(l); linien.push(l);
  }
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const k = easeInOut(range(t, 0, 4.82));
      const h = lerp(3, 21, k);
      rig.position.set(4, h - 1.2, 1);
      rig.userData.burner.setFlame(0.7, t);
      jet.position.set(-12 + t * 2.4, 11, 2);
      setSky(scene, 0.25 + 0.6 * k);
      place(c, [6, lerp(10.5, 12, k), 36], [1, lerp(10.5, 12, k), 0]);
      return { bloom: 0.7 };
    },
  };
}

// ============ 9: ganz oben: 21 027 m, fast schwarzer Himmel ============
function shot9({ makeStage }) {
  const scene = makeStage({ shadowSize: 40, sunDir: [-30, 30, 30], sun: 2.8 });
  setSky(scene, 1.0);
  const rig = balloonRig(); scene.add(rig);
  const man = pilotInCapsule(rig.userData.capsule);
  rig.userData.capsule.userData.frost.material.opacity = 0.6;
    const c = cam(42);
  return {
    scene, camera: c,
    update(t) {
      setPose(man, t, SIT, {});
      rig.userData.burner.setFlame(0.8 + 0.2 * Math.sin(t * 4), t);
      const a = lerp(0.9, 0.35, easeInOut(range(t, 0, 2.46)));
      place(c, [Math.sin(a) * 85, 6, Math.cos(a) * 85], [0, 25, 0]);
      return { bloom: 0.9, exposure: 1.1 };
    },
  };
}

// ============ 10: er schaut hinaus, laechelt ============
function shot10({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 5, 6] });
  setSky(scene, 0.95);
  const rig = balloonRig(); scene.add(rig);
  const man = pilotInCapsule(rig.userData.capsule);
  rig.userData.capsule.userData.frost.material.opacity = 0.22;
  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      setPose(man, t, SIT, { neck: [0.12, -0.25, 0], head: [0.1, -0.15, 0] });
      man.setMouth(0.12 + 0.1 * smooth(range(t, 1, 1.6)));
      const k = easeOut(range(t, 0, 2.6));
      place(c, [lerp(-0.35, -0.2, k), lerp(0.2, 0.3, k), lerp(2.2, 1.55, k)], [0, 0.32, 0.4]);
      return { bloom: 0.55 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 3.06, build: shot1 },
  { start: 3.06, end: 5.04, build: shot2 },
  { start: 5.04, end: 7.98, build: shot3 },
  { start: 7.98, end: 11.3, build: shot4 },
  { start: 11.3, end: 13.04, build: shot5 },
  { start: 13.04, end: 15.94, build: shot6 },
  { start: 15.94, end: 17.44, build: shot7 },
  { start: 17.44, end: 22.26, build: shot8 },
  { start: 22.26, end: 24.72, build: shot9 },
  { start: 24.72, end: DURATION + 1, build: shot10 },
];
