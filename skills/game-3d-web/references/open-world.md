# An open map in the browser

For a 3D game where the player walks freely between places instead of along one track. The rules side (zones, monsters, levels, loot) is in the `game-maker` skill, `references/depth.md` and `assets/systems/world.js`; this page is the drawing side.

## One height function

Write the ground as `height(x,z)` in its own module and use it for the terrain mesh, for placing every prop, and for standing every character each frame. Build it from a few sines for dunes or hills, multiplied by a mask that falls to zero where things are built (the town, a camp, ruins), so buildings sit on flat ground without any special cases. A pit or a plateau is one more term.

Terrain: a plane of about 300 by 300 segments, heights from the function, vertex colours from the function too (lit side and shaded side of each slope, then a tint per zone that fades at the zone's edge). A tiling normal map adds the small ripples. Players recognise a zone by its ground colour before they can read its name.

## Build late, show one land at a time

Hang each land on its own group and build it the first time the player enters. Startup stays short, and switching modes is two `visible` flags. Scenery builders take the parent group and the height function as arguments so they do not care which land they are in.

## Landmarks over detail

Each zone gets one landmark that shows above the horizon from 100 m: a ring of stakes and tents, rows of broken columns with a standing arch, a crown of tall dark stones with a coloured light. Ten large readable shapes beat two hundred small ones, and cost a tenth of the draw calls. A distant mountain ring without fog closes the horizon.

## Drawing many creatures

- A pool per species, sized for the most that can be near at once (8 is usually enough); rules simulate all of them, the view draws those within about 75 m.
- Fade-in on spawn (scale up over 0.8 s) and sink on death hide the pool.
- Health bars only for what is awake or targeted. A ring on the ground under the target, sized to the creature.
- Names of dropped items float over them in their rarity colour; a short beam of light makes a rare drop visible across the field. Keep beams under 4 m or they take over the picture.

## A small map

A 2D canvas, north up: the world as a disc, zones as coloured discs, awake enemies as red dots, the player as an arrow. Redraw four times a second.

## Checks

Teleport the test hook to each zone and screenshot it; step the game until a creature's strike lands and screenshot that frame (`until(fn)` on the test hook runs frames without drawing, then draws once). Look at every picture: the landmark is visible, the creature is large enough to tap, the ground does not swallow it.
