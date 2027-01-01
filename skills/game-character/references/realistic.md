# Realistic characters

Contents: [Principles](#principles) · [Setup](#setup) · [Everyday people](#people) · [Your own costume](#costume) · [Motion](#motion) · [Showing it in a game](#display) · [Review](#review) · [Known traps](#traps) · [Limits](#limits)

<a id="principles"></a>
## Principles

Big studios do not stack people from cylinders and spheres. They start from an anatomically correct body in one continuous mesh, sew clothes on it, then place armour on top. Follow the same order:

1. **Body and face**: from an openly licensed library, not sculpted by you.
2. **Cloth**: simulated falling onto the body for real folds, not folds drawn by a formula.
3. **Armour, belts, shoes**: separate pieces with real thickness and bevelled edges, upper layers over lower ones. The surface is measured from the cloth beneath, so it always hugs the body.
4. **Material**: scratches on edges, dirt in recesses, mud at the feet, all baked into one texture set.
5. **Motion**: captured from people.

<a id="setup"></a>
## Setup

```bash
cp -r scripts/real work && cd work
pip install bpy scipy pillow --break-system-packages   # Blender as a library, about 430 MB; needs the exact Python version bpy supports
npm install
bash fetch.sh previews        # preview pictures of 115 people
```

Source: **Microsoft Rocketbox**, MIT licence, allowed in games you sell. Keep their `LICENSE.md` with your credits. 40 everyday adults and over 70 professions (police, firefighters, doctors, soldiers, workers, athletes), each about 7 thousand triangles with 2048 textures and 80 bones including the face. Over 400 clips share one skeleton.

Names used here: `Male_Adult_10` (red jacket), `Male_Adult_04` (hoodie), `Male_Adult_12` (denim), `Female_Adult_08` (T-shirt and jeans), `Female_Adult_12` (hoodie, cropped trousers), `Sports_Male_01` (bare torso, a base for costumes). Open the previews and choose by eye, not by name.

<a id="people"></a>
## Everyday people: about five minutes

```bash
bash fetch.sh people Male_Adult_10
bash fetch.sh clips m_idle_breathe_01 m_idle_look_around_01 m_walk_neutral_01 m_run_neutral_01 m_wave_01 m_dancing_cool
python3 person.py Male_Adult_10 out/alex.glb m
node pack.mjs out/alex.glb viewer/alex.glb 2048      # about 3 MB
```

To make it your own: edit the clothing texture (shift the hue, add your own print), join one person's head to another's body as in `warrior/1_tailor.py`, or add a skin layer like `face` in `warrior/materials.py` (beard, scar, dust, tan).

<a id="costume"></a>
## Your own costume

The complete example is the `warrior/` folder: lamellar armour with bronze drum patterns. Run in order:

```bash
bash fetch.sh people Male_Adult_10 Sports_Male_01
bash fetch.sh clips m_idle_breathe_01 m_idle_look_around_01 m_walk_neutral_01 m_run_neutral_01 m_run_fast_01
python3 warrior/1_tailor.py          # joins head and body, sews tunic and trousers, one minute
python3 warrior/2_armor.py           # armour, belt, boots, scarf, hair, sword
python3 warrior/view.py s2 abcd      # pictures v_a..v_d.png in the output folder
python3 warrior/3_bake.py 1024 2     # test bake, under a minute
python3 warrior/3_bake.py 4096 6     # final, 10 to 20 minutes on two cores; run it in the background
python3 warrior/4_export.py          # clips and GLB
node pack.mjs out/warrior_raw.glb viewer/warrior.glb 4096
```

The example is there to learn from. A character you deliver needs its own design: other armour, silhouette, culture and colours. Reusable functions in `2_armor.py`:

| Function | Use |
|---|---|
| `rad`, `tp`, `tn` | Radius, point and surface direction of the torso at any angle and height. Everything worn around the body is placed with these |
| `plate`, `place`, `cord` | One armour plate, placing it, adding its lace |
| `tube` | Straps, edging, belts, grips. `rf` flattens the cross-section |
| `disc` | Bronze mirrors, buckles, rivets. Has its own UV for patterns |
| `shell` | A shell around a limb: shoulder guards, bracers, greaves |
| `squeeze` | Presses cloth neatly inside an armour shell |
| `two` | Cloth with thickness and a border |
| `strip` | Hair cards |

**Skinning rules**, which decide whether a character looks like one piece:

- Cloth: copy weights from the skin beneath.
- Rigid pieces: the whole piece shares one set of weights taken at its centre. If each vertex takes its own, armour bends like rubber.
- Skirts, scarves, long hair: their own bones. Skirts follow the thighs; scarf and hair are solved with springs and written into the clips, so any engine can play them.

### A second example: the mage

`wizard/` shows how far the same steps stretch when the character is not a soldier: a long robe in four simulated panels, a tabard over it, a mantle that finds the shoulders by casting rays down onto the body, a hood worn down with a long tail on spring bones, pouches and a scroll case on the belt, a circlet, and a staff.

```bash
bash fetch.sh people Male_Adult_05 Sports_Male_01
bash fetch.sh clips m_idle_breathe_01 m_idle_look_around_01 m_walk_neutral_01 m_run_neutral_01 m_cheer_03 m_cheer_04 m_cheer_05
python3 wizard/1_tailor.py && python3 wizard/2_robe.py && python3 wizard/view.py s2 abc
python3 wizard/3_bake.py 2048 4 && python3 wizard/4_export.py
node pack.mjs out/mage_raw.glb viewer/mage.glb 2048
```

What it adds to the toolbox:

- **Another head.** Every Rocketbox adult shares one skeleton, so changing the person is two names: the folder (`Male_Adult_05`) and the mesh prefix (`m009`), in all four scripts. Pick from the previews; skip `M.face()` when the head already has the beard you want.
- **A thing held in the hand** gets its own bone (`Staff`). `Mage` in `wizard/4_export.py` places it every frame: upright, leaning a little with the forearm, sliding through the hand so its foot never goes below the ground, with the fingers closed round it. Do the same for a sword, a lantern or a shield.
- **Strikes made by hand.** The capture library has no fighting. `Keyed` in `motion.py` lays a strike, a flinch or a fall on top of a captured clip from a few keyed angles: shoulder, elbow, wrist, a turn and lean of the body, the whole figure tipping over. `warrior/4_export_raider.py` uses it for a fighter with the sword in the hand (`SWORD_IN_HAND=1 python3 warrior/2_armor.py` builds the sword on its own bone) and the clips `Slash`, `Cut`, `Hit`, `Death`; the mage's `Bolt` is made the same way. A character that attacks by leaning its whole body has no attack: give it one.
- **A held thing is built where it is held.** Bones are keyed by rotation only, so the sword or staff must already stand in the closed hand in the rest pose; built anywhere else, it floats beside the hand.
- **Clips cut from longer captures.** `read(name, step, length, start)` takes a part of a clip. The three casting clips are pieces of cheering clips: arms going up reads as calling something down.
- **Cloth that would poke through** is removed where it is never seen: the trousers under the robe, the tunic under the mantle.
- **A white character means its textures did not load.** In-app file previews and some embeds refuse the `blob:` addresses the stock GLB loader uses for embedded pictures. `viewer/inline-textures.js` decodes them from their bytes instead; wrap your loader with `inlineTextures(new GLTFLoader)` in any game that ships as one HTML file.
- **Spells.** `viewer/spells.js` has three area effects (meteors, a ring of ice, lightning) built from one rune circle, one particle pool and a few pooled meshes and lights. A spell is: a one-shot clip, power gathering at the staff, then the effect at the moment the clip peaks. `models.json` lists them per character.

<a id="motion"></a>
## Motion

`bash fetch.sh list m_walk` lists clips: walking, running, standing, turning, sitting, talking, phone, dancing, waving, bowing. `Rig.bake` copies absolute bone rotations, so it works for every character on this skeleton. `abd` moves the arms out a few degrees for bulky armour.

The library has **no** sword fighting, martial arts or dodging clips. Tell the user. If they want Mixamo clips, they download them with their own account.

The speed printed while baking (metres per second) is the speed that matches the feet. The game must move at that speed or scale the clip.

<a id="display"></a>
## Showing it in a game

A good model in poor light still looks like plastic. `viewer/` is a sample page; run `node build.mjs` in it. `real-material.js` can be copied into a game:

- `dressReal(mesh, renderer)`: skin with a red glow at shadow edges and pore-level shine, correct cloth and metal.
- `hairPass(root)`: draws hair twice for soft strands without jagged edges.
- Lights: one key light at 45 degrees, one rim light of another colour behind, ambient light made from the scene's own sky. Shadows fitted closely to the character.
- A long lens (28 to 36 degrees). Wide angles distort faces.

Budget: a hero on a computer 100 to 170 thousand triangles with 4096 textures. Phones: `node pack.mjs in out 2048 0.4`. Supporting characters 7 to 40 thousand with 1024 textures. For crowds, use the originals without subdivision.

<a id="review"></a>
## Review before delivery

Shoot front, back, face close-up and at least eight frames of the clips (`python3 poses.py s4 Walk:9:s Run:12:f`). Answer each one:

1. With the face covered, are the proportions those of a real person? About 7.5 to 8 heads.
2. Is there any visible seam: neck and collar, hand and sleeve, leg and boot?
3. Can you tell metal, leather, cloth and skin apart without colour?
4. Is metal scratched on edges and dark in recesses? Does cloth fold at elbows, armpits and knees?
5. While running, do thighs cut through the skirt, arms through armour, or soles leave the boots?
6. Up close: do the eyes look at something, are beard and scar in place, is the hair free of jagged edges?
7. In the actual game scene, do light, colour and grain match?

<a id="traps"></a>
## Known traps

- A beard that lands on the nose: measure facial landmarks on a front shot before placing regions. Every person differs.
- Patchy armour: textures and UVs are from different runs. After every bake, export again.
- Armour black in the game but fine in Blender: faces point inwards. Blender draws both sides, games draw one.
- Squeezing one trouser leg drags the other: filter by the sign of x.
- Baking at 4096 is slow because of the Bevel and AO nodes. Always try 1024 first.
- Keyframes assume 30 frames per second. Set `scene.render.fps=30`, or clips play at the wrong speed.
- Ordinary transparency sorts hair wrongly. Use alpha cut-out plus the soft pass.
- Names or logos printed on the original clothes: check before selling the game.

<a id="limits"></a>
## Limits, said plainly to the user

At playing distance the result matches a good PC game of the 2010s. Today's big-budget games scan real people, use millions of triangles and individual hair strands, and have dozens of artists for years. To get closer: MetaHuman in Unreal, or scanning and hiring artists. This skill builds the frame, light and motion that such a model can drop into.

Do not recreate another game's characters, even when the user names that game as a reference. Take the level of quality and design something new. Do not make a likeness of a real person without their consent.
