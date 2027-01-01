# Creatures: monsters and animals that are not people

The realistic tier starts from scanned human bodies, and there is no such library for a scorpion the size of a cart. This is the route for four-legged animals, insects, golems and anything else without a human skeleton, when an openly licensed model does not fit (`sources.md`) or the game needs its own bestiary.

The idea: **sculpt the creature as mathematical shapes, cut it at the joints into rigid parts, and let the game move the parts.** No skeleton, no skin weights, no mocap. Hard-bodied creatures (insects, crustaceans, stone, armour, machines) look right this way because they really are rigid plates. Soft ones (wolves, big cats) are acceptable at play distance and read as slightly sculptural up close; say so in the handover.

Three worked examples in `scripts/creature/`: a desert wolf, a sand scorpion and a stone guardian. They are original designs; make your own for the game at hand rather than reusing them.

```bash
python3 beasts.py scorpion scorpion.glb     # needs numpy, scikit-image and Blender's bpy module; about 5 s
python3 view.py scorpion.glb look.png 0.6   # three angles, rendered, to judge the shape
```

## Start from the role, then the silhouette

Take the creature's line from the cast sheet (`cast.md`): its role in play, how many appear at once, its size against the player. Then decide the **one shape that identifies it in black**: the tail arched over the back, the ears and the tucked belly, the boulder shoulders wider than the hips. Sculpt that first and exaggerate it by 10 to 20%.

**Size for the camera, not for zoology.** A real scorpion is invisible; a real wolf at 9 m from a third-person camera is a smudge. The sand scorpion is 1.1 m long in the file and drawn at 1.6 times that; the wolf at 1.3. A creature the player must target should stand at least half the player's height or cover as much ground as the player is tall.

## Sculpting with distance functions

A part is a function that returns the distance to its surface; `beasts.py` gives ellipsoids, tapered capsules and boulders (an ellipsoid chopped by random planes, with a lumpy skin), and unions that blend.

- **Blend radius is the material.** Flesh blends wide (0.04 to 0.10 m): shoulders flow into the chest. Shell blends narrow (0.012 to 0.03): every plate stays a plate. Stone does not blend within a rock, and slightly between rocks.
- **Build along the real anatomy**: chest deeper than the waist, thigh as a flat wide muscle, hock bent backwards, paws small. Look at photographs for proportions and write the measurements as coordinates.
- **Grid step** of about 1/150 of the creature's length, then decimate to 8 000 to 25 000 triangles. Many will be on screen at once.

## Cutting at the joints

Each part is meshed separately and stored **with its pivot at the joint**, parented to the part it hangs from: `body`, then `neck`, `tail`, `leg_fl_u` and `leg_fl_l`, and so on. Rules:

- The pivot sits where the real joint is (shoulder, knee, tail root), and the two parts overlap there by a ball about the radius of the limb, so no gap opens when the joint turns.
- Name parts by a scheme the animation can loop over (`leg0l` to `leg3r`; `leg_fl_u`).
- One rigid piece is enough for an insect leg. A mammal leg needs two. A tail needs two or three to curl.
- Eyes and glowing cores are separate small meshes with their own material.

## Colour, shade and surface

Colour is painted per vertex from position (no UV map, no texture files): a base, a paler underside and legs, darker back and extremities, seams between plates, strata and cracks in stone, then two or three scales of noise. Ambient shade is baked into the same colours by sampling the creature's own distance function along each normal, so recesses are dark without any light in the scene.

In the game each material name gets its physical surface (`dress` in `beasts.js`):

| Name | Surface | Settings that worked |
|---|---|---|
| Shell | chitin, wet leather | roughness 0.36, clearcoat 0.55 |
| Fur | short coat | roughness 0.86, sheen 0.35 with a dark warm sheen colour |
| Stone | rock | roughness 0.95 |
| Glow | eyes, cores | unlit, colour above 1 so bloom catches it |

Mistakes made once so you need not repeat them: sheen at 1.0 with a light sheen colour turns an animal into a white ghost; a hit flash above about 0.1 emissive washes vertex-coloured creatures out; colours that look right in Blender's viewport are far too pale in a sunlit game, so paint darker than feels natural.

## Motion from the rules, not from clips

The rules only say where the creature is, how fast it moves, and when a strike starts. `beasts.js` draws every pose from that, each frame:

- **Walk**: a phase that advances with distance travelled, so feet never slide. Quadrupeds trot (diagonal legs together); eight legs move as two alternating sets; bipeds swing arms against legs.
- **Strike**, in two parts, from the moment the rules announce the swing: a **wind-up** as long as the rules' wind-up time (crouch, arms up, tail drawn back), then a **lash** of 0.4 s (lunge, slam, tail over the top). The wind-up is the player's warning, so it must be large and slow enough to read; the damage lands as the lash starts.
- **Idle**: something always moves a little: the head looks around, claws open and close, the tail sways.
- **Hit**: a two-frame roll of the body and a brief flash.
- **Death**, by nature: the animal falls on its side, the insect flips on its back and curls its legs, the golem sinks into a heap. Then it sinks into the ground and is returned to the pool.
- **Variants without new art**: scale and a material tint make an elite or a boss from the same mesh.

Rotation signs are easy to get backwards. With the creature facing +Z and Y up: a positive turn about X tips the top of a part forwards, a negative one raises a hanging limb forwards; about Y swings a sideways leg fore and aft; about Z lifts the outer end of a left-hand leg.

## Checks

- `node subject.mjs beast.glb --type creature --style realistic --screen 0.25` for the four measures. Expect the three physics warnings (no skeleton, no clips, nothing swings): these parts are moved by the game, so judge motion in the game instead.
- `view.py` before it goes into the game: the silhouette test in black, then colour.
- **In the game, at the moment of the strike.** Step the simulation until the creature's state turns from wind-up to recovery and screenshot that frame; a still pose sheet does not show whether the attack reads. Do the same for the death pose.
- Next to the player, at the real camera distance: is it big enough to tap, and dark enough not to vanish into the ground?

## Handover

The `.glb`, the sculpt script (so proportions and colours can be changed), the rendered sheet, and one line on what is not good yet: soft animals have no fur and no bending spine with this method.
