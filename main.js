// Tidebreak Clash — boot: fixed-timestep loop, title screen, and the demo
// hook used to stage screenshots (?demo=1..4). Exposes window.__fight so a
// test harness can read the match state and drive it with synthetic keys.

import { createGame, drawGame, gameSnapshot, startMatch, updateGame } from './game.js';
import { stageDemo } from './demo.js';
import { endFrame } from './input.js';
import { ensureAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = createGame();
let frame = 0;
let last = performance.now();
let accumulator = 0;
const STEP_MS = 1000 / 60;

// A screenshot demo (?demo=1..4) starts the match first, then stages a moment.
const params = new URLSearchParams(window.location.search);
const demoNumber = Number(params.get('demo') || 0);
if (demoNumber >= 1 && demoNumber <= 4) {
  startMatch(game);
  stageDemo(game, demoNumber);
}

function loop(now) {
  requestAnimationFrame(loop);
  accumulator += Math.min(100, now - last);
  last = now;
  while (accumulator >= STEP_MS) {
    accumulator -= STEP_MS;
    frame++;
    updateGame(game);
    endFrame();
  }
  drawGame(ctx, game, frame);
}

// First keypress unlocks sound (browsers block audio before a gesture).
window.addEventListener('keydown', () => ensureAudio(), { once: true });
window.addEventListener('pointerdown', () => ensureAudio(), { once: true });

window.__fight = {
  game,
  snapshot: () => gameSnapshot(game),
  startMatch: () => startMatch(game),
  update: () => { updateGame(game); endFrame(); },
  // Drive the game with synthetic key events, the way a test harness does.
  press: (code) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
  },
  hold: (code) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
  },
  release: (code) => {
    window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
  },
};

requestAnimationFrame(loop);
