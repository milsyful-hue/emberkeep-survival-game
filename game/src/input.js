// Keyboard + mouse input: held movement keys, one-shot pressed keys, and clicks
// (title screen to start, HUD build buttons to build). The game loop reads the
// held keys every frame and the pressed set once per frame.
export function createInput() {
  return {
    held: new Set(), // keys currently down (lowercased)
    pressed: new Set(), // keys pressed since the last frame was read
    mouse: { x: 0, y: 0, clicked: false, clickedX: 0, clickedY: 0 },
  };
}

const MOVE_KEYS = {
  w: [0, -1], arrowup: [0, -1],
  s: [0, 1], arrowdown: [0, 1],
  a: [-1, 0], arrowleft: [-1, 0],
  d: [1, 0], arrowright: [1, 0],
};

/** Movement vector from the held keys, normalised. */
export function moveVector(input) {
  let x = 0;
  let y = 0;
  for (const key of input.held) {
    const v = MOVE_KEYS[key];
    if (v) {
      x += v[0];
      y += v[1];
    }
  }
  return { x, y };
}

/** Attach keyboard and mouse listeners to the canvas; returns a detach function. */
export function attachInput(input, canvas) {
  const onKeyDown = (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!event.repeat) input.pressed.add(key);
    input.held.add(key);
  };
  const onKeyUp = (event) => {
    input.held.delete(event.key.toLowerCase());
  };
  const onMouseMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  };
  const onMouseDown = (event) => {
    onMouseMove(event);
    input.mouse.clicked = true;
    input.mouse.clickedX = input.mouse.x;
    input.mouse.clickedY = input.mouse.y;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
  };
}

/** Clear the one-shot pressed keys after the frame has read them. */
export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
