---
name: game-character
description: Works out the cast a game needs from what the game is, and makes characters and creatures for 2D and 3D in three tiers (realistic, seamless chibi, cartoon), plus monsters and animals without a human skeleton. Use when someone wants a character, hero, enemy, monster, vehicle or other main subject made or judged, a sprite, rig or animation, or says a character looks rough, stiff or badly proportioned.
---

# Characters for 2D and 3D games

## Start from the game, not from a character

Who or what is on screen depends on the game: a racing game's hero is a car, an RPG needs a player, families of monsters, traders and mounts. Before choosing a tier, read `references/cast.md` and write the cast sheet: every role, how many appear at once, how large on screen, and where each comes from. Do not reach for a chibi figure because a game is in 3D.

Whatever the subject, it is judged on four measures, and `scripts/subject.mjs` measures what a machine can:

| Measure | The question |
|---|---|
| **Proportions** | Are the parts the right size against each other and against the world? |
| **Surface** | Can you tell what it is made of without colour? |
| **Shading and texture** | Are recesses darker than ridges, is there small detail, is there wear? |
| **Physics** | Does it have weight: do loose parts lag, do wheels turn, do feet stay planted? |

```bash
node subject.mjs hero.glb --type person --style realistic --screen 0.3    # also: creature, vehicle, prop
```

## Choose a tier first

People go through the tiers below. **Creatures** (animals, insects, golems, bosses) have their own route in `references/creatures.md`, whatever the tier of the people beside them.

| Tier | When | How |
|---|---|---|
| **Realistic** | Grown-up 3D games, action, RPG, MMO, open world. The user names big-budget games, says "like real", or says a character is rough, stacked from blocks or badly proportioned | Read `references/realistic.md`, use `scripts/real/`. Two worked examples: an armoured warrior and a robed mage with a staff and three area spells |
| **Seamless chibi** | Cute games that need polish, characters like collectible toys, or a game with its own rig whose characters look like stacked blocks | Read `references/chibi.md`, use `scripts/chibi/` |
| **Cartoon** | Children's games, light phone games, 2D, pixel art, "make it cute" | `references/cartoon.md` |

**Fixing characters in an existing game**: look at them first at their real size in play, read the project's art rules, keep the design and the rig, redo one or two characters and ask before doing the rest.

If it is unclear, choose by genre and say in one sentence which tier you chose. Do not push the cartoon tier towards realism by adding detail: figures stacked from basic shapes never get human proportions or joints. Switch to a ready-made body.

## The cartoon tier

A GLB built from a design file, 23 clips, sprite sheets and pixel art. The steps, commands and checks are in `references/cartoon.md`.

Two shortcuts: if the user already has a GLB, skip building and run `check.mjs`, then `sheet.mjs`. Small simple things in a 2D game (fireflies, round enemies) are drawn on canvas as in the `game-maker` samples, with no model at all.

## Character review (at least twice)

Open the sheet, look at it like a picky player and answer each question. For every "no", fix and rebuild:

1. Does the **face** have life? Eyes large enough, with iris and highlight, clear lids, an expressive mouth. Hat or hair does not cover eyes and forehead.
2. Do the **hands** have fingers and a thumb, with a wrist narrower than the hand?
3. Do the **clothes** have layers: inner, outer, hems, pockets, belt, shoes with soles? One smooth single-colour lump is not finished.
4. Is the **stance** natural? Elbows slightly bent, shoulders relaxed, arms not held out like a mannequin.
5. Do the **forms** have depth: darker in the recesses, lighter on the ridges (the tool bakes this; check that it shows)?
6. **In the game**: shoot in the real scene at the real camera distance. The character stands out, is about 15 to 25% of the screen height, and does not vanish in shade.

## Signs it is right

- Filled with black, you still know who it is. Two characters side by side have different silhouettes.
- At real size (about 40 to 80 pixels) the face and main colour are still visible.
- Feet stay still on the ground while stepping. `check.mjs` measures sliding and prints the matching speed; if the game moves at another speed, scale the clip (`character3d.js` does it).
- Clothes, hair and hat do not cut through each other in any pose on the sheet.
- The character responds at once: pressing jump changes the pose within 0.1 seconds.

## Boundaries

Do not recreate copyrighted characters (films, games, comics, brand mascots), even recoloured or renamed. Offer a new character for the same role. Do not make a likeness of a real person unless it is clear they agreed.

## Shared standard

The four examples in `assets/examples/` show how a file is written. A character you deliver must be new: a different silhouette and palette. For a specific game, follow its art direction and palette.

## Handover

Send the `.glb`, the sprite `.png` and `.json` if any, the character sheet, and the design file so the user can change colours and clothes.
