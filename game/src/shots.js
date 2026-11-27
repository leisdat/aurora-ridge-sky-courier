// shots.js — deterministic set-ups for the maker's own screenshots.
// ?shot=<name> parks the Kestrel in a composed, playable moment; the game
// still runs live from there, nothing is faked or composited.

export function setupShot(name, plane, mission) {
  mission.phase = 'flying';
  if (name === 'start') {
    // Title over the valley tour: main.js title phase takes over.
    mission.phase = 'title';
    plane.y = 165; plane.z = 500; plane.speed = 64;
    return { camera: 'chase' };
  }
  if (name === 'cockpit') {
    plane.x = -40; plane.y = 168; plane.z = 760;
    plane.speed = 68; plane.throttle = 0.7; plane.roll = -6; plane.pitch = 2;
    mission.nextRing = 0; mission.score = 0;
    mission.message = 'Ring 1 ahead — fly through the gold circle!';
    return { camera: 'cockpit' };
  }
  if (name === 'chase') {
    plane.x = 120; plane.y = 205; plane.z = 3150;
    plane.speed = 76; plane.throttle = 0.8; plane.roll = 14; plane.pitch = 4;
    mission.nextRing = 2; mission.ringsFlown = 2; mission.score = 940;
    mission.message = 'Ring 3 ahead — bank left over the ridge village.';
    return { camera: 'chase' };
  }
  if (name === 'runway') {
    plane.x = 6; plane.y = 36; plane.z = 9280;
    plane.speed = 38; plane.throttle = 0.28; plane.roll = 0; plane.pitch = -3;
    mission.nextRing = 8; mission.ringsFlown = 8; mission.score = 3640;
    plane.fuel = 31;
    mission.message = 'On final — runway ahead, ease her down under 120 km/h.';
    return { camera: 'chase' };
  }
  return { camera: 'chase' };
}
