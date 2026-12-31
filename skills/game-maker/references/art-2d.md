# 2D art in code: depth, light, material

`assets/starter/src/art.js` draws all of this on a canvas with no image files. The three samples show it in use: a side view (`platformer.js`), a top view in the dark (`survivor.js`) and a board (`match3.js`). Take colours from the theme (`art-direction.md`).

## The order of a frame

Back to front. Skipping a step is fine; changing the order usually is not.

| Step | Call | What it adds |
|---|---|---|
| 1 | `sky(g,v,stops)`, `stars`, `disc`, `clouds` | The far background |
| 2 | `ridge(g,v,cam,{depth,…})` two or three times, `haze` between | Distance |
| 3 | `tileset(…)` → `ground(g,solid,x0,x1,y0,y1)` | The level |
| 4 | `shadow` or `castShadow`, then things, `sprite` + `stamp` | The cast |
| 5 | `L.begin(g,ambient)`, `L.add(x,y,r,colour)`, `L.end(g)` | Light and dark |
| 6 | anything that must read in the dark, then `j.draw(g)` | Eyes, shots, sparks |
| 7 | `motes(…,{depth:1.3})`, a `ridge` with `depth` above 1 | A near layer |
| 8 | `vignette(g,v,colour)` | Focus on the middle |

## Depth

- A layer with `depth` 0.1 barely moves, 0.5 moves at half the camera's speed, above 1 it passes in front. **Three layers behind and one in front** read as a deep space.
- Far layers are lighter, bluer and plainer; near layers are darker and more detailed. `haze` between two layers does most of this for free.
- `ridge` takes `shape:'hill' | 'pine' | 'roof'` or your own function that adds a path; the starter's front layer of grass blades is written that way.

## Light

`Lights` darkens the whole picture to an `ambient` colour, except round each light, then adds a soft bloom.

- Draw the world at **full brightness**; the ambient colour decides how dark the night is. Dusk: a mid blue such as `#8f99de`. A dark field with one lamp: near black such as `#101b22`.
- Give every light a reason: a lamp, a pickup, a shot, a doorway. Flicker the radius by one or two percent.
- What you draw after `L.end()` ignores the darkness. Enemy eyes drawn there are seen before the body is, which is fair warning and good atmosphere at once.
- `castShadow(g,x,y,r,lightX,lightY)` throws a shadow away from the lamp. It ties each thing to the ground and to the light.

## Material

- **Outline.** `sprite(key,w,h,draw,{outline:theme.outline})` draws a thing once, adds an even dark line round it and keeps the picture; `stamp(g,s,x,y,scale,rotation,flip)` puts it on screen. One line weight across the cast holds a busy screen together. Animate by moving, squashing and rotating the stamp, and draw only small moving parts (legs, wings) live.
- **Ground.** `tileset(32,{fill,cap,…})` reads the level's own grid and gives each cell rounded outer corners, a cap on exposed tops (grass, snow, moss), darker material with depth and a few specks. The level text stays the only source of truth.
- **Surface.** Flat colour is the usual reason a canvas game looks unfinished. Give large areas one of: a soft gradient, a few specks or blades, or a repeated patch drawn once (see the meadow in `survivor.js`).
- **Highlight.** One light patch on the upper left of each thing, the same side everywhere.

## Performance

- Anything that does not change shape goes through `sprite` and is drawn once. Stamping is cheap; hundreds per frame are fine.
- The light pass runs at half resolution. Keep it under about 60 lights; skip lights that are off screen.
- Gradients are created per frame; a few dozen are fine, hundreds are not. Use `glow` for a few important things only.
- Cap the pixel ratio at 2 (the runner does).

## Common mistakes

| What you see | Cause | Fix |
|---|---|---|
| The hero is lost in the picture | Scenery as bright or saturated as the cast | Run `checkTheme`; lower the scenery, or add an outline |
| Everything looks grey after adding light | Ambient too dark and too grey | A coloured ambient (blue, green), brighter base art |
| The picture flickers or crawls when scrolling | Fine detail on a far layer | Far layers stay plain |
| Things float | No contact shadow | `shadow` under everything that stands |
| It looks like the sample | Same layers, same shapes, new colours | Change the material and the shapes (`art-direction.md`) |
