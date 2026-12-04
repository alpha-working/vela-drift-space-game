// Keyboard and mouse input: thrust keys, scan/survey actions, waypoint clicks.

export function createInput(canvas, onWaypoint) {
  const input = {
    up: false, down: false, left: false, right: false, boost: false,
    scanPressed: false, actPressed: false,
  };
  const keys = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'boost', ShiftRight: 'boost',
  };
  window.addEventListener('keydown', (e) => {
    if (keys[e.code]) {
      input[keys[e.code]] = true;
      e.preventDefault();
    }
    if (e.code === 'Space') {
      input.scanPressed = true;
      e.preventDefault();
    }
    if (e.code === 'KeyE' || e.code === 'Enter') input.actPressed = true;
  });
  window.addEventListener('keyup', (e) => {
    if (keys[e.code]) input[keys[e.code]] = false;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    onWaypoint(x, y);
  });
  return input;
}

export function consumePresses(input) {
  const presses = { scan: input.scanPressed, act: input.actPressed };
  input.scanPressed = false;
  input.actPressed = false;
  return presses;
}
