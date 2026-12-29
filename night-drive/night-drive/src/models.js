import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MATERIALS } from './materials.js';

const NAMES = ['sports_car', 'sedan', 'hatchback', 'police_car', 'sedan_parked', 'hatchback_parked',
  'hotel_coral', 'hotel_mint', 'hotel_lilac', 'palm', 'street_light'];
const loaded = {};

export async function loadModels() {
  const loader = new GLTFLoader();
  await Promise.all(NAMES.map(async (name) => {
    loaded[name] = (await loader.loadAsync(`./models/${name}.glb`)).scene;
    loaded[name].traverse((part) => {   // swap in our PBR version, matched by name
      if (!part.isMesh) return;
      const better = MATERIALS[part.material.name];
      if (better) part.material = better;
      else console.error('No material called', part.material.name);
    });
  }));
}

export const model = (name) => loaded[name].clone();

// Models already face the right way: cars drive towards -Z, hotel fronts face +X
export function wheelsOf(car) {
  return car.children.filter((part) => part.name.startsWith('wheel_'));
}

export function spin(wheels, metres) {
  // slowed to 35% so the spokes don't appear to turn backwards on screen
  for (const wheel of wheels) wheel.rotation.x -= (metres / 0.36) * 0.35;
}
