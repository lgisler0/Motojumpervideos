import * as THREE from 'three';
import { glowSprite } from './props.js';
import { earth, stars } from './raum.js';
import { commandModule, serviceModule, moon, chutes, ocean, splash, bogen } from './apollo.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 27.6;

export const CAPTIONS = [
  [0.00, 'If you flew'], [0.40, 'this fast'], [1.38, 'you could go'], [1.80, 'from London'], [2.20, 'to New York'],
  [2.84, 'in about'], [3.08, 'eight minutes'], [4.46, 'In 1969'], [5.70, 'three astronauts'], [6.28, 'were coming home'],
  [7.10, 'from the Moon'], [7.58, 'in Apollo 10'], [8.98, "Earth's gravity"], [9.26, 'pulled them'], [9.84, 'faster'],
  [10.88, 'and faster'], [11.96, 'and faster'], [13.00, '39,937'], [15.00, 'km/h'], [16.70, 'But to stop'],
  [17.48, 'they had to slam'], [18.20, 'into the air'], [18.82, 'head-on'], [19.86, 'The heat shield'], [20.34, 'glowed'],
  [20.68, 'hotter than lava'], [22.18, 'Then three'], [22.74, 'parachutes opened'], [24.32, 'Splash!'], [25.14, 'No human'],
  [25.50, 'has ever'], [26.22, 'moved faster', 27.2],
];
export const FADES = [[16.54, 16.66, 16.72, 16.84]];

function sky(scene, top, mid, hor, floor) {
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor);
}
function weltraum(scene) {
  sky(scene, 0x010205, 0x020409, 0x03060d, 0x010205);
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const s = stars(); scene.add(s); return s;
}
// Tempo-Streifen um einen Punkt, laufen entlang -achse
function streifen(scene, n = 160) {
  const g = new THREE.Group(); scene.add(g);
  const m = new THREE.MeshBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const L = [];
  for (let i = 0; i < n; i++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(1, 0.025, 0.025), m);
    const a = r() * 6.28, d = 2.5 + r() * 9;
    l.userData = { y: Math.cos(a) * d, z: Math.sin(a) * d - 2, x0: r() * 60 };
    g.add(l); L.push(l);
  }
  g.update = (weg, len) => L.forEach(l => {
    const x = 30 - ((l.userData.x0 + weg) % 60);
    l.position.set(x, l.userData.y, l.userData.z); l.scale.x = Math.max(0.05, len);
  });
  return g;
}

// ============ 1: London -> New York in 8 Minuten ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 2, sunDir: [-6, 4, 10], sun: 3.0 });
  weltraum(scene);
  const e = earth(4); e.rotation.set(0.15, 0, 0.3); scene.add(e);
  const a = V(0.42, 0.62, 0.66).normalize(), b = V(-0.55, 0.5, 0.67).normalize();
  const kurve = bogen(a, b, 4, 0.12);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(kurve, 128, 0.035, 8, false), new THREE.MeshBasicMaterial({ color: 0xffd34a }));
  scene.add(tube);
  const punkt = glowSprite(0xfff0b0, 0.7); scene.add(punkt);
  const mA = glowSprite(0xff6a4a, 0.45), mB = glowSprite(0xff6a4a, 0.45); mA.position.copy(a.clone().multiplyScalar(4.02)); mB.position.copy(b.clone().multiplyScalar(4.02)); scene.add(mA, mB);
  const idx = tube.geometry.index.count;
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      e.userData.wolken.rotation.y = t * 0.02;
      const k = easeInOut(range(t, 1.9, 3.6));
      tube.geometry.setDrawRange(0, Math.floor(idx * k / 6) * 6);
      punkt.position.copy(kurve.getPoint(Math.max(0.001, k))); punkt.material.opacity = k > 0 && k < 1 ? 1 : 0.3;
      mA.material.opacity = smooth(range(t, 1.7, 2.0)); mB.material.opacity = smooth(range(t, 2.4, 2.7));
      const z = easeOut(range(t, 0, 4.5));
      place(c, [lerp(0.6, 0.1, z), lerp(3.6, 3.2, z), lerp(18, 15, z)], [0, 1.8, 0.8]);
      return { bloom: 0.8 };
    },
  };
}

function csm() {
  const g = new THREE.Group(); const cm = commandModule(); const sm = serviceModule(); g.add(cm, sm);
  g.userData = { cm, sm }; return g;
}

// ============ 2: Rueckflug vom Mond ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-10, 6, 8], sun: 3.2 });
  weltraum(scene);
  const m = moon(12); m.position.set(-16, -4, -45); scene.add(m);
  const sc = csm(); sc.rotation.set(0, 0.5, -Math.PI / 2); scene.add(sc);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      m.rotation.y = t * 0.01;
      sc.position.set(-3 + t * 1.2, 0.2 * Math.sin(t * 0.7), 0);
      sc.rotation.x = t * 0.05;
      place(c, [sc.position.x + 2, 1.8, 14], [sc.position.x - 1, -0.3, 0]);
      return { bloom: 0.6 };
    },
  };
}

// ============ 3: schneller und schneller ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-10, 6, 8], sun: 3.2 });
  const st = weltraum(scene);
  const sc = csm(); sc.rotation.set(0, 0, Math.PI / 2); scene.add(sc);
  const e = earth(6); e.rotation.x = 1.2; scene.add(e);
  const sf = streifen(scene);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const v = easeIn(range(t, 0, 4.0));
      sf.update(t * (8 + 120 * v), 0.3 + 9 * v);
      st.visible = v < 0.3;
      e.position.set(lerp(-60, -28, v), -4, -18);
      sc.rotation.x = t * 0.08;
      const s = shake(t * 3, 0.6 * v);
      place(c, [4 + s[0], 2.2 + s[1], 7.5], [-0.5, 0, 0]);
      return { bloom: 0.6 };
    },
  };
}

// ============ 4: 39'937 km/h: Kapsel allein ============
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-6, 6, 8], sun: 3.2 });
  weltraum(scene).visible = false;
  const cm = commandModule(); cm.rotation.set(0, 0, Math.PI / 2 + 0.25); scene.add(cm);
  const sf = streifen(scene, 200);
  const blau = glowSprite(0x6aa8ff, 5); blau.position.set(-1.2, 0, -1); blau.material.opacity = 0.35; scene.add(blau);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      sf.update(t * 140, 10);
      cm.rotation.x = 0.3 + t * 0.1;
      const s = shake(t * 4, 1.2);
      const k = easeOut(range(t, 0, 3.7));
      place(c, [lerp(-3.0, -2.4, k) + s[0] * 0.05, 1.4 + s[1] * 0.05, lerp(4.6, 3.6, k)], [-0.2, 0.1, 0]);
      return { bloom: 0.6 };
    },
  };
}

// ============ 5: in die Luft: Wiedereintritt ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-6, 6, 8], sun: 3.0 });
  weltraum(scene);
  const e = earth(40); e.position.set(0, -42.5, -10); e.rotation.x = 1.1; scene.add(e);
  const cm = commandModule(); cm.rotation.set(0, 0, 0.55); scene.add(cm);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const k = easeIn(range(t, 0.3, 2.9));
      cm.setHitze(0.85 * k, t);
      cm.position.set(lerp(1.2, -0.6, t / 3.2), lerp(0.6, -0.2, t / 3.2), 0);
      const s = shake(t * 5, 1.5 * k);
      place(c, [3.2 + s[0] * 0.05, 1.6 + s[1] * 0.05, 5.8], [cm.position.x - 0.4, cm.position.y - 0.4, 0]);
      return { bloom: 0.6 + 0.6 * k };
    },
  };
}

// ============ 6: Hitzeschild gluehend, Nahaufnahme ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-6, 6, 8], sun: 1.5 });
  sky(scene, 0x0a0820, 0x2a0f22, 0x5a2416, 0x0a0820);
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const cm = commandModule(); cm.rotation.set(0, 0, 0.55); scene.add(cm);
  const funken = [];
  const fm = new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 80; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), fm); f.userData = { a: r() * 6.28, sp: 2 + 3 * r(), ph: r() }; scene.add(f); funken.push(f); }
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      cm.setHitze(1, t);
      funken.forEach(f => {
        const u = (t * 0.9 + f.userData.ph) % 1;
        const lokal = V(Math.cos(f.userData.a) * (0.9 + u * 0.6), -0.1 + u * f.userData.sp, Math.sin(f.userData.a) * (0.9 + u * 0.6));
        f.position.copy(lokal.applyEuler(cm.rotation));
      });
      const sh = shake(t * 6, 1.2);
      const k = easeOut(range(t, 0, 2.3));
      place(c, [lerp(-2.8, -2.2, k) + sh[0] * 0.04, lerp(-2.6, -2.1, k) + sh[1] * 0.04, 4.2], [0.3, 0.3, 0]);
      return { bloom: 1.3, exposure: 1.05 };
    },
  };
}

// ============ 7: Fallschirme gehen auf ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 10, sunDir: [-8, 10, 6], sun: 2.6 });
  sky(scene, 0x3f7fd0, 0x86b6e8, 0xd2e4f2, 0x1d5f8e);
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const meer = ocean(); scene.add(meer);
  const g = new THREE.Group(); const cm = commandModule(); const ch = chutes(); g.add(cm, ch); scene.add(g);
  const c = cam(42);
  return {
    scene, camera: c,
    update(t) {
      const auf = easeOut(range(t, 0.45, 1.3));
      ch.setOffen(auf);
      const y = 40 - t * lerp(9, 3.5, auf);
      g.position.set(0, y, 0); g.rotation.set(0.05 * Math.sin(t * 1.5), t * 0.2, 0.05 * Math.cos(t * 1.3));
      place(c, [9, y + lerp(1, 2.5, auf), 17], [0, y + lerp(1.5, 3.4, auf), 0]);
      return { bloom: 0.35 };
    },
  };
}

// ============ 8: Splash, treibt im Meer, Kamera steigt ins All ============
function shot8({ makeStage }) {
  const scene = makeStage({ shadowSize: 10, sunDir: [-8, 10, 6], sun: 2.6 });
  sky(scene, 0x3f7fd0, 0x86b6e8, 0xd2e4f2, 0x1d5f8e);
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const meer = ocean(); scene.add(meer);
  const cm = commandModule(); scene.add(cm);
  const ch = chutes(); ch.setOffen(1); scene.add(ch);
  const sp = splash(); scene.add(sp);
  const u = scene.userData.sky.material.uniforms;
  const top0 = new THREE.Color(0x3f7fd0), mid0 = new THREE.Color(0x86b6e8), nacht = new THREE.Color(0x010205);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const fall = clamp(t / 0.12);
      const bob = t > 0.12 ? 0.12 * Math.sin(t * 2.2) * Math.exp(-(t - 0.12) * 0.4) : 0;
      cm.position.y = lerp(1.6, -0.25, fall) + bob;
      cm.rotation.set(0.12 * Math.sin(t * 1.4), 0, 0.1 * Math.sin(t * 1.1));
      ch.position.set(1.5, lerp(1.6, -5.8, easeIn(range(t, 0.1, 1.2))), -1); ch.rotation.z = 0.6 * smooth(range(t, 0.1, 1.2));
      ch.visible = t < 1.2;
      sp.update(range(t, 0.1, 1.2));
      const hoch = easeIn(range(t, 1.0, 3.3));
      u.top.value.copy(top0).lerp(nacht, hoch); u.mid.value.copy(mid0).lerp(nacht, hoch * 0.85);
      const s = t < 0.5 ? shake(t * 8, 2 * (1 - t * 2)) : [0, 0, 0];
      place(c, [lerp(4, 2, hoch) + s[0] * 0.05, lerp(1.6, 9, hoch) + s[1] * 0.05, lerp(7, 5, hoch)], [0, lerp(0.3, 14, hoch), lerp(0, -6, hoch)]);
      return { bloom: 0.35 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 4.46, build: shot1 },
  { start: 4.46, end: 8.98, build: shot2 },
  { start: 8.98, end: 13.0, build: shot3 },
  { start: 13.0, end: 16.7, build: shot4 },
  { start: 16.7, end: 19.86, build: shot5 },
  { start: 19.86, end: 22.18, build: shot6 },
  { start: 22.18, end: 24.32, build: shot7 },
  { start: 24.32, end: DURATION + 1, build: shot8 },
];
