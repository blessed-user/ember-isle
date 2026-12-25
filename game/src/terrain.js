import * as THREE from 'three';
import { TEX } from './textures.js';

/* ------------------------------------------------------------------ *
 *  EMBER ISLE ??? world data + procedural terrain
 * ------------------------------------------------------------------ */

export const WATER_Y = 0;
export const MAP_HALF = 106;
export const WORLD_HALF = 122;

export const ROADS = [
  [[-10, 67], [-8, 58], [2, 48], [14, 43], [24, 50], [30, 60], [33, 65]],
  [[2, 48], [-10, 40], [-24, 33], [-34, 26], [-42, 14], [-46, 0], [-46, -13]],
  [[2, 48], [16, 42], [30, 36], [42, 26], [52, 16], [60, 10], [70, 5], [76, 5], [82, 5.5]],
  [[30, 36], [29, 16], [25, -10], [24, -30], [26, -46], [21, -55]],
];

export const BEACONS = [
  { id: 'dock', name: 'Dock Beacon', x: -24, z: 66 },
  { id: 'warden', name: "Warden's Beacon", x: 25, z: 55 },
  { id: 'gate', name: 'Sunken Gate Beacon', x: 55.5, z: 12 },
  { id: 'telegraph', name: 'Aether Relay Beacon', x: 28.5, z: -42 },
  { id: 'bell', name: 'Hollow Bell Beacon', x: -43, z: -8 },
];
// logical order in which the beacons are tackled by default
export const BEACON_ORDER = [0, 1, 2, 3, 4];

export const LANDMARKS = [
  { id: 'dock', name: 'Ember Dock', x: -11, z: 69 },
  { id: 'lighthouse', name: "Warden's Lighthouse", x: 36, z: 68 },
  { id: 'gate', name: 'Sunken Gate', x: 86, z: 6.5 },
  { id: 'tower', name: 'Aether Relay Tower', x: 20, z: -58 },
  { id: 'bell', name: 'Hollow Bell', x: -54, z: -22 },
];

export const ROVER_START = { x: -6.6, z: 63.5, heading: 2.63 };
export const PLAYER_START = { x: -9.8, z: 67.2, yaw: 2.94 };

// sight-line corridors kept clear of trees so the key views stay readable
const CLEAR_SEGMENTS = [
  { a: [-46, 12], b: [40, 64], r: 10 },
  { a: [-32, 27], b: [0, 70], r: 8 },
  { a: [28, 38], b: [64, 6], r: 8.5 },
  { a: [46, 12], b: [94, 4], r: 10 },
  { a: [2, 48], b: [-34, 26], r: 7 },
];

/* ------------------------------ noise ----------------------------- */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hill(x, z, cx, cz, h, s) {
  const dx = x - cx, dz = z - cz;
  return h * Math.exp(-(dx * dx + dz * dz) / (2 * s * s));
}

/* ---------------------------- coastline --------------------------- */

export function coastRadius(angle) {
  return 93 + 9 * Math.sin(angle * 3 + 0.4) + 5 * Math.cos(angle * 5 + 1.3) + 3.5 * Math.sin(angle * 7 - 0.6);
}

// approximate radius where the terrain crosses sea level (used only for 2D maps)
export function landRadius(angle) {
  return coastRadius(angle) - 7.6;
}

/* --------------------------- height field ------------------------- */

export function islandHeight(x, z) {
  const r = Math.hypot(x, z);
  const a = Math.atan2(z, x);
  const R = coastRadius(a);
  let t = (R - r) / 15;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const shore = t * t * (3 - 2 * t);

  let h = shore * 4.4 - (1 - shore) * 6.5;
  h += shore * (1.45 * Math.sin(x * 0.06 + 1.1) * Math.cos(z * 0.052 - 0.5) + 0.85 * Math.sin(x * 0.13 + z * 0.09 + 1.7));

  h += hill(x, z, 36, 68, 11.0, 17);    // Warden's Lighthouse headland
  h += hill(x, z, 20, -58, 7.5, 16);    // Old Telegraph Tower rise
  h += hill(x, z, -54, -22, 7.5, 15);   // Hollow Bell hill
  h += hill(x, z, -58, 10, 6.0, 18);    // western ridge
  h += hill(x, z, -34, 26, 5.2, 15);    // overlook hill
  h += hill(x, z, 34, 34, 4.5, 16);     // central knoll
  h += hill(x, z, 64, 8, 3.4, 13);      // rise above Sunken Gate
  h += hill(x, z, -14, 68, 0.8, 12);    // dock rise
  h += hill(x, z, 8, -8, 2.6, 22);      // heart of the island
  return h;
}

/* ------------------------------ roads ----------------------------- */

function resamplePolyline(line, step) {
  const out = [];
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const n = Math.max(1, Math.round(len / step));
    for (let k = 0; k < n; k++) out.push([a[0] + (dx * k) / n, a[1] + (dz * k) / n]);
  }
  out.push(line[line.length - 1].slice());
  return out;
}

function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

export function roadDistance(x, z) {
  let best = Infinity;
  for (const line of ROADS) {
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1];
      const minx = Math.min(a[0], b[0]) - best, maxx = Math.max(a[0], b[0]) + best;
      const minz = Math.min(a[1], b[1]) - best, maxz = Math.max(a[1], b[1]) + best;
      if (x < minx || x > maxx || z < minz || z > maxz) continue;
      const d = segDist(x, z, a[0], a[1], b[0], b[1]);
      if (d < best) best = d;
    }
  }
  return best;
}

export function nearestRoadPoint(x, z) {
  let best = Infinity, bp = [ROADS[0][0][0], ROADS[0][0][1]];
  for (const line of ROADS) {
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const l2 = dx * dx + dz * dz;
      let t = l2 > 0 ? ((x - a[0]) * dx + (z - a[1]) * dz) / l2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = a[0] + dx * t, qz = a[1] + dz * t;
      const d = Math.hypot(x - qx, z - qz);
      if (d < best) { best = d; bp = [qx, qz]; }
    }
  }
  return { x: bp[0], z: bp[1], d: best };
}

function distToClear(x, z) {
  let best = Infinity;
  for (const s of CLEAR_SEGMENTS) {
    const d = segDist(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) - s.r;
    if (d < best) best = d;
  }
  return best;
}

function distToSites(x, z) {
  let best = Infinity;
  for (const l of LANDMARKS) best = Math.min(best, Math.hypot(x - l.x, z - l.z));
  for (const b of BEACONS) best = Math.min(best, Math.hypot(x - b.x, z - b.z));
  return best;
}

/* ------------------------------ colors ---------------------------- */

const C_SAND_DARK = new THREE.Color(0x9c8a66);
const C_SAND = new THREE.Color(0xe6cd97);
const C_SAND_WARM = new THREE.Color(0xd7b77a);
const C_GRASS_A = new THREE.Color(0x5c9a45);
const C_GRASS_B = new THREE.Color(0x7fb659);
const C_GRASS_C = new THREE.Color(0x4a873c);
const C_DRY = new THREE.Color(0x9ba752);
const C_ROCK = new THREE.Color(0x8f897b);
const C_ROCK_D = new THREE.Color(0x6c675c);
const C_SEABED = new THREE.Color(0x3f6b6a);
const _c = new THREE.Color();
const _c2 = new THREE.Color();

function terrainColor(x, z, h, slope, out) {
  const n1 = Math.sin(x * 0.19 + 1.7) * Math.cos(z * 0.23 - 0.6);
  const n2 = Math.sin(x * 0.071 - z * 0.083 + 0.4);

  _c.copy(C_GRASS_A).lerp(C_GRASS_B, 0.5 + 0.5 * n1).lerp(C_GRASS_C, 0.3 + 0.3 * n2);
  if (h < 5) _c.lerp(C_DRY, Math.max(0, 1 - h / 5) * 0.32 * (0.6 + 0.4 * n2));

  let rockAmt = Math.max(0, Math.min(1, (slope - 0.4) / 0.34));
  rockAmt = Math.max(rockAmt, Math.max(0, Math.min(1, (h - 12.8) / 3.5)));
  if (rockAmt > 0) {
    _c2.copy(C_ROCK).lerp(C_ROCK_D, 0.5 + 0.5 * n1);
    _c.lerp(_c2, rockAmt);
  }

  const sandAmt = Math.max(0, Math.min(1, (2.35 - h) / 1.2));
  if (sandAmt > 0) {
    _c2.copy(C_SAND).lerp(C_SAND_WARM, 0.5 + 0.5 * Math.sin(x * 0.4 + z * 0.31));
    _c.lerp(_c2, sandAmt);
  }

  if (h < 0.12) {
    _c2.copy(C_SAND_DARK).lerp(C_SEABED, Math.max(0, Math.min(1, (0.12 - h) / 2.4)));
    _c.lerp(_c2, Math.max(0, Math.min(1, (0.12 - h) / 0.45)));
  }
  out.copy(_c);
}

/* ---------------------------- road mesh --------------------------- */

function buildRoadMesh() {
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  const base = new THREE.Color(0xa17d4d);
  const mid = new THREE.Color(0xd2cec6);
  const edge = new THREE.Color(0xa8a49c);

  for (const line of ROADS) {
    const pts = resamplePolyline(line, 1.5);
    const rowStart = positions.length / 3;
    let dist = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i > 0) dist += 1.5;
      const p = pts[i];
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1];
      const l = Math.hypot(dx, dz) || 1;
      dx /= l; dz /= l;
      const nx = -dz, nz = dx;
      const w = 2.0;
      const cols = [[-w, 0.06, edge], [-w * 0.45, 0.16, mid], [w * 0.45, 0.16, mid], [w, 0.06, edge]];
      for (const [o, dy, c] of cols) {
        const x = p[0] + nx * o, z = p[1] + nz * o;
        positions.push(x, islandHeight(x, z) + dy, z);
        colors.push(c.r, c.g, c.b);
        uvs.push((o + w) / (2 * w) * 2.2, dist / 2.6);
      }
      if (i > 0) {
        const r0 = rowStart + (i - 1) * 4, r1 = rowStart + i * 4;
        for (let k = 0; k < 3; k++) {
          indices.push(r0 + k, r1 + k, r0 + k + 1, r0 + k + 1, r1 + k, r1 + k + 1);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    map: TEX.cobble,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'dirt-roads';
  return mesh;
}

/* ----------------------------- scatter ---------------------------- */

function buildScatter(scene) {
  const rnd = mulberry32(20261224);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // ---- trees ----
  const treeSpots = [];
  let guard = 0;
  while (treeSpots.length < 170 && guard++ < 14000) {
    const x = (rnd() * 2 - 1) * 104;
    const z = (rnd() * 2 - 1) * 104;
    const h = islandHeight(x, z);
    if (h < 2.9 || h > 13.5) continue;
    const gx = (islandHeight(x + 1.2, z) - islandHeight(x - 1.2, z)) / 2.4;
    const gz = (islandHeight(x, z + 1.2) - islandHeight(x, z - 1.2)) / 2.4;
    if (Math.hypot(gx, gz) > 0.72) continue;
    if (roadDistance(x, z) < 5.2) continue;
    if (distToSites(x, z) < 9) continue;
    if (distToClear(x, z) < 0) continue;
    // keep the start clearing around dock / rover open
    if (Math.hypot(x + 10, z - 68) < 22) continue;
    if (treeSpots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 3.4)) continue;
    treeSpots.push([x, z, h, 0.8 + rnd() * 0.75, rnd() * Math.PI * 2, rnd()]);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.32, 1.9, 5);
  trunkGeo.translate(0, 0.95, 0);
  const coneAGeo = new THREE.ConeGeometry(1.75, 3.3, 6);
  coneAGeo.translate(0, 2.75, 0);
  const coneBGeo = new THREE.ConeGeometry(1.2, 2.3, 6);
  coneBGeo.translate(0, 4.35, 0);

  const flatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0, flatShading: true });
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), treeSpots.length);
  const conesA = new THREE.InstancedMesh(coneAGeo, flatMat, treeSpots.length);
  const conesB = new THREE.InstancedMesh(coneBGeo, flatMat.clone(), treeSpots.length);

  treeSpots.forEach(([x, z, h, s, rot, v], i) => {
    dummy.position.set(x, h - 0.08, z);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(s, s * (0.95 + v * 0.35), s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    conesA.setMatrixAt(i, dummy.matrix);
    conesB.setMatrixAt(i, dummy.matrix);
    col.setHSL(0.075 + v * 0.02, 0.34, 0.24 + v * 0.06);
    trunks.setColorAt(i, col);
    col.setHSL(0.29 + v * 0.05, 0.44 + v * 0.08, 0.28 + v * 0.1);
    conesA.setColorAt(i, col);
    col.setHSL(0.27 + v * 0.05, 0.46 + v * 0.08, 0.34 + v * 0.1);
    conesB.setColorAt(i, col);
  });
  for (const m of [trunks, conesA, conesB]) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.frustumCulled = false;
    scene.add(m);
  }

  // ---- rocks ----
  const rockSpots = [];
  guard = 0;
  while (rockSpots.length < 90 && guard++ < 12000) {
    const x = (rnd() * 2 - 1) * 108;
    const z = (rnd() * 2 - 1) * 108;
    const h = islandHeight(x, z);
    if (h < -0.8 || h > 16) continue;
    const gx = (islandHeight(x + 1.2, z) - islandHeight(x - 1.2, z)) / 2.4;
    const gz = (islandHeight(x, z + 1.2) - islandHeight(x, z - 1.2)) / 2.4;
    const slope = Math.hypot(gx, gz);
    if (slope < 0.16 && h > 2.6 && rnd() > 0.14) continue;
    if (roadDistance(x, z) < 3.6) continue;
    if (distToSites(x, z) < 6.5) continue;
    if (distToClear(x, z) < 0) continue;
    if (Math.hypot(x + 10, z - 68) < 16) continue;
    rockSpots.push([x, z, h, 0.5 + rnd() * rnd() * 2.1, rnd() * Math.PI * 2, rnd() * Math.PI, rnd()]);
  }
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  const rocks = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, flatShading: true }), rockSpots.length);
  rockSpots.forEach(([x, z, h, s, ry, rx, v], i) => {
    dummy.position.set(x, h + s * 0.28, z);
    dummy.rotation.set(rx * 0.6, ry, rx * 0.3);
    dummy.scale.set(s * (0.85 + v * 0.4), s * (0.6 + v * 0.3), s * (0.85 + v * 0.3));
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    col.setHSL(0.09, 0.06 + v * 0.05, 0.42 + v * 0.14);
    rocks.setColorAt(i, col);
  });
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.frustumCulled = false;
  scene.add(rocks);
}

/* ------------------------------ build ----------------------------- */

export function buildTerrain(scene) {
  const SIZE = 244;
  const SEG = 122;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const uvs = new Float32Array(pos.count * 2);
  const cc = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = islandHeight(x, z);
    pos.setY(i, h);
    uvs[i * 2] = x * 0.07;
    uvs[i * 2 + 1] = z * 0.07;
    const gx = (islandHeight(x + 1.1, z) - islandHeight(x - 1.1, z)) / 2.2;
    const gz = (islandHeight(x, z + 1.1) - islandHeight(x, z - 1.1)) / 2.2;
    terrainColor(x, z, h, Math.hypot(gx, gz), cc);
    colors[i * 3] = cc.r;
    colors[i * 3 + 1] = cc.g;
    colors[i * 3 + 2] = cc.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: TEX.detail,
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
    flatShading: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const terrain = new THREE.Mesh(geo, mat);
  terrain.name = 'island-terrain';
  scene.add(terrain);

  scene.add(buildRoadMesh());
  buildScatter(scene);

  // ---- ocean ----
  const waterGeo = new THREE.PlaneGeometry(1400, 1400, 1, 1);
  waterGeo.rotateX(-Math.PI / 2);
  TEX.water.repeat.set(6, 6);
  const waterMat = new THREE.MeshStandardMaterial({
    map: TEX.water,
    color: 0xdceff5,
    roughness: 0.22,
    metalness: 0.15,
    transparent: true,
    opacity: 0.9,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = WATER_Y;
  water.name = 'ocean';
  scene.add(water);

  // shallow turquoise ring just around the island for readable coastlines
  const ringGeo = new THREE.RingGeometry(1, 1.16, 96, 1);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x63c9d6, transparent: true, opacity: 0.22, depthWrite: false }));
  ring.position.y = 0.06;
  ring.scale.set(84, 1, 84);
  ring.name = 'shallows';
  scene.add(ring);

  return { terrain, water, waterMat };
}
