# The 3D starter: what is where, and phone performance

Read this when you are about to change the starter's code, or when the game is slow.

## What the starter contains

**Adventure sample** (`src/adventure/`)

| File | Role |
|---|---|
| `rules.js` | All rules: island shape, collision, jumping, batteries, enemies, bot. Pure data, runs in Node |
| `scene.js` | Ground, water, grass, trees, rocks, lighthouse, items, particles |
| `main.js` | Orbit camera, virtual stick, HUD, sound |
| `../character3d.js` | Clip blending, foot-speed matching, blinking, expressions |

**Driving sample and shared parts** (`src/`)

| File | Role |
|---|---|
| `src/main.js` | State, rules in `step()`, camera, controls, HUD, automatic resolution |
| `src/world.js` | Street built in segments, trees, parked mopeds, people, spray |
| `src/models.js`, `src/models/` | GLB loading, car materials, spinning wheels, recolouring |
| `src/atlas.js` | Shop signs, façades and windows drawn on canvas: change the text, change the street |
| `src/film.js` | Film script (open with `?film`) |
| `src/road.js` | Asphalt, damp film, puddles, tyre tracks, reflection |
| `src/sky.js` | HDR sky, sun, shadows |
| `src/materials.js` | Worn surfaces, light through leaves |
| `src/sound.js` | Synthesised sound |
| `src/noise.js` | Noise and normal textures from code |
| `src/post.js` | AO, sun rays, motion blur, colour grade |
| `src/fx.js` | 0..1 switches for the 12 effects |

`build.mjs` packs everything, models included, into one HTML of about 2.3 MB. Do not open the source `index.html` over `file://`: the browser blocks modules and the page stays white.

## Phone performance

- Watch `renderer.info.render`: the starter uses about 320 draw calls and 830 thousand triangles with everything on (shadow and reflection passes included), about 520 thousand without reflection. The most expensive part is reflection (a second scene render), then shadows.
- On weak devices reduce in this order: resolution, reflection, AO, shadow map size. The sample lowers resolution when over half the frames fall below 42 FPS, then turns off reflection, AO and sun rays.
- Do not allocate objects per particle or per car inside the loop.

