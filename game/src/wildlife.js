import * as THREE from 'three';
import { islandHeight } from './terrain.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.0, flatShading: true, ...o });

function part(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

export function createWildlife(scene) {
  const group = new THREE.Group();
  group.name = 'wildlife';
  scene.add(group);

  /* ------------------------------ gulls ---------------------------- */

  const GULL_CENTRES = [[0, 0], [30, 40], [-30, 30], [20, -30], [-35, -15], [50, 5], [-10, 60], [10, 20], [45, -25], [26, -40]];
  const BODY_MAT = std(0xf4f1ea);
  const WING_MAT = std(0xe9e4d8);
  const bodyGeo = new THREE.ConeGeometry(0.12, 0.7, 5);
  const wingGeo = new THREE.BoxGeometry(0.95, 0.04, 0.28);

  const gulls = GULL_CENTRES.map(([cx, cz], i) => {
    const g = new THREE.Group();
    const body = part(g, bodyGeo, BODY_MAT, 0, 0, 0, 0, 0, -Math.PI / 2);
    void body;
    const wingL = new THREE.Group();
    const wingR = new THREE.Group();
    part(wingL, wingGeo, WING_MAT, 0, 0, 0.45);
    part(wingR, wingGeo, WING_MAT, 0, 0, -0.45);
    g.add(wingL, wingR);
    group.add(g);
    const r = 14 + (i % 4) * 5;
    const speed = 0.16 + (i % 3) * 0.05;
    return { g, wingL, wingR, cx, cz, r, speed, phase: i * 1.9, height: 16 + (i % 5) * 2.4 };
  });

  /* --------------------------- isle goats -------------------------- */

  const GOAT_HOMES = [[-23, 30], [-33, 29], [-12, 45], [-32, 22], [16, 46], [32, 32]];
  const GOAT_BODY = std(0xe9e1d2);
  const GOAT_HEAD = std(0xd8cdb8);
  const GOAT_HORN = std(0x6b5a44);
  const GOAT_LEG = std(0x5a4a3a);
  const goatBodyGeo = new THREE.BoxGeometry(0.95, 0.52, 0.46);
  const goatHeadGeo = new THREE.BoxGeometry(0.34, 0.32, 0.4);
  const goatHornGeo = new THREE.ConeGeometry(0.07, 0.28, 5);
  const goatLegGeo = new THREE.BoxGeometry(0.12, 0.46, 0.12);
  const goatTailGeo = new THREE.ConeGeometry(0.09, 0.26, 5);

  const goats = GOAT_HOMES.map(([hx, hz], i) => {
    const g = new THREE.Group();
    part(g, goatBodyGeo, GOAT_BODY, 0, 0, 0);
    part(g, goatHeadGeo, GOAT_HEAD, 0.55, 0.28, 0);
    part(g, goatHornGeo, GOAT_HORN, 0.58, 0.55, 0.12, 0, 0, -0.25);
    part(g, goatHornGeo, GOAT_HORN, 0.58, 0.55, -0.12, 0, 0, -0.25);
    for (const lx of [-0.3, 0.3]) {
      for (const lz of [-0.15, 0.15]) {
        part(g, goatLegGeo, GOAT_LEG, lx, -0.45, lz);
      }
    }
    part(g, goatTailGeo, GOAT_BODY, -0.52, 0.18, 0, 0, 0, 0.7);
    group.add(g);
    return { g, hx, hz, i };
  });

  function update(t) {
    for (const b of gulls) {
      const a = t * b.speed + b.phase;
      const y = b.height + Math.sin(t * 1.3 + b.phase) * 0.8;
      b.g.position.set(b.cx + Math.cos(a) * b.r, y, b.cz + Math.sin(a) * b.r);
      b.g.rotation.y = -a;
      b.wingL.rotation.x = 0.25 + 0.4 * Math.sin(t * 6 + b.phase);
      b.wingR.rotation.x = -(0.25 + 0.4 * Math.sin(t * 6 + b.phase));
    }
    for (const gt of goats) {
      const { hx, hz, i, g } = gt;
      const x = hx + Math.cos(t * 0.14 + i * 1.3) * 2.4;
      const z = hz + Math.sin(t * 0.11 + i * 1.7) * 2.4;
      const y = islandHeight(x, z) + 0.62 + Math.abs(Math.sin(t * 3 + i)) * 0.04;
      g.position.set(x, y, z);
      const dx = -Math.sin(t * 0.14 + i * 1.3) * 2.4 * 0.14;
      const dz = Math.cos(t * 0.11 + i * 1.7) * 2.4 * 0.11;
      g.rotation.y = Math.atan2(dx, dz);
    }
  }

  return { group, update };
}
