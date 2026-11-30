import * as THREE from 'three';
import { glowSprite } from './props.js';
import { earth, stars } from './raum.js';
import { commandModule, moon } from './apollo.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 26.3;

export const CAPTIONS = [
  [0.00, 'If you drove a car'], [0.76, 'to where'], [1.14, 'these four astronauts'], [1.94, 'went'], [2.84, 'it would take you'],
  [3.42, 'about half a year'], [4.50, 'without stopping'], [6.40, 'In April 2026'], [8.02, 'the crew of Artemis II'],
  [9.16, 'flew around the Moon'], [10.86, 'Behind it'], [11.42, 'they lost all contact'], [12.62, 'with Earth'],
  [13.06, 'for about 40 minutes'], [14.70, 'Total silence'], [16.48, 'But then'], [17.28, 'the Earth rose'],
  [18.08, 'over the Moon again'], [19.55, '406,771'], [22.04, 'kilometers'], [23.34, 'No human has ever'],
  [24.66, 'been farther'], [25.06, 'from home', 25.95],
];
export const FADES = [[16.32, 16.44, 16.50, 16.62]];

function sky(scene, top, mid, hor, floor) {
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor);
}
function weltraum(scene) {
  sky(scene, 0x010205, 0x020409, 0x03060d, 0x010205);
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const s = stars(); scene.add(s); return s;
}
// Orion: Kapsel + Servicemodul mit 4 Solarfluegeln (X-Form). Spitze +y
function orion() {
  const g = new THREE.Group();
  const cm = commandModule(); g.add(cm);
  const weiss = new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: 0.5, metalness: 0.3 });
  const sm = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.4, 48), weiss); sm.position.y = -0.95; g.add(sm);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 1.01, 0.12, 48), new THREE.MeshStandardMaterial({ color: 0x2b2f35, metalness: 0.6, roughness: 0.4 })); band.position.y = -0.3; g.add(band);
  const duese = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.5, 0.7, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x6b6e73, metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide })); duese.position.y = -2.0; g.add(duese);
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#16244d'; x.fillRect(0, 0, 128, 512); x.strokeStyle = '#7f95c9'; x.lineWidth = 3;
  for (let j = 0; j <= 512; j += 128) { x.beginPath(); x.moveTo(0, j); x.lineTo(128, j); x.stroke(); }
  x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 512); x.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 3.2), pm);
    p.position.set(Math.cos(a) * 2.6, -1.2, Math.sin(a) * 2.6);
    p.rotation.set(0, -a, 0); p.rotateZ(Math.PI / 2); p.rotateX(0.0);
    g.add(p);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8), weiss); arm.position.set(Math.cos(a) * 1.25, -1.2, Math.sin(a) * 1.25); arm.rotation.set(0, -a, Math.PI / 2); g.add(arm);
  }
  const licht = glowSprite(0xff4040, 0.35); licht.position.set(0.12, 1.12, 0); g.add(licht);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { licht };
  return g;
}
function auto() {
  const g = new THREE.Group();
  const rot = new THREE.MeshPhysicalMaterial({ color: 0xd8342c, roughness: 0.35, clearcoat: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 0.8), rot); body.position.y = 0.38; g.add(body);
  const dach = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.35, 0.72), rot); dach.position.set(-0.1, 0.74, 0); g.add(dach);
  const glas = new THREE.MeshStandardMaterial({ color: 0x9fd0ff, roughness: 0.1, metalness: 0.3 });
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.62), glas); f1.position.set(0.33, 0.74, 0); f1.rotation.z = -0.3; g.add(f1);
  const sf = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.24, 0.735), glas); sf.position.set(-0.1, 0.76, 0); g.add(sf);
  const rm = new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.8 });
  const raeder = [];
  for (const [px, pz] of [[0.5, 0.4], [-0.5, 0.4], [0.5, -0.4], [-0.5, -0.4]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 20), rm); r.rotation.x = Math.PI / 2; r.position.set(px, 0.18, pz); g.add(r); raeder.push(r); }
  const sw = glowSprite(0xfff2c0, 0.5); sw.position.set(0.82, 0.42, 0.25); g.add(sw);
  const sw2 = glowSprite(0xfff2c0, 0.5); sw2.position.set(0.82, 0.42, -0.25); g.add(sw2);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.drehe = (w) => raeder.forEach(r => { r.rotation.y = w; });
  return g;
}

// ============ 1: mit dem Auto zum Mond ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-6, 5, 8], sun: 3.0 });
  weltraum(scene);
  const e = earth(4); e.position.set(-6, -7, -2); e.rotation.set(0.2, 0, 0.3); scene.add(e);
  const m = moon(1.3); m.position.set(7, 9, -6); scene.add(m);
  const kurve = new THREE.CatmullRomCurve3([V(-3.0, -3.6, -0.8), V(0, -2.4, 0), V(3.8, 0.8, -1.5), V(6.0, 7.7, -5.3)]);
  const strasse = new THREE.Mesh(new THREE.TubeGeometry(kurve, 200, 0.16, 8, false), new THREE.MeshStandardMaterial({ color: 0x3c3f45, roughness: 0.9 }));
  strasse.scale.set(1, 1, 1); scene.add(strasse);
  const mittel = new THREE.Mesh(new THREE.TubeGeometry(kurve, 200, 0.03, 4, false), new THREE.MeshBasicMaterial({ color: 0xffd34a }));
  mittel.position.y = 0.16; scene.add(mittel);
  const car = auto(); car.scale.setScalar(0.7); scene.add(car);
  const c = cam(46);
  return {
    scene, camera: c,
    update(t) {
      const u = 0.03 + 0.55 * easeInOut(t / 6.4);
      const p = kurve.getPoint(u), q = kurve.getPoint(u + 0.01);
      car.position.copy(p).add(V(0, 0.16, 0));
      car.lookAt(q.clone().add(V(0, 0.16, 0))); car.rotateY(-Math.PI / 2);
      car.drehe(-t * 12);
      const k = easeInOut(range(t, 0, 6.4));
      place(c, [lerp(0, 2, k), lerp(-1, 1.5, k), lerp(15, 23, k)], [lerp(-0.5, 1.5, k), lerp(-1.5, 1.6, k), -2]);
      return { bloom: 0.7 };
    },
  };
}

// ============ 2: Orion fliegt um den Mond ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-10, 4, 8], sun: 3.2 });
  weltraum(scene);
  const m = moon(18); m.position.set(0, -2, -30); scene.add(m);
  const o = orion(); scene.add(o);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      m.rotation.y = 0.4 + t * 0.03;
      o.position.set(lerp(-3, 4, t / 4.46), 1.2, -4);
      o.rotation.set(0.2, t * 0.1, -Math.PI / 2 + 0.15);
      o.userData.licht.material.opacity = (Math.sin(t * 6) > 0) ? 1 : 0.15;
      place(c, [o.position.x - 3, 3.2, 8], [o.position.x + 0.5, 0.2, -8]);
      return { bloom: 0.6 };
    },
  };
}

// ============ 3: hinter dem Mond: kein Kontakt ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [10, 2, -8], sun: 0.7 });
  weltraum(scene);
  const m = moon(16); m.position.set(0, -19, -6); scene.add(m);
  const o = orion(); scene.add(o);
  const funk = [];
  const fm = new THREE.MeshBasicMaterial({ color: 0x7fd0ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.4 + i * 0.35, 0.025, 8, 64, Math.PI * 0.7), fm.clone()); r.rotation.set(0, 0, Math.PI * 0.15); scene.add(r); funk.push(r); }
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      o.position.set(0, 0.4, 0); o.rotation.set(0.15, t * 0.08, -Math.PI / 2 + 0.2);
      const aus = smooth(range(t, 0.4, 1.6));
      o.userData.licht.material.opacity = aus < 1 ? ((Math.sin(t * 7) > 0) ? 1 - aus : 0.1) : 0;
      funk.forEach((r, i) => { r.position.set(0.4, 1.6, 0); r.material.opacity = (1 - aus) * (0.5 + 0.5 * Math.sin(t * 8 - i)); });
      const k = easeInOut(range(t, 0, 5.62));
      place(c, [lerp(7, 5, k), lerp(2.6, 2.0, k), lerp(12, 9.5, k)], [0, 0.2, 0]);
      return { bloom: 0.5, exposure: lerp(1.0, 0.8, aus) };
    },
  };
}

// ============ 4: Erdaufgang ueber dem Mondrand ============
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-6, 5, 10], sun: 3.0 });
  weltraum(scene);
  const m = moon(30); m.position.set(0, -32, -14); scene.add(m);
  const e = earth(3.2); e.rotation.set(0.3, 1.5, 0.2); scene.add(e);
  const o = orion(); o.scale.setScalar(0.4); scene.add(o);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      const k = easeOut(range(t, 0.1, 2.9));
      e.position.set(-3, lerp(-6, 2.2, k), -40);
      o.position.set(3.2, -0.2, 2.5); o.rotation.set(0.2, 0.6 + t * 0.05, -Math.PI / 2 + 0.3);
      o.userData.licht.material.opacity = (Math.sin(t * 6) > 0) ? 1 : 0.15;
      place(c, [1.2, 1.2, 9.5], [-1.2, lerp(-0.6, 0.6, k), -20]);
      return { bloom: 0.7 };
    },
  };
}

// ============ 5: Strecke Erde - Mond - Orion ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-6, 5, 10], sun: 3.0 });
  weltraum(scene);
  const e = earth(1.6); e.position.set(0, -9, 0); e.rotation.set(0.3, 0, 0.3); scene.add(e);
  const m = moon(0.55); m.position.set(0.6, 6.5, 0); scene.add(m);
  const o = orion(); o.scale.setScalar(0.12); o.position.set(0.7, 7.6, 0.3); scene.add(o);
  const pts = []; for (let i = 0; i <= 60; i++) pts.push(V(lerp(0, 0.7, i / 60), lerp(-7.3, 7.45, i / 60), lerp(0, 0.3, i / 60)));
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const linie = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: 0xffd34a, dashSize: 0.25, gapSize: 0.15 })); linie.computeLineDistances(); scene.add(linie);
  const ende = glowSprite(0xffd34a, 0.8); scene.add(ende);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const k = easeInOut(range(t, 0.1, 2.4));
      geo.setDrawRange(0, Math.max(2, Math.floor(61 * k)));
      ende.position.copy(pts[Math.min(60, Math.floor(60 * k))]);
      o.userData.licht.material.opacity = (Math.sin(t * 6) > 0) ? 1 : 0.15;
      place(c, [lerp(2.5, 3.5, k), lerp(-1, 0, k), lerp(21, 24, k)], [0.3, lerp(-0.5, -0.2, k), 0]);
      return { bloom: 0.7 };
    },
  };
}

// ============ 6: kleine Erde, Kamera faehrt hin (Loop) ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-6, 5, 10], sun: 3.0 });
  weltraum(scene);
  const e = earth(4); e.position.set(-6, -7, -42); e.rotation.set(0.2, 0, 0.3); scene.add(e);
  const o = orion(); scene.add(o);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      o.position.set(1.3, -0.6, 2); o.rotation.set(0.1, 0.4 + t * 0.06, -Math.PI / 2 - 0.15);
      o.userData.licht.material.opacity = (Math.sin(t * 6) > 0) ? 1 : 0.15;
      const k = easeIn(range(t, 0.2, 2.96));
      place(c, [lerp(3.5, -2, k), lerp(0.8, -4, k), lerp(9, -28, k)], [lerp(-1, -6, k), lerp(-1.2, -6.4, k), lerp(-20, -42, k)]);
      return { bloom: 0.6 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 6.4, build: shot1 },
  { start: 6.4, end: 10.86, build: shot2 },
  { start: 10.86, end: 16.48, build: shot3 },
  { start: 16.48, end: 19.55, build: shot4 },
  { start: 19.55, end: 23.34, build: shot5 },
  { start: 23.34, end: DURATION + 1, build: shot6 },
];
