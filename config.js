// Tidebreak Clash — shared constants and the move tables for both fighters.
// Every number that shapes the match-up lives here, so tuning never touches
// the simulation code in fighter.js or game.js.

// Canvas and arena.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_Y = 596; // top of the pier deck, where feet stand
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 0.85;
export const WALK_SPEED = 3.4;
export const JUMP_SPEED = 15.5;

// Match rules.
export const MAX_HEALTH = 100;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const ROUND_INTRO_FRAMES = 95; // "ROUND 1" banner before "FIGHT!"
export const ROUND_END_FRAMES = 130; // pause on K.O. / TIME UP before the next round
export const CHIP_FRACTION = 0.15; // damage a blocked hit still deals

// A move: reach in pixels, damage, frame timings, knockback and hit-stop.
// startup = frames before the hitbox turns on, active = frames it stays on,
// recovery = frames after it turns off before the fighter can act again.
export const MOVE_KINDS = ['jab', 'kick', 'surge'];

/** @typedef {{range:number, damage:number, startup:number, active:number, recovery:number, knockback:number, hitstop:number, lunge:number}} MoveSpec */

export const FIGHTERS = {
  kiko: {
    id: 'kiko',
    name: 'KIKO',
    title: 'the Swift Heron',
    color: '#19c8b9',
    dark: '#0e7d75',
    light: '#8ff5e8',
    skin: '#f2c79b',
    height: 132,
    width: 46,
    walkSpeed: 3.9,
    jumpSpeed: 16.5,
    moves: {
      jab:   { range: 62,  damage: 4,  startup: 4,  active: 3, recovery: 8,  knockback: 2.5, hitstop: 4,  lunge: 6 },
      kick:  { range: 92,  damage: 7,  startup: 8,  active: 4, recovery: 14, knockback: 5,   hitstop: 7,  lunge: 10 },
      surge: { range: 118, damage: 11, startup: 12, active: 5, recovery: 22, knockback: 9,   hitstop: 11, lunge: 210, cooldown: 95 },
    },
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Heavy Bear',
    color: '#f08a1d',
    dark: '#9a5510',
    light: '#ffd28a',
    skin: '#e8b083',
    height: 148,
    width: 62,
    walkSpeed: 2.8,
    jumpSpeed: 14.0,
    moves: {
      jab:   { range: 68,  damage: 6,  startup: 6,  active: 3, recovery: 12, knockback: 3.5, hitstop: 5,  lunge: 5 },
      kick:  { range: 102, damage: 10, startup: 11, active: 4, recovery: 20, knockback: 7,   hitstop: 9,  lunge: 8 },
      surge: { range: 126, damage: 15, startup: 16, active: 5, recovery: 28, knockback: 12,  hitstop: 13, lunge: 185, cooldown: 115 },
    },
  },
};

// Keyboard bindings. Player 1: WASD + F/G/H. Player 2: arrows + K/L/; (+numpad).
export const CONTROLS = {
  p1: {
    label: 'PLAYER 1',
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', kick: 'KeyG', surge: 'KeyH',
    hint: 'A/D move · W jump · S block · F jab · G kick · H surge',
  },
  p2: {
    label: 'PLAYER 2',
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'KeyK', kick: 'KeyL', surge: 'Semicolon',
    hint: '←/→ move · ↑ jump · ↓ block · K jab · L kick · ; surge',
  },
};
