# The character design file

Fields left out use defaults. Colours are hex codes.

| Field | Value | Notes |
|---|---|---|
| `name` | text | |
| `height` | metres | 1.0 to 1.9, hat not included |
| `heads` | 2.3 to 7 | Heads stacked to make the height. 2.5 chibi, 4 cartoon teenager, 6.5 adult. Looks best between 2.4 and 4.5 |
| `build`, `limb` | 0.8 to 1.4 | Body width, limb thickness |
| `skin` | colour | |
| `muzzle` | colour | Adds an animal muzzle |
| `hair` | `{style,color}` | `short` `spiky` `bob` `long` `bun` `ponytail` `none` |
| `eyes` | `{style,color,size,gap}` | `dot` simple, `big` with an iris |
| `brows`, `blush`, `nose` | true/false | |
| `ears` | `human` `elf` `cat` | A hat hides cat ears |
| `tail` | true/false | Own bones, wags by itself |
| `hat` | `{style,color}` | `nonla`, the Vietnamese conical hat (plus `strap`) `cap` `helmet` (plus `plume`, `trim`) `wizard` `crown` (plus `gem`) |
| `top` | `{style,color,sleeve,trim,emblem}` | `tee` `jacket` `robe` `dress` `aodai` (Vietnamese long dress) `armor`. `sleeve` 0 to 1. `emblem` is the star colour on a `tee` |
| `bottom` | `{style,color,length}` | `pants` `wide` `skirt`. `length` 0 to 1 |
| `shoes`, `sole`, `socks`, `gloves`, `belt` | colour | |
| `top.inner` | colour | Inner shirt, visible when `top.style` is `jacket` |
| `accent` | colour | Laces and shoe collar |
| `armsOut` | radians, about -0.25 to 0.2 | Arms held away or closer at rest. Raise it for large bodies or wide clothes |
| `boots` | true/false | High boots in the `shoes` colour |
| `scarf`, `pack`, `cape` | colour | The cape has its own bones and flies when running |
| `prop` | `{style,color}` | `sword` `staff` (plus `gem`) `lantern`, held in the right hand |

Clips included: Idle, Walk, Run, Jump, Fall, Land, Attack, Attack2, Punch, Kick, Shoot, Cast, Block, Throw, Dodge, Hurt, Die, Victory, Interact, PickUp, SitFloor, SitChair, Wave. Most come from KayKit (CC0, see `scripts/anim/SOURCE.md`); walking and running use KayKit's upper body with legs solved by IK so the feet do not slide. `"anim":"procedural"` uses the built-in set. Expressions: blink, happy, angry, sad, talk, surprised.

Bones: Hips, Spine, Chest, Neck, Head, Left/Right + Arm, ForeArm, Hand, UpLeg, Leg, Foot. The rest pose is an A-pose with unrotated bones.

## Adding something new

Edit `build3d.mjs`; four shape functions cover almost everything:
- `loft(rings[], …)`: a tapering tube with bone weights per ring. Arms, hair, scarves, horns.
- `blob(centre, radii, colour, bone, …)`: from a sphere to a rounded box. Shoes, backpacks, armour.
- `decal(shape, colour, lift)`: a patch that hugs the face and can follow expressions. Scars, glasses, masks.
- `stroke(path, colour, lift)`: a fine line of varying width on the face. Lids, brows, whiskers, wrinkles.

The finished shape gets occlusion baked into vertex colours; eyes are a separate, shinier material.

A new clip is one line in `CL`: `[seconds, loop?, t => pose]`. Use `leg()` for legs (IK, feet stay planted) and `arm()` for arms.
