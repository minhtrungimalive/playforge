---
name: game-graphics-12
description: Takes game or 3D scene graphics from flat colours to near-realistic with 12 specific techniques in the right order (procedural noise, normal, roughness, ambient occlusion, HDRI sky, soft shadows, planar reflection, subsurface scattering, particles, volumetric light, motion blur, colour grade). Use when someone says "make it realistic", "better graphics", says a game looks flat, fake or toy-like, a wet road looks like plastic, dark stripes appear on screen, or mentions any of the 12 techniques with Three.js, WebGL, Unity, Unreal or Godot.
---

# 12 graphics keywords for 3D games

"Make it more realistic" is vague. Translate it into the techniques below, do them one at a time, and compare screenshots of each.

## Order and reason

Materials first, light second, camera last. Beautiful light on a perfectly smooth surface still looks fake, and grading too early has to be redone every time the light changes.

| # | Keyword | What the eye sees | Sign it is right |
|---|---|---|---|
| 1 | Procedural noise | A grey slab becomes a road | No repeating tiles from a distance |
| 2 | Normal maps | Potholes and cracks stand out | Highlights break along the surface, tilted to match the sun |
| 3 | Roughness map | Wet parts shine, dry parts do not | Three layers visible: dry, damp with vertical blur, clear puddles. If it looks like plastic it is wrong; see "Wet road" |
| 4 | Ambient occlusion | Dark under cars and awnings | Objects sit on the ground; no black outline around them |
| 5 | HDRI sky | Sunset tints the whole scene | Sky-facing and sun-facing sides differ in colour |
| 6 | Soft shadows | House and tree shadows on the road | Soft edges, no shimmer when the camera moves |
| 7 | Planar reflection | A flooded road becomes a mirror | Object feet meet their reflections |
| 8 | Subsurface scattering | Leaves glow against the sun | Only glows when looking towards the sun |
| 9 | Particles | Water sprays from the wheels | Only sprays when the wheel is in a puddle |
| 10 | Volumetric light | Sun through the trees | Rays spread from the sun and are cut by objects |
| 11 | Motion blur | Now it looks fast | The sides blur, the player's car stays sharp |
| 12 | Colour grade | The game becomes a film | Shadows keep detail, the sky is not burnt out |

## How to work

1. Take a reference shot from a fixed angle with a fixed random seed. Every later shot uses the same angle.
2. Check the project's real engine and version. Read `references/recipes.md`: formulas for each technique, starting values, common faults, changed Three.js APIs, and a table for Unity, Unreal and Godot.
3. Do the techniques in order. Each gets a 0..1 switch for comparison and for weak devices.
4. After each: shoot, place it beside the previous shot, check the "Sign it is right" column. No visible difference means it is not done, usually because the shader did not run or the strength is too low.
5. Finish with before/after shots and the cost (draw calls, FPS on a real device if measured).

If the `game-3d-web` skill is present, copy its `assets/starter/`: all 12 techniques are there with switches, and `scripts/shoot.py --ladder` takes the 13 steps automatically.

## Shared standard

Choose techniques by the style the user wants; it is not always all 12. The shared bar for visuals and performance is Gate D in `references/standard.md` of the `game-maker` skill, if present.

## When all 12 are on and it still looks fake

Twelve techniques cannot save a poor object. Check in this order: the main subject's model (use a real one), what the shiny objects reflect, everyday detail (signs with text, parked mopeds, people, stains), and only then the grade.

## When you do not need all 12

- The user asked about one technique: do that one and what it depends on (7 needs 3 to know where it is wet; 5 needs PBR materials).
- Little time, biggest difference: 5, 6, 3, 12.
- Weak phones: drop 7 first, then 4.
- Deliberately cartoon or low-poly: keep 5, 6, 12, drop 1 and 2.

## A prompt template for users

*"Add [keyword] to [object] so that [what the eye sees]. Give it an on/off switch and take before and after shots."*

For example: *"Add planar reflection to the road, only where it is flooded, so houses and headlights mirror in the water. Give it a switch and take before and after shots."*
