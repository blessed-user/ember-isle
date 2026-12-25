import * as THREE from 'three';

/* ------------------------------------------------------------------ *
 *  EMBER ISLE — the Rover (faces +Z, wheels on the ground at y=0)
 * ------------------------------------------------------------------ */

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.08, flatShading: true, ...o });

const BODY = std(0xc8552b, { roughness: 0.62, metalness: 0.18 });
const BODY_D = std(0x9c3f1e, { roughness: 0.66, metalness: 0.18 });
const FRAME = std(0x2c2b2a, { roughness: 0.7, metalness: 0.3 });
const CREAM = std(0xf0e2c4, { roughness: 0.7 });
const GLASS = std(0x24343f, { roughness: 0.25, metalness: 0.4 });
const TIRE = std(0x1d1e20, { roughness: 0.95, metalness: 0.0 });
const HUB = std(0xd9c9a6, { roughness: 0.55, metalness: 0.25 });
const OLIVE = std(0x7c7a52, { roughness: 0.9 });
const HEAD = std(0xffe9b0, { emissive: 0xffd27a, emissiveIntensity: 2.2 });
const TAIL = std(0xff3b22, { emissive: 0xff3b22, emissiveIntensity: 1.4 });
const FLAG = std(0xffb24a, { roughness: 0.85, side: THREE.DoubleSide });

function part(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

export function createRover(scene) {
  const root = new THREE.Group();
  root.name = 'rover';
  root.rotation.order = 'YXZ';
  scene.add(root);

  const body = new THREE.Group();
  root.add(body);

  // frame + chassis
  part(body, new THREE.BoxGeometry(1.72, 0.26, 3.72), FRAME, 0, 0.66, 0);
  part(body, new THREE.BoxGeometry(1.9, 0.5, 3.42), BODY, 0, 0.98, -0.04);
  part(body, new THREE.BoxGeometry(1.94, 0.14, 3.44), BODY_D, 0, 0.78, -0.04);
  // hood
  part(body, new THREE.BoxGeometry(1.74, 0.2, 1.18), BODY, 0, 1.27, 1.1, 0.045, 0, 0);
  part(body, new THREE.BoxGeometry(1.5, 0.06, 0.5), BODY_D, 0, 1.39, 1.28, 0.045, 0, 0);
  // grille + bull bar
  part(body, new THREE.BoxGeometry(1.05, 0.3, 0.1), FRAME, 0, 0.99, 1.72);
  for (let i = 0; i < 4; i++) part(body, new THREE.BoxGeometry(0.95, 0.035, 0.12), HUB, 0, 0.89 + i * 0.068, 1.73);
  part(body, new THREE.BoxGeometry(1.8, 0.14, 0.14), FRAME, 0, 0.74, 1.86);
  part(body, new THREE.BoxGeometry(0.12, 0.56, 0.12), FRAME, -0.6, 0.98, 1.84);
  part(body, new THREE.BoxGeometry(0.12, 0.56, 0.12), FRAME, 0.6, 0.98, 1.84);

  // cabin
  part(body, new THREE.BoxGeometry(1.64, 0.74, 1.56), BODY, 0, 1.62, -0.36);
  part(body, new THREE.BoxGeometry(1.74, 0.12, 1.66), CREAM, 0, 2.04, -0.36);
  // windows
  part(body, new THREE.BoxGeometry(1.46, 0.5, 0.08), GLASS, 0, 1.72, 0.43, -0.24, 0, 0);
  part(body, new THREE.BoxGeometry(0.06, 0.44, 1.18), GLASS, -0.835, 1.72, -0.42);
  part(body, new THREE.BoxGeometry(0.06, 0.44, 1.18), GLASS, 0.835, 1.72, -0.42);
  part(body, new THREE.BoxGeometry(1.38, 0.42, 0.07), GLASS, 0, 1.72, -1.155);
  // mirrors
  part(body, new THREE.BoxGeometry(0.2, 0.14, 0.08), FRAME, -0.98, 1.62, 0.36);
  part(body, new THREE.BoxGeometry(0.2, 0.14, 0.08), FRAME, 0.98, 1.62, 0.36);

  // lights
  part(body, new THREE.BoxGeometry(0.36, 0.24, 0.09), HEAD, -0.58, 1.2, 1.71);
  part(body, new THREE.BoxGeometry(0.36, 0.24, 0.09), HEAD, 0.58, 1.2, 1.71);
  part(body, new THREE.BoxGeometry(0.26, 0.16, 0.08), TAIL, -0.66, 1.1, -1.77);
  part(body, new THREE.BoxGeometry(0.26, 0.16, 0.08), TAIL, 0.66, 1.1, -1.77);

  // fenders
  for (const sx of [-1, 1]) {
    for (const sz of [1.14, -1.12]) {
      part(body, new THREE.BoxGeometry(0.34, 0.13, 1.24), FRAME, sx * 0.98, 1.04, sz);
      part(body, new THREE.BoxGeometry(0.36, 0.3, 0.16), FRAME, sx * 1.0, 0.92, sz + (sz > 0 ? 0.62 : -0.62));
    }
  }

  // roof rack + cargo
  part(body, new THREE.BoxGeometry(1.36, 0.08, 1.24), FRAME, 0, 2.13, -0.42);
  for (const sx of [-0.62, 0.62]) part(body, new THREE.BoxGeometry(0.07, 0.14, 1.24), FRAME, sx, 2.17, -0.42);
  part(body, new THREE.BoxGeometry(0.86, 0.32, 0.78), OLIVE, -0.22, 2.33, -0.5);
  part(body, new THREE.BoxGeometry(0.3, 0.4, 0.4), std(0x9a6b3f), 0.42, 2.37, -0.22);
  part(body, new THREE.CylinderGeometry(0.11, 0.11, 0.7, 6), std(0xc9a35f), 0.42, 2.37, -0.82, 0, 0, Math.PI / 2);

  // spare wheel on the tailgate + antenna + pennant
  const spare = part(body, new THREE.CylinderGeometry(0.42, 0.42, 0.22, 10), TIRE, 0, 1.5, -1.86, Math.PI / 2, 0, 0);
  part(body, new THREE.CylinderGeometry(0.2, 0.2, 0.24, 6), HUB, 0, 1.5, -1.87, Math.PI / 2, 0, 0);
  void spare;
  part(body, new THREE.CylinderGeometry(0.03, 0.04, 1.5, 5), FRAME, 0.86, 2.5, -1.1);
  part(body, new THREE.BoxGeometry(0.44, 0.26, 0.03), FLAG, 0.86 + 0.24, 3.08, -1.1);
  part(body, new THREE.BoxGeometry(0.3, 0.05, 0.05), FRAME, 0.86, 2.1, -1.1, 0, 0, 0.5);

  // wheels: pivot (steer) -> spinner (roll) -> tire + hub
  const R = 0.48;
  const wheels = {};
  const tireGeo = new THREE.CylinderGeometry(R, R, 0.4, 10);
  const hubGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.42, 6);
  const lugGeo = new THREE.BoxGeometry(0.44, 0.1, 0.14);
  function makeWheel(name, x, z) {
    const pivot = new THREE.Group();
    pivot.position.set(x, R, z);
    root.add(pivot);
    const spinner = new THREE.Group();
    pivot.add(spinner);
    const tire = new THREE.Mesh(tireGeo, TIRE);
    tire.rotation.z = Math.PI / 2;
    spinner.add(tire);
    const hub = new THREE.Mesh(hubGeo, HUB);
    hub.rotation.z = Math.PI / 2;
    spinner.add(hub);
    for (let i = 0; i < 3; i++) {
      const lug = new THREE.Mesh(lugGeo, TIRE);
      lug.rotation.x = (i / 3) * Math.PI;
      if (Math.abs(x) > 0.5) lug.position.x = Math.sign(x) * 0.19;
      spinner.add(lug);
    }
    wheels[name] = { pivot, spinner };
  }
  makeWheel('fl', -1.0, 1.14);
  makeWheel('fr', 1.0, 1.14);
  makeWheel('rl', -1.0, -1.12);
  makeWheel('rr', 1.0, -1.12);

  let spin = 0;

  function update(dt, state) {
    const speed = state.speed || 0;
    const steer = state.steer || 0;
    spin += (speed * dt) / R;
    wheels.fl.spinner.rotation.x = spin;
    wheels.fr.spinner.rotation.x = spin;
    wheels.rl.spinner.rotation.x = spin;
    wheels.rr.spinner.rotation.x = spin;
    wheels.fl.pivot.rotation.y = steer * 0.42;
    wheels.fr.pivot.rotation.y = steer * 0.42;
    // a touch of body lean into the turn / squat under throttle
    const targetRoll = -steer * Math.min(1, Math.abs(speed) / 14) * 0.045;
    body.rotation.z += (targetRoll - body.rotation.z) * Math.min(1, dt * 6);
  }

  function setPose(x, y, z, heading, pitch, roll) {
    root.position.set(x, y, z);
    root.rotation.set(pitch, heading, roll);
  }

  return { group: root, wheels, update, setPose };
}
