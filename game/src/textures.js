import * as THREE from 'three';

/* ------------------------------------------------------------------ *
 *  EMBER ISLE — locally generated art-pass textures
 * ------------------------------------------------------------------ */

const loader = new THREE.TextureLoader();

const FILES = {
  grass: 'grass.jpg',
  sand: 'sand.jpg',
  rock: 'rock.jpg',
  dirt: 'dirt.jpg',
  wood: 'wood.jpg',
  stone: 'stone.jpg',
  water: 'water.jpg',
  detail: 'detail.jpg',
  emblem: 'emblem.png',
  cobble: 'cobble.jpg',
  rune: 'rune.jpg',
  brass: 'brass.jpg',
};

export const TEX = {};

export const texturesReady = Promise.all(
  Object.entries(FILES).map(([name, file]) => new Promise((resolve) => {
    const tex = loader.load(
      `./assets/tex/${file}`,
      () => resolve(),
      undefined,
      () => resolve(),
    );
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    TEX[name] = tex;
  })),
).then(() => TEX);
