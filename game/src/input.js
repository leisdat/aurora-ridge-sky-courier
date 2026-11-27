// input.js — keyboard and mouse flight controls, read once per frame.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    pitch: 0, roll: 0, throttleDelta: 0,
    cameraPressed: false, restartPressed: false, startPressed: false,
    mouseSteer: false,
  };
  let mouseX = 0.5, mouseY = 0.5, mouseDown = false;

  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.key.toLowerCase());
    if (e.key.toLowerCase() === 'c') state.cameraPressed = true;
    if (e.key.toLowerCase() === 'r') state.restartPressed = true;
    if (e.key === 'Enter' || e.key === ' ') state.startPressed = true;
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove', (e) => {
    mouseX = e.clientX / innerWidth;
    mouseY = e.clientY / innerHeight;
  });
  canvas.addEventListener('pointerdown', () => { mouseDown = true; state.startPressed = true; });
  addEventListener('pointerup', () => { mouseDown = false; });

  // Sample the held keys (and the mouse, when held) into control deflections.
  state.sample = () => {
    let pitch = 0, roll = 0, throttleDelta = 0;
    // Kind, readable mapping: Up climbs, Down descends (not a real stick's
    // inverted elevator), Left/Right and A/D bank, W/S work the throttle.
    if (keys.has('arrowup')) pitch += 1;
    if (keys.has('arrowdown')) pitch -= 1;
    if (keys.has('arrowleft') || keys.has('a')) roll -= 1;
    if (keys.has('arrowright') || keys.has('d')) roll += 1;
    if (keys.has('w')) throttleDelta += 1;
    if (keys.has('s')) throttleDelta -= 1;
    if (keys.has('shift')) throttleDelta += 1;
    if (mouseDown) {
      roll += (mouseX - 0.5) * 2.2;
      pitch += (0.5 - mouseY) * 1.8;
    }
    state.pitch = Math.max(-1, Math.min(1, pitch));
    state.roll = Math.max(-1, Math.min(1, roll));
    state.throttleDelta = Math.max(-1, Math.min(1, throttleDelta));
  };
  state.takeCamera = () => { const v = state.cameraPressed; state.cameraPressed = false; return v; };
  state.takeRestart = () => { const v = state.restartPressed; state.restartPressed = false; return v; };
  state.takeStart = () => { const v = state.startPressed; state.startPressed = false; return v; };
  return state;
}
