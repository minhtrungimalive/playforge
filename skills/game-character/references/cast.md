# The cast comes from the game

A character is not a default. What stands in the middle of the screen depends on what the player does: in a racing game it is a car, in a harbour game a ship, in a card game the cards. Work out the cast first, then build each member to the same four measures.

## 1. Read the game, write the cast sheet

Fill this in before opening any tool. One line per thing that appears.

```
The game in one sentence:
Camera: (third person behind / top down / side / first person)     Distance to the subject:
Style, from the game's art direction:

| Role            | What it is              | On screen at once | Share of screen height | Tier / source          |
|-----------------|-------------------------|-------------------|------------------------|------------------------|
| Player          |                         | 1                 |                        |                        |
| Opponents       |                         |                   |                        |                        |
| Bystanders      |                         |                   |                        |                        |
| Mounts, vehicles|                         |                   |                        |                        |
| Things to pick up or break |              |                   |                        |                        |
```

Typical casts, as a start:

| Game | Player | Opponents | Around them |
|---|---|---|---|
| Racing, driving | A car, seen from behind: the rear and wheels carry the detail | Other cars, several body types and colours, lorries, buses, two-wheelers | Pedestrians, signs, cones |
| Action RPG, MMO | A person in gear that shows class and rank at a glance | Monsters in families: small and many, large and few, one boss | Traders, guards, mounts, pack animals |
| Platformer, runner | One small figure with a clear silhouette | Simple creatures told apart by shape | Pickups |
| Strategy, tower defence | Units, tiny on screen: silhouette and team colour only | The same, in another colour | Buildings |
| Sports | Athletes in kit | The other team | Ball, referee, crowd |
| Flight, space, naval | The craft | Other craft | Projectiles, debris |
| Puzzle, cards, board | The pieces | | The board |

Rules for the sheet:

- **Detail follows screen share.** The player's subject gets the triangles, the texture and the time. Something 40 pixels tall needs a silhouette and one colour, nothing more.
- **Variety is part of the cast.** Ten opponents that are one model in one colour read as a bug. Plan it up front: several body types, a palette of colours, small swaps (hat, load, sign). Three shapes times five colours is enough for traffic or a crowd.
- **One style for everything.** A realistic street with toy cars on it, or a painted hero among photo-real monsters, breaks the picture. If the best available model is in the wrong style, change the model or change the whole direction.
- **One scale.** One unit is one metre. A door fits the person; the person fits the car.

## 2. The four measures

Every member of the cast, person or not, is judged on these. `node subject.mjs file.glb --type person|creature|vehicle|prop` measures what a machine can.

### Proportions

| Subject | Numbers to hold |
|---|---|
| Realistic adult | 7 to 8 heads tall; shoulders 2 to 3 head-widths; hands reach mid-thigh; legs about half the height |
| Heroic | 8 to 9 heads, longer legs, wider shoulders |
| Stylised | 4 to 6.5 heads, larger hands and feet |
| Chibi | 2 to 3.5 heads, body shorter than the head is wide |
| Car | Wheelbase 55 to 65% of the length; wheel diameter 40 to 50% of the height; overhangs short |
| Lorry, bus | Wheels smaller against the body, cab at the front edge |
| Four-legged animal | Body length against shoulder height from a reference photo; leg joints in the right order |
| Weapon, tool | Sized to the hand that holds it: a grip is 10 to 12 cm |

Wrong proportions cannot be repaired by detail. Fix them on the plain shape, before materials.

### Surface

What the thing is made of, readable without colour.

- Every surface is either metal (metalness 1) or not (0). Values in between belong only to dirt over metal.
- Roughness tells materials apart: glass and lacquer 0.03 to 0.1, polished metal 0.15 to 0.3, skin 0.4 to 0.6, leather 0.5 to 0.7, cloth and rubber 0.8 to 0.95.
- Car paint is a non-metal colour under a clear coat. Skin lets a little light through at shadow edges.
- No pure black and no pure white: keep base colours between about 4% and 90% brightness.
- Real things have edges: bevel them, or they catch no light.

### Shading and texture

- Recesses are darker than ridges. Bake occlusion into a texture or the vertex colours, so the form reads even in flat light.
- Small detail lives in a normal map: stitching, pores, panel gaps, weave.
- Wear tells a story and sells the material: scratches on metal edges, dust low down, polish where hands go.
- One texel density across the subject, set from the screen share. `subject.mjs` prints the size to aim for.
- A contact shadow under everything that touches the ground.

### Physics

Things have weight, and weight shows as delay.

| Subject | What must move | How |
|---|---|---|
| People, creatures | Hair, cloth, tails, straps, pouches lag behind the body | Their own bones, driven by springs, at run time or written into the clips |
| | The body shifts weight: hips drop on the planted foot, the chest turns against the hips | Captured motion, or the cartoon tier's clips |
| | Every action the game has is a clip on the skeleton: attack, being hit, dying. Tilting or sliding the whole model is not an action | `Keyed` in `scripts/real/motion.py`, or captured motion |
| | Feet do not slide | `check.mjs` prints the speed that matches each clip |
| Vehicles | Wheels turn at speed divided by radius and steer | Separate wheel nodes that pivot at their centre |
| | The body rolls in corners, dips under braking, squats on power | A few degrees on a spring, never rigid |
| Craft | Banking into turns, bobbing on water | The same spring, about another axis |
| Props | A collision shape, a weight, a reaction when hit | A sound, particles and a nudge at least |

A model with no secondary motion reads as a statue being slid about, however good it looks standing still.

## 3. Which tool for which member

| Member | Use |
|---|---|
| A realistic person | `references/realistic.md` |
| A cute or toy-like person | `references/chibi.md`, or the cartoon tier in `SKILL.md` |
| Vehicles, animals, monsters, machines | An openly licensed model in the game's style (`references/sources.md`), judged with `subject.mjs` and recoloured or re-dressed for variety. There is no generator for these here; say so |
| Tiny or abstract things in 2D | Drawn in code, as in the `game-maker` samples |

When a member cannot be made to the game's standard with what is available, say it plainly and offer the choice: a lower tier across the whole cast, or the user supplying that model.
