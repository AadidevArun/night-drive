import * as THREE from 'three';

// Every material in the game lives here. Each one has its own roughness.
const std = (color, roughness, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const glow = (color, roughness, strength = 1) =>
  new THREE.MeshStandardMaterial({ color: 0x050505, emissive: color, emissiveIntensity: strength, roughness });
const paint = (color, roughness, metalness, clearcoatRoughness) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, metalness, clearcoat: 1, clearcoatRoughness });

export const MATERIALS = {
  // car paint: coloured base under a glossy clear coat
  paint_red: paint(0xeb2350, 0.32, 0.55, 0.03),
  paint_blue: paint(0x2878dc, 0.34, 0.5, 0.05),
  paint_teal: paint(0x1ebeaa, 0.36, 0.45, 0.06),
  paint_white: paint(0xebeef5, 0.3, 0.1, 0.08),
  black: paint(0x0b0b10, 0.26, 0.3, 0.04),

  // car parts
  tyre: std(0x0c0c10, 0.95),
  rim: std(0xc8cddc, 0.22, 1),
  glass: std(0x0a1020, 0.05),
  head: glow(0xfff4c8, 0.11),
  tail: glow(0xff1e28, 0.14),
  police_red: glow(0xff1923, 0.16),
  police_blue: glow(0x1e5aff, 0.18),
  plate: glow(0xf4e04d, 0.52, 0.5),

  // hotels: matte walls, smooth windows
  hotel_coral_wall: std(0xe17882, 0.86),
  hotel_mint_wall: std(0x6ebeaa, 0.89),
  hotel_lilac_wall: std(0x8c73c8, 0.92),
  hotel_coral_neon: glow(0x5af0ff, 0.38),
  hotel_mint_neon: glow(0xff50be, 0.4),
  hotel_lilac_neon: glow(0xffbe46, 0.42),
  lit: glow(0xffd68c, 0.09, 0.9),
  dark: std(0x141c32, 0.07),

  // street
  bark: std(0x8c5f3e, 0.97),
  leaf: new THREE.MeshStandardMaterial({ color: 0x20a56c, roughness: 0.62, side: THREE.DoubleSide }),
  pole: std(0x8a90a8, 0.28, 1),
  lamp: glow(0xffcd82, 0.2),
  tarmac: std(0x3a3c46, 0.78),
  pavement: std(0x4a4560, 0.83),
  seafront: std(0x6b5f73, 0.81),
  edge_line: glow(0xc9c9d6, 0.56),
  dash: glow(0xffd34d, 0.58),

  // sea and sky
  water: std(0x0d3b66, 0.17),
  glint: glow(0x6fb7e8, 0.13),
  moon: glow(0xfff6d8, 0.99),
};
for (const [name, material] of Object.entries(MATERIALS)) material.name = name;
MATERIALS.moon.fog = false;

