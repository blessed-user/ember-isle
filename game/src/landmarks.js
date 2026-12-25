import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.min.js';
import { islandHeight, landRadius } from './terrain.js';
import { TEX } from './textures.js';

export const modelReady = { done: false };

/* ------------------------------------------------------------------ *
 *  EMBER ISLE ??? the five landmarks
 * ------------------------------------------------------------------ */

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.0, flatShading: true, ...o });

const STONE = std(0xa19c8e);
const STONE_DARK = std(0x7c776b);
const STONE_SEA = std(0x939a8c);
const STONE_SEA_D = std(0x7d887f);
const IRON = std(0x3a3c40, { metalness: 0.55, roughness: 0.55 });
const WHITE = std(0xf3ecdd, { roughness: 0.85 });
const RED = std(0xc8472f, { roughness: 0.8 });
const WOOD = std(0x9a6b3f, { roughness: 0.95 });
const WOOD_DARK = std(0x6f4a2c, { roughness: 0.95 });
const BRONZE = std(0xffffff, { map: TEX.brass, metalness: 0.45, roughness: 0.5 });
const RUNE_TEX = std(0xffffff, { map: TEX.rune, emissive: 0x0e3a48, emissiveIntensity: 0.45 });

// textured variants for the stone-built parts and the dock planks
TEX.wood.repeat.set(2, 1);
const STONE_TEX = std(0xffffff, { map: TEX.stone });
const STONE_DARK_TEX = std(0xd8d4c8, { map: TEX.stone });
const STONE_SEA_TEX = std(0xe6ece0, { map: TEX.stone });
const STONE_SEA_DARK_TEX = std(0xc8d2c8, { map: TEX.stone });
const WOOD_TEX = std(0xffffff, { map: TEX.wood, roughness: 0.95 });

function add(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function strut(parent, a, b, thick, material) {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const len = va.distanceTo(vb);
  const m = new THREE.Mesh(new THREE.BoxGeometry(thick, len, thick), material);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  parent.add(m);
  return m;
}

/* --------------------------- lighthouse --------------------------- */

function buildLighthouse(scene, x, z) {
  const y0 = islandHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y0, z);
  g.rotation.y = 0.3;
  scene.add(g);

  add(g, new THREE.CylinderGeometry(3.7, 4.3, 1.5, 8), STONE_DARK_TEX, 0, 0.75, 0);
  add(g, new THREE.CylinderGeometry(4.3, 4.9, 0.5, 8), STONE_TEX, 0, 0.1, 0);

  const N = 5, SEG_H = 2.7, R_BOT = 2.55, R_TOP = 1.78;
  for (let i = 0; i < N; i++) {
    const r0 = R_BOT + ((R_TOP - R_BOT) * i) / N;
    const r1 = R_BOT + ((R_TOP - R_BOT) * (i + 1)) / N;
    add(g, new THREE.CylinderGeometry(r1, r0, SEG_H, 10), i % 2 === 0 ? WHITE : RED, 0, 1.5 + SEG_H * i + SEG_H / 2, 0);
  }
  const towerTop = 1.5 + N * SEG_H; // 15.0

  // door + windows
  add(g, new THREE.BoxGeometry(1.1, 1.9, 0.4), WOOD_DARK, 0, 2.5, 2.42);
  add(g, new THREE.BoxGeometry(0.62, 0.9, 0.3), std(0x2c3138), 0, 6.2, 2.12, -0.07);
  add(g, new THREE.BoxGeometry(0.62, 0.9, 0.3), std(0x2c3138), 0, 9.1, 2.0, -0.07);
  add(g, new THREE.BoxGeometry(0.62, 0.9, 0.3), std(0x2c3138), 0, 12.1, 1.86, -0.07);

  // gallery
  add(g, new THREE.CylinderGeometry(2.75, 2.25, 0.42, 10), IRON, 0, towerTop + 0.2, 0);
  const rail = add(g, new THREE.TorusGeometry(2.62, 0.07, 5, 18), IRON, 0, towerTop + 1.0, 0);
  rail.rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    add(g, new THREE.BoxGeometry(0.1, 0.9, 0.1), IRON, Math.cos(a) * 2.62, towerTop + 0.62, Math.sin(a) * 2.62);
  }

  // lamp room
  const lampY = towerTop + 1.45;
  const lampMat = std(0xfff0c2, { emissive: 0xffbe5c, emissiveIntensity: 1.5, roughness: 0.3 });
  add(g, new THREE.CylinderGeometry(1.32, 1.38, 1.9, 8), lampMat, 0, lampY, 0);
  add(g, new THREE.SphereGeometry(0.62, 8, 6), std(0xffe6a8, { emissive: 0xffd27a, emissiveIntensity: 2.6 }), 0, lampY, 0);
  add(g, new THREE.ConeGeometry(1.95, 1.85, 8), RED, 0, lampY + 1.9, 0);
  add(g, new THREE.CylinderGeometry(0.05, 0.07, 1.1, 5), IRON, 0, lampY + 3.3, 0);
  add(g, new THREE.SphereGeometry(0.16, 6, 5), IRON, 0, lampY + 3.9, 0);

  // rotating beam
  const pivot = new THREE.Group();
  pivot.position.set(0, lampY, 0);
  g.add(pivot);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x8fe9ff, transparent: true, opacity: 0.1, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const beamGeo = new THREE.ConeGeometry(2.5, 46, 14, 1, true);
  beamGeo.translate(0, -23, 0);
  const b1 = add(pivot, beamGeo, beamMat, 0, 0, 0, 0, 0, Math.PI / 2);
  const b2 = add(pivot, beamGeo, beamMat, 0, 0, 0, 0, Math.PI, Math.PI / 2);
  b1.renderOrder = 3; b2.renderOrder = 3;

  const light = new THREE.PointLight(0x9fe6ff, 90, 70, 1.6);
  light.position.set(0, lampY, 0);
  g.add(light);

  const gltfLoader = new GLTFLoader();
  gltfLoader.load('./assets/models/lighthouse.glb', (gltf) => {
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const scale = 22.5 / Math.max(0.001, size.y);
    model.scale.setScalar(scale);
    const box2 = new THREE.Box3().setFromObject(model);
    const c = box2.getCenter(new THREE.Vector3());
    model.position.x -= c.x;
    model.position.z -= c.z;
    model.position.y -= box2.min.y + 0.35;
    model.traverse((o) => {
      if (o.isMesh && o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if ('metalness' in m) m.metalness = Math.min(m.metalness ?? 0, 0.15);
          if ('roughness' in m) m.roughness = Math.max(m.roughness ?? 1, 0.8);
          if (m.map) m.map.anisotropy = 4;
          m.needsUpdate = true;
        }
      }
    });
    // hide the procedural tower (keep the rotating beam pivot + point light), then add the real model
    for (const ch of g.children) {
      if (ch !== pivot && ch !== light) ch.visible = false;
    }
    add(g, new THREE.CylinderGeometry(6.2, 7.0, 2.4, 10), STONE_TEX, 0, -0.95, 0);
    add(g, new THREE.CylinderGeometry(7.8, 8.4, 1.2, 10), STONE_DARK_TEX, 0, -1.35, 0);
    g.add(model);
    pivot.position.y = 19.4;
    light.position.y = 19.4;
    modelReady.done = true;
  }, undefined, () => { modelReady.done = true; });

  return {
    group: g,
    update(t) {
      pivot.rotation.y = t * 0.55;
      lampMat.emissiveIntensity = 1.4 + 0.15 * Math.sin(t * 2.1);
    },
  };
}

/* --------------------------- hollow bell -------------------------- */

function buildBell(scene, x, z) {
  const y0 = islandHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y0, z);
  g.rotation.y = 0.35;
  scene.add(g);

  add(g, new THREE.CylinderGeometry(5.3, 5.8, 0.6, 12), STONE_DARK_TEX, 0, 0.12, 0);
  add(g, new THREE.CylinderGeometry(4.2, 4.4, 0.3, 12), STONE_TEX, 0, 0.5, 0);

  for (const sx of [-1, 1]) {
    const tilt = sx > 0 ? -0.05 : 0.02;
    add(g, new THREE.BoxGeometry(2.0, 0.55, 2.1), STONE_TEX, sx * 2.75, 0.95, 0);
    add(g, new THREE.BoxGeometry(1.5, 5.5, 1.6), STONE_TEX, sx * 2.75, 3.85, 0, 0, 0, tilt);
    add(g, new THREE.BoxGeometry(1.95, 0.5, 2.05), STONE_DARK_TEX, sx * 2.75, 6.72, 0, 0, 0, tilt);
  }

  add(g, new THREE.BoxGeometry(7.8, 1.15, 1.85), STONE_TEX, 0, 7.5, 0, 0, 0, 0.012);
  add(g, new THREE.BoxGeometry(1.4, 1.5, 2.05), STONE_DARK_TEX, 0, 7.82, 0, 0, 0, 0.02);
  add(g, new THREE.BoxGeometry(2.6, 0.85, 1.8), STONE_TEX, -2.6, 8.38, 0, 0, 0, 0.14);
  add(g, new THREE.BoxGeometry(1.3, 0.8, 1.8), STONE_DARK_TEX, 2.9, 8.32, 0, 0, 0, -0.2);

  // a couple of mossy stones
  add(g, new THREE.BoxGeometry(1.1, 0.4, 0.9), std(0x6f8f4a), -4.2, 0.65, 1.6, 0, 0.4, 0);
  add(g, new THREE.BoxGeometry(0.9, 0.35, 0.8), std(0x6f8f4a), 4.1, 0.62, -1.4, 0, 0.2, 0);

  const pivot = new THREE.Group();
  pivot.position.set(0, 6.95, 0);
  g.add(pivot);
  add(pivot, new THREE.CylinderGeometry(0.07, 0.07, 1.0, 5), IRON, 0, -0.5, 0);
  add(pivot, new THREE.CylinderGeometry(0.4, 1.06, 1.3, 10), BRONZE, 0, -1.62, 0);
  add(pivot, new THREE.CylinderGeometry(1.1, 1.1, 0.16, 10), BRONZE, 0, -2.3, 0);
  add(pivot, new THREE.SphereGeometry(0.2, 6, 5), IRON, 0, -2.48, 0);
  add(pivot, new THREE.CylinderGeometry(0.16, 0.22, 0.4, 6), BRONZE, 0, -0.98, 0);

  return {
    group: g,
    update(t) {
      pivot.rotation.z = Math.sin(t * 1.15) * 0.075;
      pivot.rotation.x = Math.sin(t * 0.72 + 1.0) * 0.035;
    },
  };
}

/* ------------------------ telegraph tower ------------------------- */

function buildTelegraphTower(scene, x, z) {
  const y0 = islandHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y0, z);
  g.rotation.y = 0.4;
  scene.add(g);

  const RUST = std(0x8a543a, { metalness: 0.35, roughness: 0.7 });
  const RUST_L = std(0xa06a48, { metalness: 0.35, roughness: 0.7 });
  const ys = [0.15, 3.1, 6.1, 9.1, 12.1];
  const hw = [1.8, 1.55, 1.3, 1.02, 0.74];
  const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]];

  for (const [sx, sz] of corners) {
    add(g, new THREE.BoxGeometry(1.0, 0.5, 1.0), STONE_DARK_TEX, sx * hw[0], 0.2, sz * hw[0]);
    strut(g, [sx * hw[0], 0.3, sz * hw[0]], [sx * hw[4], 12.3, sz * hw[4]], 0.26, RUST);
  }
  for (let k = 0; k < ys.length; k++) {
    const y = ys[k] + (k === 0 ? 0.25 : 0);
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4];
      strut(g, [a[0] * hw[k], y, a[1] * hw[k]], [b[0] * hw[k], y, b[1] * hw[k]], 0.13, RUST);
      if (k < ys.length - 1) {
        strut(g, [a[0] * hw[k], ys[k], a[1] * hw[k]], [b[0] * hw[k + 1], ys[k + 1], b[1] * hw[k + 1]], 0.09, RUST_L);
        strut(g, [b[0] * hw[k], ys[k], b[1] * hw[k]], [a[0] * hw[k + 1], ys[k + 1], a[1] * hw[k + 1]], 0.09, RUST_L);
      }
    }
  }

  // top platform, hut and mast
  add(g, new THREE.BoxGeometry(2.5, 0.28, 2.5), WOOD_DARK, 0, 12.35, 0);
  for (const s of [-1, 1]) {
    strut(g, [-1.15, 13.0, s * 1.15], [1.15, 13.0, s * 1.15], 0.08, RUST);
    strut(g, [s * 1.15, 13.0, -1.15], [s * 1.15, 13.0, 1.15], 0.08, RUST);
  }
  add(g, new THREE.BoxGeometry(1.9, 1.6, 1.9), WOOD, 0, 13.3, 0);
  add(g, new THREE.BoxGeometry(0.7, 0.9, 0.2), std(0x27303a), 0, 13.25, 0.98);
  add(g, new THREE.ConeGeometry(1.85, 1.15, 4), std(0x7a3f2c), 0, 14.68, 0, 0, Math.PI / 4);
  add(g, new THREE.CylinderGeometry(0.07, 0.1, 4.4, 5), IRON, 0, 16.5, 0);
  strut(g, [-0.8, 15.6, 0], [0.8, 15.6, 0], 0.07, IRON);
  strut(g, [0, 15.6, -0.8], [0, 15.6, 0.8], 0.07, IRON);

  const lampMat = std(0xff3c22, { emissive: 0xff3c22, emissiveIntensity: 1.6 });
  add(g, new THREE.SphereGeometry(0.26, 6, 5), lampMat, 0, 18.85, 0);

  return {
    group: g,
    update(t) {
      lampMat.emissiveIntensity = 0.5 + 0.9 * (0.5 + 0.5 * Math.sin(t * 3.2));
    },
  };
}

/* --------------------------- sunken gate -------------------------- */

function buildSunkenGate(scene) {
  const g = new THREE.Group();
  scene.add(g);

  const cols = [
    { x: 84.5, z: 3.0, top: 9.7, r: 0.92, mat: STONE_SEA_TEX },
    { x: 84.5, z: 10.0, top: 9.7, r: 0.92, mat: STONE_TEX },
    { x: 88.3, z: 0.2, top: 6.4, r: 0.8, mat: STONE_SEA_DARK_TEX },
    { x: 88.3, z: 12.9, top: 4.8, r: 0.8, mat: STONE_SEA_TEX },
    { x: 81.4, z: 1.3, top: 5.5, r: 0.74, mat: STONE_SEA_DARK_TEX },
    { x: 81.4, z: 11.9, top: 3.3, r: 0.74, mat: STONE_SEA_TEX },
  ];
  const bottom = -2.4;
  for (const c of cols) {
    const h = c.top - bottom;
    add(g, new THREE.CylinderGeometry(c.r, c.r * 1.12, h, 9), c.mat, c.x, bottom + h / 2, c.z);
    add(g, new THREE.BoxGeometry(c.r * 2.7, 0.42, c.r * 2.7), STONE_DARK_TEX, c.x, c.top - 0.2, c.z);
    add(g, new THREE.BoxGeometry(c.r * 2.9, 0.5, c.r * 2.9), STONE_DARK_TEX, c.x, 0.5, c.z);
  }
  // lintel across the tall pair + a cracked slab on the next column
  add(g, new THREE.BoxGeometry(1.8, 0.85, 10.2), RUNE_TEX, 84.5, 10.28, 6.5, 0.025, 0, 0.02);
  add(g, new THREE.BoxGeometry(1.65, 0.75, 2.4), RUNE_TEX, 88.3, 6.78, 1.0, 0, 0.18, 0.05);
  // fallen drum half-sunk at the waterline
  const drum = add(g, new THREE.CylinderGeometry(0.8, 0.8, 3.4, 9), STONE_SEA_TEX, 88.6, 0.28, 10.4, 0, 0.55, Math.PI / 2);

  // faint rune ring in the shallows between the columns (it was a gate)
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x8ff0e2, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const ring = add(g, new THREE.TorusGeometry(2.5, 0.1, 5, 28), ringMat, 85.7, 0.16, 6.5, Math.PI / 2, 0, 0);
  ring.renderOrder = 2;
  add(g, new THREE.TorusGeometry(1.35, 0.07, 5, 22), ringMat, 85.7, 0.17, 6.5, Math.PI / 2, 0, 0).renderOrder = 2;

  return {
    group: g,
    update(t) {
      ringMat.opacity = 0.26 + 0.12 * Math.sin(t * 1.8);
      drum.rotation.y = 0.55;
    },
  };
}

/* ---------------------------- ember dock -------------------------- */

function buildDock(scene, x, z) {
  const g = new THREE.Group();
  scene.add(g);
  const DECK = 2.35;
  const z0 = 70.0, z1 = 104.0;
  const len = z1 - z0;
  const zc = (z0 + z1) / 2;

  // deck planks
  add(g, new THREE.BoxGeometry(5.3, 0.32, len), WOOD_TEX, x, DECK - 0.16, zc);
  add(g, new THREE.BoxGeometry(5.4, 0.1, 0.5), WOOD_DARK, x, DECK + 0.02, z0 + 0.2);
  // plank seams (thin darker strips across the deck)
  for (let i = 0; i < 16; i++) {
    add(g, new THREE.BoxGeometry(5.3, 0.03, 0.12), WOOD_DARK, x, DECK + 0.012, z0 + 1.2 + i * 2.1);
  }

  // end platform
  add(g, new THREE.BoxGeometry(7.6, 0.36, 5.6), WOOD_TEX, x, DECK - 0.16, z1 + 2.6);
  add(g, new THREE.BoxGeometry(7.7, 0.12, 0.5), WOOD_DARK, x, DECK + 0.02, z1 + 5.3);

  // piles
  const postGeo = new THREE.CylinderGeometry(0.24, 0.3, 5.4, 6);
  for (const sx of [-2.5, 2.5]) {
    for (let zz = z0 + 2; zz <= z1; zz += 5) {
      add(g, postGeo, WOOD_DARK, x + sx, 0.15, zz);
    }
    add(g, postGeo, WOOD_DARK, x + sx * 1.5, 0.1, z1 + 5.2);
  }

  // rails
  for (const sx of [-2.55, 2.55]) {
    add(g, new THREE.BoxGeometry(0.16, 0.16, len - 2), WOOD_DARK, x + sx, DECK + 1.02, zc + 0.6);
    add(g, new THREE.BoxGeometry(0.12, 0.12, len - 2), WOOD_DARK, x + sx, DECK + 0.56, zc + 0.6);
    for (let zz = z0 + 1; zz <= z1; zz += 5) {
      add(g, new THREE.CylinderGeometry(0.09, 0.09, 1.15, 5), WOOD_DARK, x + sx, DECK + 0.5, zz);
    }
  }
  // end rails (leave a gap in the middle behind the lantern)
  for (const sx of [-1, 1]) {
    add(g, new THREE.BoxGeometry(3.2, 0.16, 0.16), WOOD_DARK, x + sx * 2.2, DECK + 1.02, z1 + 5.35);
    add(g, new THREE.CylinderGeometry(0.09, 0.09, 1.15, 5), WOOD_DARK, x + sx * 3.8, DECK + 0.5, z1 + 5.35);
  }

  // ramp from the beach up to the deck
  const landZ = 65.6;
  const landH = islandHeight(x, landZ);
  const dz = z0 - landZ, dy = DECK - landH;
  add(g, new THREE.BoxGeometry(3.4, 0.24, Math.hypot(dz, dy) + 0.3), WOOD_TEX,
    x, (landH + DECK) / 2 + 0.06, (landZ + z0) / 2, Math.atan2(-dy, dz), 0, 0);

  // crates & barrels beside the ramp
  add(g, new THREE.BoxGeometry(1.15, 1.15, 1.15), std(0xb08a56), x - 4.0, islandHeight(x - 4.0, 63.2) + 0.56, 63.2, 0, 0.3, 0);
  add(g, new THREE.BoxGeometry(0.8, 0.8, 0.8), std(0x8f6b40), x - 4.0, islandHeight(x - 4.0, 63.2) + 1.52, 63.2, 0, 0.6, 0);
  add(g, new THREE.CylinderGeometry(0.5, 0.52, 1.15, 8), std(0x7a5333), x - 5.3, islandHeight(x - 5.3, 63.9) + 0.58, 63.9);
  add(g, new THREE.CylinderGeometry(0.46, 0.5, 1.05, 8), std(0x8a6038), x - 6.3, islandHeight(x - 6.3, 64.7) + 0.53, 64.7);

  // lanterns
  const lanternMat = std(0xffb45a, { emissive: 0xffa63c, emissiveIntensity: 1.8, roughness: 0.5 });
  const lanterns = [[x - 2.7, landH, landZ + 0.4], [x + 2.7, landH, landZ + 0.4], [x, DECK, z1 + 5.1]];
  lanterns.forEach(([lx, ly, lz], i) => {
    if (i === 2) {
      add(g, new THREE.CylinderGeometry(0.1, 0.13, 2.4, 6), WOOD_DARK, lx, ly + 1.2, lz);
      add(g, new THREE.BoxGeometry(0.38, 0.46, 0.38), lanternMat, lx, ly + 2.58, lz);
      add(g, new THREE.ConeGeometry(0.34, 0.24, 4), IRON, lx, ly + 2.93, lz, 0, Math.PI / 4);
    } else {
      add(g, new THREE.CylinderGeometry(0.09, 0.12, 2.3, 6), WOOD_DARK, lx, ly + 1.15, lz);
      add(g, new THREE.BoxGeometry(0.34, 0.42, 0.34), lanternMat, lx, ly + 2.48, lz);
      add(g, new THREE.ConeGeometry(0.3, 0.22, 4), IRON, lx, ly + 2.8, lz, 0, Math.PI / 4);
    }
  });
  const light = new THREE.PointLight(0xffb060, 34, 22, 1.8);
  light.position.set(x - 2.7, landH + 2.7, landZ + 0.4);
  g.add(light);

  // a little rowboat moored beside the pier
  const boat = new THREE.Group();
  boat.position.set(x - 6.2, 0.2, 88);
  g.add(boat);
  add(boat, new THREE.BoxGeometry(1.8, 0.6, 4.2), std(0xb2562f), 0, 0.2, 0);
  add(boat, new THREE.BoxGeometry(1.35, 0.3, 3.6), std(0x5a3320), 0, 0.42, 0);
  add(boat, new THREE.BoxGeometry(1.3, 0.58, 1.3), std(0xb2562f), 0, 0.2, 2.35, 0, Math.PI / 4, 0);
  add(boat, new THREE.BoxGeometry(0.16, 0.5, 0.5), WOOD_DARK, -0.1, 0.55, 0.4, 0, 0.2, 1.1);
  add(boat, new THREE.BoxGeometry(0.16, 0.5, 0.5), WOOD_DARK, 0.1, 0.55, -1.0, 0, -0.15, 1.1);

  return {
    group: g,
    update(t) {
      boat.position.y = 0.2 + Math.sin(t * 1.25) * 0.07;
      boat.rotation.z = Math.sin(t * 0.85) * 0.04;
      boat.rotation.x = Math.sin(t * 0.65 + 1) * 0.025;
      light.intensity = 32 + 3 * Math.sin(t * 6.4);
    },
  };
}

/* --------------------------- traveler camp ------------------------ */

function buildCamp(scene, x, z) {
  const y0 = islandHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y0, z);
  scene.add(g);

  // tents
  add(g, new THREE.ConeGeometry(1.9, 2.3, 4), std(0xe9dcc0), -1.6, 1.30, 0.4, 0, Math.PI / 4, 0);
  const tent2 = add(g, new THREE.ConeGeometry(1.9, 2.3, 4), std(0xb8603a), 1.4, 1.13, -0.6, 0, 0.78, 0);
  tent2.scale.setScalar(0.85);
  add(g, new THREE.CylinderGeometry(2.05, 2.25, 0.3, 8), STONE_TEX, -1.6, 0.0, 0.4);
  add(g, new THREE.CylinderGeometry(1.8, 2.0, 0.3, 8), STONE_TEX, 1.4, 0.0, -0.6);
  // tent poles
  for (const [px, pz] of [[-1.6, 0.4], [1.4, -0.6]]) {
    add(g, new THREE.CylinderGeometry(0.05, 0.05, 2.5, 5), WOOD_DARK, px, 1.35, pz);
  }

  // campfire ring
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    add(g, new THREE.DodecahedronGeometry(0.26, 0), std(0x8a8578), Math.cos(a) * 0.72, 0.16, Math.sin(a) * 0.72);
  }
  // crossed logs
  add(g, new THREE.BoxGeometry(0.16, 0.16, 1.1), WOOD_DARK, 0, 0.2, 0, 0, 0.4, 0.25);
  add(g, new THREE.BoxGeometry(0.16, 0.16, 1.1), WOOD_DARK, 0, 0.22, 0, 0, -0.5, -0.22);
  add(g, new THREE.BoxGeometry(0.16, 0.16, 1.1), WOOD_DARK, 0, 0.24, 0, 0, 1.2, 0.3);

  // flames
  const flames = [];
  const flameOuter = std(0xff7a1f, { emissive: 0xff5608, emissiveIntensity: 2.0 });
  const flameInner = std(0xffd76a, { emissive: 0xffc23a, emissiveIntensity: 2.0 });
  const flameDefs = [
    [0, 0.56, 0, 0.36, 1.0, 6, flameOuter],
    [0.12, 0.46, 0.1, 0.22, 0.62, 6, flameInner],
    [-0.12, 0.42, -0.08, 0.2, 0.55, 6, flameInner],
  ];
  for (const [fx, fy, fz, r, h, seg, mat] of flameDefs) {
    flames.push(add(g, new THREE.ConeGeometry(r, h, seg), mat, fx, fy, fz));
  }

  // log seats
  add(g, new THREE.CylinderGeometry(0.28, 0.28, 1.3, 7), WOOD, 0, 0.28, 1.9, 0, 0, Math.PI / 2);
  add(g, new THREE.CylinderGeometry(0.28, 0.28, 1.3, 7), WOOD, -1.9, 0.28, -0.4, 0, 0, Math.PI / 2);

  // banner pole + flag
  add(g, new THREE.CylinderGeometry(0.05, 0.06, 3.0, 5), WOOD_DARK, 2.6, 1.5, 1.2);
  const flag = add(g, new THREE.BoxGeometry(0.06, 1.6, 0.9), std(0x8fe6ff, { side: THREE.DoubleSide }), 2.6, 2.25, 1.2);

  return {
    group: g,
    update(t) {
      for (let i = 0; i < flames.length; i++) {
        flames[i].scale.y = 1 + 0.14 * Math.sin(t * 9 + i);
      }
      flag.rotation.y = Math.sin(t * 2.2) * 0.18;
    },
  };
}

/* --------------------------- rune shrine -------------------------- */

function buildShrine(scene, x, z) {
  const y0 = islandHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y0, z);
  scene.add(g);

  add(g, new THREE.BoxGeometry(4.8, 0.6, 1.8), STONE_TEX, 0, -0.05, 0);
  add(g, new THREE.CylinderGeometry(0.5, 0.68, 3.4, 6), RUNE_TEX, -1.5, 1.55, 0);
  add(g, new THREE.CylinderGeometry(0.5, 0.68, 3.4, 6), RUNE_TEX, 1.5, 1.55, 0);
  add(g, new THREE.BoxGeometry(4.4, 0.6, 0.9), RUNE_TEX, 0, 3.6, 0);

  const spinner = new THREE.Group();
  g.add(spinner);
  const crystal = add(spinner, new THREE.OctahedronGeometry(0.42, 0),
    std(0xbff2ff, { emissive: 0x49c8ff, emissiveIntensity: 1.7, roughness: 0.25 }), 0, 2.7, 0);
  crystal.scale.set(0.8, 1.4, 0.8);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const ring = add(spinner, new THREE.TorusGeometry(0.85, 0.04, 5, 20), ringMat, 0, 2.7, 0, Math.PI / 2, 0, 0);

  return {
    group: g,
    update(t) {
      crystal.rotation.y = t * 1.4;
      crystal.position.y = 2.7 + Math.sin(t * 2.0) * 0.12;
      ring.rotation.z = t * 0.7;
    },
  };
}

/* --------------------------- shipwreck ---------------------------- */

function shorePoint(a) {
  for (let r = landRadius(a) - 8; r < landRadius(a) + 18; r += 0.4) {
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (islandHeight(x, z) < 0.5) return [x, z];
  }
  return [Math.cos(a) * landRadius(a), Math.sin(a) * landRadius(a)];
}

function buildWreck(scene) {
  const [wx, wz] = shorePoint(0.55);
  const g = new THREE.Group();
  g.position.set(wx, 0.15, wz);
  g.rotation.set(0.12, 0.7, -0.32);
  scene.add(g);

  const hullMat = std(0x5a3f2a, { roughness: 0.95 });
  add(g, new THREE.BoxGeometry(0.5, 0.5, 7.5), hullMat, 0, 0, 0);
  for (let i = 0; i < 6; i++) {
    const zz = -3 + i * 1.2;
    add(g, new THREE.BoxGeometry(0.24, 1.5, 0.3), hullMat, 0, 0.75, zz);
  }
  add(g, new THREE.CylinderGeometry(0.14, 0.2, 5.4, 6), WOOD_DARK, 0, 2.4, 1.2, 0.35, 0, 0);
  add(g, new THREE.PlaneGeometry(2.6, 2.2), std(0xe4d7bc, { side: THREE.DoubleSide, roughness: 0.95 }), 1.0, 2.5, 2.1, 0.2, 0.4, 0.1);
  add(g, new THREE.BoxGeometry(0.7, 0.7, 0.7), std(0x8a6a44), -1.1, -0.1, 2.6, 0, 0.3, 0);
  add(g, new THREE.BoxGeometry(0.7, 0.7, 0.7), std(0x8a6a44), -1.3, -0.05, 3.4, 0, 0.9, 0);

  return { group: g, update() {} };
}

/* --------------------------- signposts ---------------------------- */

function buildSignposts(scene) {
  const g = new THREE.Group();
  scene.add(g);
  const BOARD = std(0xc9a56a);
  const LAMP = std(0xbff2ff, { emissive: 0x49c8ff, emissiveIntensity: 1.7, roughness: 0.3 });
  for (const [x, z] of [[2, 48], [30, 36], [-10, 40]]) {
    const y = islandHeight(x, z);
    add(g, new THREE.BoxGeometry(0.16, 2.3, 0.16), WOOD_DARK, x, y + 0.95, z);
    add(g, new THREE.BoxGeometry(1.15, 0.26, 0.08), BOARD, x, y + 1.55, z, 0, 0.45, 0);
    add(g, new THREE.BoxGeometry(1.15, 0.26, 0.08), BOARD, x, y + 1.25, z, 0, -0.55, 0);
    add(g, new THREE.BoxGeometry(0.16, 0.16, 0.16), LAMP, x, y + 2.22, z);
  }
  return { group: g, update() { g.rotation.y = 0; } };
}

/* ------------------------------ build ----------------------------- */

export function buildLandmarks(scene) {
  const group = new THREE.Group();
  group.name = 'landmarks';
  scene.add(group);

  const parts = [
    buildDock(scene, -11, 69),
    buildLighthouse(scene, 36, 68),
    buildSunkenGate(scene),
    buildTelegraphTower(scene, 20, -58),
    buildBell(scene, -54, -22),
    buildCamp(scene, -31.5, 24.5),
    buildShrine(scene, 4.5, 45.0),
    buildWreck(scene),
    buildSignposts(scene),
  ];

  return {
    group,
    update(t) {
      for (const p of parts) p.update(t);
    },
  };
}
