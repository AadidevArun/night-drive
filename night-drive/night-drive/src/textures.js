import * as THREE from 'three';

// Normal maps made from height maps. Alpha holds how dark each spot is.
let seed = 11;
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function noise(size, cells) {        // smooth random bumps that wrap at the edges
  const grid = Float32Array.from({ length: cells * cells }, rand);
  const at = (x, y) => grid[(y % cells) * cells + (x % cells)];
  const ease = (t) => t * t * (3 - 2 * t);
  return (px, py) => {
    const x = (px / size) * cells, y = (py / size) * cells, i = Math.floor(x), j = Math.floor(y);
    const u = ease(x - i), v = ease(y - j);
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
}

function toTexture(size, height, shade, strength, anisotropy) {
  const data = new Uint8Array(size * size * 4);
  const h = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  const n = new THREE.Vector3();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    n.set((h(x - 1, y) - h(x + 1, y)) * strength, (h(x, y - 1) - h(x, y + 1)) * strength, 1).normalize();
    data.set([n.x * 127 + 128, n.y * 127 + 128, n.z * 127 + 128, shade[y * size + x] * 255], (y * size + x) * 4);
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

function grainy(size, layers, strength, anisotropy) {
  const height = new Float32Array(size * size), shade = new Float32Array(size * size);
  const made = layers.map(([cells, amount]) => [noise(size, cells), amount]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0;
    for (const [f, amount] of made) v += f(x, y) * amount;
    height[y * size + x] = v;
    shade[y * size + x] = 0.82 + v * 0.18;
  }
  return toTexture(size, height, shade, strength, anisotropy);
}

function damage(size, anisotropy) {   // repair patches and wandering cracks
  const height = new Float32Array(size * size).fill(0.5), shade = new Float32Array(size * size).fill(1);
  const mark = (x, y, h, s) => {
    const i = ((Math.round(y) + size) % size) * size + ((Math.round(x) + size) % size);
    height[i] = h; shade[i] = s;
  };
  for (let p = 0; p < 7; p++) {
    const x0 = rand() * size, y0 = rand() * size, w = 40 + rand() * 120, l = 60 + rand() * 180;
    const s = 0.55 + rand() * 0.25;
    for (let y = 0; y < l; y++) for (let x = 0; x < w; x++) mark(x0 + x, y0 + y, 0.62 + rand() * 0.08, s);
  }
  for (let c = 0; c < 22; c++) {
    let x = rand() * size, y = rand() * size, angle = rand() * 6.3;
    for (let i = 60 + rand() * 260; i > 0; i--) {
      angle += (rand() - 0.5) * 0.6;
      x += Math.cos(angle); y += Math.sin(angle);
      mark(x, y, 0, 0.3); mark(x + 1, y, 0.1, 0.4);
    }
  }
  return toTexture(size, height, shade, 2.5, anisotropy);
}

export function makeTextures(anisotropy) {
  return {
    asphalt: grainy(512, [[256, 0.6], [128, 0.4]], 1.6, anisotropy),
    damage: damage(1024, anisotropy),
    concrete: grainy(512, [[192, 0.35], [48, 0.4], [12, 0.25]], 1.5, anisotropy),
    puddles: grainy(256, [[5, 0.6], [13, 0.3], [40, 0.1]], 1, anisotropy),
    stucco: grainy(256, [[64, 0.6], [24, 0.4]], 1.2, anisotropy),
  };
}
