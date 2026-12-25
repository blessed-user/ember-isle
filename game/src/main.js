import * as THREE from 'three';
import { islandHeight, buildTerrain, ROVER_START, PLAYER_START, LANDMARKS } from './terrain.js';
import { buildLandmarks, modelReady } from './landmarks.js';
import { createPlayer } from './player.js';
import { createRover } from './vehicle.js';
import { createQuest, createTrail } from './quest.js';
import { createHud } from './hud.js';
import { texturesReady } from './textures.js';
import { createVillagers } from './npc.js';
import { createShards } from './shards.js';
import { createWildlife } from './wildlife.js';
import { createJournal, SIDE_QUESTS } from './journal.js';

/* ------------------------------------------------------------------ *
 *  EMBER ISLE ??? main
 * ------------------------------------------------------------------ */

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const shotMode = !!shot;

/* ----------------------------- renderer --------------------------- */

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(window.innerWidth, window.innerHeight);
if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xecc9a0, 115, 430);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.25, 1800);

/* ------------------------------- sky ------------------------------ */

const sunDir = new THREE.Vector3(-0.55, 0.42, 0.72).normalize();

function buildSky() {
  const geo = new THREE.SphereGeometry(780, 28, 16);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const top = new THREE.Color(0x2a69bb), mid = new THREE.Color(0x74b0e6), hor = new THREE.Color(0xffd2a0), low = new THREE.Color(0xe6b287);
  const c = new THREE.Color();
  const ss = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 780;
    if (y >= 0) c.copy(hor).lerp(mid, ss(0, 0.32, y)).lerp(top, ss(0.3, 0.94, y));
    else c.copy(hor).lerp(low, Math.min(1, -y * 3.2));
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const sky = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  scene.add(sky);

  const sun = new THREE.Mesh(new THREE.CircleGeometry(32, 28), new THREE.MeshBasicMaterial({ color: 0xfff4d2, fog: false, depthWrite: false }));
  sun.position.copy(sunDir).multiplyScalar(700);
  sun.lookAt(0, 0, 0);
  scene.add(sun);

  const halo = new THREE.Mesh(new THREE.CircleGeometry(95, 28), new THREE.MeshBasicMaterial({
    color: 0xffd79a, fog: false, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  halo.position.copy(sunDir).multiplyScalar(706);
  halo.lookAt(0, 0, 0);
  scene.add(halo);
}
buildSky();

/* ------------------------------ lights ---------------------------- */

scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x6d5a3c, 0.95));
scene.add(new THREE.AmbientLight(0xffe4c4, 0.2));
const sun = new THREE.DirectionalLight(0xffd7a2, 2.75);
sun.position.copy(sunDir).multiplyScalar(170);
scene.add(sun);

/* ------------------------------ world ----------------------------- */

const world = buildTerrain(scene);
const landmarks = buildLandmarks(scene);
const player = createPlayer(scene);
const villagers = createVillagers(scene);
const shards = createShards(scene);
const wildlife = createWildlife(scene);
const journal = createJournal();
const rover = createRover(scene);
const quest = createQuest(scene);
const trail = createTrail(scene);
const hud = createHud();

/* --------------------------- walk surfaces ------------------------ */

const DECK = 2.35;
const PIER = { x: -11, rampZ0: 65.6, deckZ0: 70, deckZ1: 104, endZ: 109.2 };
const RAMP_H = islandHeight(PIER.x, PIER.rampZ0);

function groundAt(x, z) {
  let h = islandHeight(x, z);
  if (Math.abs(x - PIER.x) < 2.55 && z > PIER.rampZ0 && z <= PIER.deckZ0) {
    const k = (z - PIER.rampZ0) / (PIER.deckZ0 - PIER.rampZ0);
    h = Math.max(h, RAMP_H + (DECK - RAMP_H) * k);
  } else if (Math.abs(x - PIER.x) < 2.55 && z > PIER.deckZ0 && z <= PIER.deckZ1) {
    h = Math.max(h, DECK);
  } else if (Math.abs(x - PIER.x) < 3.7 && z > PIER.deckZ1 && z <= PIER.endZ) {
    h = Math.max(h, DECK);
  }
  return h;
}

function walkable(x, z) {
  if (Math.abs(x - PIER.x) < 2.55 && z > PIER.rampZ0 && z <= PIER.deckZ1) return true;
  if (Math.abs(x - PIER.x) < 3.7 && z > PIER.deckZ1 && z <= PIER.endZ) return true;
  return islandHeight(x, z) > 0.28;
}

/* ------------------------------ state ----------------------------- */

const S = {
  mode: 'walk',
  player: { x: PLAYER_START.x, z: PLAYER_START.z, yaw: PLAYER_START.yaw, speed: 0 },
  car: { x: ROVER_START.x, z: ROVER_START.z, heading: ROVER_START.heading, speed: 0, steerVis: 0 },
};

let camYaw = 0.18, camPitch = 0.3, camDist = 13.0;
let lastDrag = -1e9;
let t = 0;

/* ----------------------------- input ------------------------------ */

const keys = Object.create(null);
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat || shotMode) return;
  if (e.code === 'KeyE') interact();
  else if (e.code === 'KeyM') hud.toggleMap();
  else if (e.code === 'Escape') hud.setMapOpen(false);
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

const el = renderer.domElement;
let dragging = false, lastX = 0, lastY = 0;
el.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  dragging = true; lastX = e.clientX; lastY = e.clientY;
  el.classList.add('dragging');
  try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
});
el.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  camYaw -= dx * 0.0052;
  camPitch = Math.max(0.05, Math.min(1.12, camPitch + dy * 0.0042));
  lastDrag = performance.now();
});
const endDrag = () => { dragging = false; el.classList.remove('dragging'); };
el.addEventListener('pointerup', endDrag);
el.addEventListener('pointercancel', endDrag);
el.addEventListener('wheel', (e) => {
  e.preventDefault();
  camDist = Math.max(5.5, Math.min(24, camDist + Math.sign(e.deltaY) * 1.1));
}, { passive: false });
el.addEventListener('contextmenu', (e) => e.preventDefault());

/* --------------------------- interaction -------------------------- */

function nearestBeacon(radius) {
  let best = -1, bd = radius;
  for (const b of quest.beacons) {
    if (b.lit) continue;
    const d = Math.hypot(S.player.x - b.x, S.player.z - b.z);
    if (d <= bd) { bd = d; best = b.index; }
  }
  return best;
}

function nearRover(radius) {
  return Math.hypot(S.player.x - S.car.x, S.player.z - S.car.z) <= radius;
}

let dialogue = null;
function openDialogue(v) { dialogue = { v, line: 0 }; hud.showDialogue(v, 0, v.lines.length); journal.talk(v.id); }
function advanceDialogue() { if (!dialogue) return; dialogue.line++; if (dialogue.line >= dialogue.v.lines.length) { dialogue = null; hud.hideDialogue(); return; } hud.showDialogue(dialogue.v, dialogue.line, dialogue.v.lines.length); }
function closeDialogue() { dialogue = null; hud.hideDialogue(); }

function interact() {
  if (hud.isMapOpen()) return;
  if (dialogue) { advanceDialogue(); return; }
  if (S.mode === 'ride') {
    const c = S.car;
    const rx = Math.cos(c.heading), rz = -Math.sin(c.heading);
    const tries = [[c.x + rx * 2.6, c.z + rz * 2.6], [c.x - rx * 2.6, c.z - rz * 2.6], [c.x - Math.sin(c.heading) * 3.4, c.z - Math.cos(c.heading) * 3.4]];
    for (const [px, pz] of tries) {
      if (walkable(px, pz)) {
        S.player.x = px; S.player.z = pz; S.player.yaw = c.heading; S.player.speed = 0;
        S.mode = 'walk'; player.setVisible(true);
        c.speed = 0; c.steerVis = 0;
        return;
      }
    }
    return;
  }
  const v = villagers.nearest(S.player.x, S.player.z, 3.4);
  if (v) { openDialogue(v); return; }
  const bi = nearestBeacon(5.4);
  if (bi >= 0) { quest.light(bi); journal.litBeacon(quest.litCount()); return; }
  if (nearRover(6.2)) {
    S.mode = 'ride';
    player.setVisible(false);
    S.car.steerVis = 0;
  }
}

/* ------------------------------ walk ------------------------------ */

function shortestAngle(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

function updateWalk(dt) {
  const p = S.player;
  if (dialogue && Math.hypot(p.x - dialogue.v.x, p.z - dialogue.v.z) > 7) closeDialogue();
  const fwd = ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0);
  const str = ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
  const running = !!(keys.ShiftLeft || keys.ShiftRight);

  let mx = 0, mz = 0;
  if (fwd !== 0 || str !== 0) {
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    mx = fx * fwd + rx * str;
    mz = fz * fwd + rz * str;
    const l = Math.hypot(mx, mz) || 1;
    mx /= l; mz /= l;
  }
  const moving = mx !== 0 || mz !== 0;
  const target = moving ? (running ? 10.6 : 5.7) : 0;
  p.speed += (target - p.speed) * Math.min(1, dt * (moving ? 9 : 13));
  if (p.speed < 0.02) p.speed = 0;

  if (p.speed > 0 && moving) {
    const nx = p.x + mx * p.speed * dt;
    const nz = p.z + mz * p.speed * dt;
    if (walkable(nx, nz)) { p.x = nx; p.z = nz; }
    else if (walkable(nx, p.z)) p.x = nx;
    else if (walkable(p.x, nz)) p.z = nz;
    p.yaw += shortestAngle(Math.atan2(mx, mz) - p.yaw) * Math.min(1, dt * 12);
  }

  const y = groundAt(p.x, p.z);
  player.group.position.set(p.x, y, p.z);
  player.group.rotation.y = p.yaw;
  player.update(dt, { moving: moving && p.speed > 0.3, speed: p.speed, running, t });
}

/* ------------------------------ drive ----------------------------- */

const ROVER_MAX = 25, ROVER_REV = 8.5, ROVER_LEN = 2.4, ROVER_TRACK = 2.0;

function poseRover(dt, steer) {
  const c = S.car;
  const fx = Math.sin(c.heading), fz = Math.cos(c.heading);
  const rx = Math.cos(c.heading), rz = -Math.sin(c.heading);
  const h = islandHeight(c.x, c.z);
  const hF = islandHeight(c.x + fx * 1.2, c.z + fz * 1.2);
  const hB = islandHeight(c.x - fx * 1.2, c.z - fz * 1.2);
  const hR = islandHeight(c.x + rx * 1.0, c.z + rz * 1.0);
  const hL = islandHeight(c.x - rx * 1.0, c.z - rz * 1.0);
  const pitch = -Math.atan2(hF - hB, ROVER_LEN);
  const roll = Math.atan2(hR - hL, ROVER_TRACK);
  rover.setPose(c.x, Math.max(h, -0.25), c.z, c.heading, pitch, roll);
  rover.update(dt, { speed: c.speed, steer });
}

function updateRide(dt) {
  const c = S.car;
  let throttle = ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0);
  let steerIn = ((keys.KeyA || keys.ArrowLeft) ? 1 : 0) - ((keys.KeyD || keys.ArrowRight) ? 1 : 0);
  const pinned = shotMode && shot === 'rover';
  if (pinned) { throttle = 1; steerIn = 0; c.speed = 11.5; }

  if (throttle > 0) c.speed += (c.speed < -0.01 ? 26 : 13.5) * dt;
  else if (throttle < 0) c.speed -= (c.speed > 0.01 ? 24 : 9.5) * dt;
  else {
    c.speed *= Math.exp(-1.15 * dt);
    if (Math.abs(c.speed) < 0.06) c.speed = 0;
  }
  c.speed = Math.max(-ROVER_REV, Math.min(ROVER_MAX, c.speed));

  const sf = Math.max(-1, Math.min(1, c.speed / 5));
  const turn = steerIn * 2.1 * sf * (c.speed < 0 ? -1 : 1) * (1 - 0.32 * Math.min(1, Math.abs(c.speed) / ROVER_MAX));
  if (Math.abs(c.speed) > 0.2) c.heading += turn * dt;
  c.steerVis = steerIn;

  const nx = c.x + Math.sin(c.heading) * c.speed * dt;
  const nz = c.z + Math.cos(c.heading) * c.speed * dt;
  if (islandHeight(nx, nz) > 0.12 && Math.hypot(nx, nz) < 112) {
    c.x = nx; c.z = nz;
  } else {
    c.speed *= -0.22;
  }
  if (pinned) c.speed = 11.5;

  journal.addMetres(Math.abs(c.speed) * dt);

  poseRover(dt, steerIn);

  S.player.x = c.x; S.player.z = c.z; S.player.yaw = c.heading; S.player.speed = Math.abs(c.speed);

  if (!shotMode && performance.now() - lastDrag > 2400) {
    camYaw += shortestAngle(c.heading + Math.PI - camYaw) * Math.min(1, dt * 2.4);
    camPitch += (0.3 - camPitch) * Math.min(1, dt * 0.7);
  }
}

/* ------------------------------ camera ---------------------------- */

const camTarget = new THREE.Vector3();

function updateCamera() {
  if (S.mode === 'ride') camTarget.set(S.car.x, islandHeight(S.car.x, S.car.z) + 2.9, S.car.z);
  else camTarget.set(S.player.x, groundAt(S.player.x, S.player.z) + 1.7, S.player.z);

  const cp = Math.cos(camPitch), sp = Math.sin(camPitch);
  const cx = camTarget.x + Math.sin(camYaw) * cp * camDist;
  const cz = camTarget.z + Math.cos(camYaw) * cp * camDist;
  let cy = camTarget.y + sp * camDist;
  const minY = Math.max(groundAt(cx, cz), 0.5) + 0.95;
  if (cy < minY) cy = minY;
  camera.position.set(cx, cy, cz);
  camera.lookAt(camTarget);
}

/* ------------------------------ update ---------------------------- */

function update(dt) {
  t += dt;
  world.water.position.y = Math.sin(t * 0.7) * 0.05;
  world.waterMat.map.offset.x = t * 0.011;
  world.waterMat.map.offset.y = t * 0.007;

  if (S.mode === 'walk') updateWalk(dt); else updateRide(dt);

  landmarks.update(t);
  villagers.update(t);
  wildlife.update(t);
  quest.update(dt, t);
  const got = shards.update(t, S.player.x, S.player.z);
  for (const i of got) { journal.addShard(); hud.toast('Aether shard ' + journal.shardCount() + ' / ' + shards.total); }
  for (const lm of LANDMARKS) {
    if (!journal.hasDiscovered(lm.id) && Math.hypot(S.player.x - lm.x, S.player.z - lm.z) < 15) {
      journal.discover(lm.id);
      hud.toast('Discovered: ' + lm.name);
    }
  }

  const ni = quest.nextIndex();
  const lit = quest.beacons.map((b) => b.lit);
  const litCount = quest.litCount();
  for (const q of journal.evaluate()) hud.toast('Side quest complete: ' + q.title);

  let prompt = null;
  if (dialogue) prompt = null;
  else if (S.mode === 'ride') prompt = 'Dismount';
  else {
    const v = villagers.nearest(S.player.x, S.player.z, 3.4);
    if (v) prompt = 'Talk to ' + v.name;
    else if (nearestBeacon(5.4) >= 0) prompt = 'Light Ember Beacon';
    else if (nearRover(6.2)) prompt = 'Ride the Rover';
  }

  let distToNext = 0;
  if (ni >= 0) {
    const b = quest.beacons[ni];
    distToNext = Math.hypot(b.x - S.player.x, b.z - S.player.z);
    trail.update(S.player.x, S.player.z, b.x, b.z, t, !(S.mode === 'walk' && distToNext < 5.4));
  } else {
    trail.update(0, 0, 0, 0, t, false);
  }

  hud.update({
    t,
    mode: S.mode,
    player: { x: S.player.x, z: S.player.z, yaw: S.player.yaw },
    rover: { x: S.car.x, z: S.car.z, heading: S.car.heading },
    camYaw,
    lit, litCount, nextIndex: ni, distToNext,
    prompt,
    speedKmh: S.mode === 'ride' ? Math.abs(S.car.speed) * 3.6 : 0,
    awake: ni < 0,
    shards: journal.shardCount(), shardTotal: shards.total, sideDone: journal.doneCount(), sideTotal: SIDE_QUESTS.length,
  });

  updateCamera();
}

/* ------------------------------- shots ---------------------------- */

function applyShot(name) {
  if (name === 'overlook') {
    quest.setLit(0, true);
    S.player.x = -30; S.player.z = 29; S.player.yaw = 0.86; S.player.speed = 0;
    camYaw = -2.26; camPitch = 0.13; camDist = 14.0;
  } else if (name === 'rover') {
    quest.setLit(0, true); quest.setLit(1, true);
    S.mode = 'ride'; player.setVisible(false);
    S.car.x = 35.2; S.car.z = 31.8; S.car.heading = 2.3; S.car.speed = 11.5; S.car.steerVis = 0;
    camYaw = S.car.heading + Math.PI; camPitch = 0.24; camDist = 11.5;
  } else if (name === 'map') {
    quest.setLit(0, true); quest.setLit(1, true);
    S.player.x = 34.2; S.player.z = 32.0; S.player.yaw = 2.3;
    camYaw = 2.3 + Math.PI + 0.4; camPitch = 0.32; camDist = 13.0;
    hud.setMapOpen(true);
  } else if (name === 'beacon') {
    quest.setLit(0, true); quest.setLit(1, true); quest.setLit(2, true);
    S.player.x = 59.0; S.player.z = 15.2; S.player.yaw = -2.31;
    camYaw = -1.45; camPitch = 0.17; camDist = 10.5;
  } else if (name === 'talk') {
    quest.setLit(0, true); quest.setLit(1, true); quest.setLit(2, true);
    S.player.x = 28.6; S.player.z = 62.4; S.player.yaw = 0.09; S.player.speed = 0;
    camYaw = -2.29; camPitch = 0.12; camDist = 9.0;
    openDialogue(villagers.list[2]);
  }
  quest.refreshBeams();
}

/* ------------------------------- init ----------------------------- */

function placeInitial() {
  player.group.position.set(S.player.x, groundAt(S.player.x, S.player.z), S.player.z);
  player.group.rotation.y = S.player.yaw;
  poseRover(0.016, 0);
  quest.refreshBeams();
}

placeInitial();
if (shotMode) applyShot(shot);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* -------------------------------- loop ---------------------------- */

const clock = new THREE.Clock();
let frames = 0;
let texturesLoaded = false;
texturesReady.then(() => { texturesLoaded = true; });

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  update(dt);
  if (!texturesLoaded || !modelReady.done) return;
  renderer.render(scene, camera);
  frames++;
  if (shotMode && frames >= 3) window.__shotReady = true;
}
setTimeout(() => { modelReady.done = true; }, 12000);
frame();
