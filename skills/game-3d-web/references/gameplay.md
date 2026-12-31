# Gameplay and architecture

## Loop
- Simulate at a fixed 1/60 s with an accumulator and draw on `requestAnimationFrame`. 60, 90 and 120 Hz screens must give the same speed and the same collisions.
- Clamp `dt` to 0.1 s, or the game skips ahead when the tab comes back.
- Keep `step(dt)` (rules) apart from `place()` (objects, camera) and `draw()` (render, HUD). Tests can then run thousands of steps without waiting for real time.

## Endless street
- Split into segments (`CH` = 40 m) and reuse `COUNT` of them. Each segment is generated from a seed based on its index, never `Math.random`, so a visual bug can always be reproduced.
- One `InstancedMesh` per kind of object. Thousands of windows, railings and leaves cost one draw call per kind per segment.
- Call `computeBoundingSphere()` after moving instances, or objects vanish at the screen edge.

## Fairness
- When spawning cars: no overlaps, and at most 2 cars across 4 lanes in any 16 m, so there is always a way through.
- After a crash you need immunity time AND the cars pushed apart. With immunity alone, the same car hits again when it ends.
- Hitboxes slightly smaller than the art. Players forgive a lucky escape, not an unfair loss.
- Raise difficulty through one variable (speed by distance), with a ceiling.

## Camera and controls
- Portrait: camera higher and further back, wider FOV, following sideways almost as much as the car (0.95), or the car leaves the frame near the edge.
- Dragging uses movement relative to the touch point; never jump to the finger. Add arrow keys and WASD.
- Buttons at least 44 px, clear of the notch with `env(safe-area-inset-*)`, `touch-action:none` on the page.
- Clear key state when the window loses focus.

## Other genres
Keep `fx.js`, `noise.js`, `sky.js`, `post.js`, `models.js`. Replace `world.js` (the scene) and the state and `step()` in `main.js`. `road.js` works for any plane at y = 0 (a court, a lake); for uneven or tilted surfaces drop planar reflection and use an environment map.

## Sound
Both samples have it, see `src/sound.js` (engine, waves, impacts). To add more: create the `AudioContext` after the first touch (browsers block autoplay) and keep a mute button.
