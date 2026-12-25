import * as THREE from 'three';

/* ------------------------------------------------------------------ *
 *  EMBER ISLE — low-poly explorer (hat + backpack), faces +Z
 * ------------------------------------------------------------------ */

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.0, flatShading: true, ...o });

const SKIN = std(0xe9b58c);
const JACKET = std(0xd0552c);
const JACKET_D = std(0xa8401f);
const PANTS = std(0x3a4160);
const BOOTS = std(0x4a3323);
const HAT = std(0x6d4b2e);
const HAT_BAND = std(0xffb24a);
const PACK = std(0x6a5136);
const PACK_L = std(0x7d6141);
const ROLL = std(0xc9a35f);
const CREAM = std(0xf0dcb4);
const DARK = std(0x2a2622);

function part(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

export function createPlayer(scene) {
  const root = new THREE.Group();
  root.name = 'explorer';
  scene.add(root);

  const rig = new THREE.Group();
  root.add(rig);

  // ---- legs (pivot at the hip) ----
  const legL = new THREE.Group();
  legL.position.set(-0.17, 0.8, 0);
  rig.add(legL);
  part(legL, new THREE.BoxGeometry(0.22, 0.76, 0.26), PANTS, 0, -0.38, 0);
  part(legL, new THREE.BoxGeometry(0.25, 0.17, 0.36), BOOTS, 0, -0.79, 0.05);

  const legR = new THREE.Group();
  legR.position.set(0.17, 0.8, 0);
  rig.add(legR);
  part(legR, new THREE.BoxGeometry(0.22, 0.76, 0.26), PANTS, 0, -0.38, 0);
  part(legR, new THREE.BoxGeometry(0.25, 0.17, 0.36), BOOTS, 0, -0.79, 0.05);

  // ---- torso ----
  part(rig, new THREE.BoxGeometry(0.66, 0.72, 0.36), JACKET, 0, 1.16, 0);
  part(rig, new THREE.BoxGeometry(0.68, 0.11, 0.38), DARK, 0, 0.83, 0);
  part(rig, new THREE.BoxGeometry(0.54, 0.2, 0.4), JACKET_D, 0, 1.36, 0.02);
  part(rig, new THREE.BoxGeometry(0.74, 0.13, 0.42), CREAM, 0, 1.5, 0);
  part(rig, new THREE.BoxGeometry(0.12, 0.52, 0.06), CREAM, 0, 1.24, 0.2);

  // ---- arms (pivot at the shoulder) ----
  const armL = new THREE.Group();
  armL.position.set(-0.44, 1.44, 0);
  armL.rotation.z = -0.09;
  rig.add(armL);
  part(armL, new THREE.BoxGeometry(0.19, 0.46, 0.21), JACKET, 0, -0.22, 0);
  part(armL, new THREE.BoxGeometry(0.16, 0.3, 0.18), JACKET_D, 0, -0.56, 0);
  part(armL, new THREE.BoxGeometry(0.16, 0.18, 0.17), SKIN, 0, -0.76, 0);

  const armR = new THREE.Group();
  armR.position.set(0.44, 1.44, 0);
  armR.rotation.z = 0.09;
  rig.add(armR);
  part(armR, new THREE.BoxGeometry(0.19, 0.46, 0.21), JACKET, 0, -0.22, 0);
  part(armR, new THREE.BoxGeometry(0.16, 0.3, 0.18), JACKET_D, 0, -0.56, 0);
  part(armR, new THREE.BoxGeometry(0.16, 0.18, 0.17), SKIN, 0, -0.76, 0);

  // ---- head ----
  part(rig, new THREE.CylinderGeometry(0.1, 0.11, 0.14, 6), SKIN, 0, 1.6, 0);
  const head = part(rig, new THREE.SphereGeometry(0.235, 8, 6), SKIN, 0, 1.82, 0);
  head.scale.set(1, 1.02, 0.98);
  part(rig, new THREE.BoxGeometry(0.055, 0.07, 0.05), DARK, -0.09, 1.85, 0.215);
  part(rig, new THREE.BoxGeometry(0.055, 0.07, 0.05), DARK, 0.09, 1.85, 0.215);
  part(rig, new THREE.BoxGeometry(0.065, 0.1, 0.08), std(0xd99c74), 0, 1.78, 0.26);
  part(rig, new THREE.BoxGeometry(0.4, 0.26, 0.18), std(0x4a3524), 0, 1.8, -0.11);

  // ---- wide-brim hat ----
  const hat = new THREE.Group();
  hat.position.set(0, 1.955, -0.015);
  hat.rotation.x = -0.06;
  rig.add(hat);
  part(hat, new THREE.CylinderGeometry(0.46, 0.48, 0.06, 11), HAT, 0, 0, 0);
  part(hat, new THREE.CylinderGeometry(0.2, 0.275, 0.3, 11), HAT, 0, 0.17, 0);
  part(hat, new THREE.CylinderGeometry(0.278, 0.283, 0.075, 11), HAT_BAND, 0, 0.085, 0);
  part(hat, new THREE.CylinderGeometry(0.2, 0.205, 0.04, 11), HAT, 0, 0.335, 0);

  // ---- backpack + bedroll ----
  const pack = new THREE.Group();
  pack.position.set(0, 1.16, -0.31);
  rig.add(pack);
  part(pack, new THREE.BoxGeometry(0.46, 0.58, 0.26), PACK, 0, 0, 0);
  part(pack, new THREE.BoxGeometry(0.48, 0.2, 0.29), PACK_L, 0, 0.22, 0);
  part(pack, new THREE.BoxGeometry(0.12, 0.26, 0.16), PACK_L, -0.29, -0.06, 0);
  part(pack, new THREE.BoxGeometry(0.12, 0.26, 0.16), PACK_L, 0.29, -0.06, 0);
  const roll = part(pack, new THREE.CylinderGeometry(0.135, 0.135, 0.6, 7), ROLL, 0, 0.4, 0.02);
  roll.rotation.z = Math.PI / 2;
  part(pack, new THREE.BoxGeometry(0.07, 0.6, 0.04), DARK, -0.15, 0.02, -0.15);
  part(pack, new THREE.BoxGeometry(0.07, 0.6, 0.04), DARK, 0.15, 0.02, -0.15);

  let phase = 0;
  let moveAmt = 0;

  function update(dt, state) {
    const speed = state.speed || 0;
    const moving = state.moving ? 1 : 0;
    moveAmt += (moving - moveAmt) * Math.min(1, dt * 11);
    phase += speed * dt * (state.running ? 1.75 : 2.05);

    const amp = (state.running ? 0.98 : 0.72) * moveAmt;
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    const t = state.t || 0;

    legL.rotation.x = s * amp;
    legR.rotation.x = -s * amp;
    armL.rotation.x = -s * amp * 0.85;
    armR.rotation.x = s * amp * 0.85;
    armL.rotation.z = -0.09 - 0.06 * amp;
    armR.rotation.z = 0.09 + 0.06 * amp;

    rig.position.y = Math.abs(c) * 0.075 * moveAmt + Math.sin(t * 1.9) * 0.012 * (1 - moveAmt);
    rig.rotation.x = (state.running ? 0.13 : 0.045) * moveAmt + Math.sin(t * 1.6) * 0.012 * (1 - moveAmt);
    rig.rotation.z = s * 0.04 * moveAmt;
    head.rotation.x = -0.04 * moveAmt;
    pack.rotation.x = Math.sin(phase * 2) * 0.035 * moveAmt + Math.sin(t * 1.4) * 0.01;
    hat.position.y = 1.955 + Math.sin(phase * 2 + 0.6) * 0.012 * moveAmt;
  }

  return {
    group: root,
    update,
    setVisible(v) { root.visible = v; },
    setPosition(x, y, z) { root.position.set(x, y, z); },
    setYaw(yaw) { root.rotation.y = yaw; },
  };
}
