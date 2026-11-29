// Tidebreak Clash — keyboard input for both players.
// Tracks which keys are held and which were just pressed this frame, so the
// game can tell "hold S to block" apart from "tap F to jab".

const heldKeys = new Set();
const pressedKeys = new Set();
let anyKeyCallback = null;

window.addEventListener('keydown', (event) => {
  // Arrow keys and space would scroll the page; the game owns them.
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
    event.preventDefault();
  }
  if (!event.repeat) pressedKeys.add(event.code);
  heldKeys.add(event.code);
  if (anyKeyCallback) anyKeyCallback(event.code);
});

window.addEventListener('keyup', (event) => {
  heldKeys.delete(event.code);
});

window.addEventListener('blur', () => {
  heldKeys.clear();
  pressedKeys.clear();
});

/** True while the physical key is down. */
export function isHeld(code) {
  return heldKeys.has(code);
}

/** True only on the frame the key went down. */
export function wasPressed(code) {
  return pressedKeys.has(code);
}

/** Call once per game tick, after the game has read the presses. */
export function endFrame() {
  pressedKeys.clear();
}

/** The title screen uses this to wake up on any key. */
export function onAnyKey(callback) {
  anyKeyCallback = callback;
}
