// terrain.js — the Aurora Ridge world: a seeded coastal valley, its runway
// and the golden courier rings. Pure data and maths, no drawing in here.

export const WORLD = {
  length: 12000,          // metres of valley, north end is the sea
  runwayZ: 10200,         // runway centre distance ahead of the start
  runwayLength: 1500,
  runwayWidth: 46,
  seaZ: 11400,            // beyond this the ground is open water
  ridgeBase: 260,         // how high the side ridges rise, in metres
};

// Small deterministic hash noise so the ridges look the same every flight.
export function hashNoise(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function smoothNoise(x) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hashNoise(i) * (1 - u) + hashNoise(i + 1) * u;
}

// Height of the terrain surface (metres) at lateral x and distance z.
// The valley floor is flat near the centre line; ridges climb on both sides.
export function terrainHeight(x, z) {
  const ax = Math.abs(x);
  const valley = Math.max(0, ax - 320);
  const ridge = (valley / 900) ** 1.6 * WORLD.ridgeBase;
  const bumps = smoothNoise(z * 0.004 + ax * 0.002) * 26 * Math.min(1, valley / 300);
  if (z > WORLD.seaZ) return -12;
  return ridge + bumps;
}

// Ground colour name at a point, used by the renderer to paint strips.
export function terrainKind(x, z) {
  if (z > WORLD.seaZ) return 'sea';
  const h = terrainHeight(x, z);
  if (h > 150) return 'snow';
  if (h > 70) return 'rock';
  if (Math.abs(x) > 700) return 'forest';
  if (z > WORLD.seaZ - 500) return 'beach';
  return 'meadow';
}

// The courier course: eight golden rings threading the valley, then home.
export const RINGS = [
  { x: 0,    y: 150, z: 1400 },
  { x: -170, y: 185, z: 2600 },
  { x: 150,  y: 160, z: 3800 },
  { x: 40,   y: 230, z: 5000 },
  { x: -230, y: 195, z: 6200 },
  { x: 190,  y: 240, z: 7400 },
  { x: -60,  y: 175, z: 8600 },
  { x: 0,    y: 130, z: 9600 },
];
export const RING_RADIUS = 46;

// A few ridge villages and a lighthouse, drawn as landmarks by the renderer.
export const LANDMARKS = [
  { x: -520, z: 2100, kind: 'village' },
  { x: 560,  z: 4300, kind: 'village' },
  { x: -480, z: 6900, kind: 'village' },
  { x: 300,  z: 11250, kind: 'lighthouse' },
];
