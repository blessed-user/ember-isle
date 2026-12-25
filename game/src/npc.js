import * as THREE from 'three';
import { islandHeight } from './terrain.js';
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.0, flatShading: true, ...o });

export const VILLAGERS = [
  { id: 'tam', name: 'Old Tam', role: 'Dock master', x: -14.2, z: 64.0, yaw: 0.5, coat: 0x3d5a66, accent: 0xe0a03c, lines: [
    'Tide is kind today. The five beacons went dark on the same night, all at once.',
    'Light them from the dock outward and the island will wake.',
    'Aether shards lie along the roads. Pick them up — they hum when the crystals are near.'] },
  { id: 'pip', name: 'Pip', role: 'Apprentice cartographer', x: -4.6, z: 60.6, yaw: -0.6, coat: 0x7a4a2c, accent: 0x8fe6ff, lines: [
    'I drew the whole island! Well — most of it. Press M and you can see my map.',
    'The rover is yours to drive. Follow the cobbled road up to the overlook.',
    'There are fifteen aether shards out there, if my ink is right.'] },
  { id: 'mara', name: 'Mara the Keeper', role: 'Lighthouse keeper', x: 28.9, z: 65.6, yaw: -3.05, coat: 0x2f6f7a, accent: 0xffc45a, lines: [
    'The aether lens still turns, but the crystal burns low.',
    'Stone from the old kingdom, gears from the new age — that is a proper lighthouse.',
    'I can hear the crystal humming from here. The road south is yours.'] },
  { id: 'tink', name: 'Tink the Tinker', role: 'Aether mechanic', x: 61.5, z: 12.5, yaw: -1.9, coat: 0x6a5136, accent: 0x8fe6ff, lines: [
    'Mind the runes — they bite if you read them backwards.',
    'The Sunken Gate was a door once. Now it is mostly a puddle with opinions.',
    'Brass rings, cold gears, warm crystal. That is all a lighthouse ever needs.'] },
  { id: 'brann', name: 'Brann the Wayfarer', role: 'Relay warden', x: 17.4, z: -52.6, yaw: 3.0, coat: 0x4a5a3a, accent: 0xe0a03c, lines: [
    'The old relay tower sends a spark again whenever the beacons burn below it.',
    'I have walked every road on this island twice. Bring a shard home for me.',
    'Keep the rover off the steep hills — she tips when she gets proud.'] },
  { id: 'elowen', name: 'Sister Elowen', role: 'Bell keeper', x: -49.2, z: -17.8, yaw: 2.2, coat: 0x5a3f6a, accent: 0x8fe6ff, lines: [
    'The Hollow Bell rings by itself at dusk. Nobody has ever seen it swing.',
    'Stones this old remember every footstep. Walk kindly.',
    'When all five beacons burn, the bell will answer them.'] },
];

function part(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function buildVillager(def) {
  const S = {
    skin: std(0xe6b48a),
    coat: std(def.coat),
    coatDark: std(new THREE.Color(def.coat).multiplyScalar(0.62).getHex()),
    accent: std(def.accent, { emissive: def.accent, emissiveIntensity: 0.35 }),
    hat: std(new THREE.Color(def.coat).multiplyScalar(0.78).getHex()),
    wood: std(0x5c4226),
    glow: std(def.accent, { emissive: def.accent, emissiveIntensity: 1.7, roughness: 0.35 }),
  };

  const g = new THREE.Group();
  g.position.set(def.x, islandHeight(def.x, def.z), def.z);
  g.rotation.y = def.yaw;

  const rig = new THREE.Group();
  g.add(rig);

  // robe / lower body
  part(rig, new THREE.CylinderGeometry(0.26, 0.46, 0.98, 7), S.coat, 0, 0.52, 0);
  part(rig, new THREE.CylinderGeometry(0.42, 0.44, 0.07, 7), S.accent, 0, 0.03, 0);

  // torso
  part(rig, new THREE.CylinderGeometry(0.25, 0.3, 0.5, 7), S.coatDark, 0, 1.2, 0);
  // belt in accent
  part(rig, new THREE.CylinderGeometry(0.305, 0.31, 0.09, 7), S.accent, 0, 1.02, 0);
  // shoulders / collar
  part(rig, new THREE.CylinderGeometry(0.34, 0.24, 0.14, 7), S.hat, 0, 1.46, 0);

  // head
  part(rig, new THREE.SphereGeometry(0.22, 8, 6), S.skin, 0, 1.68, 0);
  // eyes
  const eye = std(0x1d1a17);
  part(rig, new THREE.SphereGeometry(0.028, 5, 4), eye, -0.08, 1.71, 0.2);
  part(rig, new THREE.SphereGeometry(0.028, 5, 4), eye, 0.08, 1.71, 0.2);

  // hood or hat
  part(rig, new THREE.ConeGeometry(0.31, 0.38, 7), S.hat, 0, 1.92, -0.03);
  part(rig, new THREE.CylinderGeometry(0.36, 0.39, 0.06, 8), S.hat, 0, 1.75, 0);

  // arms
  const armGeo = new THREE.CylinderGeometry(0.075, 0.065, 0.62, 6);
  const armL = part(rig, armGeo, S.coat, -0.38, 1.2, 0, 0, 0, 0.16);
  const armR = part(rig, armGeo, S.coat, 0.38, 1.2, 0, 0, 0, -0.16);
  part(armL, new THREE.SphereGeometry(0.075, 6, 5), S.skin, 0, -0.34, 0);
  part(armR, new THREE.SphereGeometry(0.075, 6, 5), S.skin, 0, -0.34, 0);

  // prop: staff or lantern (even index = staff, odd = lantern)
  if (def.id === 'mara' || def.id === 'elowen' || def.id === 'tink') {
    // lantern on a short pole held in the right hand
    const pole = part(rig, new THREE.CylinderGeometry(0.028, 0.028, 1.3, 5), S.wood, 0.56, 1.12, 0.06);
    void pole;
    part(rig, new THREE.BoxGeometry(0.2, 0.04, 0.2), S.wood, 0.56, 1.78, 0.06);
    part(rig, new THREE.BoxGeometry(0.14, 0.2, 0.14), S.glow, 0.56, 1.66, 0.06);
    part(rig, new THREE.BoxGeometry(0.17, 0.03, 0.17), S.wood, 0.56, 1.55, 0.06);
    const lamp = new THREE.PointLight(def.accent, 5, 7, 2);
    lamp.position.set(0.56, 1.66, 0.06);
    rig.add(lamp);
  } else {
    // tall wooden staff with a glowing aether crystal tip in the right hand
    part(rig, new THREE.CylinderGeometry(0.035, 0.045, 1.95, 6), S.wood, 0.5, 1.02, 0.08);
    part(rig, new THREE.TorusGeometry(0.1, 0.022, 5, 10), S.accent, 0.5, 2.02, 0.08, 0, 0, 0);
    const tip = part(rig, new THREE.OctahedronGeometry(0.09, 0), S.glow, 0.5, 2.02, 0.08);
    tip.scale.set(0.8, 1.45, 0.8);
    const lamp = new THREE.PointLight(def.accent, 3.5, 6, 2);
    lamp.position.set(0.5, 2.02, 0.08);
    rig.add(lamp);
  }

  // small base stone so villagers read against the grass
  part(g, new THREE.CylinderGeometry(0.62, 0.74, 0.16, 8), std(0x8a8578), 0, 0.06, 0);

  return { g, rig };
}

export function createVillagers(scene) {
  const list = VILLAGERS.map((def, i) => {
    const { g, rig } = buildVillager(def);
    scene.add(g);
    return { ...def, index: i, group: g, rig, phase: i * 1.7 };
  });

  function nearest(x, z, radius) {
    let best = null, bd = radius;
    for (const v of list) {
      const d = Math.hypot(x - v.x, z - v.z);
      if (d <= bd) { bd = d; best = v; }
    }
    return best;
  }

  function update(t) {
    for (const v of list) {
      v.rig.position.y = Math.sin(t * 1.6 + v.phase) * 0.025;
      v.rig.rotation.y = Math.sin(t * 0.7 + v.phase) * 0.08;
    }
  }

  return { list, nearest, update };
}
