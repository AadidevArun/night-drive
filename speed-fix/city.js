import * as THREE from 'three';
import { LOOP, BEHIND, FAST } from './config.js';
import { addHerd } from './herd.js';
import { model } from './models.js';
import { MATERIALS } from './materials.js';
import { bake, bakedMaterial } from './bake.js';
import { rand } from './textures.js';
import { neonSign } from './night.js';
import { SHARP } from './post.js';

const HOTELS = [
  { name: 'hotel_coral', w: 10, floors: 4 },
  { name: 'hotel_mint', w: 11, floors: 6 },
  { name: 'hotel_lilac', w: 9, floors: 8 },
];
const CAR_COLORS = [0x2878dc, 0x1ebeaa, 0xd8dbe4, 0xf2a52a, 0x7a3fd0, 0x2b2f3a, 0x3fae52];

// spots along a line at distance x from the middle of the road, one every "gap" metres
const row = (x, gap, shift, extra = () => ({})) =>
  Array.from({ length: Math.floor(LOOP / gap) }, (_, i) => ({ x, z: BEHIND - i * gap - shift, ...extra(i) }));

export function buildCity(scene) {
  const solid = bakedMaterial();

  // hotels, plus their windows as two herds: lit and dark
  const hotels = [[], [], []], lit = [], dark = [];
  for (let i = 0; i < LOOP / 14; i++) {
    for (const [kind, x, z] of [[i % 3, -17, BEHIND - i * 14], [(i * 2 + 1) % 3, -30, BEHIND - i * 14 - 5]]) {
      hotels[kind].push({ x, z });
      const { w, floors } = HOTELS[kind];
      for (let f = 0; f < floors; f++) {
        const y = f * 3 + 1.7;
        const pane = (dx, dz, size) => (rand() < 0.5 ? lit : dark).push({ x: x + dx, y, z: z + dz, size });
        for (const side of [-1, 1]) for (let c = 0; c < 3; c++) {
          pane(4.03, side * (w * 0.14 + 0.6 + c * w * 0.12), [0.12, 1.3, w * 0.08]);
        }
        for (const dx of [-2.4, 0, 2.4]) pane(dx, w / 2 + 0.03, [1.2, 1.3, 0.12]);   // end wall
      }
    }
  }
  HOTELS.forEach((h, k) => addHerd(scene, bake(model(h.name)), solid, hotels[k]));
  const signs = [['THE MARLINA', '#2ff3ff'], ['VELOUR TIDE', '#ff3fb4'], ['OSPREY ZED', '#ffb52e']];
  signs.forEach(([text, color], k) => {
    const mesh = addHerd(scene, new THREE.PlaneGeometry(4.8, 1.2), neonSign(text, color),
      hotels[k].filter((h) => h.x === -17).map((h) => ({ x: -10.4, y: 4.8, z: h.z + 2 })));
    mesh.layers.enable(SHARP);
  });
  const pane = new THREE.BoxGeometry(1, 1, 1);
  addHerd(scene, pane, MATERIALS.lit, lit);
  addHerd(scene, pane, MATERIALS.dark, dark);

  // palms: each one a bit different
  const vary = () => {
    const wide = 0.9 + rand() * 0.2;
    return { turn: rand() * 6.28, tiltX: (rand() - 0.5) * 0.16, tiltZ: (rand() - 0.5) * 0.16,
      size: [wide, 0.75 + rand() * 0.55, wide] };
  };
  const palms = (FAST ? [-9.5, 9.5, -22] : [-9.5, 9.5, -22, -41, -45, -49]).flatMap((x, i) => row(x, 6, i % 2 * 3, vary));
  addHerd(scene, bake(model('palm')), bakedMaterial({ side: THREE.DoubleSide }), palms);

  const lamps = (FAST ? [-7.9, 7.9] : [-7.9, 7.9, -22.8, -39]).flatMap((x) => row(x, 6, 1.5, () => ({ turn: x === 7.9 ? Math.PI : 0 })));
  addHerd(scene, bake(model('street_light')), solid, lamps);

  // parked cars: two shapes, many colours
  const paintwork = bakedMaterial({ car: true });
  const parked = [[], []];
  (FAST ? [[-6.4, 12], [6.4, 12]] : [[-6.4, 6], [6.4, 6], [-24.8, 9], [-37, 9]]).forEach(([x, gap]) => {
    for (const spot of row(x, gap, 0, () => ({ turn: x > 0 ? Math.PI : 0 }))) {
      spot.color = CAR_COLORS[Math.floor(rand() * CAR_COLORS.length)];
      parked[rand() < 0.5 ? 0 : 1].push(spot);
    }
  });
  addHerd(scene, bake(model('sedan_parked')), paintwork, parked[0]);
  addHerd(scene, bake(model('hatchback_parked')), paintwork, parked[1]);
  return { palms: palms.length, lamps: lamps.length, parked: parked[0].length + parked[1].length,
    windows: lit.length + dark.length };
}
