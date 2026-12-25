import * as THREE from 'three';
import { islandHeight } from './terrain.js';
export const SHARD_SPOTS = [[-8, 58], [14, 43], [24, 50], [-10, 40], [-24, 33], [-34, 26], [-42, 14], [16, 42], [30, 36], [42, 26], [50, 18], [60, 10], [29, 16], [25, -10], [26, -46]];

const CORE_MAT = new THREE.MeshStandardMaterial({ color: 0xbfefff, emissive: 0x49c8ff, emissiveIntensity: 1.6, roughness: 0.25, metalness: 0.1, flatShading: true });
const RING_MAT = new THREE.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });

export function createShards(scene) {
  const group = new THREE.Group();
  group.name = 'aether-shards';
  scene.add(group);

  const items = SHARD_SPOTS.map(([x, z], i) => {
    const g = new THREE.Group();
    g.position.set(x, islandHeight(x, z) + 1.05, z);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), CORE_MAT);
    core.scale.set(0.8, 1.45, 0.8);
    g.add(core);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 5, 18), RING_MAT);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);

    const glow = new THREE.PointLight(0x49c8ff, 3.2, 6, 2);
    glow.position.set(0, 0, 0);
    g.add(glow);

    group.add(g);
    return { x, z, group: g, core, ring, taken: false, phase: i * 0.9 };
  });

  function update(t, px, pz) {
    const newly = [];
    for (let i = 0; i < items.length; i++) {
      const s = items[i];
      if (s.taken) continue;
      s.group.position.y = islandHeight(s.x, s.z) + 1.05 + Math.sin(t * 2 + s.phase) * 0.12;
      s.core.rotation.y = t * 1.9 + s.phase;
      s.ring.rotation.z = t * 0.9;
      if (Math.hypot(px - s.x, pz - s.z) < 1.8) {
        s.taken = true;
        s.group.visible = false;
        newly.push(i);
      }
    }
    return newly;
  }

  return { group, total: SHARD_SPOTS.length, update };
}
