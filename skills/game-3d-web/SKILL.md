---
name: game-3d-web
description: Builds 3D games for the browser and phones with Three.js from two playable samples (third-person adventure, city driving), reusable for RPGs, runners, exploration and open maps. Use when someone wants a 3D game or world, a GLB or Sketchfab model in a game, or a Three.js game's camera, controls or performance fixed.
---

# Build a 3D game for the web

The target: one HTML file that opens on a phone, plays right away and logs no console errors. Playable first, pretty second.

## Workflow

1. **Agree on a short brief**: what the player does each second, how they win or lose, the controls, the setting. With a reference video, use the `game-from-video` skill first (if present). Choose small missing details yourself and say so.
2. **Copy the starter** `assets/starter/` to a new project folder; never edit it inside the skill. `npm install`, then pick the closest sample:
   - `node build.mjs adventure`: a character on foot. Adventure, RPG, survival, exploration. Writes `dist/adventure.html`.
   - `node build.mjs`: speed and a road. Driving, endless runner. Writes `dist/index.html`.

   Other genres still start from `adventure`: keep the scene and camera, replace the rules in `rules.js`. If the `game-maker` skill is present, read its genre entry first.
3. **Build gameplay with effects off** (`?fx=`). Plain blocks show rule bugs at once and stop nice pictures from hiding a weak game. Read `references/gameplay.md` before writing rules, obstacles, camera or controls.
4. **Swap in real models** for the main subjects. What the main subject is depends on the game: a car for driving, a craft for flying, a person for adventure. If the `game-character` skill is present, write its cast sheet first (`references/cast.md` there) and judge every model with its `subject.mjs`. Read `references/models.md` here for sources, licences, previews, slimming and wiring in. The starter ships one character, one hero car, five other cars and two mopeds as placeholders: the cars are low-poly and do not match the street's realism, so replace them for anything beyond a prototype. A 3D game does not mean a chibi character.
5. **Turn graphics on step by step**. Follow the `game-graphics-12` skill if present. The twelve switches are in `src/fx.js`.
6. **Verify** as below, fix, repeat.

For a game where the player roams a map instead of following one track, read `references/open-world.md` (one height function, zones you can tell apart from a distance, pools of creatures, a small map).

The file-by-file map of the starter and the phone performance notes are in `references/starter.md`; read it before editing code.

## Verification

```bash
pip install playwright && playwright install chromium   # if missing
python scripts/shoot.py dist/index.html shots --sets "none;all"
python scripts/shoot.py dist/index.html shots --ladder  # effects added one by one
```

- `node playtest.mjs`: bots play the adventure on 40 islands and look for NaN, falling through the ground and getting stuck. Rerun after changing `rules.js`.
- Open the screenshots. No console errors does not mean the picture is right.
- Something burnt white or pitch black is usually NaN or infinity in a shader, spread by reflection and blur. A common cause is `exp()` of a large positive number times 0. Turn effects off one at a time and zoom in on the odd spot.
- A broken shader only logs an error and the object vanishes, so fix every error line the script prints.
- Headless Chromium uses a software GPU: pictures are right but **FPS means nothing**. It can also hide rounding bugs that real GPUs show. Tell the user speed must be tested on a real device.
- Automatic play: `__game.run(n, bot)` where `bot(S, input, traffic)` sets `input.target`. The bot must get much further than no steering, and no steering must lose. Check both, then the replay button and dragging.

## Assets and brands

- The starter's car models are CC BY 4.0: keep `CREDITS.md` and the in-game "Credits" button. Update both when you replace models.
- Do not release real manufacturers' logos or car shapes unless the user has the rights.

## Shared standard

If the `game-maker` skill is present, grade against its `references/standard.md` with `scripts/audit.py` before delivery: that is the standard for every game. The two samples here are a technical frame; scene, rules, colours and names are made new for each request.

## Handover

Send the HTML from `dist/`, one screenshot, the controls in one line, and what could not be tested (usually FPS on a real device).
