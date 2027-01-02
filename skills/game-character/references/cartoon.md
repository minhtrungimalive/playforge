# The cartoon tier, step by step

Read this once the tier table in SKILL.md has sent you to the cartoon tier.


One `.json` design file produces a 3D model, and 2D sprites are photographed from that model. The character is therefore identical in every frame and direction, in 2D and 3D. Drawing frames one by one with an image generator usually changes the face and clothes between frames.

### Choose a path

| Situation | Do |
|---|---|
| A person or two-legged animal, toy or cartoon style | Build with `build3d.mjs` (below) |
| A realistic person | `references/realistic.md` |
| Monsters and animals: four legs, many legs, golems, anything without a human skeleton | Read `references/creatures.md`: sculpt it, cut it at the joints, let the game move the parts (`scripts/creature/`, three worked examples). Or an openly licensed model, `references/sources.md` |
| The user has a GLB | Skip building; run `check.mjs`, then `sheet.mjs` |
| Small simple things in a 2D game (fireflies, round enemies) | Draw on canvas, as in the `game-maker` samples |
| The user has a picture or drawing | Read it, turn its features into a design file, and say which details cannot be made |

### Workflow

1. **The idea in three lines**: who they are, what they do in the game, one thing you recognise at once. Read `references/design.md` when designing.
2. **Write the design file** from `references/spec.md`. Start from the closest example in `assets/examples/`.
3. **Set up**: copy `scripts/` to a work folder and run `npm install` there. Python `playwright` and Chromium are also needed.
4. **Build and look**:
   ```bash
   node build3d.mjs hero.json hero.glb
   node sheet.mjs hero.glb sheet.png     # 5 angles, silhouette, faces, poses, real size
   ```
   Open the sheet, edit the design file, build again. It usually takes 2 to 4 rounds.
5. **Check**: `node check.mjs hero.glb` (rig, clips, feet) and `node subject.mjs hero.glb --style stylised` (the four measures). Fix every FAIL line and judge every WARN.
6. **Export 2D if needed**:
   ```bash
   node sprites.mjs hero.glb out/name --cell 128                                   # platformer, facing right
   node sprites.mjs hero.glb out/name --style pixel --cell 64 --dirs 8 --view iso  # angled view, 8 directions
   ```
   A `.json` comes with it: frame counts, speed, anchor at the feet. Open the picture before delivering.
7. **Put it in the game** with `assets/runtime/character3d.js` (Three.js) or `sprite2d.js` (canvas). Usage is at the top of each file. Unity, Unreal, Godot: read `references/sources.md`.

