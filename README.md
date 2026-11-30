# Spanwright — build it, break it, fly it

[![make.fun bounty](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/17T-ProGimank/makefun-physics-sandbox-game/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/17T-ProGimank/makefun-physics-sandbox-game/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

An entry for the make.fun bounty [Make the best physics sandbox game](https://make.fun/c/best-physics-sandbox-game-20261129-0300).
Play it with the referral link: https://make.fun/r/m4psg5rh (referral code `m4psg5rh`).

## The game

**Spanwright** is a 2D physics sandbox where you build structures and machines
out of timber, rope, wheels, balloons and thrusters — then press TEST and watch
gravity decide whether your idea stands, rolls, flies, or snaps apart.

- **Build** with the toolbar: drag to lay beams and ropes between joints, click
  to drop blocks, wheels, balls, balloons and thrusters. Everything snaps to a
  grid, every part costs budget points, and beams really do break when the
  strain gets too high.
- **Test** with one click (or Space): a verlet physics engine runs gravity,
  collisions, rolling wheels, lifting balloons and firing thrusters live.
- **Break and improve**: a snapped bridge is not a failure, it is feedback —
  undo, brace it, lighten it, and test again.
- **Five challenges**: Gap Runner (bridge the gap, roll the cart to the flag),
  Sky Crate (lift the crate above the cloud line), Star Tower (reach the star
  line and hold it for 5 seconds), Wrecking Yard (smash the tower, drop the
  star crate with the wrecking ball), and Free Yard (no goal — smash boulders
  and stack junk). Each win earns 1–3 stars based on how cheaply you built it.

## Round 2 — camera zoom + Wrecking Yard

Round 1's screenshots were mostly empty sky, with the action squeezed into the
bottom of the frame. Round 2 fixes the framing, not the game: a zoom camera
frames the build zone at ~1.7x so bridges, towers and carts fill the screen,
following the cart or crate while testing; collapses throw twice the dust and
sparks with a harder screen shake; and a new fifth level, **Wrecking Yard**,
starts with a tall tower, a gold star crate on top, and a wrecking ball
hanging from a crane — smash the tower, drop the star. All four screenshots
were re-staged and re-taken as real renders of the new code.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080). Mouse: drag beams/ropes, click to place parts, Eraser
to remove. Keys: `1–7` pick a part, `Space` test/stop, `Z` undo, `R` reset,
`Esc` stop testing. No network, no build step — every file the game loads
lives under `game/`.

## How it is built

A hand-written verlet physics engine (`game/src/physics.js`: particles,
breakable distance constraints, segment and circle collisions), parts that
compile down to that engine (`game/src/parts.js`), five levels with real win
conditions (`game/src/levels.js`), a zoom camera that follows the action
(`game/src/camera.js`), canvas rendering with wood grain, rope sag and dust
(`game/src/render.js`), a DOM toolbar (`game/src/toolbar.js`), synthesised
WebAudio blips (`game/src/audio.js`), and deterministic screenshot presets
(`game/src/shots.js`). All original code, art and names.
