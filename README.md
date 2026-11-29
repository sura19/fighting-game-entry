# Tidebreak Clash — a two-player fighting game

[![Make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sura19/fighting-game-entry/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sura19/fighting-game-entry/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun bounty "Make the best two-player fighting game"](https://make.fun/c/best-two-player-fighting-game-20261129-1200). Two fighters duel on a lantern pier at dusk — no network, keyboard only, everything drawn and sounded from code.

## The fighters

- **KIKO, the Swift Heron** (teal) — fast jabs and kicks, a long dashing surge, lower damage per hit.
- **BRAM, the Heavy Bear** (orange) — slower, harder hits, a crushing surge, longer recovery.

Same moves, different numbers: the match-up rewards reading your opponent, not mashing.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). Press **Enter** to fight. Best of 3 rounds, 60 seconds a round — KO or the higher health when time runs out takes the round.

| | Player 1 — Kiko | Player 2 — Bram |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Jab (fast, short) | F | K |
| Kick (medium reach) | G | L |
| Surge dash (long reach, slow recovery) | H | ; |

Blocking cuts a hit to chip damage and shows a blue guard flash. Hits freeze the action for a beat (hit-stop), throw sparks, and shake the screen on heavy blows. All sound is synthesized with WebAudio — no audio files.

## What's in the repo

- `main.ts` — the entrypoint (Node 22, stdlib only): copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library. Run it with `MAKEFUN_OUTPUT_DIR=out node main.ts`.
- `game/` — the game as static files: `index.html` plus one-job modules under `src/` (`config.js` move tables, `fighter.js` the fighter state machine, `game.js` the match loop, `stage.js` the pier, `render.js` the fighters and HUD, `particles.js` sparks and dust, `audio.js` synthesized sound, `input.js` keyboard, `demo.js` screenshot staging).
- `screenshots/` — four real renders of the game running in a browser.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.

## Build it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Then serve `out/game/` (or `game/`) and open `index.html` in desktop Chrome.
