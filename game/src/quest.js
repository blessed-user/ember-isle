import * as THREE from 'three';
import { islandHeight, BEACONS, BEACON_ORDER } from './terrain.js';
import { TEX } from './textures.js';

/* ------------------------------------------------------------------ *
 *  EMBER ISLE ??? the five Ember Beacons, the guiding beam and the trail
 * ------------------------------------------------------------------ */

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0.0, flatShading: true, ...o });

const STONE = std(0x938e82);
const STONE_D = std(0x716d64);
const RUNE_TEX = std(0xffffff, { map: TEX.rune, emissive: 0x0e3a48, emissiveIntensity: 0.4 });
const IRON = std(0x3a3a3d, { metalness: 0.5, roughness: 0.58 });
const CRYSTAL = std(0x6a8196, { emissive: 0x27425a, emissiveIntensity: 0.8, roughness: 0.3, metalness: 0.2 });
const FLAME_OUT = std(0xff7a1f, { emissive: 0xff5608, emissiveIntensity: 2.0, roughness: 1.0, transparent: true, opacity: 0.95 });
const FLAME_IN = std(0xffd76a, { emissive: 0xffc23a, emissiveIntensity: 2.4, roughness: 1.0 });
const FLAME_CORE = std(0xfff3c4, { emissive: 0xffe08a, emissiveIntensity: 2.8, roughness: 1.0 });
const SPARK = new THREE.MeshBasicMaterial({ color: 0xffc45a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
const BEAM_OUT = new THREE.MeshBasicMaterial({ color: 0xff9c3c, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
const BEAM_IN = new THREE.MeshBasicMaterial({ color: 0xffd28c, transparent: true, opacity: 0.27, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });

function part(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function makeBeacon(scene, def, i) {
  const y = islandHeight(def.x, def.z);
  const g = new THREE.Group();
  g.position.set(def.x, y, def.z);
  scene.add(g);

  // dais, pedestal, bowl
  part(g, new THREE.CylinderGeometry(2.0, 2.5, 0.5, 8), STONE_D, 0, 0.18, 0);
  part(g, new THREE.CylinderGeometry(1.35, 1.6, 0.34, 8), STONE, 0, 0.6, 0);
  part(g, new THREE.CylinderGeometry(0.82, 1.08, 0.95, 8), STONE, 0, 1.24, 0);
  part(g, new THREE.CylinderGeometry(1.16, 0.64, 0.5, 8), IRON, 0, 1.92, 0);
  const rim = part(g, new THREE.TorusGeometry(1.16, 0.09, 5, 12), IRON, 0, 2.16, 0, Math.PI / 2, 0, 0);
  void rim;

  // standing stones around the site
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.6 + i * 0.5;
    const h = 0.85 + ((k * 37 + i * 13) % 5) * 0.11;
    part(g, new THREE.BoxGeometry(0.42, h, 0.4), RUNE_TEX, Math.cos(a) * 2.95, h / 2 + 0.05, Math.sin(a) * 2.95, 0.08 * Math.sin(a), a, 0.09 * Math.cos(a));
  }

  // unlit crystal
  const crystal = part(g, new THREE.OctahedronGeometry(0.46, 0), CRYSTAL, 0, 2.72, 0);
  crystal.scale.set(0.8, 1.3, 0.8);

  // lit flame
  const flame = new THREE.Group();
  flame.position.set(0, 2.15, 0);
  flame.visible = false;
  g.add(flame);
  part(flame, new THREE.ConeGeometry(0.74, 2.15, 6), FLAME_OUT, 0, 0.85, 0);
  part(flame, new THREE.ConeGeometry(0.42, 1.3, 6), FLAME_IN, 0, 0.62, 0);
  part(flame, new THREE.SphereGeometry(0.3, 6, 5), FLAME_CORE, 0, 0.3, 0);
  part(flame, new THREE.ConeGeometry(0.24, 0.85, 5), FLAME_IN, 0.42, 1.15, 0.1, 0, 0, -0.42);
  part(flame, new THREE.ConeGeometry(0.22, 0.8, 5), FLAME_OUT, -0.4, 1.1, -0.12, 0, 0, 0.44);

  const sparks = [];
  for (let k = 0; k < 4; k++) {
    const s = part(g, new THREE.SphereGeometry(0.075, 5, 4), SPARK, 0, 3, 0);
    s.visible = false;
    sparks.push(s);
  }

  const light = new THREE.PointLight(0xff8a2e, 0, 34, 1.5);
  light.position.set(0, 3.5, 0);
  g.add(light);

  // guiding beam (only shown for the next target)
  const beam = new THREE.Group();
  beam.position.set(def.x, y, def.z);
  beam.visible = false;
  scene.add(beam);
  const b1 = part(beam, new THREE.CylinderGeometry(0.5, 1.35, 60, 12, 1, true), BEAM_OUT, 0, 30, 0);
  const b2 = part(beam, new THREE.CylinderGeometry(0.2, 0.52, 60, 10, 1, true), BEAM_IN, 0, 30, 0);
  b1.renderOrder = 4; b2.renderOrder = 5;

  return { ...def, index: i, y, group: g, crystal, flame, sparks, light, beam, lit: false };
}

export function createQuest(scene) {
  const beacons = BEACONS.map((def, i) => makeBeacon(scene, def, i));
  let pulse = -1, pulseT = 0;

  function nextIndex() {
    for (const idx of BEACON_ORDER) if (!beacons[idx].lit) return idx;
    return -1;
  }

  function refreshBeams() {
    const ni = nextIndex();
    for (const b of beacons) b.beam.visible = (b.index === ni) && !b.lit;
  }

  function applyLit(b) {
    b.lit = true;
    b.crystal.visible = false;
    b.flame.visible = true;
    b.light.intensity = 46;
    for (const s of b.sparks) s.visible = true;
  }

  function setLit(i, silent = true) {
    const b = beacons[i];
    if (!b || b.lit) return;
    applyLit(b);
    if (!silent) { pulse = i; pulseT = 0; }
    refreshBeams();
  }

  function light(i) {
    if (beacons[i] && beacons[i].lit) return false;
    setLit(i, false);
    return true;
  }

  function litCount() {
    let n = 0;
    for (const b of beacons) if (b.lit) n++;
    return n;
  }

  function isComplete() { return litCount() === beacons.length; }

  function update(dt, t) {
    if (pulse >= 0) {
      pulseT += dt;
      if (pulseT > 0.9) pulse = -1;
    }
    for (const b of beacons) {
      const i = b.index;
      if (b.lit) {
        const f = 1 + 0.13 * Math.sin(t * 12 + i * 2.1) + 0.06 * Math.sin(t * 23.7 + i);
        b.flame.scale.set(1 + 0.07 * Math.sin(t * 9.3 + i * 1.3), f, 1 + 0.07 * Math.cos(t * 8.1 + i));
        b.flame.rotation.y = t * 0.9 + i;
        let pop = 1;
        if (pulse === i) {
          const k = Math.min(1, pulseT / 0.9);
          pop = 1 + Math.sin(k * Math.PI) * 0.9;
        }
        b.flame.scale.multiplyScalar(pop);
        b.light.intensity = (46 + 9 * Math.sin(t * 9.5 + i * 1.7)) * (pulse === i ? 1 + 1.4 * Math.sin(Math.min(1, pulseT / 0.9) * Math.PI) : 1);
        for (let k = 0; k < b.sparks.length; k++) {
          const s = b.sparks[k];
          const life = (t * (0.42 + k * 0.07) + k * 0.31 + i * 0.2) % 1;
          const ang = t * (1.1 + k * 0.35) + k * 2.1 + i;
          const rad = 0.35 + k * 0.13 + life * 0.5;
          s.position.set(Math.cos(ang) * rad, 2.6 + life * 2.6, Math.sin(ang) * rad);
          const sc = (1 - life) * 1.15;
          s.scale.setScalar(sc);
          s.visible = life < 0.88;
        }
      } else {
        b.crystal.rotation.y = t * 0.8 + i;
        b.crystal.position.y = 2.72 + 0.09 * Math.sin(t * 1.9 + i);
        b.light.intensity = 0;
      }
      if (b.beam.visible) {
        b.beam.rotation.y = t * 0.35;
        b.beam.scale.set(1 + 0.1 * Math.sin(t * 3.1), 1, 1 + 0.1 * Math.cos(t * 3.1));
      }
    }
  }

  return { beacons, setLit, light, litCount, nextIndex, refreshBeams, isComplete, update };
}

/* --------------------------- glowing trail ------------------------ */

export function createTrail(scene) {
  const N = 30;
  const group = new THREE.Group();
  group.name = 'guide-trail';
  scene.add(group);
  const geo = new THREE.BoxGeometry(0.5, 0.09, 1.55);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffbe58, transparent: true, opacity: 0.95, depthWrite: false, fog: false });
  const dashes = [];
  for (let k = 0; k < N; k++) {
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    m.renderOrder = 2;
    group.add(m);
    dashes.push(m);
  }

  function update(px, pz, tx, tz, t, visible = true) {
    const dx = tx - px, dz = tz - pz;
    const dist = Math.hypot(dx, dz);
    if (!visible || dist < 5.5) {
      for (const d of dashes) d.visible = false;
      return;
    }
    const ux = dx / dist, uz = dz / dist;
    const yaw = Math.atan2(ux, uz);
    const start = 2.8, spacing = 2.35;
    for (let k = 0; k < N; k++) {
      const d = start + k * spacing;
      const m = dashes[k];
      if (d > dist - 1.6) { m.visible = false; continue; }
      const x = px + ux * d, z = pz + uz * d;
      const h = Math.max(islandHeight(x, z), 0.25);
      const pulse = 0.5 + 0.5 * Math.sin(t * 5.2 - k * 0.55);
      m.visible = true;
      m.position.set(x, h + 0.34, z);
      m.rotation.set(0, yaw, 0);
      m.scale.set(0.8 + 0.5 * pulse, 1, 0.75 + 0.5 * pulse);
    }
  }

  return { group, update };
}
