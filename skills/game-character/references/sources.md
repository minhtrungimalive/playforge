# Ready-made models and other engines

## Rigged character sources

| Source | Licence | Contents |
|---|---|---|
| Quaternius, Universal Base Characters | CC0 | People, about 13 thousand triangles, several hair styles |
| Quaternius, Universal Animation Library 1 and 2 | CC0 | Over 100 clips each on one shared human rig |
| KayKit (GitHub: `KayKit-Game-Assets`, plain `git clone`) | CC0 | Knight, mage, rogue, barbarian, four skeletons. Low-poly, about 6 thousand triangles, 76 clips, many weapons. Good for enemies and NPCs |
| **Microsoft Rocketbox** (GitHub: `microsoft/Microsoft-Rocketbox`) | MIT | Realistic people, 115 characters, over 400 clips. See `realistic.md` |
| Kenney | Usually CC0, check each pack | Cartoon, low-poly |
| Mixamo | Adobe's terms: check again before release, especially when sharing source files | Auto-rigging, many clips |

Read the licence page when you download. Save name, link and licence in `CREDITS.md`. If a site is blocked in the work environment, ask the user to download and attach the file.

## Using an outside GLB with these tools

`check.mjs`, `sheet.mjs` and `sprites.mjs` accept any GLB. If clip names differ, pass `--clips` with the names in the file, and `names: { Run:'Running' }` to `Character3D`.

Joining clips from another file: with the same bone names and rest pose, use them directly. With another rest pose they must be retargeted, with `SkeletonUtils.retargetClip` in Three.js or in Blender. Characters from `build3d.mjs` rest in an A-pose, so Mixamo clips do not fit directly. A worked example: `frameW` in `build3d.mjs` takes each bone's absolute direction, corrects for the rest pose, and converts back to local rotation.

## Other engines

- **Godot 4**: drop the `.glb` in and it has an AnimationPlayer. Sprites: `SpriteFrames` or `AtlasTexture`, with Filter off for pixel art.
- **Unity**: the glTFast package reads `.glb`. Sprites: Sprite Mode Multiple, sliced by `cell`, pivot from `anchor` (Unity counts y from the bottom, so use `1 - anchor[1]`), Filter Point for pixel art.
- **Unreal**: enable the glTF Importer plugin and import as Skeletal Mesh.
- **Phaser, PixiJS**: load as a spritesheet with `frameWidth = frameHeight = cell`; frame number is `rows[direction] * columns + i`.

Colour is stored in the vertices, not a texture. If an engine shows a white character, turn on vertex colour in the material.

## Bob, a code-driven 3D tool for AI agents

`github.com/Bndrwe/bob`, MIT licence. One program of about 1.2 MB for Linux, Windows and macOS, used from the command line or over MCP, exports GLB. Notes from reading its documentation on 31 December 2026; not run here.

Good for: props and scenes (crates, lamps, furniture, trees, weapons), many quick variants, and its built-in walk, run, jump, turn and attack clips on a human skeleton (`examples/game_character.pipe`).

It does not replace the tools here: its baking leaves out bump, wear and lighting, so folds, occlusion and scratches still need Blender. Its headline speed-ups over Blender were measured on small parts and include Blender's start-up time; they do not describe character work.

Three habits worth copying with any tool:

1. Let the machine check before you look: closed surface, number of parts, loose crumbs, objects that almost touch.
2. Look at one small draft, fix everything, then make the final.
3. Hair, whiskers, scarves and straps get extra bones and swing with inertia; clips print the speed that matches the feet.
